import { fx, order, type Entity, type World, visible } from "./ecs";
import { dist, index } from "./mapGen";
import { move } from "./steering";
export function damage(
  a: Entity,
  b: Entity,
  atk: string[] = [],
  def: string[] = [],
) {
  return Math.max(
    1,
    a.attack +
      (atk.includes("Forja") ? 1 : 0) +
      (atk.includes("Élite") ? 2 : 0) -
      (a.range > 3 ? b.pierceArmor : b.meleeArmor) -
      (def.includes("Malla") ? 1 : 0) +
      b.armorClasses.reduce(
        (sum, c) =>
          sum +
          (a.bonusDamage[c] ?? 0) -
          (c === "edificio" && def.includes("Muralla") ? 3 : 0),
        0,
      ),
  );
}
export function hit(w: World, e: Entity, d: number) {
  e.hp -= d;
  e.hit = w.tick;
  fx(w, e, "−" + d, "hit");
}
export function fight(w: World, e: Entity) {
  let b = w.units.find((t) => t.id === e.target && t.hp > 0);
  if (b && !e.owner && !visible(w, b)) return order(e, "ADVANCE", e.goal);
  if (!b && e.order === "ATTACK") return order(e, "IDLE");
  if (!b && e.attack && e.type !== "Aldeano") {
    let r = e.building ? e.range : e.lineOfSight;
    for (const t of w.units)
      if (
        t.owner !== e.owner &&
        t.hp > 0 &&
        (e.owner || visible(w, t)) &&
        dist(e, t) <= r
      ) {
        b = t;
        r = dist(e, t);
      }
  }
  if (!b) {
    if (e.order === "ADVANCE" && move(w, e, e.goal)) order(e, "IDLE");
    return;
  }
  if (dist(e, b) > e.range + (b.building ? 0.42 : 0)) {
    move(w, e, index(b));
    return;
  }
  if (e.attackCooldown > 0) return;
  e.attackCooldown = e.type === "Lanzapiedras" ? 65 : e.range > 3 ? 29 : 20;
  const d = damage(e, b, w.sides[e.owner].tech, w.sides[b.owner].tech);
  if (e.range > 3) {
    w.shots.push({
      x: e.x,
      y: e.y,
      end: { x: b.x, y: b.y },
      start: w.tick,
      time: Math.ceil(dist(e, b) * 2),
      target: b.id,
      damage: d,
      rock: e.type === "Lanzapiedras",
    });
    fx(w, e, "", "bow");
  } else hit(w, b, d);
}
