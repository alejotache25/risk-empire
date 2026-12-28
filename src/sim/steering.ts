import { index, point, dist, N } from "./mapGen";
import { sizes } from "../data/buildings";
import { path } from "./pathfinding";
import type { World, Entity } from "./ecs";
export function move(w: World, e: Entity, i: number) {
  if (e.building) return;
  if (
    i !== e.dest ||
    (w.grid[e.route[0]] > 0 &&
      !w.units.some(
        (b) =>
          b.type === "Puerta" &&
          b.owner === e.owner &&
          b.progress === 1 &&
          index(b) === e.route[0],
      )) ||
    (!e.route.length && w.tick % 10 === 0 && index(e) !== i)
  ) {
    e.route = path(
      w.grid,
      index(e),
      i,
      w.units
        .filter(
          (b) => b.type === "Puerta" && b.owner === e.owner && b.progress === 1,
        )
        .map(index),
      Math.floor(
        ((sizes[
          w.units.find((u) => u.building && index(u) === i)?.type ?? ""
        ] ?? 1) -
          1) /
          2,
      ),
    );
    e.dest = i;
  }
  if (!e.route.length) return true;
  const p = point(e.route[0]),
    d = dist(e, p),
    s = Math.min(
      d,
      Math.min(e.speed, e.pace || Infinity) *
        (1 / 60) *
        (e.type === "Aldeano" && w.sides[e.owner].tech.includes("Carretilla")
          ? 1.3
          : 1),
    );
  if (d) {
    e.face = Math.round((Math.atan2(p.y - e.y, p.x - e.x) * 4) / Math.PI);
    e.x += ((p.x - e.x) * s) / d;
    e.y += ((p.y - e.y) * s) / d;
  }
  if (s === d) e.route.shift();
  return !e.route.length;
}
export function separate(w: World, e: Entity) {
  for (const b of w.units) {
    if (b.inside || b === e || Math.abs(b.x - e.x) > 0.9) continue;
    const d = dist(b, e),
      r = b.building ? 0.85 : 0.61;
    if (d >= r) continue;
    const a = d ? Math.atan2(e.y - b.y, e.x - b.x) : e.id * 2.4,
      p = {
        x: e.x + Math.cos(a) * (r - d) * 0.065,
        y: e.y + Math.sin(a) * (r - d) * 0.065,
      };
    if (p.x >= 0 && p.y >= 0 && p.x < N - 1 && p.y < N - 1 && !w.grid[index(p)])
      Object.assign(e, p);
  }
  e.vx = (e.x - e.px) * 60;
  e.vy = (e.y - e.py) * 60;
}
