import { it, expect } from "vitest";
import {
  create,
  compare,
  forced,
  reward,
  connected,
  trade,
  owned,
  settle,
} from "../engine/risk";
it("empates y orden", () => expect(compare([3, 6, 1], [4, 6])).toEqual([2, 0]));
it("escalada", () => {
  expect(Array.from({ length: 8 }, (_, i) => reward(i))).toEqual([
    4, 6, 8, 10, 12, 15, 20, 25,
  ]);
  expect([forced(5), forced(5, true), forced(6, true)]).toEqual([
    true,
    false,
    true,
  ]);
});
it("neutral y BFS", () => {
  const g = create([0, 1]);
  for (const i of [0, 1, 2])
    expect(owned(g, i).reduce((a, z) => a + z.count, 0)).toBe(40);
  g.zones.forEach((z) => (z.owner = 1));
  for (const i of [0, 1, 2]) g.zones[i].owner = 0;
  expect(connected(g, 0, 2)).toBe(true);
  g.zones[1].owner = 1;
  expect(connected(g, 0, 2)).toBe(false);
  g.teams[0].hand = [0, 1, 2];
  const n = g.zones[0].count;
  trade(g);
  expect(g.zones[0].count).toBe(n + 2);
});
it("supervivientes", () => {
  const g = create([0, 1]);
  g.zones[0] = { owner: 0, count: 5 };
  g.zones[1].owner = 1;
  settle(g, 0, 1, 4, 2, 0);
  expect(g.zones.slice(0, 2)).toEqual([
    { owner: 0, count: 1 },
    { owner: 0, count: 2 },
  ]);
});
