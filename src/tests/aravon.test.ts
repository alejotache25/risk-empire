import { it, expect } from "vitest";
import { skirmish } from "../engine/bridge";
import { defaults } from "../data/maps";
import { missions } from "../data/story";
import { record, replay } from "../core/replay";
import { enqueue } from "../sim/commands";
import { turn, step } from "../sim/simulation";
import { ai } from "../sim/aiRts";
import { point, index, dist } from "../sim/mapGen";
import { spawn, order, world } from "../sim/ecs";
import { buy, cancel } from "../sim/production";
import { scenario } from "../sim/scenario";
import { objectives } from "../sim/victory";
import { reveal } from "../sim/fogOfWar";
it("reproduce órdenes por semilla sin copiar un estado guardado", () => {
  const v = { ...defaults, ffa: 1 },
    w = skirmish(v);
  for (let j = 0; j < 260; j++) {
    if (j === 0) enqueue(w, [1], { kind: "buy", key: "Aldeano" });
    if (j === 11)
      enqueue(w, [2], { kind: "order", mode: "MOVING_TO_RESOURCE", tile: 341 });
    if (j === 48) enqueue(w, [5], { kind: "order", mode: "MOVE", tile: 1596 });
    turn(w, ai);
  }
  const r = record({ settings: v, w, a: -1, b: -1, k: 1 }, 3);
  const copy = replay(JSON.parse(JSON.stringify(r))).w;
  while (copy.tick < r.end) turn(copy, ai);
  expect(copy).toEqual(w);
  expect(JSON.stringify(r).length).toBeLessThan(1500);
});
it("inicia doce capítulos y comprueba los desenlaces opuestos del Faro", () => {
  for (let m = 1; m <= 12; m++) {
    const w = skirmish({
      ...defaults,
      mission: m,
      seed: 802 + m * 43,
      biome: missions[m - 1],
      ffa: m === 11 ? 1 : 0,
    });
    for (let j = 0; j < 30; j++) turn(w, ai);
    expect(w.winner).toBe(-1);
    expect(w.units.some((e) => ["Mara Vey", "Ilya Vey"].includes(e.type))).toBe(
      true,
    );
  }
  const a = skirmish({ ...defaults, mission: 12, objective: 1 });
  spawn(a, "Faro eterno", 0, 1596);
  for (let i = 0; i < 299; i++) objectives(a);
  expect(a.winner).toBe(-1);
  objectives(a);
  expect(a.winner).toBe(0);
  const b = skirmish({ ...defaults, mission: 12, ally: 1 });
  b.units.find((e) => e.id === b.protect)!.hp = 0;
  step(b);
  b.tick = 60;
  scenario(b);
  expect(b.wave).toBeGreaterThan(0);
  b.tick += 180 * 60;
  scenario(b);
  expect(b.winner).toBe(0);
  expect(b.reason).not.toEqual(a.reason);
});
it("FFA admite seis imperios y no acaba al destruir solo uno", () => {
  const w = skirmish({ ...defaults, ffa: 4 });
  expect(w.sides).toHaveLength(6);
  for (let p = 1; p < 6; p++) {
    const city = w.units.find((e) => e.owner === p && e.type === "Ciudad")!;
    city.hp = 0;
    step(w);
    expect(w.winner).toBe(p === 5 ? 0 : -1);
  }
});
it("cola de cinco y cancelaciones reembolsables", () => {
  const w = skirmish({ ...defaults, stock: 2 }),
    city = w.units[0];
  for (let i = 0; i < 5; i++) expect(buy(w, city, "Aldeano")).toBe(true);
  expect(buy(w, city, "Aldeano")).toBe(false);
  step(w);
  const prior = w.sides[0].stock[0];
  cancel(w, city, 0);
  cancel(w, city, 2);
  expect(w.sides[0].stock[0] - prior).toBe(90);
});
it("200 unidades en marcha respetan la ocupación", () => {
  const w = world(2, 0, 100);
  w.grid.fill(0);
  w.nodes.clear();
  for (let p = 0; p < 2; p++)
    for (let j = 0; j < 100; j++) {
      const e = spawn(
        w,
        "Milicia",
        p,
        (p ? 36 : 5) * 57 + (j % 10) + Math.floor(j / 10) * 56,
      );
      e.stance = 3;
      order(e, "MOVE", index(e) + (p ? -1 : 1) * 456);
    }
  const before = w.units.map((e) => point(index(e)));
  for (let j = 0; j < 40; j++) turn(w, ai);
  expect(
    w.units.every((e, i) => !w.grid[index(e)] && dist(e, before[i]) > 1),
  ).toBe(true);
}, 20000);
function duel(a: string, b: string, range: number, micro = false) {
  const w = world(0, 0);
  w.grid.fill(0);
  w.nodes.clear();
  w.animals = [];
  const x = spawn(w, a, 0, 25 * 56 + (micro ? 44 : 26)),
    y = spawn(w, b, 1, index(x) + range);
  reveal(w);
  if (micro) order(y, "ATTACK", index(x), x.id);
  for (let i = 0; i < 2700 && x.hp > 0 && y.hp > 0; i++) {
    if (micro && x.attackCooldown > 0 && dist(x, y) <= 5 && x.order === "IDLE")
      order(x, "MOVE", index(x) - 4);
    step(w);
  }
  return x.hp > 0 && y.hp <= 0;
}
it("piquero contra caballería y ariete vulnerable a caballería", () => {
  expect(duel("Piquero", "Explorador", 1)).toBe(true);
  expect(duel("Ariete", "Torre", 3)).toBe(true);
  expect(duel("Ariete", "Caballero", 2)).toBe(false);
});
it("la distancia decide el duelo de arqueros contra milicia", () => {
  expect(duel("Arquero", "Milicia", 1)).toBe(false);
  expect(duel("Arquero", "Milicia", 5, true)).toBe(true);
});
it("torre guarnecida resiste incursión temprana", () => {
  const w = world(0, 0);
  w.grid.fill(0);
  const tower = spawn(w, "Torre", 0, 800);
  for (let i = 0; i < 3; i++) spawn(w, "Aldeano", 0, 801 + i).inside = tower.id;
  for (let i = 0; i < 3; i++) spawn(w, "Milicia", 1, 805 + i);
  reveal(w);
  for (let j = 0; j < 1600; j++) step(w);
  expect(tower.hp).toBeGreaterThan(0);
  expect(w.units.filter((e) => e.owner)).toHaveLength(0);
});
