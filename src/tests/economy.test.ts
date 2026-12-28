import { expect, it } from "vitest";
import { world, spawn, order } from "../engine/rts/ecs";
import { step } from "../engine/rts/simulation";
import { buy, pop } from "../engine/rts/production";
import { reveal } from "../engine/rts/fogOfWar";
it("construye con dos trabajadores y repara con madera", () => {
  const w = world(6, 3);
  spawn(w, "Ciudad", 0, 456);
  const a = spawn(w, "Aldeano", 0, 457),
    b = spawn(w, "Aldeano", 0, 514);
  reveal(w);
  expect(buy(w, a, "Casa", 458)).toBe(true);
  const house = w.units.at(-1)!;
  order(b, "BUILDING", 458, house.id);
  for (let i = 0; i < 130; i++) step(w);
  expect(pop(w, 0)).toEqual([2, 10]);
  house.hp -= 20;
  const wood = w.sides[0].stock[1];
  order(a, "REPAIRING", 458, house.id);
  for (let i = 0; i < 25; i++) step(w);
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
