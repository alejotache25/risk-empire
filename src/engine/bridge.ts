import { fits } from "../sim/production";
import { defaults, type Settings } from "../data/maps";
import { lands } from "../data/mapData";
import { type Game, dice, settle } from "./risk";
import { world, spawn, type World } from "../sim/ecs";
import { dist, point } from "../sim/mapGen";
import { reveal } from "../sim/fogOfWar";
export function enter(g: Game, b: number, k: number) {
  return setup(g, b, k);
}
function setup(g: Game | null, b: number, k: number, settings?: Settings) {
  const w = world(
    settings?.seed ?? b,
    settings?.biome ?? [0, 1, 3, 0, 1, 2][lands[b].biome],
    g?.cap ?? 80,
    settings?.size ?? 56,
  );
  w.difficulty = settings?.difficulty ?? 1;
  w.sides[0].civ = settings?.civ ?? 0;
  w.sides[1].civ = (w.sides[0].civ + 1) % 3;
  for (const p of [0, 1]) {
    const mirror = (i: number) => (p ? 3135 - i : i);
    const troops = Math.min(w.cap - 3, p && g ? g.zones[b].count : k);
    const center = point(mirror(w.base));
    const sites = Array.from(w.grid.keys())
      .filter((i) => !w.grid[i] && dist(point(i), center) >= 3.3)
      .sort((i, j) => dist(point(i), center) - dist(point(j), center));
    spawn(w, "Ciudad", p, mirror(w.base));
    for (let i = 0; i < Math.ceil((troops + 3) / 5); i++) {
      const site = sites.find(
        (i) => fits(w, "Casa", i, 1) && dist(point(i), center) > 4,
      );
      if (site !== undefined) spawn(w, "Casa", p, site);
    }
    for (let j = sites.length - 1; j >= 0; j--)
      if (w.grid[sites[j]]) sites.splice(j, 1);
    for (let i = 0; i < 3; i++) spawn(w, "Aldeano", p, sites.shift()!);
    for (let i = 0; i < troops; i++)
      spawn(
        w,
        i === 0 && settings
          ? "Explorador"
          : i % 4 === 2
            ? "Arquero"
            : "Milicia",
        p,
        sites.shift()!,
      );

    if (settings)
      w.sides[p].stock = [
        [250, 210, 80, 60],
        [550, 520, 260, 180],
        [1600, 1400, 1000, 800],
      ][settings.stock].slice();
    else if (g)
      g.teams[p ? g.zones[b].owner : g.turn].stock.forEach(
        (v, i) => (w.sides[p].stock[i] += v),
      );
  }
  reveal(w);
  return w;
}
export function skirmish(settings = defaults) {
  return setup(null, 0, 5, settings);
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
