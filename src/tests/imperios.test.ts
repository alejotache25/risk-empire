import { it, expect } from "vitest";
import { skirmish } from "../engine/bridge";
import { defaults } from "../data/maps";
import { world, spawn, order, footprint } from "../sim/ecs";
import { step } from "../sim/simulation";
import { market, group } from "../sim/orders";
import { point, index, dist } from "../sim/mapGen";
import { damage, fight } from "../sim/combat";
import { choices, buy } from "../sim/production";
import { path } from "../sim/pathfinding";
import { encode, decode } from "../core/SaveManager";
import { project, unproject } from "../render/Camera";
import { civs } from "../data/civs";
import { tech } from "../data/techTree";
it("proyección invertible sobre colinas", () => {
  for (let i = 0; i < 4; i++) {
    const w = skirmish({ ...defaults, biome: i });
    for (let j = 0; j < 3136; j += 5) {
      const p = point(j);
      expect(dist(unproject(w, project(w, p)), p)).toBeLessThan(0.001);
    }
  }
});
it("mapas, pasos y semillas reproducibles", () => {
  for (const size of [40, 48, 56])
    for (let biome = 0; biome < 4; biome++) {
      const w = skirmish({ ...defaults, biome, size });
      const city = 3135 - w.base,
        route = path(w.grid, w.base + 171, city, [], 1);
      expect(dist(point(route.at(-1)!), point(city))).toBeLessThan(4);
      expect(w.nodes).toEqual(skirmish({ ...defaults, biome, size }).nodes);
      expect(footprint("Ciudad", w.base).every((i) => w.grid[i] === 4)).toBe(
        true,
      );
    }
});
it("serialización conserva niebla, recursos, rutas y simulación", () => {
  const w = skirmish(),
    a = w.units.find((e) => e.type === "Aldeano")!;
  order(a, "MOVING_TO_RESOURCE", w.base - 115);
  for (let j = 0; j < 180; j++) step(w);
  const saved = decode(encode({ w, settings: defaults, a: 0, b: 0, k: 5 }));
  for (let j = 0; j < 120; j++) {
    step(w);
    step(saved.w);
  }
  expect(saved.w).toEqual(w);
});
it("altura y balística", () => {
  const w = world(0, 0),
    a = spawn(w, "Arquero", 0, 456),
    b = spawn(w, "Milicia", 1, 459);
  expect(damage(a, b, [], [], 1)).toBe(8);
  expect(damage(a, b, [], [], -1)).toBe(5);
  w.fog.fill(2);
  order(a, "ATTACK", 459, b.id);
  fight(w, a);
  b.x += 3;
  b.stance = 3;
  for (let i = 0; i < 16; i++) step(w);
  expect(b.hp).toBe(b.maxHp);
  b.x -= 3;
  a.attackCooldown = 0;
  w.sides[0].tech.push("Balística");
  fight(w, a);
  b.x += 3;
  for (let i = 0; i < 16; i++) step(w);
  expect(b.hp).toBeLessThan(b.maxHp);
});
it("mercado, formaciones y unidades propias de cada civilización", () => {
  const w = world(3, 1),
    castle = spawn(w, "Castillo", 0, 456);
  w.sides[0].age = 2;
  for (let i = 0; i < 3; i++) {
    w.sides[0].civ = i;
    expect(choices(w, castle)).toEqual([civs[i].unit]);
  }
  expect(market(w, 0, 0, true)).toBe(true);
  expect(w.prices[0]).toBeGreaterThan(100);
  const a = ["Milicia", "Ariete", "Arquero", "Paladín"].map((k, j) =>
    spawn(w, k, 0, 620 + j),
  );
  group(a, point(1000), 1, "MOVE");
  expect(new Set(a.map((e) => e.goal)).size).toBe(4);
  expect(a.every((e) => e.pace === 1)).toBe(true);
  expect(Object.keys(tech).length).toBeGreaterThanOrEqual(15);
});
it("una reliquia genera oro al volver al monasterio", () => {
  const w = world(8, 0),
    m = spawn(w, "Monje", 0, 456);
  spawn(w, "Monasterio", 0, 458);
  w.relics = [index(m)];
  order(m, "RELIC", 456);
  for (let i = 0; i < 121; i++) step(w);
  expect(w.sides[0].relics).toBe(1);
  expect(w.sides[0].stock[2]).toBeGreaterThan(160);
});
it("el molino habilita granjas y el telar mejora aldeanos futuros", () => {
  const w = world(1, 0),
    e = spawn(w, "Ciudad", 0, 456),
    a = spawn(w, "Aldeano", 0, 460);
  expect(choices(w, a)).not.toContain("Granja");
  spawn(w, "Molino", 0, 341);
  expect(choices(w, a)).toContain("Granja");
  expect(buy(w, e, "Telar")).toBe(true);
  for (let i = 0; i < 730; i++) step(w);
  expect(a.maxHp).toBe(47);
  expect(spawn(w, "Aldeano", 0, 462).maxHp).toBe(47);
});
