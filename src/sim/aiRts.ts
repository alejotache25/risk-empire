import { order, type World, type Entity } from "./ecs";
import { index, point, dist } from "./mapGen";
import { fits, buy, pop } from "./production";
import { defs } from "../data/unitBuildingDefs";
import { ages } from "../data/techTree";
function eco(w: World, a: Entity[], city: Entity) {
  const p = city.owner;
  const workers = a.filter((e) => e.type === "Aldeano"),
    [n, max] = pop(w, p),
    s = w.sides[p];
  const want = [
    n + 2 >= max && max < w.cap ? "Casa" : "",
    "Cuartel",
    "Molino",
    "Granja",
    "Aserradero",
    "Mina",
    s.age ? "Galería" : "",
    s.age ? "Establo" : "",
    s.age ? "Herrería" : "",
    s.age ? "Torre" : "",
    s.age >= 2 ? "Taller" : "",
    s.age >= 2 ? "Castillo" : "",
    w.objective === 1 && s.age === 3 ? "Faro eterno" : "",
    s.age >= 2 ? "Muralla" : "",
  ].find(
    (k) =>
      k &&
      (k === "Casa"
        ? !a.some((u) => u.type === k && u.progress < 1)
        : !a.some((u) => u.type === k)),
  );
  if (
    want &&
    defs[want].cost.every((v, i) => s.stock[i] >= v) &&
    workers.length &&
    !workers.some((u) => u.order === "BUILDING")
  ) {
    const near = (i: number) => {
      const p = point(i);
      return want === "Aserradero" || want === "Mina"
        ? Math.min(
            ...[...w.nodes]
              .filter(([, n]) => n.kind === (want === "Mina" ? 2 : 1))
              .map(([j]) => dist(p, point(j))),
          )
        : want === "Torre" || want === "Muralla"
          ? dist(point(index(city) - 342), p)
          : dist(p, city);
    };
    const i =
      Array.from(w.grid.keys())
        .filter(
          (i) =>
            !w.grid[i] &&
            dist(point(i), city) < 12 &&
            dist(point(i), city) > 3.6 &&
            Math.abs(point(i).x - point(i).y) > 2 &&
            fits(w, want, i, p) &&
            !w.units.some((u) => index(u) === i),
        )
        .map((i) => ({ i, d: near(i) }))
        .sort((a, b) => a.d - b.d)[0]?.i ?? -1;
    if (i >= 0) buy(w, workers[0], want, i);
  }
  if (
    workers.length < 10 + w.difficulty * 3 &&
    (workers.length < 6 || s.age > 0) &&
    n < max &&
    !city.queue.length
  )
    buy(w, city, "Aldeano");
  workers.forEach((e, j) => {
    if (w.tick - e.hit < 60) {
      order(e, "MOVE", index(city));
      return;
    }
    if (e.order !== "IDLE") return;
    const kind = (
      s.age < 2
        ? [0, 1, 0, 2, 0, 1, 0, 2, 3, 1, 0, 2, 0]
        : [0, 2, 0, 2, 0, 1, 0, 2, 3, 1, 0, 2, 0]
    )[j % 13];
    const node = [...w.nodes]
      .filter(([i, n]) => n.kind === kind && s.explored[i])
      .sort(([i], [j]) => dist(point(i), e) - dist(point(j), e))[0];
    if (node) order(e, "MOVING_TO_RESOURCE", node[0]);
  });
}
function advance(w: World, city: Entity) {
  const age = w.sides[city.owner].age;
  if (age < 3 && !city.queue.length) buy(w, city, ages[age + 1]);
}
function military(w: World, a: Entity[]) {
  const p = a[0].owner,
    city = a.find((e) => e.type === "Ciudad")!,
    age = w.sides[p].age,
    enemy = w.units.filter(
      (e) =>
        e.owner !== p &&
        !(w.mission === 11 && p && e.owner) &&
        !e.inside &&
        w.sides[p].explored[index(e)] === 2,
    );
  const cavalry = enemy.some((e) => e.armorClasses.includes("caballería"));
  const army = a.filter((e) => !e.building && e.type !== "Aldeano");
  for (const b of a)
    if (
      b.building &&
      !b.queue.length &&
      (!army.length ||
        ((age > 0 || army.length < 4) &&
          w.sides[p].stock[0] > [520, 825, 1050, 160][age]))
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
        Establo: age === 3 ? "Paladín" : age === 2 ? "Caballero" : "Explorador",
        Taller: age === 3 ? "Lanzapiedras" : "Ariete",
      };
      if (k[b.type]) buy(w, b, k[b.type]);
    }
  const wave =
    army.filter((e) => e.order === "IDLE").length >=
      [7, 5, 5, 8][w.difficulty] || w.tick % (5400 - w.difficulty * 900) < 30;
  for (const u of army) {
    const threat = enemy.find((v) => dist(v, city) < 10);
    if (threat) {
      if (u.order !== "ATTACK") order(u, "ATTACK", index(threat), threat.id);
      continue;
    }
    if (u.type === "Explorador" && u.order === "IDLE" && w.tick < 120)
      order(u, "ADVANCE", 1596);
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
    else if (wave && u.order === "IDLE" && (age > 0 || w.tick >= 60 * 480)) {
      const targets = w.sides.flatMap((s, j) =>
        j === p || s.eliminated || (w.mission === 11 && j !== 0)
          ? []
          : [w.starts[j]],
      );
      if (targets.length)
        order(
          u,
          "ADVANCE",
          targets[(p + Math.floor(w.tick / 9000)) % targets.length],
        );
    }
  }
}
export function ai(w: World) {
  if (w.mission && ![9, 11].includes(w.mission)) return;
  for (let p = 1; p < w.sides.length; p++)
    if (!w.sides[p].eliminated) think(w, p);
}
function think(w: World, p: number) {
  const a = w.units.filter((e) => e.owner === p),
    city = a.find((e) => e.type === "Ciudad");
  if (!city) return;
  if (w.difficulty === 0 && w.tick % 60 >= 30) return;
  advance(w, city);
  for (const b of a)
    if (!b.queue.length && w.sides[p].age > 0 && w.sides[p].stock[0] > 280)
      for (const k of ["Hacha doble", "Forja", "Malla", "Carretilla"])
        if (buy(w, b, k)) break;
  eco(w, a, city);
  military(w, a);
}
