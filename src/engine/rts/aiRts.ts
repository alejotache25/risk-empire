import { order, type World, type Entity, fx } from "./ecs";
import { index, point, dist } from "./mapGen";
import { buy, pop } from "./production";
import { ages } from "../../data/techTree";
function eco(w: World, a: Entity[], city: Entity) {
  const workers = a.filter((e) => e.type === "Aldeano"),
    [n, max] = pop(w, 1),
    s = w.sides[1];
  const want = [
    n + 2 >= max && max < w.cap ? "Casa" : "",
    "Cuartel",
    "Granja",
    s.age ? "Galería" : "",
    s.age ? "Establo" : "",
    s.age >= 2 ? "Fuerte" : "",
  ].find(
    (k) =>
      k &&
      (k === "Casa"
        ? !a.some((u) => u.type === k && u.progress < 1)
        : !a.some((u) => u.type === k)),
  );
  if (want && workers.length && !workers.some((u) => u.order === "BUILDING")) {
    const i =
      Array.from(w.grid.keys())
        .filter(
          (i) =>
            !w.grid[i] &&
            dist(point(i), city) < 5 &&
            dist(point(i), city) > 2 &&
            !w.units.some((u) => index(u) === i),
        )
        .sort((a, b) => dist(point(a), city) - dist(point(b), city))[0] ?? -1;
    if (i >= 0) buy(w, workers[0], want, i);
  }
  if (
    workers.length < 13 &&
    (workers.length < 6 || s.age > 0) &&
    n < max &&
    !city.queue.length
  )
    buy(w, city, "Aldeano");
  workers.forEach((e, j) => {
    if (w.tick - e.hit < 20) {
      order(e, "MOVE", index(city));
      return;
    }
    if (e.order !== "IDLE") return;
    const kind = [0, 1, 0, 2, 0, 1, 0, 2, 3, 1, 0, 2, 0][j % 13];
    const node = [...w.nodes]
      .filter(([, n]) => n.kind === kind)
      .sort(([i], [j]) => dist(point(i), e) - dist(point(j), e))[0];
    if (node) order(e, "MOVING_TO_RESOURCE", node[0]);
  });
}
function advance(w: World, city: Entity) {
  const age = w.sides[1].age;
  if (age < 3 && !city.queue.length) buy(w, city, ages[age + 1]);
}
function military(w: World, a: Entity[]) {
  const age = w.sides[1].age,
    enemy = w.units.filter((e) => !e.owner);
  const cavalry = enemy.some((e) => e.armorClasses.includes("caballería"));
  const army = a.filter((e) => !e.building && e.type !== "Aldeano");
  for (const b of a)
    if (
      b.building &&
      !b.queue.length &&
      (!army.length || w.sides[1].stock[0] > [520, 825, 1050, 160][age])
    ) {
      const k: Record<string, string> = {
        Cuartel: !age
          ? "Milicia"
          : cavalry
            ? "Piquero"
            : age >= 2
              ? "Espadachín"
              : "Guardia",
        Galería: age >= 2 ? "Ballestero" : "Arquero",
        Establo:
          ages[age] === "Imperial"
            ? "Paladín"
            : age === 2
              ? "Caballero"
              : "Explorador",
        Fuerte: age === 3 ? "Lanzapiedras" : "Ariete",
      };
      if (k[b.type]) buy(w, b, k[b.type]);
    }
  const wave =
    army.filter((e) => e.order === "IDLE").length >= 5 || w.tick % 1200 === 0;
  for (const u of army) {
    const t =
      u.range > 3 &&
      enemy.find((e) => !e.building && e.range < 3 && dist(e, u) < 2);
    if (t)
      order(
        u,
        "MOVE",
        index({
          x: Math.min(55, Math.max(0, u.x + 2 * (u.x - t.x))),
          y: Math.min(55, Math.max(0, u.y + 2 * (u.y - t.y))),
        }),
      );
    else if (wave && u.order === "IDLE") order(u, "ADVANCE", 456);
  }
}
export function ai(w: World) {
  const a = w.units.filter((e) => e.owner),
    city = a.find((e) => e.type === "Ciudad");
  if (!city) return;
  advance(w, city);
  eco(w, a, city);
  military(w, a);
  const hit = w.units.find((e) => !e.owner && w.tick - e.hit < 10);
  if (hit && w.tick % 60 === 0) fx(w, hit, "¡Ataque!", "alarm");
}
