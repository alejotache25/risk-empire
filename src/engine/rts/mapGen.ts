export const N = 56,
  TILE_SIZE = 48;
export type Point = { x: number; y: number };
export const index = (p: Point) => Math.round(p.y) * N + Math.round(p.x);
export const point = (i: number) => ({ x: i % N, y: Math.floor(i / N) });
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function generate(id: number, biome: number) {
  let seed = id + 123;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const terrain = new Uint8Array(N * N),
    nodes = new Map<number, { kind: number; amount: number }>();
  function node(i: number, kind: number) {
    for (const j of [i, N * N - i - 1]) nodes.set(j, { kind, amount: 600 });
  }
  for (let i = 0; i < (N * N) / 2; i++) {
    const { x, y } = point(i);
    if (Math.hypot(x - 8, y - 8) < 8) continue;
    const coast = biome === 5 ? 5 : 2;
    terrain[i] = terrain[N * N - 1 - i] =
      (x < coast && y > 16) ||
      (y < coast && x > 16) ||
      (Math.abs(x - 28 + Math.sin(y * 0.5) * 2) < 2 && y % 12 > 4)
        ? 1
        : rand() < (biome === 2 ? 0.05 : 0.015)
          ? 2
          : 0;
    if (!terrain[i] && rand() < (biome === 1 ? 0.095 : 0.045))
      node(
        i,
        rand() < 0.5 ? [0, 1, 3, 2, 1, 0][biome] : Math.floor(rand() * 4),
      );
  }
  [6 * N + 5, 10 * N + 5, 5 * N + 11, 12 * N + 7].forEach((i, k) => node(i, k));
  return { terrain, nodes, biome };
}
