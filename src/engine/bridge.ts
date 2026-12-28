import { initScenario } from "../sim/scenario";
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
    g?.cap ?? settings?.limit ?? 80,
    settings?.size ?? 56,
  );
  w.difficulty = settings?.difficulty ?? 1;
  w.sides[0].civ = settings?.civ ?? 0;
  w.sides[1].civ = (w.sides[0].civ + 1) % 3;
  w.objective = settings?.objective ?? 0;
  for (let n = 0; n < (settings?.ffa ?? 0); n++) {
    const home = w.base % 56,
      third = [
        home * 56 + 55 - home,
        (55 - home) * 56 + home,
        home * 56 + 28,
        (55 - home) * 56 + 27,
      ][n];
    w.starts.push(third);
    w.sides.push({
      ...structuredClone(w.sides[0]),
      civ: (w.sides[0].civ + n + 2) % 3,
    });
    for (let i = 0; i < w.grid.length; i++) {
      const p = point(i);
      if (
        ((Math.abs(p.x + p.y - 55) < 3 && Math.abs(p.x - p.y) < w.size - 12) ||
          (n >= 2 && Math.abs(p.x - 27.5) < 2)) &&
        w.terrain[i] !== 2
      ) {
        w.nodes.delete(i);
        w.grid[i] = w.terrain[i] = 0;
      }
      if (dist(p, point(third)) < 7.7) {
        const j = i - third + w.base;
        w.nodes.delete(i);
        w.grid[i] = w.terrain[i] = w.height[i] = 0;
        const n = w.nodes.get(j);
        if (n) {
          w.nodes.set(i, { ...n });
          w.grid[i] = 3;
        }
      }
    }
    for (const a of w.animals.slice(0, 4))
      w.animals.push({
        ...a,
        id: a.id + 8 + 4 * n,
        x: a.x + (third % 56) - home,
        y: a.y + Math.floor(third / 56) - home,
      });
  }
  for (const p of w.starts.keys()) {
    const mirror = (_: number) => w.starts[p];
    const troops = Math.min(w.cap - 3, p && g ? g.zones[b].count : k);
    const center = point(mirror(w.base));
    const sites = Array.from(w.grid.keys())
      .filter((i) => !w.grid[i] && dist(point(i), center) >= 3.3)
      .sort((i, j) => dist(point(i), center) - dist(point(j), center));
    spawn(w, "Ciudad", p, mirror(w.base));
    for (let i = 0; i < (settings ? 0 : Math.ceil((troops + 3) / 5)); i++) {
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

    if (settings) {
      w.sides[p].age = settings.startAge;
      w.sides[p].ageTimes = Array(settings.startAge + 1).fill(0);
    }
    if (settings)
      w.sides[p].stock = [
        [120, 140, 0, 0],
        [200, 200, 0, 0],
        [1600, 1400, 1000, 800],
      ][settings.stock].slice();
    else if (g)
      g.teams[p ? g.zones[b].owner : g.turn].stock.forEach(
        (v, i) => (w.sides[p].stock[i] += v),
      );
  }
  for (const { tile, item } of settings?.edits ?? []) {
    if (
      w.grid[tile] === 4 ||
      w.units.some((e) => Math.round(e.y) * 56 + Math.round(e.x) === tile)
    )
      continue;
    const r = ["Bayas", "Bosque", "Ámbar", "Piedra"].indexOf(item);
    w.nodes.delete(tile);
    w.grid[tile] = w.terrain[tile] = item === "Agua" ? 1 : 0;
    if (r >= 0) {
      w.nodes.set(tile, { kind: r, amount: [125, 100, 800, 350][r] });
      w.grid[tile] = 3;
    } else if (item.includes("/")) {
      const [owner, type] = item.split("/");
      if (w.sides[+owner]) spawn(w, type, +owner, tile);
    }
  }
  if (settings) initScenario(w, settings);
  reveal(w);
  return w;
}
export function skirmish(settings = defaults) {
  return setup(null, 0, 1, settings);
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
