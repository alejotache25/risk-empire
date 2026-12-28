import { rng } from "../core/RNG";
import type { World } from "../sim/ecs";
import { index, point } from "../sim/mapGen";
import { project, unproject, level, type Camera } from "./Camera";
export function surface(width: number, height: number) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}
const size = 576;
export class Terrain {
  chunks = new Map<string, HTMLCanvasElement>();
  fog = surface(56, 56);
  last = -100;
  constructor(private w: World) {}
  make(left: number, top: number) {
    const w = this.w,
      c = surface(size, size),
      g = c.getContext("2d")!,
      random = rng(w.seed + left * 987 + top),
      image = g.createImageData(size, size),
      data = image.data;
    const water = (i: number) =>
      w.terrain[i] === 1 ? 1 : w.ford[i] ? 0.55 : 0;
    for (let y = 0; y < size; y += 2)
      for (let x = 0; x < size; x += 2) {
        const X = x + left,
          Y = y + top,
          p = unproject(w, { x: X, y: Y }),
          i = index(p);
        if (
          p.x < w.offset - 0.5 ||
          p.y < w.offset - 0.5 ||
          p.x > 55.5 - w.offset ||
          p.y > 55.5 - w.offset ||
          w.terrain[i] === 2
        )
          continue;
        const u = p.x + 0.075 * Math.sin(Y * 0.12) + 0.035 * Math.cos(X * 0.36),
          v = p.y + 0.08 * Math.cos(X * 0.09),
          j = Math.floor(u) + Math.floor(v) * 56,
          a = u - Math.floor(u),
          b = v - Math.floor(v);
        const wet =
          (water(j) * (1 - a) + water(j + 1) * a) * (1 - b) +
          (water(j + 56) * (1 - a) + water(j + 57) * a) * b;
        const h = level(w, p),
          slope = (level(w, { x: p.x + 0.5, y: p.y + 0.5 }) - h) * 33;
        const noise =
          Math.sin(X * 0.015 + w.seed) * Math.cos(Y * 0.021) +
          Math.sin(X * 0.044 + Y * 0.053) * 0.32 +
          Math.sin(Y * 0.15 - X * 0.08) * 0.18 +
          Math.sin(X * 0.003 - Y * 0.013) * 0.7;
        const t = Math.max(
            0,
            Math.min(
              1,
              0.3 + noise * 0.37 + (w.biome === 1 ? -0.35 : 0) + h * 0.06,
            ),
          ),
          l = (random() - 0.5) * 22 + slope + h * 3 + noise * 7;
        let r = 94 + t * 88 + l,
          gc = 116 + t * 32 + l,
          bl = 51 + t * 21 + l * 0.7;
        if (wet > 0) {
          const f = Math.min(1, wet * 5),
            d = Math.min(1, Math.max(0, (wet - 0.24) * 1.44));
          r += (209 - 182 * d + l * 0.45 - r) * f;
          gc += (183 - 95 * d + l * 0.6 - gc) * f;
          bl += (117 - 17 * d + l * 0.6 - bl) * f;
        }
        for (const k of [0, 4, size * 4, size * 4 + 4]) {
          const m = (y * size + x) * 4 + k;
          data[m] = r;
          data[m + 1] = gc;
          data[m + 2] = bl;
          data[m + 3] = 255;
        }
      }
    g.putImageData(image, 0, 0);
    for (let k = 0; k < 19500; k++) {
      const x = (random() * size) | 0,
        y = (random() * size) | 0,
        m = (y * size + x) * 4;
      if (!data[m + 3]) continue;
      const wet = data[m] < data[m + 2],
        flower = k % 141 === 0;
      g.fillStyle = wet
        ? "#d5f7e527"
        : flower
          ? "#f8df8b"
          : k % 2
            ? "#29300933"
            : "#ffefa635";
      g.fillRect(x, y, wet ? 8 : flower ? 2 : 1, wet ? 1 : 1 + random() * 3);
    }
    return c;
  }
  draw(g: CanvasRenderingContext2D, c: Camera) {
    const dx = c.width / 2 / c.zoom,
      dy = c.height / 2 / c.zoom;
    for (let x = Math.floor((c.x - dx) / size) * size; x <= c.x + dx; x += size)
      for (
        let y = Math.floor((c.y - dy) / size) * size;
        y <= c.y + dy;
        y += size
      ) {
        const k = x + "," + y;
        if (!this.chunks.has(k)) {
          if (this.chunks.size > 44)
            this.chunks.delete(this.chunks.keys().next().value!);
          this.chunks.set(k, this.make(x, y));
        }
        g.drawImage(this.chunks.get(k)!, x, y, size + 1, size + 1);
      }
    for (const e of this.w.units)
      if (e.building && (!e.owner || this.w.fog[index(e)] === 2)) {
        const p = project(this.w, e),
          r = e.type === "Ciudad" ? 220 : 115;
        g.save();
        g.translate(p.x, p.y);
        g.scale(1, 0.5);
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, "#76512beb");
        grad.addColorStop(0.58, "#b3925eaa");
        grad.addColorStop(1, "#ae8d5300");
        g.fillStyle = grad;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.restore();
      }
    const w = this.w;
    w.terrain.forEach((t, i) => {
      if ((t !== 1 && !w.ford[i]) || !w.fog[i]) return;
      const p = project(w, point(i));
      if (Math.abs(p.x - c.x) > dx + 55 || Math.abs(p.y - c.y) > dy + 33)
        return;
      for (let j = 0; j < 4; j++) {
        const n = w.tick / 60 + i + j;
        g.fillStyle = "rgba(235,255,245," + (0.2 + 0.18 * Math.sin(n)) + ")";
        g.fillRect(
          p.x + Math.sin(n) * 14 - 9,
          p.y + j * 7 - 12,
          15 + Math.cos(n) * 8,
          1.4,
        );
      }
    });
  }
  shade(g: CanvasRenderingContext2D) {
    const w = this.w;
    if (w.tick - this.last >= 15) {
      this.last = w.tick;
      const m = this.fog.getContext("2d")!;
      m.clearRect(0, 0, 56, 56);
      w.fog.forEach((v, i) => {
        if (v !== 2) {
          m.fillStyle = v ? "#13162588" : "#010203";
          m.fillRect(i % 56, Math.floor(i / 56), 1, 1);
        }
      });
    }
    g.save();
    g.transform(48, 24, -48, 24, 0, -24);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.fog, 0, 0);
    g.restore();
  }
}
