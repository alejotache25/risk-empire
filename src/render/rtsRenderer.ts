import { point, index, N, type Point } from "../engine/rts/mapGen";
import { visible, type World, type Entity } from "../engine/rts/ecs";
import type { Camera } from "./minimapRenderer";
export type View = Camera & {
  selection: number[];
  box?: number[];
  pulse?: Point & { time: number; color: string };
};
export const ground = [
  "#8caa62",
  "#638957",
  "#958d77",
  "#cfab70",
  "#b7cbca",
  "#8db782",
];
export function render(
  canvas: HTMLCanvasElement,
  w: World,
  c: View,
  t: number,
) {
  const g = canvas.getContext("2d")!,
    d = devicePixelRatio;
  if (
    canvas.width !== Math.round(c.width * d) ||
    canvas.height !== Math.round(c.height * d)
  ) {
    canvas.width = Math.round(c.width * d);
    canvas.height = Math.round(c.height * d);
  }
  g.setTransform(d, 0, 0, d, 0, 0);
  const rect = (x: number, y: number, a: number, b: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, y, a, b);
  };
  const oval = (x: number, y: number, a: number, b: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, 7);
    g.fill();
  };
  const tri = (x: number, y: number, a: number, b: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - a, y);
    g.lineTo(x, y - b);
    g.lineTo(x + a, y);
    g.fill();
  };
  const text = (x: number, y: number, s: string, color = "white") => {
    g.textAlign = "center";
    g.font = "bold 11px system-ui";
    g.fillStyle = color;
    g.fillText(s, x, y);
  };
  rect(0, 0, c.width, c.height, "#101821");
  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.scale(c.z / 48, c.z / 48);
  g.translate(-c.x * 48, -c.y * 48);
  const layers: { y: number; draw: () => void }[] = [];
  const on = (p: Point) =>
    Math.abs(p.x - c.x) < c.width / 2 / c.z + 2 &&
    Math.abs(p.y - c.y) < c.height / 2 / c.z + 2;
  for (let i = 0; i < N * N; i++) {
    const p = point(i),
      f = w.fog[i];
    if (!f || !on(p)) continue;
    const x = p.x * 48,
      y = p.y * 48,
      a = w.terrain[i];
    rect(x - 24, y - 24, 49, 49, a === 1 ? "#377b91" : ground[w.biome]);
    rect(
      x - 24,
      y - 24,
      49,
      49,
      "rgba(55,38,12," + ((i * 37) % 13) * 0.008 + ")",
    );
    for (let j = 1; j <= 5; j++)
      rect(
        x - 20 + ((i * j * 31) % 39),
        y - 20 + ((i * j * 17) % 39),
        a === 1 ? 10 : 3,
        1.5,
        "#ffffff36",
      );
    const k = w.nodes.get(i)?.kind;
    if (a === 2 || (k !== undefined && w.grid[i] !== 4))
      layers.push({
        y,
        draw() {
          g.globalAlpha = f === 1 ? 0.4 : 1;
          oval(x, y + 9, 19, 7, "#15251966");
          if (k === 1) {
            rect(x - 3, y - 13, 6, 25, "#674c2d");
            for (let j = 0; j < 3; j++)
              tri(
                x,
                y + 5 - j * 10,
                20 - j * 3,
                30,
                ["#163e35", "#23614a", "#388057"][j],
              );
          } else if (k === 0) {
            oval(x, y, 17, 13, "#355b31");
            for (let j = 0; j < 7; j++)
              oval(
                x - 11 + ((j * 7) % 23),
                y - 9 + ((j * 9) % 17),
                3,
                3,
                "#ff6762",
              );
          } else
            for (let j = 0; j < 3; j++) {
              const h = a ? 34 : 18;
              tri(
                x - 10 + j * 9,
                y + 10,
                13,
                h + j * 3,
                k === 2 ? "#be8329" : "#646671",
              );
              tri(
                x - 13 + j * 9,
                y + 6,
                7,
                h - 6 + j * 3,
                k === 2 ? "#ffe493" : "#bfc4bd",
              );
            }
          g.globalAlpha = 1;
        },
      });
    if (f === 1) rect(x - 24, y - 24, 49, 49, "#0a101aa0");
  }
  function sprite(e: Entity, ghost = false) {
    if (!on(e) || (!ghost && !visible(w, e))) return;
    const x = 48 * (e.px + (e.x - e.px) * t),
      y = 48 * (e.py + (e.y - e.py) * t),
      selected = c.selection.includes(e.id);
    layers.push({
      y,
      draw() {
        g.save();
        g.translate(x, y);
        const color =
            w.tick - e.hit < 3 ? "white" : e.owner ? "#dc4938" : "#2088ec",
          edge = "#222936";
        if (ghost) g.globalAlpha = 0.5;
        oval(0, 8, e.building ? 27 : 14, e.building ? 11 : 6, "#13201966");
        if (selected) {
          g.strokeStyle = "#91ffdc";
          g.lineWidth = 2;
          g.beginPath();
          g.ellipse(0, 6, e.building ? 30 : 16, e.building ? 14 : 9, 0, 0, 7);
          g.stroke();
        }
        if (e.building) {
          const r = e.type === "Ciudad" || e.type === "Fuerte" ? 27 : 19;
          if (e.progress < 1) g.globalAlpha = 0.65;
          if (e.type === "Granja") {
            rect(-22, -15, 44, 30, "#936338");
            for (let j = 0; j < 6; j++)
              rect(-20 + j * 7, -13, 4, 26, "#e5bd4c");
            text(0, 3, "Granja", edge);
          } else {
            if (e.type === "Ciudad" || e.type === "Fuerte") {
              for (const x of [-28, 14]) {
                rect(x, -41, 15, 47, "#9c9075");
                rect(x, -41, 6, 47, "#dccfb4");
                tri(x + 7, -40, 12, 19, color);
                rect(x + 5, -33, 4, 9, edge);
                rect(x - 1, -14, 17, 4, edge);
              }
            }
            rect(-r, -26, 2 * r, 34, "#eed5a2");
            rect(0, -26, r, 34, "#b38961");
            rect(-5, -9, 10, 17, "#48342a");
            rect(-r, -21, 2 * r, 4, "#684635");
            tri(0, -23, r + 6, 24, edge);
            tri(0, -25, r + 4, 20, color);
            rect(-1, -61, 2, 18, edge);
            rect(1, -61, 15, 9, color);
            rect(-r, -21, 2 * r, 13, "#392e25");
            text(0, -11, e.type, "#fff3dc");
          }
          if (selected && e.rally >= 0) {
            const p = point(e.rally);
            rect(p.x * 48 - x, p.y * 48 - y - 28, 2, 28, edge);
            tri(p.x * 48 - x + 8, p.y * 48 - y - 19, 8, 11, "#ffe997");
          }
        } else {
          const leg = Math.sin(w.tick * 0.7) * (e.vx || e.vy ? 3 : 0);
          rect(-6, 0, 4, 8 + leg, edge);
          rect(2, 0, 4, 8 - leg, edge);
          if (e.armorClasses[0] === "caballería") oval(0, 1, 17, 8, "#73472b");
          rect(-8, -14, 16, 17, edge);
          rect(-7, -13, 14, 14, color);
          oval(0, -18, 7, 7, "#ffcb93");
          tri(0, -20, 9, 8, e.type === "Aldeano" ? "#f8cc60" : "#354253");
          g.save();
          g.translate(9, -5);
          g.rotate(
            e.order === "GATHERING" || e.order === "BUILDING"
              ? Math.sin(w.tick * 0.5)
              : 0.3,
          );
          rect(0, -21, 3, 23, "#442e24");
          tri(1, -18, 4, 8, e.range > 3 ? "#efb242" : "#edf8ff");
          g.restore();
          if (e.type === "Aldeano") {
            rect(7, -20, 9, 6, "#778288");
            rect(-5, -12, 10, 11, "#936039");
          } else if (e.armorClasses.includes("arquero")) {
            g.strokeStyle = "#703a1e";
            g.lineWidth = 3;
            g.beginPath();
            g.arc(6, -12, 11, -1.3, 1.3);
            g.stroke();
          } else if (e.armorClasses.includes("asedio")) {
            rect(-14, -12, 28, 17, "#7d4e30");
            for (const j of [-10, 10]) oval(j, 4, 6, 6, edge);
            rect(-19, -12, 36, 6, color);
          } else {
            oval(-6, -4, 7, 9, edge);
            oval(-6, -4, 5, 7, color);
            rect(-7, -9, 2, 10, "#ffd991");
          }
          if (e.load) rect(-10, 13, e.load * 1.6, 2, "#ffe376");
        }
        if (selected || e.hp < e.maxHp) {
          const h = e.building ? -69 : -34;
          rect(-15, h, 30, 4, edge);
          rect(-15, h, (30 * e.hp) / e.maxHp, 3, "#84f5a4");
        }
        g.restore();
      },
    });
  }
  w.units.forEach((e) => sprite(e));
  w.memory.forEach((e, i) => {
    if (w.fog[i] === 1) sprite(e, true);
  });
  for (const f of w.effects)
    if (f.sound === "dead" && w.fog[index(f)] === 2)
      layers.push({
        y: f.y * 48,
        draw: () => oval(f.x * 48, f.y * 48, 13, 5, "#763b2c"),
      });
  layers.sort((a, b) => a.y - b.y).forEach((l) => l.draw());
  for (const s of w.shots) {
    const u = (w.tick + t - s.start) / s.time,
      x = s.x + (s.end.x - s.x) * u,
      y = s.y + (s.end.y - s.y) * u;
    if (w.fog[index({ x, y })] === 2)
      oval(
        x * 48,
        y * 48 - 16 - 180 * u * (1 - u),
        s.rock ? 7 : 4,
        s.rock ? 7 : 2,
        "#29232a",
      );
  }
  for (const f of w.effects)
    if (w.fog[index(f)] === 2) {
      const u = w.tick - f.tick;
      g.globalAlpha = 1 - u / 22;
      text(f.x * 48, f.y * 48 - 32 - u, f.label);
      for (let j = 0; j < 4; j++)
        rect(
          f.x * 48 + Math.cos(j * 2) * u,
          f.y * 48 - u * (j % 2),
          3,
          3,
          "#ffe6a5",
        );
      g.globalAlpha = 1;
    }
  if (c.pulse) {
    const u = (performance.now() - c.pulse.time) / 500;
    if (u < 1) {
      g.strokeStyle = c.pulse.color;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(c.pulse.x * 48, c.pulse.y * 48, 6 + u * 18, 0, 7);
      g.stroke();
    }
  }
  g.restore();
  if (c.box) {
    const [x, y, a, b] = c.box;
    rect(x, y, a, b, "#62ffad33");
    g.strokeStyle = "#81ffc4";
    g.strokeRect(x, y, a, b);
  }
}
