import { index, point, N } from "../engine/rts/mapGen";
import { visible, type World } from "../engine/rts/ecs";
export type Camera = {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
};
export function mini(canvas: HTMLCanvasElement, w: World, c: Camera) {
  const g = canvas.getContext("2d")!;
  g.setTransform(canvas.width / N, 0, 0, canvas.height / N, 0, 0);
  w.fog.forEach((f, i) => {
    const p = point(i);
    g.fillStyle = !f
      ? "#101821"
      : w.terrain[i] === 1
        ? "#295672"
        : w.nodes.has(i)
          ? "#e3bd63"
          : f === 1
            ? "#374038"
            : "#748661";
    g.fillRect(p.x, p.y, 1.1, 1.1);
  });
  for (const e of [...w.units, ...w.memory.values()])
    if (
      visible(w, e) ||
      (w.fog[index(e)] === 1 && w.memory.get(index(e)) === e)
    ) {
      g.fillStyle = e.owner ? "#ff6856" : "#60eeff";
      g.fillRect(e.x, e.y, e.building ? 2 : 1, e.building ? 2 : 1);
      if (!e.owner && w.tick - e.hit < 30 && w.tick % 10 < 6) {
        g.strokeStyle = "#ffbe65";
        g.lineWidth = 0.6;
        g.strokeRect(e.x - 2, e.y - 2, 4, 4);
      }
    }
  g.strokeStyle = "white";
  g.lineWidth = 0.4;
  const a = c.width / c.z,
    b = c.height / c.z;
  g.strokeRect(c.x - a / 2 + 0.5, c.y - b / 2 + 0.5, a, b);
}
