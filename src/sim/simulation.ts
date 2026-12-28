import {
  type World,
  recycleEffect,
  recycleShot,
  fx,
  order,
  footprint,
} from "./ecs";
import { scenario } from "./scenario";
import { dispatch } from "./commands";
import { objectives, eliminate } from "./victory";
import { dist, index } from "./mapGen";
import { move, separate } from "./steering";
import { produce } from "./production";
import { work } from "./villagerFSM";
import { fight, hit } from "./combat";
import { reveal } from "./fogOfWar";
import { tasks, nature } from "./orders";
export { GameLoop as Clock, TICK_RATE, FIXED_DT } from "../core/GameLoop";
export function turn(w: World, decide: (state: World) => void) {
  const initial = w.units.map((e) => [e.x, e.y]);
  const before = w.units.slice();
  for (let i = 0; i < 3 && w.winner < 0; i++) {
    step(w);
    if (w.tick % 30 === 0 && w.winner < 0) decide(w);
  }
  before.forEach((e, j) => {
    e.px = initial[j][0];
    e.py = initial[j][1];
  });
}
export function step(w: World) {
  w.tick++;
  dispatch(w);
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
          hit(w, b, s.damage, s.side);
    } else if (t && dist(t, s.end) < 0.94) hit(w, t, s.damage, s.side);
    recycleShot(s);
    return false;
  });
  for (const e of w.units) {
    if (e.hp <= 0 || e.progress < 1 || e.inside) continue;
    e.px = e.x;
    e.py = e.y;
    e.attackCooldown--;
    if (e.order === "IDLE" && e.planned.length) {
      const a = e.planned.shift()!;
      e.patrol = index(e);
      order(e, a.mode, a.goal, a.target);
    }
    if (e.building) produce(w, e);
    if (e.order === "MOVE") {
      if (move(w, e, e.goal)) order(e, "IDLE");
    } else if (["IDLE", "ATTACK", "ADVANCE", "PATROL"].includes(e.order))
      fight(w, e);
    else if (["HUNT", "RELIC", "GARRISON"].includes(e.order)) tasks(w, e);
    else work(w, e);
    if (!e.building) {
      separate(w, e);
      e.x = Math.round(e.x * 4096) / 4096;
      e.y = Math.round(e.y * 4096) / 4096;
    }
  }
  for (const u of w.units)
    if (u.type === "Ciudad" && u.hp <= 0 && !w.sides[u.owner].eliminated)
      eliminate(w, u.owner);
  w.units = w.units.filter((e) => {
    if (e.hp > 0) return true;
    if (e.building) {
      for (const i of footprint(e.type, index(e))) w.grid[i] = 0;
      w.nodes.delete(index(e));
      for (const u of w.units) if (u.inside === e.id) u.inside = 0;
      if (e.type === "Monasterio") {
        while (w.sides[e.owner].relics > 0) {
          w.relics.push(index(e));
          w.sides[e.owner].relics--;
        }
      }
    }
    const loss = w.sides[e.owner].losses;
    loss[e.type] = (loss[e.type] ?? 0) + 1;
    w.corpses.push({ unit: e, tick: w.tick });
    if (e.relic) w.relics.push(index(e));
    fx(w, e, "", e.building ? "collapse" : "dead");
    return false;
  });
  if (w.tick % 60 === 0) {
    w.corpses = w.corpses.filter(
      (e) => w.tick - e.tick < (e.unit.building ? 1200 : 600),
    );
    scenario(w);
    if (w.winner < 0) objectives(w);
  }
  if (w.tick % 12 === 0) reveal(w);
}
