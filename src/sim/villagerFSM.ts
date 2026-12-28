import { reach, fx, order, type Entity, type World } from "./ecs";
import { dist, index, point } from "./mapGen";
import { move } from "./steering";
export function work(w: World, e: Entity) {
  const side = w.sides[e.owner],
    nearest = (a: Entity[]) => a.sort((a, b) => dist(a, e) - dist(b, e))[0];
  if (e.order === "BUILDING" || e.order === "REPAIRING") {
    const b = w.units.find((b) => b.id === e.target);
    if (!b || (b.hp >= b.maxHp && b.progress === 1)) return order(e, "IDLE");
    if (reach(e, b) > 1.55) {
      move(w, e, index(b));
      return;
    }
    if (b.progress < 1) {
      const n = w.units.filter(
        (u) =>
          u.target === b.id && u.order === "BUILDING" && reach(u, b) <= 1.55,
      ).length;
      const step = Math.min(
        1 - b.progress,
        1 /
          ((b.type === "Faro eterno" ? 5400 : 480) * Math.sqrt(Math.max(1, n))),
      );
      b.progress += step;
      b.hp = Math.min(b.maxHp, b.hp + step * b.maxHp);
    } else if (w.tick % 3 !== 0) return;
    else if (side.stock[1] >= 0.1) {
      b.hp = Math.min(b.maxHp, b.hp + 1);
      side.stock[1] -= 0.1;
    } else order(e, "IDLE");
    if (w.tick % 48 === 0) fx(w, b, "", "pick");
    return;
  }
  if (e.order === "RETURNING_TO_DROPOFF") {
    const b = nearest(
      w.units.filter(
        (b) =>
          b.owner === e.owner &&
          b.progress === 1 &&
          (b.type === "Ciudad" ||
            (e.kind === 0 && b.type === "Molino") ||
            (e.kind === 1 && b.type === "Aserradero") ||
            (e.kind >= 2 && b.type === "Mina")),
      ),
    );
    if (!b) return order(e, "IDLE");
    if (reach(e, b) > 1.6) {
      move(w, e, index(b));
      return;
    }
    if (side.civ === 1 && e.kind === 1) e.load = Math.round(e.load * 1.1);
    if (side.civ === 2 && e.kind === 3) e.load = Math.round(e.load * 1.15);
    if (e.owner && w.difficulty >= 2) e.load = Math.round(e.load * 1.15);
    side.collected[e.kind] += e.load;
    side.stock[e.kind] += e.load;
    fx(w, e, "", "coin");
    e.load = 0;
    return order(e, "MOVING_TO_RESOURCE", e.resource);
  }
  const node = w.nodes.get(e.resource);
  if (
    !node &&
    w.units.some((b) => b.type === "Granja" && index(b) === e.resource)
  )
    return;
  if (!node) {
    if (e.load) return order(e, "RETURNING_TO_DROPOFF");
    const next = [...w.nodes]
      .filter(([, n]) => n.kind === e.kind)
      .sort(([a], [b]) => dist(e, point(a)) - dist(e, point(b)))[0];
    return next ? order(e, "MOVING_TO_RESOURCE", next[0]) : order(e, "IDLE");
  }
  if (e.load && e.kind !== node.kind) return order(e, "RETURNING_TO_DROPOFF");
  e.kind = node.kind;
  const farm = w.units.find(
    (b) => b.type === "Granja" && index(b) === e.resource,
  );
  if ((farm ? reach(e, farm) : dist(e, point(e.resource))) > 1.55) {
    move(w, e, e.resource);
    return;
  }
  e.order = "GATHERING";
  if (
    w.tick %
      Math.round(
        (farm || node.meat ? 16 : [24, 26, 32, 36][e.kind]) *
          (side.tech.includes(
            ["Cultivo", "Hacha doble", "Minería de oro", "Cantería"][e.kind],
          )
            ? 0.7
            : 1),
      ) ===
    0
  ) {
    e.load++;
    node.amount--;
    if (e.load % 3 === 0) fx(w, e, "", e.kind === 1 ? "wood" : "pick");
    if (!node.amount) {
      if (e.kind === 1) w.stumps.set(e.resource, w.tick);
      w.nodes.delete(e.resource);
      if (w.grid[e.resource] === 3) w.grid[e.resource] = 0;
    }
    if (e.load >= (side.tech.includes("Carretilla") ? 15 : 10) || !node.amount)
      order(e, "RETURNING_TO_DROPOFF");
  }
}
