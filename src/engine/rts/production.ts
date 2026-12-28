import { defs } from "../../data/unitBuildingDefs";
import { tech, ages } from "../../data/techTree";
import { order, spawn, fx, type Entity, type World } from "./ecs";
import { index, N, dist, point } from "./mapGen";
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
      catalog[k].age <= s.age &&
      !s.tech.includes(k) &&
      (!tech[k] ||
        !w.units.some((u) => u.owner === e.owner && u.queue.includes(k))),
  );
}
export function buy(w: World, e: Entity, k: string, i = -1) {
  const c = catalog[k],
    s = w.sides[e.owner];
  if (
    !choices(w, e).includes(k) ||
    e.progress < 1 ||
    c.cost.some((v, j) => s.stock[j] < v)
  )
    return false;
  if (defs[k]?.building) {
    if (
      w.grid[i] !== 0 ||
      w.units.some((u) => index(u) === i) ||
      (!e.owner && w.fog[i] !== 2)
    )
      return false;
    const b = spawn(w, k, e.owner, i);
    b.progress = 0;
    b.hp = 1;
    order(e, "BUILDING", i, b.id);
  } else {
    if (e.queue.length >= 6) return false;
    e.queue.push(k);
  }
  c.cost.forEach((v, j) => (s.stock[j] -= v));
  return true;
}
export function produce(w: World, e: Entity) {
  if (e.type === "Granja" && e.progress === 1 && !w.nodes.has(index(e)))
    w.nodes.set(index(e), { kind: 0, amount: 500 });
  const k = e.queue[0],
    s = w.sides[e.owner];
  if (!k || ++e.timer < catalog[k].trainTime * 20) return;
  if (tech[k]) {
    s.tech.push(k);
    if (ages.includes(k)) {
      s.age++;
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
    const i = [1, -1, N, -N, N + 1, -N - 1, N - 1, 1 - N]
      .map((d) => d + index(e))
      .find((i) => !w.grid[i] && dist(point(i), e) < 2 && i >= 0 && i < N * N);
    if (i === undefined) return;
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
