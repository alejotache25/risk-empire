import type { World } from "../sim/ecs";
import type { Game } from "../engine/risk";
import type { Settings } from "../data/maps";
export type Battle = {
  w: World;
  settings?: Settings;
  a: number;
  b: number;
  k: number;
  game?: Game;
};
export const encode = (b: Battle) =>
  JSON.stringify(b, (_, v) =>
    v instanceof Map
      ? { pairs: [...v] }
      : v instanceof Uint8Array
        ? { bytes: [...v] }
        : v,
  );
export const decode = (s: string): Battle =>
  JSON.parse(s, (_, v) =>
    v?.pairs ? new Map(v.pairs) : v?.bytes ? new Uint8Array(v.bytes) : v,
  );
const slot = "bruma-tactical-v2";
export const SaveManager = {
  exists: () => !!localStorage.getItem(slot),
  write: (b: Battle) => localStorage.setItem(slot, encode(b)),
  load: () => decode(localStorage.getItem(slot)!),
  clear: () => localStorage.removeItem(slot),
};
