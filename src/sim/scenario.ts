import { type Settings } from "../data/maps";
import { lessons, story } from "../data/story";
import { spawn, order, type World } from "./ecs";
import { dist, index, point } from "./mapGen";
import { fits } from "./production";

export function initScenario(w: World, v: Settings) {
  const m = (w.mission = v.mission);
  w.ally = v.ally;
  if (!m) return;
  const start = w.starts[0],
    s = w.sides[0];
  const scout = w.units.find((e) => !e.owner && e.type === "Explorador")!;
  if (m > 0) w.units.splice(w.units.indexOf(scout), 1);
  const add = (type: string, p = 0, near = start + 171) => {
    const i = Array.from(w.grid.keys())
      .filter(
        (i) =>
          !w.grid[i] && dist(point(i), point(near)) < 11 && fits(w, type, i, 1),
      )
      .sort(
        (i, j) => dist(point(i), point(near)) - dist(point(j), point(near)),
      )[0];
    if (i === undefined) throw Error("Sin sitio para " + type);
    return spawn(w, type, p, i);
  };
  if (m > 0) add(m === 10 ? "Ilya Vey" : "Mara Vey");
  if (m === 1) {
    const town = w.units[0];
    town.progress = 0.5;
    town.hp = 425;
    w.mark = w.base;
  }
  if (m === -1) {
    w.mark = index(add("Torre", 0, start + 5 * 57));
    s.stock = [1500, 1600, 700, 500];
    return;
  }
  if (m === 3) s.stock[1] = 500;
  if (m === 6 || m === 10 || m === 8 || m === 12)
    for (let i = 0; i < 2; i++) add("Casa");
  if (m === 5) {
    add(v.ally ? "Kael" : "Doren");
    for (let i = 0; i < 5; i++) add(v.ally ? "Jinete" : "Guardia");
  }
  if (m === 6 || m === 10 || m === 8 || (m === 12 && v.ally)) {
    const enemy = m === 8 || m === 12,
      p = enemy ? 1 : 0;
    const building = add(
      m === 6 ? "Mina" : m === 8 ? "Taller" : "Faro eterno",
      p,
      enemy ? (m === 8 ? 3135 - start - 342 : 1596) : start + 342,
    );
    w.protect = building.id;
    w.mark = index(building);
    if (m === 8 || m === 12) {
      add("Ariete");
      add("Ariete");
      add("Sefra");
    }
  }
  if (m === 7) {
    for (let i = 0; i < 3; i++) add("Caballero");
    add("Aldeano", 1, 3135 - start - 342);
  }
  if (m >= 6 && m !== 9 && m !== 11) {
    for (let i = 0; i < 6; i++) add(i % 2 ? "Piquero" : "Arquero");
    s.stock = [1400, 1500, 1000, 950];
  }
  if (m === 12 && !v.ally) w.objective = 1;
}
export function objective(w: World) {
  const m = w.mission,
    s = w.sides[0],
    seconds = Math.floor(w.tick / 60);
  if (m === -1)
    return (
      w.stage + 1 + "/10 · " + (lessons[w.stage] ?? "Lecciones completadas")
    );
  if (m === 1)
    return (
      "Completa la ciudad · Casas " +
      w.units.filter((e) => !e.owner && e.type === "Casa" && e.progress === 1)
        .length +
      "/2 · Grano " +
      s.collected[0] +
      "/500"
    );
  if (m === 2)
    return (
      "Madera disponible " +
      Math.floor(s.stock[1]) +
      "/800 · Tributo automático"
    );
  if (m === 3)
    return (
      "Granjas " +
      w.units.filter((e) => !e.owner && e.type === "Granja" && e.progress === 1)
        .length +
      "/6 · Tormenta " +
      (seconds < 90
        ? "en " + (90 - seconds) + " s"
        : seconds < 180
          ? "activa"
          : "superada")
    );
  if (m === 12 && w.ally)
    return w.stage
      ? "Resiste " + Math.max(0, 180 - (seconds - w.stage)) + " s"
      : "Destruye el Faro del centro";
  if (w.objective)
    return (
      (w.objective === 1 ? "Mantén el Faro " : "Custodia dos reliquias ") +
      s.beacon +
      "/" +
      (w.objective === 1 ? 300 : 120) +
      " s"
    );
  const timer = [0, 0, 0, 0, 0, 180, 600, 240, 0, 0, 300][m];
  return m
    ? story[m - 1][2] +
        (timer ? " · " + Math.max(0, timer - seconds) + " s" : "")
    : "Destruye las ciudades rivales · " +
        w.sides.filter((s) => !s.eliminated).length +
        " imperios";
}
export function scenario(w: World) {
  const m = w.mission;
  if (!m || w.winner >= 0) return;
  const s = w.sides[0],
    sec = w.tick / 60,
    ally = w.units.filter((e) => !e.owner && e.progress === 1),
    count = (k: string) => ally.filter((u) => u.type === k).length;
  const victory = () => {
    w.winner = 0;
    w.reason =
      m < 0
        ? "Entrenamiento completado"
        : m === 12 && w.ally
          ? "Los cristales se duermen. Mara planta el último árbol. «Que crezca sin miedo a la luz»."
          : story[m - 1][3];
  };
  const lose = (why: string) => {
    w.reason = why;
    w.winner = 1;
  };
  const protectedUnit = w.units.find((e) => e.id === w.protect);
  function wave(n: number, type: string, from = 1596, target = w.base) {
    for (let j = 0; j < n; j++) {
      const i = Array.from(w.grid.keys()).find(
        (i) =>
          !w.grid[i] &&
          dist(point(i), point(from)) < 3 &&
          !w.units.some((a) => index(a) === i),
      );
      if (i === undefined) break;
      const e = spawn(w, type, 1, i);
      order(e, "ADVANCE", target);
      w.wave++;
    }
  }
  if (m === -1) {
    const wall = w.units.find((e) => e.id === w.protect);
    const done = [
      ally.some((e) => e.type === "Explorador" && dist(e, point(w.base)) > 5),
      s.collected.some(Boolean),
      count("Casa"),
      count("Aldeano") >= 4,
      count("Milicia"),
      w.wave > 0 && !w.units.some((e) => e.owner && e.type === "Milicia"),
      count("Granja"),
      w.units.some((e) => e.inside),
      s.age >= 1,
      w.protect && !wall,
    ][w.stage];
    if (done || w.tribute) {
      w.tribute = false;
      w.stage++;
      if (w.stage === 5) {
        w.mark = w.base + 342;
        wave(1, "Milicia", w.mark);
      }
      if (w.stage === 9) {
        const i = w.base + 456;
        w.grid[i] = w.terrain[i] = 0;
        w.nodes.delete(i);
        w.mark = i;
        w.protect = spawn(w, "Muralla", 1, i).id;
        spawn(w, "Ariete", 0, w.base + 228);
      }
      if (w.stage >= 10) victory();
    }
    return;
  }
  if (m === 1 && count("Ciudad") && count("Casa") >= 2 && s.collected[0] >= 500)
    victory();
  if (m === 2 && s.stock[1] >= 800) {
    s.stock[1] -= 800;
    victory();
  }
  if (m === 3) {
    w.storm = sec >= 90 && sec < 180;
    if (sec === 90)
      for (const [i, n] of w.nodes)
        if (n.kind === 0 && w.grid[i] === 3) {
          w.nodes.delete(i);
          w.grid[i] = 0;
        }
    if (sec >= 180 && count("Granja") >= 6) victory();
  }
  if (m === 4) {
    if (
      !w.wave &&
      ally.some((e) => e.type === "Mara Vey" && dist(e, point(w.mark)) < 6)
    )
      wave(4, "Milicia");
    if (
      w.wave &&
      count("Mina") &&
      !w.units.some((e) => e.owner && e.type === "Milicia")
    )
      victory();
  }
  if (m === 5 || m === 6 || m === 10) {
    if (m !== 5 && !protectedUnit)
      return lose("El edificio que debías proteger ha caído.");
    if (sec % 45 === 15)
      wave(
        Math.min(10, 3 + Math.floor(sec / 90)),
        sec % 90 === 15 ? "Guardia" : "Arquero",
        1596,
        m === 5 ? w.base : w.mark,
      );
    if (sec >= (m === 5 ? 180 : m === 6 ? 600 : 300)) victory();
  }
  if (m === 7) {
    if (sec === 1) {
      const rival = w.units.find((e) => e.owner && e.type === "Aldeano");
      if (rival) order(rival, "MOVE", w.mark);
    }
    if (ally.some((e) => e.type === "Torre" && dist(e, point(w.mark)) < 5))
      victory();
    else if (sec >= 240)
      lose(
        "Los jinetes han tomado el puente. Lleva un aldeano escoltado hasta el centro.",
      );
  }
  if (m === 8) {
    if (!count("Ariete")) lose("Has perdido los dos arietes.");
    else if (!protectedUnit) victory();
  }
  if (m === 12 && w.ally && !protectedUnit) {
    if (!w.stage) w.stage = sec;
    if ((sec - w.stage) % 30 === 0) wave(6, "Devorador");
    if (sec - w.stage >= 180) victory();
  }
}
