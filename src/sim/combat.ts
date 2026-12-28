import {
  projectile,
  fx,
  order,
  visible,
  reach,
  type Entity,
  type World,
} from "./ecs";
import { dist, index, point } from "./mapGen";
import { move } from "./steering";
export function damage(
  a: Entity,
  b: Entity,
  atk: string[] = [],
  def: string[] = [],
  height = 0,
) {
  const raw =
    a.attack +
    Number(atk.includes("Forja")) +
    2 * Number(atk.includes("Élite")) -
    (a.range > 3 ? b.pierceArmor : b.meleeArmor) -
    Number(def.includes("Malla")) +
    b.armorClasses.reduce(
      (sum, c) =>
        sum +
        (a.bonusDamage[c] ?? 0) -
        (c === "edificio" && def.includes("Bastiones") ? 3 : 0),
      0,
    );
  return Math.max(1, Math.round(raw * (1 + 0.25 * Math.sign(height))));
}
export function hit(w: World, e: Entity, d: number, source = 1 - e.owner) {
  if (e.hp <= 0) return;
  e.hp -= d;
  e.hit = w.tick;
  if (e.hp <= 0) w.sides[source].kills++;
  if (!e.owner && w.tick - w.alert > 240) {
    w.alert = w.tick;
    w.location = index(e);
    fx(w, e, "¡Ataque!", "alarm");
  }
  fx(w, e, "", "hit");
}
export function fight(w: World, e: Entity) {
  let b = w.units.find(
    (t) =>
      !(w.mission === 11 && e.owner && t.owner) &&
      t.id === e.target &&
      t.hp > 0 &&
      !t.inside &&
      t.owner !== e.owner,
  );
  if (b && !e.owner && !visible(w, b)) return order(e, "ADVANCE", e.goal);
  if (!b && e.order === "ATTACK") return order(e, "IDLE");
  const monk = e.type === "Monje";
  if (!b && monk && e.attackCooldown <= 0) {
    const ally = w.units.find(
      (u) =>
        u.owner === e.owner &&
        !u.inside &&
        !u.building &&
        u.hp > 0 &&
        u.hp < u.maxHp &&
        dist(e, u) < 6,
    );
    if (ally) {
      ally.hp = Math.min(ally.maxHp, ally.hp + 6);
      e.attackCooldown = 42;
      fx(w, ally, "", "coin");
      return;
    }
  }
  if (!b && e.attack && e.type !== "Aldeano" && e.stance !== 3) {
    let r =
      e.building || e.stance === 2
        ? e.range
        : e.stance === 1
          ? 4
          : e.lineOfSight;
    for (const t of w.units)
      if (
        !t.inside &&
        t.owner !== e.owner &&
        !(w.mission === 11 && e.owner && t.owner) &&
        t.hp > 0 &&
        (e.owner ? w.sides[e.owner].explored[index(t)] === 2 : visible(w, t)) &&
        (e.stance !== 1 || e.anchor < 0 || dist(point(e.anchor), t) <= 5) &&
        dist(e, t) <= r
      ) {
        b = t;
        r = dist(e, t);
      }
  }
  if (!b) {
    if (e.order === "ADVANCE" && move(w, e, e.goal)) order(e, "IDLE");
    if (e.order === "PATROL" && move(w, e, e.goal)) {
      const i = e.goal;
      e.goal = e.patrol;
      e.patrol = i;
    }
    return;
  }
  if (reach(e, b) > e.range) {
    if (e.stance !== 2 || e.order === "ATTACK") move(w, e, index(b));
    return;
  }
  if (e.attackCooldown > 0) return;
  e.face = Math.round((Math.atan2(b.y - e.y, b.x - e.x) * 4) / Math.PI);
  if (monk) {
    if (!b.building) {
      b.owner = e.owner;
      order(b, "IDLE");
      e.attackCooldown = e.cooldown;
      fx(w, b, "Conversión", "age");
    }
    return order(e, "IDLE");
  }
  const rock = [
    "Onagro",
    "Catapulta",
    "Lanzapiedras",
    "Cañón de Ámbar",
  ].includes(e.type);
  e.attackCooldown = e.cooldown;
  const d = damage(
    e,
    b,
    w.sides[e.owner].tech,
    w.sides[b.owner].tech,
    w.height[index(e)] - w.height[index(b)],
  );
  if (e.range > 3) {
    for (
      let j = 0;
      j <
      (e.type === "Castillo"
        ? 3
        : 1 +
          (e.building
            ? Math.ceil(w.units.filter((a) => a.inside === e.id).length / 3)
            : 0));
      j++
    )
      projectile(w, {
        x: e.x + j * 0.28,
        y: e.y,
        end: { x: b.x, y: b.y },
        start: w.tick,
        time: Math.ceil(dist(e, b) * (rock ? 8 : 4)) + j * 4 + 1,
        target: b.id,
        damage: d,
        rock,
        side: e.owner,
        splash: rock && e.type !== "Lanzapiedras",
      });
    fx(w, e, "", "bow");
  } else hit(w, b, d, e.owner);
}
