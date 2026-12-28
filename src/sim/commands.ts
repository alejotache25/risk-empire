import { order, fx, type World, type Entity, type Order } from "./ecs";
import { group, market } from "./orders";
import { buy, cancel, missing, pop } from "./production";
import { index, point } from "./mapGen";
import { defs } from "../data/unitBuildingDefs";
export type Input = {
  kind:
    | "skip"
    | "buy"
    | "cancel"
    | "market"
    | "stance"
    | "release"
    | "kill"
    | "rally"
    | "order";
  key?: string;
  value?: number;
  mode?: Order;
  tile?: number;
  target?: number;
  append?: boolean;
};
export type Command = Input & { ids: number[]; at: number; player: number };
export function enqueue(w: World, ids: number[], input: Input, player = 0) {
  w.commands.push({ ...input, ids: [...ids], player, at: w.tick + 1 });
}
export function dispatch(w: World) {
  while (w.cursor < w.commands.length && w.commands[w.cursor].at <= w.tick) {
    const cmd = w.commands[w.cursor++],
      units = w.units.filter(
        (e) => e.owner === cmd.player && cmd.ids.includes(e.id) && e.hp > 0,
      ),
      e = units[0];
    if (cmd.kind === "skip") {
      w.tribute = true;
      continue;
    }
    if (!e) continue;
    const { value = 0, tile = -1, key = "", mode = "IDLE", target = -1 } = cmd;
    function feedback(message: string, ok = true) {
      if (!cmd.player) {
        w.feedback = message;
        w.feedbackId++;
        fx(w, e, "", ok ? "create" : "denied");
      }
    }
    if (cmd.kind === "buy") {
      const need = missing(w, e, key);
      if (need.length) {
        feedback("Necesitas " + need.join(" y "), false);
        continue;
      }
      const [n, max] = pop(w, e.owner);
      if (defs[key] && !defs[key].building && n >= max) {
        feedback("Población al límite · Construye una casa", false);
        continue;
      }
      if (!buy(w, e, key, tile)) {
        feedback(
          tile < 0
            ? "Faltan recursos o espacio en la cola"
            : "Revisa el terreno y los recursos",
          false,
        );
        continue;
      }
      if (tile >= 0)
        for (const a of units.slice(1))
          if (a.type === "Aldeano") order(a, "BUILDING", tile, w.serial);
      feedback(key + (tile >= 0 ? " en construcción" : " en cola"));
    } else if (cmd.kind === "cancel") {
      if (cancel(w, e, value)) feedback("Producción cancelada");
    } else if (cmd.kind === "market") {
      const ok = market(w, e.owner, value, !!cmd.target);
      feedback(ok ? "Intercambio realizado" : "Recursos insuficientes", ok);
    } else if (cmd.kind === "order") {
      const movers: Entity[] = [];
      for (const a of units) {
        if (a.building || a.inside) continue;
        if (cmd.append && a.order !== "IDLE") {
          a.planned.push({ mode, goal: tile, target });
          continue;
        }
        a.planned = [];
        a.anchor = -1;
        if (mode === "MOVE" || mode === "ADVANCE" || mode === "PATROL")
          movers.push(a);
        else order(a, mode, tile, target);
      }
      if (
        movers.length &&
        (mode === "MOVE" || mode === "ADVANCE" || mode === "PATROL")
      )
        group(movers, point(tile), value, mode);
    } else
      for (const a of units) {
        if (cmd.kind === "kill") a.hp = 0;
        if (cmd.kind === "stance") {
          a.stance = value;
          a.anchor = index(a);
        }
        if (cmd.kind === "rally") a.rally = tile;
        if (cmd.kind === "release") a.inside = 0;
      }
  }
}
