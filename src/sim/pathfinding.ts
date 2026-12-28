import { N, point, dist } from "./mapGen";
export function path(
  grid: Uint8Array,
  start: number,
  goal: number,
  gates: number[] = [],
  radius = 0,
) {
  const heap: { i: number; f: number }[] = [],
    cost = new Float64Array(grid.length).fill(Infinity),
    prev = new Int32Array(grid.length).fill(-1);
  const target = point(goal);
  function push(i: number, c: number) {
    cost[i] = c;
    const item = { i, f: c + dist(point(i), target) };
    let k = heap.length;
    while (k) {
      const p = (k - 1) >> 1;
      if (heap[p].f <= item.f) break;
      heap[k] = heap[p];
      k = p;
    }
    heap[k] = item;
  }
  push(start, 0);
  let best = start,
    d = dist(point(start), target);
  while (heap.length) {
    const { i } = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      let k = 0;
      while (2 * k + 1 < heap.length) {
        let j = 2 * k + 1;
        if (heap[j + 1]?.f < heap[j].f) j++;
        if (heap[j].f >= last.f) break;
        heap[k] = heap[j];
        k = j;
      }
      heap[k] = last;
    }
    const p = point(i),
      delta = dist(p, target);
    if (delta < d) {
      best = i;
      d = delta;
    }
    if (!d || (grid[goal] && d <= 1 + radius)) break;
    for (const j of [i - N, i + N, i - 1, i + 1])
      if (
        (grid[j] === 0 || gates.includes(j)) &&
        Math.abs((j % N) - p.x) <= 1 &&
        cost[j] > cost[i] + 1
      ) {
        prev[j] = i;
        push(j, cost[i] + 1);
      }
  }
  const route: number[] = [];
  for (let i = best; i !== start; i = prev[i]) route.push(i);
  return route.reverse();
}
