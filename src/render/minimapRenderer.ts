import { colors } from "../data/civs";
import { type World, visible } from "../sim/ecs";
import { point } from "../sim/mapGen";
import type { Camera } from "./Camera";
export function mini(
  canvas: HTMLCanvasElement,
  w: World,
  c: Camera,
  mode: number,
) {
  const g = canvas.getContext("2d")!;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(
    canvas.width / 112,
    canvas.height / 112,
    -canvas.width / 112,
    canvas.height / 112,
    canvas.width / 2,
    0,
  );
  w.fog.forEach((v, i) => {
    const p = point(i);
    g.fillStyle = !v
      ? "#100e0b"
      : v === 1
        ? "#504735"
        : w.terrain[i] === 1
          ? "#43818d"
          : w.nodes.has(i) && mode !== 2
            ? ["#c46843", "#334b23", "#ffcf37", "#b6ad94"][w.nodes.get(i)!.kind]
            : ["#8f914c", "#a4a85f", "#b4a761", "#c4bd7e"][w.height[i]] ||
              "#ccba89";
    g.fillRect(p.x, p.y, 1.22, 1.22);
  });
  if (w.mission) {
    const p = point(w.mark);
    g.strokeStyle = "#ffdf80";
    g.lineWidth = 0.6;
    g.strokeRect(p.x - 1, p.y - 1, 3, 3);
  }
  for (const i of w.relics)
    if (w.fog[i]) {
      const p = point(i);
      g.fillStyle = "white";
      g.fillRect(p.x, p.y, 1.7, 1.7);
    }
  for (const e of w.units)
    if (
      visible(w, e) &&
      (!mode || e.building || (mode === 1) === (e.type === "Aldeano"))
    ) {
      g.fillStyle = colors[e.owner];
      const a = e.building ? 2 : 1.2;
      g.fillRect(e.x, e.y, a, a);
    }
  if (w.tick - w.alert < 210 && w.tick % 36 < 20) {
    const p = point(w.location);
    g.strokeStyle = "red";
    g.lineWidth = 1;
    g.strokeRect(p.x - 3, p.y - 3, 6, 6);
  }
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(56, 0);
  g.lineTo(56, 56);
  g.lineTo(0, 56);
  g.closePath();
  g.strokeStyle = "#d8af62";
  g.lineWidth = 0.7;
  g.stroke();
  g.clip();
  g.setTransform(
    canvas.width / 5376,
    0,
    0,
    canvas.height / 2688,
    canvas.width / 2,
    canvas.height / 56,
  );
  g.strokeStyle = "white";
  g.lineWidth = 14;
  g.strokeRect(
    c.x - c.width / 2 / c.zoom,
    c.y - c.height / 2 / c.zoom,
    c.width / c.zoom,
    c.height / c.zoom,
  );
  g.restore();
}
