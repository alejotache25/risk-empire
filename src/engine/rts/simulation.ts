import { type World, fx, order } from "./ecs";
import { index } from "./mapGen";
import { move, separate } from "./steering";
import { produce } from "./production";
import { work } from "./villagerFSM";
import { fight, hit } from "./combat";
import { reveal } from "./fogOfWar";
export const TICK_RATE = 20,
  FIXED_DT = 1 / TICK_RATE;
export function step(w: World) {
  w.tick++;
  w.effects = w.effects.filter((f) => w.tick - f.tick < 22);
  w.shots = w.shots.filter((s) => {
    if (w.tick - s.start < s.time) return true;
    const t = w.units.find((e) => e.id === s.target);
    if (t) hit(w, t, s.damage);
    return false;
  });
  for (const e of [...w.units]) {
    if (e.hp <= 0 || e.progress < 1) continue;
    e.px = e.x;
    e.py = e.y;
    e.attackCooldown--;
    if (e.building) produce(w, e);
    if (e.order === "MOVE") {
      if (move(w, e, e.goal)) order(e, "IDLE");
    } else if (["IDLE", "ATTACK", "ADVANCE"].includes(e.order)) fight(w, e);
    else work(w, e);
    if (!e.building) separate(w, e);
  }
  w.units = w.units.filter((e) => {
    if (e.hp > 0) return true;
    if (e.building) {
      w.grid[index(e)] = 0;
      w.nodes.delete(index(e));
      if (e.type === "Ciudad") w.winner = 1 - e.owner;
    }
    fx(w, e, "", e.building ? "collapse" : "dead");
    return false;
  });
  if (w.tick % 5 === 0) reveal(w);
}
export class Clock {
  acc = 0;
  advance(delta: number, speed: number, run: () => void) {
    this.acc += Math.min(delta, 0.1) * speed;
    while (this.acc + 1e-10 >= FIXED_DT) {
      run();
      this.acc -= FIXED_DT;
    }
    return this.acc / FIXED_DT;
  }
}
