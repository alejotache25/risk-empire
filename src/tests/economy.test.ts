import { expect, it } from "vitest";
import { world, spawn, order } from "../sim/ecs";
import { step } from "../sim/simulation";
import { buy, pop } from "../sim/production";
import { reveal } from "../sim/fogOfWar";
it("construye con dos trabajadores y repara con madera", () => {
  const w = world(6, 3);
  spawn(w, "Ciudad", 0, 456);
  const a = spawn(w, "Aldeano", 0, 459),
    b = spawn(w, "Aldeano", 0, 515);
  reveal(w);
  expect(buy(w, a, "Casa", 460)).toBe(true);
  const house = w.units.at(-1)!;
  order(b, "BUILDING", 460, house.id);
  for (let i = 0; i < 390; i++) step(w);
  expect(pop(w, 0)).toEqual([2, 10]);
  house.hp -= 20;
  const wood = w.sides[0].stock[1];
  order(a, "REPAIRING", 458, house.id);
  for (let i = 0; i < 75; i++) step(w);
  expect(house.hp).toBe(house.maxHp);
  expect(w.sides[0].stock[1]).toBeCloseTo(wood - 2);
});
it("recuerda edificios explorados sin revelar su vida actual", () => {
  const w = world(1, 1),
    u = spawn(w, "Milicia", 0, 456),
    b = spawn(w, "Casa", 1, 458);
  reveal(w);
  expect(w.fog[458]).toBe(2);
  u.x = 32;
  reveal(w);
  b.hp = 10;
  expect(w.fog[458]).toBe(1);
  expect(w.memory.get(458)?.hp).toBe(b.maxHp);
  expect(w.fog[3000]).toBe(0);
});
