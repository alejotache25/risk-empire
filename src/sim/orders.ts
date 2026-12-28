import { type World, type Entity, order, reach, fx } from "./ecs";
import { index, point, dist, type Point } from "./mapGen";
import { move } from "./steering";
export function market(w: World, p: number, r: number, buy: boolean) {
  const s = w.sides[p].stock,
    price = Math.round(w.prices[r] * (buy ? 1.25 : 0.75));
  if (r === 2 || s[buy ? 2 : r] < (buy ? price : 100)) return false;
  s[r] += buy ? 100 : -100;
  s[2] += buy ? -price : price;
  w.prices[r] = Math.max(24, Math.min(350, w.prices[r] + (buy ? 6 : -6)));
  return true;
}
export function group(
  a: Entity[],
  p: Point,
  formation: number,
  mode: "MOVE" | "ADVANCE" | "PATROL",
) {
  const pace = Math.min(...a.map((e) => e.speed)),
    n =
      formation === 0
        ? a.length
        : formation === 1
          ? Math.ceil(Math.sqrt(a.length))
          : Math.ceil(a.length / 2);
  a.forEach((e, j) => {
    const x = (j % n) - (n - 1) / 2,
      y = Math.floor(j / n) - (Math.ceil(a.length / n) - 1) / 2;
    const clamp = (v: number) => Math.min(55, Math.max(0, Math.round(v)));
    const goal =
      a.length < 4
        ? index(p)
        : index({
            x: clamp(p.x + x),
            y: clamp(p.y + y * (formation === 2 ? 7 : 1)),
          });
    order(e, mode, goal);
    e.patrol = index(e);
    if (a.length >= 4) e.pace = pace;
  });
}
export function tasks(w: World, e: Entity) {
  if (e.order === "GARRISON") {
    const b = w.units.find((u) => u.id === e.target);
    if (
      !b ||
      w.units.filter((u) => u.inside === b.id).length >=
        (b.type === "Torre" ? 5 : 15)
    )
      return order(e, "IDLE");
    if (reach(e, b) > 1.5) return move(w, e, index(b));
    e.inside = b.id;
    return order(e, "IDLE");
  }
  if (e.order === "RELIC") {
    if (!e.relic) {
      if (!w.relics.includes(e.goal)) return order(e, "IDLE");
      if (dist(e, point(e.goal)) > 1.4) return move(w, e, e.goal);
      e.relic = true;
      w.relics.splice(w.relics.indexOf(e.goal), 1);
    }
    const b = w.units.find(
      (u) => u.owner === e.owner && u.type === "Monasterio" && u.progress === 1,
    );
    if (!b) return;
    if (reach(e, b) > 1.5) return move(w, e, index(b));
    e.relic = false;
    w.sides[e.owner].relics++;
    fx(w, e, "Reliquia", "coin");
    return order(e, "IDLE");
  }
  const a = w.animals.find((a) => a.id === e.target);
  if (!a) return order(e, "IDLE");
  if (dist(e, a) > 2.8) return move(w, e, index(a));
  if (e.attackCooldown <= 0) {
    e.attackCooldown = 45;
    a.hp -= 10;
    a.target = e.id;
    if (a.hp <= 0) {
      w.animals.splice(w.animals.indexOf(a), 1);
      const i = index(a);
      w.nodes.set(i, {
        kind: 0,
        meat: true,
        amount: a.type === "Jabalí" ? 300 : 120,
      });
      order(e, "MOVING_TO_RESOURCE", i);
    }
  }
}
export function nature(w: World) {
  for (const a of w.animals) {
    const hunter = w.units.find((e) => e.id === a.target);
    const b =
      hunter ?? w.units.find((e) => !e.building && !e.inside && dist(a, e) < 4);
    if (a.type === "Oveja" && b) a.owner = b.owner;
    const chase = a.type === "Jabalí" && hunter;
    if (chase && dist(a, chase) < 1.2 && w.tick % 60 === 0) {
      chase.hp -= 5;
      chase.hit = w.tick;
      fx(w, chase, "", "hit");
    }
    const angle =
      b && (chase || a.type === "Ciervo")
        ? Math.atan2(b.y - a.y, b.x - a.x) + (chase ? 0 : Math.PI)
        : w.tick / 320 + a.owner;
    const speed = chase ? 0.16 : b && a.type === "Ciervo" ? 0.075 : 0.009;
    const p = {
      x: a.x + Math.cos(angle) * speed,
      y: a.y + Math.sin(angle) * speed,
    };
    if (p.x >= 0 && p.x < 55 && p.y >= 0 && p.y < 55 && !w.grid[index(p)])
      Object.assign(a, p);
  }
  for (const [i, t] of w.stumps) if (w.tick - t > 1500) w.stumps.delete(i);
  if (w.tick % 60 === 0)
    for (const s of w.sides) {
      s.stock[2] += s.relics;
      s.collected[2] += s.relics;
    }
  if (w.tick % 600 === 0)
    w.history.push(
      w.sides.map(
        (_, p) => w.units.filter((u) => u.owner === p && !u.building).length,
      ),
    );
}
