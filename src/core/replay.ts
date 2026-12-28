import type { Battle } from "./SaveManager";
import { skirmish } from "../engine/bridge";
import type { Command } from "../sim/commands";
import type { Settings } from "../data/maps";
export type Recording = {
  version: 1;
  settings: Settings;
  end: number;
  result: number;
  commands: Command[];
};
export function record(b: Battle, result: number): Recording {
  if (!b.settings) throw Error("Se requiere un escenario");
  return {
    version: 1,
    settings: b.settings,
    end: b.w.tick,
    result,
    commands: b.w.commands.slice(0, b.w.cursor),
  };
}
export function replay(r: Recording): Battle {
  if (r.version !== 1) throw Error("Versión incompatible");
  const w = skirmish(r.settings);
  w.commands = r.commands.slice();
  return {
    w,
    settings: r.settings,
    a: -1,
    b: -1,
    k: 1,
    replay: { end: r.end, result: r.result },
  };
}
export const recordings = (): Recording[] =>
  JSON.parse(localStorage.getItem("aravon-replays-1") ?? "[]");
export function archive(b: Battle, result: number) {
  localStorage.setItem(
    "aravon-replays-1",
    JSON.stringify([record(b, result), ...recordings()].slice(0, 5)),
  );
}
