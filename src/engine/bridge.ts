import { lands } from "../data/mapData";
import { type Game, dice, settle } from "./risk";
import { world, spawn, type World } from "./rts/ecs";
import { dist, point } from "./rts/mapGen";
import { reveal } from "./rts/fogOfWar";
export function enter(g: Game, b: number, k: number) {
  const w = world(b, lands[b].biome, g.cap);
  for (const p of [0, 1]) {
    const mirror = (i: number) => (p ? 3135 - i : i);
    const troops = Math.min(w.cap - 3, p ? g.zones[b].count : k);
    const center = point(mirror(456));
    const sites = Array.from(w.grid.keys())
      .filter((i) => !w.grid[i] && dist(point(i), center) > 1.5)
      .sort((i, j) => dist(point(i), center) - dist(point(j), center));
    spawn(w, "Ciudad", p, mirror(456));
    for (let i = 0; i < Math.ceil((troops + 3) / 5); i++)
      spawn(w, "Casa", p, sites.shift()!);
    for (let i = 0; i < 3; i++) spawn(w, "Aldeano", p, sites.shift()!);
    for (let i = 0; i < troops; i++)
      spawn(w, i % 4 === 2 ? "Arquero" : "Milicia", p, sites.shift()!);
    const team = g.teams[p ? g.zones[b].owner : g.turn];
    team.stock.forEach((v, i) => (w.sides[p].stock[i] += v));
  }
  reveal(w);
  return w;
}
export function leave(
  g: Game,
  w: World,
  a: number,
  b: number,
  k: number,
  result: number,
) {
  if (result === 2) return dice(g, a, b, k, true);
  for (const p of [g.turn, g.zones[b].owner]) g.teams[p].stock.fill(0);
  const d = g.zones[b].count;
  const survivors = (p: number, n: number) =>
    Math.min(
      n,
      Math.max(
        1,
        Math.ceil(
          (w.units.filter(
            (e) => e.owner === p && !e.building && e.type !== "Aldeano",
          ).length *
            n) /
            Math.min(n, w.cap - 3),
        ),
      ),
    );
  settle(
    g,
    a,
    b,
    k,
    result === 1 ? 0 : survivors(0, k),
    result === 0 ? 0 : survivors(1, d),
  );
  g.log =
    ["Victoria en ", "Derrota en ", "", "Retirada de "][result] + lands[b].name;
}
