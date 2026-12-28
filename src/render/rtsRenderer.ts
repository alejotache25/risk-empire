import { sizes } from "../data/buildings";
import { colors } from "../data/civs";
import { point, index, type Point } from "../sim/mapGen";
import { visible, type World, type Entity } from "../sim/ecs";
import { Camera, project } from "./Camera";
import { AssetManager, pens } from "./AssetManager";
import { Terrain } from "./ground";
export const art = new AssetManager();
export class View extends Camera {
  selection: number[] = [];
  box?: number[];
  pulse?: Point & { time: number; color: string };
  preview?: Point & { size: number; ok: boolean };
  debug = false;
  fps = 0;
  weather = true;
  ground: Terrain;
  constructor(w: World) {
    super(w);
    this.ground = new Terrain(w);
  }
}
export function render(
  canvas: HTMLCanvasElement,
  w: World,
  c: View,
  t: number,
) {
  const g = canvas.getContext("2d")!,
    d = devicePixelRatio,
    { line, rect, poly, oval } = pens(g);
  if (
    canvas.width !== Math.round(c.width * d) ||
    canvas.height !== Math.round(c.height * d)
  ) {
    canvas.width = Math.round(c.width * d);
    canvas.height = Math.round(c.height * d);
  }
  g.setTransform(d, 0, 0, d, 0, 0);
  rect("#030404", 0, 0, c.width, c.height);
  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.scale(c.zoom, c.zoom);
  g.imageSmoothingEnabled = false;
  g.translate(-c.x, -c.y);
  const text = (s: string, x: number, y: number) => {
    g.font = "bold 14px Georgia";
    g.textAlign = "center";
    g.strokeStyle = "#211714";
    g.lineWidth = 3;
    g.strokeText(s, x, y);
    g.fillStyle = "#ffe9a4";
    g.fillText(s, x, y);
  };
  const on = (p: Point) =>
    Math.abs(p.x - c.x) < c.width / 2 / c.zoom + 200 &&
    Math.abs(p.y - c.y) < c.height / 2 / c.zoom + 250;
  c.ground.draw(g, c);
  const layers: { z: number; draw: () => void }[] = [],
    time = w.tick / 60;
  function add(p: Point, k: string, e?: Entity, ghost = false) {
    const s = project(w, p);
    if (!on(s) || !w.fog[index(p)]) return;
    const n = sizes[k] ?? 0,
      r = n ? n * 39 : e ? 14 : k === "Pino" || k === "Roble" ? 25 : 16,
      x = s.x,
      y = s.y;
    const moving = e && Math.abs(e.vx) + Math.abs(e.vy) > 0.1;
    const action =
      e?.attackCooldown && e.attackCooldown > 32
        ? "attack"
        : moving
          ? "walk"
          : e && ["GATHERING", "BUILDING", "REPAIRING"].includes(e.order)
            ? "gather"
            : "idle";
    const f = n
      ? 0
      : e
        ? Math.floor(time * (moving ? 12 : 8)) %
          (action === "walk" ? 8 : action === "idle" ? 4 : 6)
        : k === "Pino" || k === "Roble"
          ? index(p) % 7
          : ["Oveja", "Ciervo", "Jabalí"].includes(k)
            ? Math.floor(time * 3) % 4
            : 0;
    const color = e ? colors[e.owner] : "";
    const selected = e && c.selection.includes(e.id);
    const img = art.sprite(
      k,
      color,
      e ? w.sides[e.owner].age : 0,
      f,
      e?.face,
      action,
    );

    oval("#22180850", x, y, r, r * 0.44);
    if (selected) {
      g.beginPath();
      g.ellipse(x, y, r + 4, r * 0.49 + 3, 0, 0, 7);
      g.strokeStyle = "#fff1a7";
      g.lineWidth = 2;
      g.stroke();
    }
    layers.push({
      z: p.x + p.y + (n ? Math.floor(n / 2) : 0),
      draw() {
        g.save();
        g.translate(x, y);
        if (ghost) g.globalAlpha = 0.65;
        if (e && e.progress < 1) {
          for (let i = -r * 0.6; i <= r * 0.6; i += 16)
            line("#49301a", 3, i, 5, i, -55);
          for (let j = 0; j < 3; j++)
            line("#c09556", 4, -r * 0.6, -j * 21, r * 0.6, -j * 21);
          g.globalAlpha =
            e.progress < 0.25 ? 0.05 : e.progress < 0.66 ? 0.42 : 0.8;
        }
        if (e && w.tick - e.hit < 6) g.filter = "brightness(220%)";
        if (
          k === "Puerta" &&
          w.units.some(
            (u) =>
              u.owner === e?.owner &&
              !u.building &&
              Math.hypot(p.x - u.x, p.y - u.y) < 1.5,
          )
        )
          g.globalAlpha = 0.32;
        g.drawImage(
          img,
          -img.width / 3,
          (-img.height * 0.74) / 1.5,
          img.width / 1.5,
          img.height / 1.5,
        );
        g.filter = "none";
        if (k === "Oro" || k === "Reliquia") {
          const glow = Math.max(0, Math.sin(time * 3 + index(p)));
          line("#fffce4", 1, -glow * 5, -19, glow * 5, -19);
          line("#fffce4", 1, 0, -19 - glow * 6, 0, -19 + glow * 6);
        }
        if (e) {
          if (e.load || e.relic)
            oval(
              e.relic
                ? "#ffec69"
                : ["#a84424", "#6b4323", "#ecc34e", "#88857a"][e.kind],
              -8,
              -26,
              6,
              7,
            );
          if (n && e.progress === 1 && k !== "Granja" && !ghost) {
            if (["Ciudad", "Castillo", "Torre", "Cuartel"].includes(k)) {
              const y =
                k === "Ciudad" || k === "Castillo"
                  ? -181
                  : k === "Torre"
                    ? -106
                    : -74;
              line("#473325", 2, 0, y + 24, 0, y - 25);
              const a = 4 * Math.sin(time * 3);
              poly(
                color,
                0,
                y - 25,
                17,
                y - 24 + a,
                34,
                y - 25 - a,
                27,
                y - 16 - a,
                34,
                y - 8 - a,
                17,
                y - 9 + a,
                0,
                y - 8,
              );
              rect("#ffeaa7", 6, y - 22, 3, 12);
            }
            if (["Casa", "Ciudad", "Herrería"].includes(k))
              for (let j = 0; j < 8; j++) {
                const u = (time * 0.36 + j / 8) % 1;
                oval(
                  "rgba(228,224,202," + 0.23 * (1 - u) + ")",
                  15 + u * u * 43,
                  -(n === 4 ? 104 : 62) - u * 76,
                  3 + u * 10,
                  5 + u * 9,
                );
              }
            if (e.hp < e.maxHp * 0.66) {
              line("#291a0b", 3, -18, -32, -8, -21, -15, -14, -5, -2);
              if (e.hp < e.maxHp * 0.33)
                for (let j = 0; j < 14; j++) {
                  const v = (time * 1.7 + j * 0.31) % 1;
                  oval(
                    j % 2 ? "#ffb22acc" : "#b6360ad9",
                    Math.sin(j * 19) * 19,
                    -v * 42 - 8,
                    6 * (1 - v),
                    14 * (1 - v),
                  );
                }
            }
          }
          if (moving || action === "gather")
            for (let j = 0; j < 4; j++) {
              const a = (time * 2 + j / 4) % 1;
              oval(
                "rgba(255,220,144," + 0.66 * (1 - a) + ")",
                Math.cos(j * 7) * a * 14,
                -a * (moving ? 8 : 30),
                2 + a,
                2 + a,
              );
            }
          if (!ghost && (selected || e.hp < e.maxHp)) {
            const h = n ? -(n === 4 ? 218 : 106) : -58;
            rect("#342316", -21, h, 42, 5);
            rect(
              e.owner ? "#fa7662" : "#96dd6b",
              -20,
              h + 1,
              (40 * e.hp) / e.maxHp,
              3,
            );
          }
          if (c.debug) {
            g.strokeStyle = "#ffe042";
            g.lineWidth = 1;
            g.strokeRect(-r, -r * 0.5, r * 2, r);
            text(e.order, 0, -48);
          }
          if (selected && e.rally >= 0) {
            const b = project(w, point(e.rally));
            line("#301509", 2, b.x - x, b.y - y, b.x - x, b.y - y - 40);
            poly(
              "#ffc747",
              b.x - x,
              b.y - y - 40,
              b.x - x + 23,
              b.y - y - 34,
              b.x - x,
              b.y - y - 26,
            );
          }
        }
        g.restore();
      },
    });
  }
  for (const [i, n] of w.nodes)
    if (w.grid[i] !== 4)
      add(
        point(i),
        n.fish
          ? "Peces"
          : n.kind === 1
            ? i % 4
              ? "Pino"
              : "Roble"
            : ["Bayas", "", "Oro", "Piedra"][n.kind],
      );
  for (const i of w.stumps.keys()) add(point(i), "Tocón");
  for (const i of w.relics) add(point(i), "Reliquia");
  for (const a of w.animals) if (w.fog[index(a)] === 2) add(a, a.type);
  for (const e of w.units)
    if (visible(w, e))
      add(
        { x: e.px + (e.x - e.px) * t, y: e.py + (e.y - e.py) * t },
        e.type,
        e,
      );
  for (const [i, e] of w.memory) if (w.fog[i] === 1) add(e, e.type, e, true);
  for (const { unit: e, tick } of w.corpses) {
    const p = project(w, e);
    if (!on(p) || w.fog[index(e)] !== 2) continue;
    g.save();
    g.globalAlpha = Math.max(
      0,
      1 - (w.tick - tick) / (e.building ? 1200 : 600),
    );
    g.translate(p.x, p.y);
    if (e.building) {
      oval("#352214ba", 0, 0, 43, 21);
      for (let j = 0; j < 18; j++)
        rect(
          j % 2 ? "#6b5946" : "#362416",
          Math.cos(j * 3) * 38,
          Math.sin(j * 5) * 17,
          9,
          6,
        );
    } else {
      const img = art.sprite(e.type, colors[e.owner], 0, 0, e.face, "idle");
      g.rotate((Math.min(5, Math.floor((w.tick - tick) / 7)) * Math.PI) / 10);
      g.drawImage(
        img,
        -img.width / 3,
        (-img.height * 0.74) / 1.5,
        img.width / 1.5,
        img.height / 1.5,
      );
    }
    g.restore();
  }
  layers.sort((a, b) => a.z - b.z).forEach((l) => l.draw());
  for (const shot of w.shots) {
    const a = project(w, shot),
      b = project(w, shot.end),
      u = (w.tick + t - shot.start) / shot.time,
      x = a.x + (b.x - a.x) * u,
      y = a.y + (b.y - a.y) * u - 29 - 260 * u * (1 - u);
    if (shot.rock) oval("#302819", x, y, 7, 7);
    else
      line(
        "#352619",
        2,
        x,
        y,
        x + (a.x - b.x) * 0.05,
        y + (a.y - b.y + 260 * (1 - 2 * u)) * 0.05,
      );
  }
  for (const f of w.effects)
    if (w.fog[index(f)] === 2) {
      const p = project(w, f),
        a = (w.tick - f.tick) / 60;
      g.globalAlpha = 1 - a;
      if (f.label && !/^[+−]/.test(f.label))
        text(f.label, p.x, p.y - 48 - 42 * a);

      if (["hit", "collapse", "pick", "wood"].includes(f.sound))
        for (let j = 0; j < 9; j++)
          rect(
            j % 2 ? "#ffdfa2" : "#bb7730",
            p.x + Math.cos(j * 5) * a * 46,
            p.y + 60 * a * a - j * 10 * a - 18,
            3,
            3,
          );
      g.globalAlpha = 1;
    }
  if (!c.debug) c.ground.shade(g);
  else {
    w.grid.forEach((v, i) => {
      const p = project(w, point(i));
      if (on(p))
        poly(
          v ? "#f6393744" : "#7cff9011",
          p.x - 48,
          p.y,
          p.x,
          p.y - 24,
          p.x + 48,
          p.y,
          p.x,
          p.y + 24,
        );
    });
    for (const e of w.units) {
      let p = project(w, e);
      for (const i of e.route) {
        const q = project(w, point(i));
        line("#6fefff", 2, p.x, p.y, q.x, q.y);
        p = q;
      }
    }
  }
  if (c.preview) {
    const p = project(w, c.preview),
      a = c.preview.size * 48;
    poly(
      c.preview.ok ? "#74ff8177" : "#ff482e99",
      p.x - a,
      p.y,
      p.x,
      p.y - a / 2,
      p.x + a,
      p.y,
      p.x,
      p.y + a / 2,
    );
  }
  if (c.pulse) {
    const u = (performance.now() - c.pulse.time) / 460;
    if (u < 1) {
      const p = project(w, c.pulse);
      g.strokeStyle = c.pulse.color;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(p.x, p.y, 31 - u * 26, 16 - u * 13, 0, 0, 7);
      g.stroke();
    }
  }
  g.restore();
  if (w.storm) {
    rect("#81746a48", 0, 0, c.width, c.height);
    for (let j = 0; j < 250; j++)
      rect(
        "#ddd4cba8",
        (j * 67 + w.tick * 3) % c.width,
        (j * 117 + w.tick) % c.height,
        6,
        2,
      );
  }
  if (c.weather) {
    for (let j = 0; j < 55; j++)
      oval(
        "#ffe79d68",
        (j * 173 + time * 11) % c.width,
        (j * 97 + Math.sin(j + time) * 8 + time * 4) % c.height,
        1,
        1,
      );
    for (let j = 0; j < 5; j++) {
      const x = (time * 54 + j * 31) % (c.width * 2),
        y = 103 + j * 10 + Math.cos(time + j) * 5,
        v = Math.sin(time * 6 + j) * 4;
      line("#20190fc4", 1.5, x - 7, y + v, x, y, x + 7, y + v);
    }
  }
  if (c.box) {
    const [x, y, a, b] = c.box;
    rect("#f2d07026", x, y, a, b);
    g.strokeStyle = "#f6e09a";
    g.strokeRect(x, y, a, b);
  }
  if (c.debug) text("FPS " + c.fps + " • " + w.tick, 122, 41);
}
