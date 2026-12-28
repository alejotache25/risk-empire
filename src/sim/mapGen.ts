import { rng } from "../core/RNG";
export const N = 56,
  TILE_SIZE = 48;
export type Point = { x: number; y: number };
export const point = (i: number) => ({ x: i % N, y: Math.floor(i / N) });
export const index = (p: Point) => Math.round(p.y) * N + Math.round(p.x);
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export type NodeData = {
  kind: number;
  amount: number;
  fish?: boolean;
  meat?: boolean;
};
export function generate(seed: number, biome: number, size = N) {
  const rand = rng(seed),
    terrain = new Uint8Array(N * N),
    height = new Uint8Array(N * N),
    ford = new Uint8Array(N * N),
    nodes = new Map<number, NodeData>(),
    offset = (N - size) / 2,
    home = 8 + offset,
    base = home * (N + 1);
  function node(i: number, kind: number, fish = false) {
    for (const j of [i, N * N - 1 - i])
      nodes.set(j, { kind, amount: [125, 100, 800, 350][kind], fish });
  }
  for (let i = 0; i < (N * N) / 2; i++) {
    const { x, y } = point(i),
      j = N * N - 1 - i;
    if (Math.min(x, y, 55 - x, 55 - y) < offset) {
      terrain[i] = terrain[j] = 2;
      continue;
    }
    const d = dist({ x, y }, point(base)),
      wave =
        Math.sin((x + seed) * 0.37) +
        Math.cos((y - seed) * 0.49) +
        Math.sin((x + y) * 0.24);
    if (d < 7.7) continue;
    height[i] = height[j] = Math.max(
      0,
      Math.round((wave + 0.35) * (biome === 0 ? 1.5 : 1)),
    );
    const river = Math.abs(x - 27.5 + 3 * Math.sin((y - 27.5) * 0.28)) < 2.5;
    const water =
      biome === 3
        ? river
        : biome === 2
          ? Math.abs(x - y) > size * 0.45 + wave * 3 || Math.abs(x + y - 55) < 5
          : false;
    if (water) {
      height[i] = height[j] = 0;
      if (Math.abs(x - y) < 4) ford[i] = ford[j] = 1;
      else {
        terrain[i] = terrain[j] = 1;
        continue;
      }
    }
    if (
      Math.abs(x - y) > 2 &&
      !water &&
      rand() <
        (biome === 1 ? (wave > 0 ? 0.74 : 0.14) : wave > 0.95 ? 0.47 : 0.015)
    )
      node(i, rand() < 0.9 ? 1 : Math.floor(rand() * 4));
  }
  for (let i = 0; i < (N * N) / 2; i++)
    if (
      terrain[i] === 1 &&
      [1, -1, N, -N].some((k) => terrain[i + k] === 0) &&
      rand() < 0.18
    )
      node(i, 0, true);
  for (const [dx, dy, k] of [
    [-3, -2, 0],
    [-4, -2, 0],
    [-4, -1, 0],
    [-4, 0, 0],
    [-3, 2, 1],
    [3, -3, 2],
    [4, -3, 2],
    [4, -4, 2],
    [-1, 4, 3],
    [-2, 4, 3],
  ])
    node(base + dy * N + dx, k);
  for (let x = -7; x <= -4; x++)
    for (let y = 1; y <= 6; y++) if (rand() < 0.84) node(base + x + y * N, 1);
  for (let x = -2; x < 5; x++)
    for (let y = -7; y <= -5; y++) if (rand() < 0.73) node(base + x + y * N, 1);
  for (const i of [base + 6 * N + 6, 3135 - base - 6 * N - 6, 28 * 57]) {
    nodes.delete(i);
    terrain[i] = 0;
  }
  if (biome === 4)
    for (const center of [1596, 1596 - 280, 1596 + 280])
      for (const i of [center - 2, center + 2, center + 3]) node(i, 2);
  if (biome === 5)
    for (let i = 0; i < N * N; i++)
      height[i] = Math.max(
        height[i],
        Math.round(5 - dist(point(i), point(1596)) * 0.52),
      );
  for (let pass = 0; pass < 6; pass++)
    for (let i = 0; i < N * N; i++) {
      if (i % N === 0 || i % N === N - 1 || i < N || i >= N * (N - 1)) {
        height[i] = 0;
        continue;
      }
      height[i] = Math.min(
        height[i],
        1 +
          Math.min(height[i - 1], height[i + 1], height[i - N], height[i + N]),
      );
    }
  return { base, offset, size, seed, biome, terrain, height, ford, nodes };
}
