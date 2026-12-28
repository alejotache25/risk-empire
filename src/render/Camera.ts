import { index, type Point } from "../sim/mapGen";
import type { World } from "../sim/ecs";
export function level(w: World, p: Point) {
  const x = Math.floor(p.x),
    y = Math.floor(p.y),
    a = p.x - x,
    b = p.y - y,
    i = y * 56 + x;
  return (
    ((w.height[i] || 0) * (1 - a) + (w.height[i + 1] || 0) * a) * (1 - b) +
    ((w.height[i + 56] || 0) * (1 - a) + (w.height[i + 57] || 0) * a) * b
  );
}
export const worldToScreen = (p: Point, z = 0) => ({
  x: 48 * (p.x - p.y),
  y: 24 * (p.x + p.y) - 8 * z,
});
export const project = (w: World, p: Point) => worldToScreen(p, level(w, p));
export function screenToWorld(p: Point, z = 0) {
  return { x: p.y / 48 + p.x / 96 + z / 6, y: p.y / 48 - p.x / 96 + z / 6 };
}
export function unproject(w: World, p: Point) {
  let a = screenToWorld(p);
  for (let i = 0; i < 9; i++) a = screenToWorld(p, level(w, a));
  return a;
}
export class Camera {
  x = 0;
  y = 0;
  zoom = 0.93;
  target = 0.93;
  width = 1;
  height = 1;
  anchor = { x: 0, y: 0 };
  constructor(public w: World) {
    this.center({ x: (w.base % 56) + 0.8, y: (w.base % 56) + 0.8 });
  }
  center(p: Point) {
    const s = project(this.w, p);
    this.x = s.x;
    this.y = s.y;
  }
  at(x: number, y: number) {
    return unproject(this.w, {
      x: this.x + (x - this.width / 2) / this.zoom,
      y: this.y + (y - this.height / 2) / this.zoom,
    });
  }
  screen(p: Point) {
    const s = project(this.w, p);
    return {
      x: (s.x - this.x) * this.zoom + this.width / 2,
      y: (s.y - this.y) * this.zoom + this.height / 2,
    };
  }
  pan(dx: number, dy: number) {
    const z = this.zoom + (this.target - this.zoom) * 0.22;
    this.x += dx / this.zoom + this.anchor.x * (1 / this.zoom - 1 / z);
    this.y += dy / this.zoom + this.anchor.y * (1 / this.zoom - 1 / z);
    this.zoom = z;
    const p = screenToWorld(this),
      clamp = (n: number) =>
        Math.max(this.w.offset, Math.min(55 - this.w.offset, n));
    if (clamp(p.x) !== p.x || clamp(p.y) !== p.y)
      Object.assign(this, worldToScreen({ x: clamp(p.x), y: clamp(p.y) }));
  }
  valid(p: Point) {
    return (
      p.x >= 0 &&
      p.y >= 0 &&
      p.x < 56 &&
      p.y < 56 &&
      this.w.terrain[index(p)] !== 2
    );
  }
}
