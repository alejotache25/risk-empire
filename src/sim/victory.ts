import { story } from "../data/story";
import type { World } from "./ecs";
export function eliminate(w: World, p: number) {
  if (p && w.mission && ![9, 11].includes(w.mission)) return;
  w.sides[p].eliminated = true;
  for (const e of w.units) if (e.owner === p) e.hp = 0;
  if (!p) {
    w.winner = 1;
    w.reason = "Tu imperio ha caído";
  } else if (w.sides.slice(1).every((s) => s.eliminated)) {
    w.winner = 0;
    w.reason = w.mission ? story[w.mission - 1][3] : "Último imperio en pie";
  }
}
export function objectives(w: World) {
  for (const [p, s] of w.sides.entries()) {
    if (s.eliminated) continue;
    const a = w.units.filter((e) => e.owner === p && e.hp > 0);
    if (
      p &&
      w.tick > 3600 &&
      !a.some((e) => !e.building || e.queue.length) &&
      s.stock[0] < 50
    ) {
      eliminate(w, p);
      continue;
    }
    const active =
      w.objective === 1
        ? a.some((e) => e.type === "Faro eterno" && e.progress === 1)
        : w.objective === 2 && s.relics >= 2;
    s.beacon = active ? s.beacon + 1 : 0;
    if (s.beacon >= (w.objective === 1 ? 300 : 120)) {
      w.winner = p ? 1 : 0;
      w.reason =
        w.mission === 12 && !p
          ? story[11][3]
          : w.objective === 1
            ? "El faro ha resistido cinco minutos"
            : "Dos reliquias protegidas durante dos minutos";
      return;
    }
  }
}
