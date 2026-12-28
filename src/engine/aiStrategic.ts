import { lands } from "../data/mapData";
import {
  type Game,
  combo,
  trade,
  dice,
  place,
  end,
  owned,
  fortify,
  connected,
} from "./risk";
export function strategic(g: Game) {
  const p = g.turn,
    style = g.players[p],
    z = g.zones;
  const enemy = (i: number) => lands[i].links.filter((j) => z[j].owner !== p);
  const priority = (i: number) => {
    const l = lands[i];
    return (
      l.links.length * 0.2 +
      10 / lands.filter((a) => a.region === l.region).length +
      (owned(g, z[i].owner).length === 1 ? 12 : 0)
    );
  };
  const fronts = () =>
    lands
      .map((l) => l.id)
      .filter((i) => z[i].owner === p && enemy(i).length)
      .sort(
        (a, b) => priority(b) + enemy(b).length - priority(a) - enemy(a).length,
      );
  if (g.phase === "Despliegue") {
    place(g, fronts()[0]);
    return;
  }
  for (let action = 0; action < 45 && g.winner < 0; action++) {
    if (g.phase === "Refuerzo") {
      while (combo(g).length) trade(g);
      place(g, fronts()[0], g.reserve);
      continue;
    }
    const best = fronts()
      .flatMap((i) =>
        enemy(i).map((j) => ({
          i,
          j,
          score: z[i].count - z[j].count + priority(j),
        })),
      )
      .filter(
        ({ i, j }) =>
          z[i].count > z[j].count + [0, 1, 0, 0, 2][style] && z[i].count > 1,
      )
      .sort((a, b) => b.score - a.score)[0];
    if (!best || action > [0, 1, 5, 14, 3][style]) break;
    dice(g, best.i, best.j, z[best.i].count - 1, true);
  }
  if (g.winner >= 0 || g.phase === "Refuerzo") return;
  g.phase = "Fortificar";
  for (const a of lands)
    if (z[a.id].owner === p && !enemy(a.id).length && z[a.id].count > 1) {
      const b = fronts().find((i) => connected(g, a.id, i));
      if (b !== undefined) {
        fortify(g, a.id, b, z[a.id].count - 1);
        return;
      }
    }
  end(g);
}
