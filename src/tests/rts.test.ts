import { it, expect } from "vitest";
import { world, order, spawn } from "../engine/rts/ecs";
import { step, Clock } from "../engine/rts/simulation";
import { path } from "../engine/rts/pathfinding";
import { damage } from "../engine/rts/combat";
import { buy } from "../engine/rts/production";
it("rodea roca y aproxima destino", () => {
  const grid = new Uint8Array(56 * 56);
  grid[1] = 1;
  expect(path(grid, 0, 2)).toEqual([56, 57, 58, 2]);
  grid[2] = 1;
  expect(path(grid, 0, 2).at(-1)).toBe(58);
});
it("bonificaciones y armadura", () => {
  const w = world(0, 1),
    u = (k: string) => spawn(w, k, 0, 0);
  expect(damage(u("Piquero"), u("Caballero"))).toBe(24);
  expect(damage(u("Ariete"), u("Casa"))).toBe(67);
  expect(damage(u("Arquero"), u("Ariete"))).toBe(1);
});
it("aldeano deposita y vuelve", () => {
  const w = world(0, 0);
  spawn(w, "Ciudad", 0, 456);
  const e = spawn(w, "Aldeano", 0, 457);
  expect(e.order).toBe("IDLE");
  order(e, "MOVING_TO_RESOURCE", 341);
  const modes = new Set<string>();
  for (let i = 0; i < 240; i++) {
    step(w);
    modes.add(e.order);
  }
  expect(modes.has("GATHERING") && modes.has("RETURNING_TO_DROPOFF")).toBe(
    true,
  );
  expect(w.sides[0].stock[0]).toBeGreaterThanOrEqual(390);
});
it("reloj y entrenamiento", () => {
  const w = world(1, 2),
    e = spawn(w, "Ciudad", 0, 456);
  buy(w, e, "Aldeano");
  const clock = new Clock();
  clock.advance(8, 1, () => step(w));
  expect(w.tick).toBe(2);
  for (let i = 0; i < 79; i++) clock.advance(0.1, 1, () => step(w));
  expect(w.units).toHaveLength(2);
  expect(w.fog[456]).toBe(2);
});
