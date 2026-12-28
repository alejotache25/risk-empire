import { requirements } from "../data/ages";
import { civs } from "../data/civs";
import { footprint, upgrade } from "./ecs";
import { defs } from "../data/unitBuildingDefs";
import { tech, ages } from "../data/techTree";
import { order, spawn, fx, type Entity, type World } from "./ecs";
import { index, N, dist, point } from "./mapGen";
export function fits(w: World, k: string, i: number, owner: number) {
  return footprint(k, i).every(
    (j) =>
      w.grid[j] === 0 &&
      Math.abs((i % 56) - (j % 56)) < 5 &&
      (owner || w.fog[j] === 2) &&
      !w.units.some((u) => index(u) === j) &&
      !w.relics.includes(j),
  );
}
export const catalog = { ...defs, ...tech };
export function pop(w: World, p: number) {
  const a = w.units.filter((e) => e.owner === p);
  return [
    a.filter((e) => !e.building).length,
    Math.min(
      w.cap,
      5 *
        a.filter((e) => e.progress === 1 && ["Ciudad", "Casa"].includes(e.type))
          .length,
    ),
  ];
}
export function choices(w: World, e: Entity) {
  const s = w.sides[e.owner];
  return Object.keys(catalog).filter(
    (k) =>
      catalog[k].producer === e.type &&
      (e.type !== "Castillo" || (s.age === 3 && k === civs[s.civ].unit)) &&
      (k !== "Faro eterno" || w.objective === 1) &&
      (k !== "Granja" ||
        w.units.some(
          (b) => b.type === "Molino" && b.owner === e.owner && b.progress === 1,
        )) &&
      catalog[k].age <= s.age &&
      !s.tech.includes(k) &&
      (!tech[k] ||
        !w.units.some((u) => u.owner === e.owner && u.queue.includes(k))),
  );
}
export function price(w: World, p: number, k: string) {
  return catalog[k].cost.map((n) =>
    tech[k] && w.sides[p].civ === 2 ? Math.round(n * 0.85) : n,
  );
}
export function missing(w: World, e: Entity, k: string) {
  return (requirements[ages.indexOf(k)] ?? []).filter(
    (type) =>
      !w.units.some(
        (u) => u.owner === e.owner && u.type === type && u.progress === 1,
      ),
  );
}
export function cancel(w: World, e: Entity, i: number) {
  const k = e.queue[i];
  if (!k) return false;
  price(w, e.owner, k).forEach(
    (v, j) =>
      (w.sides[e.owner].stock[j] += Math.floor(
        v * (i === 0 && e.timer > 0 ? 0.8 : 1),
      )),
  );
  if (i === 0) e.timer = 0;
  e.queue.splice(i, 1);
  return true;
}
export function buy(w: World, e: Entity, k: string, i = -1) {
  const c = catalog[k],
    s = w.sides[e.owner];
  if (
    !choices(w, e).includes(k) ||
    missing(w, e, k).length > 0 ||
    e.progress < 1 ||
    price(w, e.owner, k).some((v, j) => s.stock[j] < v)
  )
    return false;
  if (defs[k]?.building) {
    if (
      !fits(w, k, i, e.owner) ||
      w.units.some((u) => index(u) === i) ||
      (!e.owner && w.fog[i] !== 2)
    )
      return false;
    const b = spawn(w, k, e.owner, i);
    b.progress = 0;
    b.hp = 1;
    order(e, "BUILDING", i, b.id);
  } else {
    if (e.queue.length >= 5) return false;
    e.queue.push(k);
  }
  price(w, e.owner, k).forEach((v, j) => (s.stock[j] -= v));
  return true;
}
export function produce(w: World, e: Entity) {
  if (
    e.type === "Granja" &&
    e.progress === 1 &&
    !w.nodes.has(index(e)) &&
    (!e.sown || w.sides[e.owner].stock[1] >= 60)
  ) {
    if (e.sown) w.sides[e.owner].stock[1] -= 60;
    e.sown = true;
    w.nodes.set(index(e), {
      kind: 0,
      amount: Math.round(
        (w.sides[e.owner].tech.includes("Arado pesado") ? 350 : 250) *
          (w.sides[e.owner].civ === 0 ? 1.15 : 1),
      ),
    });
  }
  const k = e.queue[0],
    s = w.sides[e.owner];
  if (!k || ++e.timer < catalog[k].trainTime * 60) return;
  if (tech[k]) {
    s.tech.push(k);
    for (const u of w.units) if (u.owner === e.owner) upgrade(u, k);
    if (ages.includes(k)) {
      s.age++;
      s.ageTimes.push(w.tick);
      fx(w, e, k, "age");
    }
    if (k === "Élite")
      for (const u of w.units)
        if (u.owner === e.owner && !u.building) {
          u.maxHp = Math.round(u.maxHp * 1.25);
          u.hp *= 1.25;
        }
  } else {
    const [n, max] = pop(w, e.owner);
    if (n >= max) return;
    const i = footprint(e.type, index(e))
      .flatMap((t) => [1, -1, N, -N].map((d) => t - index(e) + d))
      .map((d) => d + index(e))
      .find((i) => !w.grid[i] && dist(point(i), e) < 5 && i >= 0 && i < N * N);
    if (i === undefined) return;
    s.trained++;
    if (!e.owner) fx(w, e, "", "ready");
    const u = spawn(w, k, e.owner, i);
    if (e.rally >= 0)
      order(
        u,
        u.type === "Aldeano" && w.nodes.has(e.rally)
          ? "MOVING_TO_RESOURCE"
          : "MOVE",
        e.rally,
      );
  }
  e.queue.shift();
  e.timer = 0;
}
