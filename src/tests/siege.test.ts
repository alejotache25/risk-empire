import { it, expect } from "vitest";
import { create } from "../engine/risk";
import { enter } from "../engine/bridge";
import { step } from "../engine/rts/simulation";
import { ai } from "../engine/rts/aiRts";
it("la IA desarrolla economía y asedia una base pasiva", () => {
  const g = create([0, 2]);
  g.zones[1] = { owner: 1, count: 4 };
  const w = enter(g, 1, 1);
  for (let i = 0; i < 7200 && w.winner < 0; i++) {
    step(w);
    if (i % 10 === 0) ai(w);
  }

  expect(w.sides[1].age).toBeGreaterThan(0);
  expect(w.winner).toBe(1);
}, 30000);
