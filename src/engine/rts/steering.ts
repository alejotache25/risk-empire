import { index, point, dist, N } from "./mapGen";
import { path } from "./pathfinding";
import type { World, Entity } from "./ecs";
export function move(w: World, e: Entity, i: number) {
  if (e.building) return;
  if (
    i !== e.dest ||
    w.grid[e.route[0]] > 0 ||
    (!e.route.length && w.tick % 10 === 0 && index(e) !== i)
  ) {
    e.route = path(w.grid, index(e), i);
    e.dest = i;
  }
  if (!e.route.length) return true;
  const p = point(e.route[0]),
    d = dist(e, p),
    s = Math.min(
      d,
      e.speed *
        0.05 *
        (e.type === "Aldeano" && w.sides[e.owner].tech.includes("Carretilla")
          ? 1.3
          : 1),
    );
  if (d) {
    e.x += ((p.x - e.x) * s) / d;
    e.y += ((p.y - e.y) * s) / d;
  }
  if (s === d) e.route.shift();
  return !e.route.length;
}
export function separate(w: World, e: Entity) {
  for (const b of w.units) {
    if (b === e || Math.abs(b.x - e.x) > 0.9) continue;
    const d = dist(b, e),
      r = b.building ? 0.85 : 0.61;
    if (d >= r) continue;
    const a = d ? Math.atan2(e.y - b.y, e.x - b.x) : e.id * 2.4,
      p = {
        x: e.x + Math.cos(a) * (r - d) * 0.18,
        y: e.y + Math.sin(a) * (r - d) * 0.18,
      };
    if (p.x >= 0 && p.y >= 0 && p.x < N - 1 && p.y < N - 1 && !w.grid[index(p)])
      Object.assign(e, p);
  }
  e.vx = (e.x - e.px) * 20;
  e.vy = (e.y - e.py) * 20;
}
