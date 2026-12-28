import {
  type World,
  recycleEffect,
  recycleShot,
  fx,
  order,
  footprint,
} from "./ecs";
import { dist, index } from "./mapGen";
import { move, separate } from "./steering";
import { produce } from "./production";
import { work } from "./villagerFSM";
import { fight, hit } from "./combat";
import { reveal } from "./fogOfWar";
import { tasks, nature } from "./orders";
export { GameLoop as Clock, TICK_RATE, FIXED_DT } from "../core/GameLoop";
export function step(w: World) {
  w.tick++;
  if (w.tick % 3 === 0) nature(w);
  w.effects = w.effects.filter((f) => {
    if (w.tick - f.tick < 60) return true;
    recycleEffect(f);
    return false;
  });
  w.shots = w.shots.filter((s) => {
    const t = w.units.find((e) => e.id === s.target && !e.inside);
    if (t && w.sides[s.side].tech.includes("Balística"))
      s.end = { x: t.x, y: t.y };
    if (w.tick - s.start < s.time) return true;
    if (s.splash) {
      for (const b of w.units)
        if (!b.inside && b.owner !== s.side && dist(b, s.end) < 2)
          hit(w, b, s.damage);
    } else if (t && dist(t, s.end) < 0.94) hit(w, t, s.damage);
    recycleShot(s);
    return false;
  });
  for (const e of w.units) {
    if (e.hp <= 0 || e.progress < 1 || e.inside) continue;
    e.px = e.x;
    e.py = e.y;
    e.attackCooldown--;
    if (e.building) produce(w, e);
    if (e.order === "MOVE") {
      if (move(w, e, e.goal)) order(e, "IDLE");
    } else if (["IDLE", "ATTACK", "ADVANCE", "PATROL"].includes(e.order))
      fight(w, e);
    else if (["HUNT", "RELIC", "GARRISON"].includes(e.order)) tasks(w, e);
    else work(w, e);
    if (!e.building) separate(w, e);
  }
  w.units = w.units.filter((e) => {
    if (e.hp > 0) return true;
    if (e.building) {
      for (const i of footprint(e.type, index(e))) w.grid[i] = 0;
      w.nodes.delete(index(e));
      if (e.type === "Ciudad") w.winner = 1 - e.owner;
      if (e.type === "Monasterio") {
        while (w.sides[e.owner].relics > 0) {
          w.relics.push(index(e));
          w.sides[e.owner].relics--;
        }
      }
    }
    if (e.relic) w.relics.push(index(e));
    fx(w, e, "", e.building ? "collapse" : "dead");
    return false;
  });
  if (w.tick % 15 === 0) reveal(w);
}
