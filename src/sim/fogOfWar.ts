import { type World } from "./ecs";
import { N, index } from "./mapGen";
export function reveal(w: World) {
  for (const [p, s] of w.sides.entries())
    if (p && !s.eliminated) {
      const f = s.explored;
      for (let i = 0; i < f.length; i++) if (f[i]) f[i] = 1;
      for (const e of w.units)
        if (e.owner === p && !e.inside) {
          const r = e.lineOfSight;
          for (
            let y = Math.max(0, Math.ceil(e.y - r));
            y <= Math.min(N - 1, e.y + r);
            y++
          )
            for (
              let x = Math.max(0, Math.ceil(e.x - r));
              x <= Math.min(N - 1, e.x + r);
              x++
            )
              if ((e.x - x) ** 2 + (e.y - y) ** 2 <= r * r) f[y * N + x] = 2;
        }
    }
  w.fog.forEach((f, i) => {
    if (f) w.fog[i] = 1;
  });
  for (const e of w.units)
    if (!e.owner && !e.inside) {
      const r = e.lineOfSight;
      for (
        let y = Math.max(0, Math.ceil(e.y - r));
        y <= Math.min(N - 1, e.y + r);
        y++
      )
        for (
          let x = Math.max(0, Math.ceil(e.x - r));
          x <= Math.min(N - 1, e.x + r);
          x++
        )
          if ((x - e.x) ** 2 + (y - e.y) ** 2 <= r * r) w.fog[y * N + x] = 2;
    }
  for (const i of w.memory.keys()) if (w.fog[i] === 2) w.memory.delete(i);
  for (const e of w.units)
    if (e.owner && e.building && w.fog[index(e)] === 2)
      w.memory.set(index(e), { ...e });
}
