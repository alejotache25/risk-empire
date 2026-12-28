import { defs } from "../data/unitBuildingDefs";
import { generate, index, point, type Point } from "./mapGen";
import { sizes } from "../data/buildings";

export type Order =
  | "HUNT"
  | "RELIC"
  | "GARRISON"
  | "PATROL"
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
    planned: [] as { mode: Order; goal: number; target: number }[],
    anchor: -1,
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
    stance: 0,
    pace: 0,
    patrol: -1,
    inside: 0,
    relic: false,
    sown: false,
    face: 2,
    hit: -1000,
  };
}
export type World = ReturnType<typeof world>;
export function world(id: number, biome: number, cap = 80, size = 56) {
  const map = generate(id, biome, size),
    grid = map.terrain.slice();
  for (const i of map.nodes.keys()) if (!map.terrain[i]) grid[i] = 3;
  return {
    ...map,
    grid,
    cap,
    starts: [map.base, 3135 - map.base],
    tick: 0,
    mission: 0,
    ally: 0,
    stage: 0,
    mark: 1596,
    protect: 0,
    wave: 0,
    storm: false,
    tribute: false,
    objective: 0,
    reason: "",
    commands: [] as import("./commands").Command[],
    cursor: 0,
    feedback: "",
    feedbackId: 0,
    corpses: [] as { unit: Entity; tick: number }[],
    difficulty: 1,
    prices: [100, 100, 100, 100],
    alert: -1000,
    location: map.base,
    history: [] as number[][],
    stumps: new Map<number, number>(),
    relics: [map.base + 342, 3135 - map.base - 342, 1596],
    animals: [0, 1].flatMap((p) =>
      ["Oveja", "Oveja", "Ciervo", "Jabalí"].map((type, j) => ({
        ...point(
          p
            ? 3135 - map.base - [5, 61, 229, 285][j]
            : map.base + [5, 61, 229, 285][j],
        ),
        type,
        id: 1 + p * 4 + j,
        owner: -1,
        hp: j === 3 ? 70 : 15,
        target: 0,
      })),
    ),
    serial: 0,
    units: [] as Entity[],
    sides: [0, 1].map((civ) => ({
      civ,
      collected: [0, 0, 0, 0],
      ageTimes: [0],
      losses: {} as Record<string, number>,
      eliminated: false,
      beacon: 0,
      explored: new Uint8Array(grid.length),
      trained: 0,
      kills: 0,
      relics: 0,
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
      side: number;
      splash: boolean;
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
  if (e.building) for (const t of footprint(type, i)) w.grid[t] = 4;
  const civ = w.sides[owner].civ;
  if (civ === 0 && e.armorClasses.includes("infantería"))
    e.hp = e.maxHp = Math.round(e.maxHp * 1.15);
  if (civ === 0 && type === "Torre") {
    e.range += 2;
    e.lineOfSight += 2;
  }
  if (civ === 1 && type === "Explorador") e.lineOfSight += 4;
  if (civ === 1 && e.armorClasses.includes("caballería")) e.speed *= 1.15;
  if (civ === 2 && e.armorClasses.includes("asedio"))
    e.hp = e.maxHp = Math.round(e.maxHp * 1.2);
  if (type === "Mara Vey") e.lineOfSight = 11;
  if (type === "Rompefuegos") e.pierceArmor += 5;
  if (owner && w.difficulty === 3) e.hp = e.maxHp = Math.round(e.hp * 1.15);
  for (const k of w.sides[owner].tech) upgrade(e, k);
  return e;
}
export function order(e: Entity, mode: Order, goal = -1, target = -1) {
  e.order = mode;
  e.pace = 0;
  e.goal = goal;
  e.target = target;
  e.route = [];
  e.dest = -1;
  if (mode === "MOVING_TO_RESOURCE") e.resource = goal;
}
const effectPool: World["effects"] = [];
const projectilePool: World["shots"] = [];
export function recycleEffect(e: World["effects"][number]) {
  if (effectPool.length < 256) effectPool.push(e);
}
export function recycleShot(e: World["shots"][number]) {
  if (projectilePool.length < 192) projectilePool.push(e);
}
export function projectile(w: World, s: World["shots"][number]) {
  const old = projectilePool.pop();
  w.shots.push(old ? Object.assign(old, s) : s);
}
export function fx(w: World, p: Point, label: string, sound: string) {
  const f = effectPool.pop() ?? { x: 0, y: 0, tick: 0, label: "", sound: "" };
  f.x = p.x;
  f.y = p.y;
  f.tick = w.tick;
  f.label = label;
  f.sound = sound;
  w.effects.push(f);
}
export const visible = (w: World, e: Entity) =>
  !e.inside && (!e.owner || w.fog[index(e)] === 2);
export function footprint(k: string, i: number) {
  const n = sizes[k] ?? 1,
    a = Math.floor((n - 1) / 2);
  return Array.from(
    { length: n * n },
    (_, j) => i + ((j % n) - a) + (Math.floor(j / n) - a) * 56,
  );
}
export function reach(a: { x: number; y: number }, b: Entity) {
  const n = sizes[b.type] ?? 1,
    d = n % 2 ? 0 : 0.5;
  return Math.hypot(
    ...(["x", "y"] as const).map((k) =>
      Math.max(0, Math.abs(a[k] - b[k] - d) - (n - 1) / 2),
    ),
  );
}
export function upgrade(e: Entity, k: string) {
  if (k === "Telar" && e.type === "Aldeano") {
    e.hp += 15;
    e.maxHp += 15;
    e.meleeArmor++;
    e.pierceArmor++;
  }
  if (k === "Emplumado" && e.armorClasses.includes("arquero")) {
    e.attack++;
    e.range++;
  }
  if (k === "Ganadería" && e.armorClasses.includes("caballería"))
    e.speed *= 1.15;
  if (k === "Albañilería" && e.building) {
    e.hp *= 1.2;
    e.maxHp *= 1.2;
  }
}
