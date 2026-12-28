import { defs } from "../../data/unitBuildingDefs";
import { generate, index, point, type Point } from "./mapGen";
export type Order =
  | "IDLE"
  | "MOVE"
  | "ADVANCE"
  | "ATTACK"
  | "MOVING_TO_RESOURCE"
  | "GATHERING"
  | "RETURNING_TO_DROPOFF"
  | "BUILDING"
  | "REPAIRING";
export type Entity = ReturnType<typeof entity>;
function entity(id: number, type: string, owner: number, p: Point) {
  const d = defs[type];
  return {
    ...d,
    ...p,
    id,
    owner,
    hp: d.maxHp,
    px: p.x,
    py: p.y,
    vx: 0,
    vy: 0,
    attackCooldown: 0,
    order: "IDLE" as Order,
    goal: -1,
    target: -1,
    route: [] as number[],
    dest: -1,
    kind: 0,
    load: 0,
    resource: -1,
    progress: 1,
    queue: [] as string[],
    timer: 0,
    rally: -1,
    hit: -100,
  };
}
export type World = ReturnType<typeof world>;
export function world(id: number, biome: number, cap = 80) {
  const map = generate(id, biome),
    grid = map.terrain.slice();
  for (const i of map.nodes.keys()) grid[i] = 3;
  return {
    ...map,
    grid,
    cap,
    tick: 0,
    serial: 0,
    units: [] as Entity[],
    sides: [0, 1].map(() => ({
      age: 0,
      stock: [380, 320, 160, 110],
      tech: [] as string[],
    })),
    fog: new Uint8Array(grid.length),
    memory: new Map<number, Entity>(),
    shots: [] as (Point & {
      end: Point;
      start: number;
      time: number;
      target: number;
      damage: number;
      rock: boolean;
    })[],
    effects: [] as (Point & { tick: number; label: string; sound: string })[],
    winner: -1,
  };
}
export function spawn(w: World, type: string, owner: number, i: number) {
  const e = entity(++w.serial, type, owner, point(i));
  if (w.sides[owner].tech.includes("Élite") && !e.building)
    e.hp = e.maxHp = Math.round(e.maxHp * 1.25);
  w.units.push(e);
  if (e.building) w.grid[i] = 4;
  return e;
}
export function order(e: Entity, mode: Order, goal = -1, target = -1) {
  e.order = mode;
  e.goal = goal;
  e.target = target;
  e.route = [];
  e.dest = -1;
  if (mode === "MOVING_TO_RESOURCE") e.resource = goal;
}
export function fx(w: World, p: Point, label: string, sound: string) {
  w.effects.push({ x: p.x, y: p.y, tick: w.tick, label, sound });
}
export const visible = (w: World, e: Entity) =>
  !e.owner || w.fog[index(e)] === 2;
