import { surface } from "./ground";
import { rng } from "../core/RNG";
import { sizes } from "../data/buildings";
import { defs } from "../data/unitBuildingDefs";
const files = import.meta.glob("/public/assets/sprites/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
export function pens(g: CanvasRenderingContext2D) {
  const line = (c: string, w: number, ...p: number[]) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  };
  const poly = (c: string, ...p: number[]) => {
    line("#251d1466", 1, ...p, p[0], p[1]);
    g.fillStyle = c;
    g.fill();
  };
  const oval = (c: string, x: number, y: number, a: number, b: number) => {
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  };
  const rect = (c: string, x: number, y: number, a: number, b: number) => {
    g.fillStyle = c;
    g.fillRect(x, y, a, b);
  };
  return { line, poly, oval, rect };
}
export class AssetManager {
  cache = new Map<string, HTMLCanvasElement>();
  shadows = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  shadow(img: HTMLCanvasElement) {
    let c = this.shadows.get(img);
    if (!c) {
      c = surface(img.width, img.height);
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#140f08";
      g.fillRect(0, 0, c.width, c.height);
      this.shadows.set(img, c);
    }
    return c;
  }
  sheets = new Map<string, HTMLImageElement>();
  constructor() {
    for (const [p, url] of Object.entries(files)) {
      const img = new Image();
      img.src = url;
      this.sheets.set(p.split("/").pop()!.slice(0, -4), img);
    }
  }
  sprite(k: string, color = "", age = 0, frame = 0, face = 0, action = "idle") {
    const key = [k, color, age, frame, face, action].join(":");
    const prev = this.cache.get(key);
    if (prev) return prev;
    const n = sizes[k],
      width = n ? Math.max(156, 105 * n) : 120,
      height = n ? Math.max(170, n * 83) : 146;
    const canvas = surface(width * 1.5, height * 1.5),
      g = canvas.getContext("2d")!;
    g.scale(1.5, 1.5);
    g.translate(width / 2, height * 0.74);
    const sheet = this.sheets.get(k + "-" + action);
    if (sheet?.naturalWidth) {
      const w = sheet.width / 4,
        h = sheet.height / 8;
      g.drawImage(
        sheet,
        (frame % 4) * w,
        ((face + 8) % 8) * h,
        w,
        h,
        -w / 2,
        -h,
        w,
        h,
      );
    } else if (n) architecture(g, k, color, age);
    else if (defs[k]) {
      g.translate(0, action === "idle" ? Math.sin(frame * 1.57) * 0.85 : 0);
      person(g, k, color, age, frame, face, action);
    } else nature(g, k, frame);
    if (this.cache.size > 680)
      this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(key, canvas);
    return canvas;
  }
}
function architecture(
  g: CanvasRenderingContext2D,
  k: string,
  color: string,
  age: number,
) {
  const { line, rect, poly, oval } = pens(g),
    rand = rng(k.charCodeAt(0) + age),
    radius = sizes[k] * 42;
  const timber = "#55321d",
    shadow = "#2c2019",
    stone = age > 0 ? "#b4a58b" : "#c29155",
    light = age > 0 ? "#e2d3b0" : "#e3b671",
    roof =
      age === 0
        ? "#b78237"
        : color === "#2876ed"
          ? "#375f8f"
          : color === "#35aa35"
            ? "#53602a"
            : "#a65029";
  function block(
    x: number,
    y: number,
    r: number,
    h: number,
    roofH: number,
    tower = false,
  ) {
    g.save();
    g.translate(x, y);
    for (const dir of [-1, 1]) {
      g.save();
      g.scale(dir, 1);
      poly(
        dir === 1 ? "#65503c" : stone,
        0,
        0,
        r,
        -r / 2,
        r,
        -h - r / 2,
        0,
        -h,
      );
      for (let j = 0; j < h - 2; j += 5)
        for (let i = 0; i < r; i += 10) {
          const a = Math.min(9, r - i),
            v = -j - i / 2;
          poly(
            rand() < 0.45 ? "#fff2c022" : "#29190522",
            i,
            v,
            i + a,
            v - a / 2,
            i + a,
            v - a / 2 - 4,
            i,
            v - 4,
          );
        }
      for (const i of [1, r * 0.48, r - 1]) {
        line(age > 1 ? "#504c43" : timber, 4, i, -i / 2, i, -i / 2 - h);
        line(light, 1, i - 1, -i / 2, i - 1, -i / 2 - h);
      }
      for (const j of [4, h - 2]) line(timber, 4, 0, -j, r, -r / 2 - j);
      for (let i = 9; i < r - 4; i += 17) {
        const y = -h - i / 2 + 7;
        rect(shadow, i - 3, y, 7, 11);
        oval(shadow, i, y, 3.5, 3);
        rect(rand() < 0.5 ? "#ffbd4b" : "#a3753c", i - 2, y, 4, 8);
        rect(shadow, i, y, 1, 9);
        line(light, 1, i - 4, y + 11, i + 4, y + 9);
      }
      if (!tower) {
        const z = -h + 3;
        poly(
          dir === 1 ? "#543325" : roof,
          -1,
          z,
          r + 6,
          z - r / 2 - 3,
          0,
          z - roofH - r / 2,
        );
        const apex = z - roofH - r / 2;
        for (let row = 0; row < roofH + r / 2; row += age ? 4 : 2) {
          const u = row / (roofH + r / 2);
          line(
            dir === 1 ? "#1f11145e" : "#f7d37b66",
            1,
            0,
            apex + row,
            u * (r + 5),
            apex + row - (u * (r + 6)) / 2,
          );
        }
        for (let i = 0; i < r + 6; i += age ? 6 : 1.6)
          line(
            rand() < 0.5 ? "#ffedb43b" : "#120b0560",
            1,
            0,
            apex,
            i,
            z - i / 2,
          );
        line(age === 3 ? "#f4c658" : timber, 3, 0, apex, r + 6, z - r / 2 - 3);
        line(shadow, 4, 0, z, r + 6, z - r / 2 - 3);
      } else
        for (let i = 0; i < r; i += 9) {
          rect(stone, i, -h - i / 2 - 8, 6, 9);
          rect(light, i, -h - i / 2 - 8, 6, 2);
        }
      g.restore();
    }
    if (!tower) line("#f7d690", 1, 0, -h + 3, 0, -h + 3 - roofH - r / 2);
    oval(shadow, -r * 0.25, -12 - r * 0.125, 5, 6);
    rect(shadow, -r * 0.25 - 5, -12 - r * 0.125, 10, 13);
    for (let j = 0; j < 5; j++)
      line(
        "#855430",
        1,
        -r * 0.25 - 4 + j * 2,
        -13 - r * 0.125,
        -r * 0.25 - 4 + j * 2,
        -r * 0.125,
      );
    rect(color, 3, -h, 8, 19);
    poly(color, 3, -h + 18, 11, -h + 18, 7, -h + 24);
    rect("#ffe09c", 6, -h + 3, 2, 12);
    g.restore();
  }
  if (k === "Granja") {
    poly("#75421e", -115, 0, 0, -58, 115, 0, 0, 58);
    for (let j = 0; j < 20; j++)
      for (let i = 0; i < 25; i++) {
        const x = 5.5 * j - 4.2 * i,
          y = (5.5 * j + 4.2 * i) / 2 - 53;
        line(j % 2 ? "#ddb740" : "#89952e", 2, x, y, x + 1, y - 4 - rand() * 5);
      }
    return;
  }
  if (["Puerta", "Empalizada", "Muralla"].includes(k)) {
    for (let i = -28; i <= 28; i += 7) {
      if (k === "Puerta" && Math.abs(i) < 16) continue;
      rect(k === "Empalizada" ? "#875533" : "#877963", i, i * 0.5 - 36, 7, 38);
      rect("#ceb084", i, i * 0.5 - 36, 2, 38);
      poly(light, i, i * 0.5 - 36, i + 7, i * 0.5 - 36, i + 3, i * 0.5 - 43);
    }
    line(timber, 6, -26, -44, 33, -16);
    return;
  }
  if (k === "Faro eterno") {
    for (let i = 0; i < 4; i++)
      block(0, 36 - i * 38, 126 - i * 29, 42, 22, true);
    oval("#ffd755", 0, -149, 21, 32);
    oval("#fff4b0", 0, -169, 10, 39);
    return;
  }
  if (k === "Ciudad" || k === "Castillo") {
    const castle = k === "Castillo";
    block(0, -25, 65, 58, 55, castle);
    block(-83, 4, 51, 39, 37, age > 1);
    block(84, 5, 49, 47, 44, age > 1);
    block(-6, 38, 64, 40, 42);
    block(-17, -55, 24, 76, 42, age === 2);
    if (age === 3) {
      oval("#b77719", -17, -175, 19, 19);
      oval("#ffda61", -22, -180, 10, 10);
    }
    for (const dir of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = dir * (70 + i * 10),
          y = 47 - i * 5;
        rect(timber, x, y - 15, 4, 17);
        line("#ad8149", 3, x, y - 11, x + dir * 10, y - 16);
      }
    for (let i = 0; i < 12; i++) {
      const x = -63 + rand() * 124,
        y = 42 + rand() * 21;
      rect("#734722", x, y - 9, 10, 10);
      oval("#d0a161", x + 5, y - 9, 5, 2);
      line("#31271b", 2, x, y - 4, x + 10, y - 4);
    }
    return;
  }
  if (k === "Torre") {
    block(0, 6, 32, 82, 28, age > 1);
    return;
  }
  if (k === "Monasterio" || k === "Molino") {
    block(0, 13, 45, 42, 37);
    block(-16, 0, 23, 80, 32);
  } else {
    block(0, 10, radius * 0.6, 34 + (k === "Cuartel" ? 12 : 0), 32);
    if (sizes[k] > 2) block(58, 22, 34, 30, 23);
  }
  if (k === "Molino")
    for (let j = 0; j < 4; j++) {
      g.save();
      g.translate(-19, -61);
      g.rotate((j * Math.PI) / 2 + 0.48);
      rect("#e5d5a8", -6, 10, 12, 38);
      rect(timber, -1, 0, 3, 50);
      g.restore();
    }
  if (k === "Galería" || k === "Cuartel")
    for (let j = 0; j < 3; j++) {
      const x = j * 24 - 52;
      line(timber, 4, x, 29, x, 7);
      for (let i = 3; i; i--)
        oval(i === 2 ? "#eee0b8" : "#a32d17", x, 9, 3 * i, 3.5 * i);
    }
  if (["Herrería", "Taller", "Mina"].includes(k)) {
    rect("#695341", 12, -72, 13, 36);
    rect("#c1ab91", 10, -76, 17, 6);
    oval("#f17d23", 25, -7, 6, 4);
  }
  if (["Establo", "Aserradero", "Mercado"].includes(k))
    for (let j = 0; j < 8; j++)
      line(
        j % 2 ? color : "#eed6a5",
        6,
        -52 + j * 6,
        -16 + j * 3,
        -68 + j * 6,
        -5 + j * 3,
      );
}
function nature(g: CanvasRenderingContext2D, k: string, f: number) {
  const { line, rect, poly, oval } = pens(g),
    r = rng(77 + f * 756);
  if (k === "Pino" || k === "Roble") {
    rect("#462916", -4, -55, 9, 60);
    rect("#94603a", -3, -53, 3, 55);
    const pine = k === "Pino";
    for (let j = 0; j < 7; j++) {
      const w = pine ? 32 - j * 3 : 32 - Math.abs(j - 3) * 3,
        y = -17 - j * 10;
      for (let i = 0; i < 38; i++) {
        const x = (r() * 2 - 1) * w,
          a = y + r() * 12 - Math.abs(x) * -0.22;
        const colors = pine
          ? ["#172d22", "#223e25", "#345625", "#517136", "#889746"]
          : ["#29421e", "#426124", "#65802c", "#80942f", "#aab649"];
        const c =
          colors[
            Math.min(
              4,
              Math.max(
                0,
                Math.floor(1 + r() * 2 - x / 23 + j * 0.15 - (i < 12 ? 2 : 0)),
              ),
            )
          ];
        if (pine) poly(c, x - 7, a, x + 6, a - 2, x * 0.7, a - 12 - r() * 12);
        else oval(c, x, a, 4 + r() * 6, 4 + r() * 4);
      }
    }
  } else if (k === "Bayas") {
    for (let i = 0; i < 112; i++) {
      const t = r() * 6.28,
        d = r() * 24,
        x = d * Math.cos(t),
        y = -11 + Math.sin(t) * d * 0.45;
      oval(i % 4 ? "#405f1a" : "#709332", x, y, 4, 4);
      if (i % 3 === 0) oval("#c43821", x, y, 2, 2);
    }
  } else if (k === "Oro" || k === "Piedra") {
    for (let j = 0; j < 12; j++) {
      const x = r() * 45 - 25,
        y = j * 1.6 - 15,
        h = r() * 18 + 6;
      poly("#494238", x - 10, y, x - 7, y - h, x + 7, y - h + 3, x + 12, y);
      poly(
        k === "Oro" ? "#be8122" : "#8f9086",
        x - 10,
        y,
        x - 7,
        y - h,
        x + 2,
        y - h * 0.5,
        x + 3,
        y,
      );
      poly(
        k === "Oro" ? "#ffdf6a" : "#cccabf",
        x - 7,
        y - h,
        x + 5,
        y - h - 2,
        x + 9,
        y - h * 0.6,
        x + 2,
        y - h * 0.5,
      );
    }
  } else if (k === "Reliquia") {
    rect("#684715", -9, -9, 18, 10);
    rect("#edc442", -3, -40, 6, 32);
    rect("#ffe893", -11, -32, 22, 5);
    oval("#fff0bd", 0, -28, 4, 4);
  } else if (k === "Peces") {
    for (let i = 0; i < 6; i++)
      oval("#c6ede3", r() * 34 - 17, r() * 14 - 7, 6, 2);
  } else if (k === "Tocón") {
    rect("#603d23", -6, -8, 12, 9);
    oval("#ba8744", 0, -8, 6, 3);
  } else {
    const c =
      k === "Oveja" ? "#efe5c7" : k === "Ciervo" ? "#bb7238" : "#50311d";
    for (const x of [-8, -5, 6, 10])
      line("#412912", 2, x, -11, x + Math.sin(f * 2 + x) * 2, 0);
    oval(c, 0, -13, 14, 8);
    oval("#573822", 12, -17, 5, 6);
    if (k === "Ciervo") line("#e4c593", 2, 8, -33, 13, -21, 18, -33);
  }
}
function person(
  g: CanvasRenderingContext2D,
  k: string,
  color: string,
  age: number,
  f: number,
  face: number,
  action: string,
) {
  const { line, rect, poly, oval } = pens(g),
    c = defs[k].armorClasses[0],
    a = (face * Math.PI) / 4 + Math.PI / 4,
    dx = Math.cos(a),
    dy = Math.sin(a),
    swing = Math.sin((f * Math.PI) / (action === "walk" ? 4 : 3)),
    step = action === "walk" ? swing * 5 : 0,
    skin = "#ecad73",
    iron = "#c6c6b7",
    dark = "#30221a";
  if (c === "asedio") {
    rect("#744722", -22, -23, 44, 17);
    for (const x of [-16, 12]) {
      oval(dark, x, -7, 9, 9);
      oval("#af7742", x, -7, 6, 6);
    }
    if (k === "Cañón de Ámbar") {
      oval("#ffbd34", 0, -29, 14, 16);
      oval("#fff6b8", -3, -31, 7, 8);
    } else if (k === "Ariete") poly("#a58153", -25, -19, 0, -37, 24, -19);
    else line("#432817", 6, -6, -16, 14 + swing * 6, -51);
    rect(color, -20, -21, 40, 4);
    return;
  }
  if (c === "caballería") {
    for (const x of [-15, -10, 9, 15])
      line(dark, 4, x, -17, x + Math.sign(x) * step, 1);
    oval("#704125", 0, -21, 22, 11);
    oval("#ad6738", -4, -24, 17, 6);
    line("#643620", 12, dx * 15, -22, dx * 24, -38);
    oval("#774026", dx * 25, -37, 8, 6);
    g.translate(0, -19);
  }
  const worker = k === "Aldeano",
    moving = action === "attack" || action === "gather";
  g.translate(0, Math.abs(step) * -0.42 + (moving ? 2 * swing : 0));
  for (const sign of [-1, 1]) {
    line(dark, 5, sign * 3, -17, sign * (4 + step), -2);
    line("#71513a", 2, sign * 3, -15, sign * (4 + step), -5);
  }
  poly(dark, -10, -14, -7, -32, 6, -32, 10, -13);
  poly(worker ? "#d8bc83" : color, -8, -14, -6, -31, 5, -31, 8, -14);
  line("#faf1bd88", 3, -4, -28, -5, -16);
  rect(dark, -7, -21, 14, 3);
  rect("#ffc15b", -1, -21, 3, 3);
  oval(dark, 0, -36, 7, 8);
  oval(skin, dx * 2, -35 + dy, 5, 6);
  oval(worker ? "#b47429" : age > 1 ? "#e6ca77" : iron, 0, -39, 7, 5);
  if (worker) {
    rect(color, -7, -31, 14, 4);
    oval("#edbe5a", 0, -38, 10, 2);
    line("#955c23", 2, -5, -41, 5, -41);
  } else {
    rect(color, -6, -42, 12, 3);
    line("#f3d086", 2, 0, -44, 0, -36);
  }
  if (dy > -0.2) {
    rect("#462615", dx * 3 - 2, -35, 1, 1.6);
    rect("#462615", dx * 3 + 1, -35, 1, 1.6);
  } else oval("#533422", 0, -35, 5, 4);
  const dir = dx < 0 ? -1 : 1;
  line(skin, 4, dir * 5, -28, dir * 11, -21);
  g.save();
  g.translate(dir * 11, -21);
  g.rotate(dir * (moving ? 1 + swing : 0.22));
  if (c === "arquero") {
    g.strokeStyle = "#442811";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(-6, 0, 15, -1.25, 1.25);
    g.stroke();
    line("#fff2bd", 1, -1, -14, -1, 14);
  } else {
    line(dark, 3, 0, 8, 0, -23);
    if (worker) rect(iron, -2, -21, 10, 6);
    else poly(iron, -3, -10, 0, -33, 3, -10);
  }
  g.restore();
  if (!worker && c !== "arquero") {
    oval("#e9bc65", -dir * 8, -22, 8, 10);
    oval(color, -dir * 8, -22, 6, 8);
    oval("#fae4a1", -dir * 8, -22, 2, 3);
  }
  if (c === "civil" && !worker) poly("#eee3bd", -11, -3, 0, -32, 11, -3);
}
