import { it, expect } from "vitest";
import { lands, bonus } from "../data/mapData";
it("archipiélago conectado y simétrico", () => {
  expect(lands.length).toBe(42);
  expect(
    bonus.map((_, i) => lands.filter((l) => l.region === i).length),
  ).toEqual([9, 4, 7, 6, 12, 4]);
  const seen = new Set([0]);
  for (const id of seen) {
    expect(lands[id].links.length).toBeGreaterThan(0);
    for (const n of lands[id].links) {
      expect(lands[n].links).toContain(id);
      seen.add(n);
    }
  }
  expect(seen.size).toBe(42);
});
