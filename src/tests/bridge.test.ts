import { it, expect } from "vitest";
import { create } from "../engine/risk";
import { enter, leave } from "../engine/bridge";
import { ai } from "../engine/rts/aiRts";
import { step } from "../engine/rts/simulation";
import { strategic } from "../engine/aiStrategic";
it("batalla y retorno", () => {
  const g = create([0, 1]);
  g.zones[0] = { owner: 0, count: 4 };
  g.zones[1] = { owner: 1, count: 2 };
  const w = enter(g, 1, 3);
  for (let i = 0; i < 600; i++) {
    step(w);
    if (i % 10 === 0) ai(w);
  }
  expect(w.units.some((u) => u.type === "Cuartel")).toBe(true);
  leave(g, w, 0, 1, 3, 0);
  expect(g.zones[1]).toEqual({ owner: 0, count: 3 });
  expect(g.zones[0].count).toBe(1);
});
it("turnos automáticos conservan guarniciones", () => {
  const g = create([1, 2, 3, 4]);
  for (let i = 0; i < 80 && g.winner < 0; i++) {
    strategic(g);
    expect(g.zones.every((z) => z.count >= 1)).toBe(true);
  }
});
