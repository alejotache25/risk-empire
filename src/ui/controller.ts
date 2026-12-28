import { point, dist, index, type Point } from "../sim/mapGen";
import { type Entity, type World, order, visible, reach } from "../sim/ecs";
import { buy, choices, fits } from "../sim/production";
import { enqueue, type Input } from "../sim/commands";
import type { Order } from "../sim/ecs";
import { defs } from "../data/unitBuildingDefs";
import { sizes } from "../data/buildings";
import { View } from "../render/rtsRenderer";
import { config, sounds } from "../audio/AudioEngine";
export const keys = "qwerasdf";
const cursors = ["⚔", "🪓", "⛏", "⚒", "✋", "🏹"].map(
  (s) =>
    'url("data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><text x="1" y="23" fill="#ffde85" font-size="22">' +
        s +
        "</text></svg>",
    ) +
    '") 4 4,pointer',
);
export class Controller {
  replay = false;
  issue(input: Input, units = this.list) {
    if (!this.replay)
      enqueue(
        this.w,
        units.map((e) => e.id),
        input,
      );
  }
  c: View;
  paused = false;
  panel = "";
  mode = "";
  formation = 0;
  mapMode = 0;
  cycle = 0;
  message = "Selecciona una unidad y haz clic derecho para darle una orden";
  until = 0;
  groups: Record<string, number[]> = {};
  held = new Map<string, number>();
  edge = { x: 0, y: 0 };
  page = 0;
  lastGroup = "";
  lastTime = 0;
  constructor(
    public w: World,
    public speed = 1,
  ) {
    this.c = new View(w);
    this.c.selection = [
      w.units.find((e) => !e.owner && e.type === "Ciudad")!.id,
    ];
  }
  get list() {
    return this.w.units.filter(
      (u) => !u.inside && !u.owner && this.c.selection.includes(u.id),
    );
  }
  get actions() {
    const e = this.list[0];
    return e ? choices(this.w, e) : [];
  }
  msg(s: string) {
    this.message = s;
    this.until = this.w.tick + 215;
  }
  focus(p: Point) {
    this.c.center(p);
    this.edge = { x: 0, y: 0 };
  }
  idle() {
    const a = this.w.units.filter(
      (e) =>
        !e.inside && !e.owner && e.type === "Aldeano" && e.order === "IDLE",
    );
    const e = a[this.cycle++ % a.length];
    if (e) {
      this.focus(e);
      this.c.selection = [e.id];
      this.page = 0;
    } else this.msg("Todos los aldeanos están ocupados");
  }
  stop() {
    this.mode = "";
    this.c.preview = undefined;
    this.issue({ kind: "order", mode: "IDLE" });
    this.msg("Orden cancelada");
  }
  action(k: string) {
    const e = this.list[0];
    if (!e || !k || e.progress < 1) return;
    if (defs[k]?.building) {
      this.mode = k;
      this.msg("Elige ubicación · Esc cancela");
    } else this.issue({ kind: "buy", key: k }, [e]);
  }
  target(p: Point) {
    const w = this.w,
      i = index(p),
      seen = w.fog[i] === 2;
    const screen = this.c.screen(p);
    const b =
      w.units
        .filter((e) => visible(w, e) && !e.building)
        .find((e) => {
          const q = this.c.screen(e);
          return (
            Math.abs(q.x - screen.x) < 15 * this.c.zoom &&
            q.y - screen.y >= -6 &&
            q.y - screen.y < 44 * this.c.zoom
          );
        }) ??
      w.units
        .filter(
          (e) => visible(w, e) && reach(p, e) < (e.building ? 0.74 : 0.63),
        )
        .sort((a, b) => reach(p, a) - reach(p, b))[0];
    const animal = seen ? w.animals.find((a) => dist(a, p) < 0.72) : undefined;
    const targetIndex = b?.type === "Granja" ? index(b) : i;
    const node = seen ? w.nodes.get(targetIndex) : undefined;
    return {
      i,
      b,
      node,
      animal,
      icon: b?.owner
        ? this.list.some((u) => u.range > 3)
          ? 5
          : 0
        : b?.building
          ? b.progress < 1 || b.hp < b.maxHp
            ? 3
            : 4
          : animal
            ? 0
            : node
              ? node.kind > 1
                ? 2
                : 1
              : w.relics.includes(i)
                ? 4
                : -1,
    };
  }
  command(p: Point, append = false) {
    if (!this.c.valid(p)) return;
    const { w, c } = this,
      { i, b, node, animal } = this.target(p),
      a = this.list;
    if (!a.length) return;
    let color = "#85ff93";
    const movers: Entity[] = [];
    const send = (e: Entity, mode: Order, tile: number, target = -1) =>
      this.issue({ kind: "order", mode, tile, target, append }, [e]);
    for (const e of a) {
      const worker = e.type === "Aldeano";
      if (e.building) {
        this.issue({ kind: "rally", tile: i }, [e]);
        continue;
      }
      if (this.mode === "Patrulla" || this.mode === "Avance") movers.push(e);
      else if (b?.owner) {
        send(e, "ATTACK", i, b.id);
        color = "#ff553a";
      } else if (e.type === "Monje" && w.relics.includes(i))
        send(e, "RELIC", i);
      else if (worker && b?.building && (b.progress < 1 || b.hp < b.maxHp))
        send(e, b.progress < 1 ? "BUILDING" : "REPAIRING", i, b.id);
      else if (worker && (b?.type === "Ciudad" || b?.type === "Torre"))
        send(e, "GARRISON", i, b.id);
      else if (worker && animal) send(e, "HUNT", i, animal.id);
      else if (worker && node) {
        send(e, "MOVING_TO_RESOURCE", b?.type === "Granja" ? index(b) : i);
        color = "#ffd462";
      } else movers.push(e);
    }
    if (movers.length)
      this.issue(
        {
          kind: "order",
          value: this.formation,
          tile: i,
          append,
          mode:
            this.mode === "Patrulla"
              ? "PATROL"
              : this.mode === "Avance"
                ? "ADVANCE"
                : "MOVE",
        },
        movers,
      );
    c.pulse = { ...p, time: performance.now(), color };
    c.preview = undefined;
    this.mode = "";
    sounds.emit("order");
  }
  pan(dt: number) {
    const held = (s: string) =>
      Number(
        this.held.has(s) &&
          (s.length > 1 || performance.now() - this.held.get(s)! > 150),
      );
    this.c.pan(
      (held("arrowright") +
        held("d") -
        held("arrowleft") -
        held("a") +
        this.edge.x) *
        dt *
        620,
      (held("arrowdown") +
        held("s") -
        held("arrowup") -
        held("w") +
        this.edge.y) *
        dt *
        620,
    );
  }
  bind(el: HTMLCanvasElement, m: HTMLCanvasElement) {
    const { w, c } = this;
    let drag = false,
      pan = false;
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerdown = (e) => {
      if (this.panel) return;
      el.setPointerCapture(e.pointerId);
      const x = e.offsetX,
        y = e.offsetY,
        p = c.at(x, y);
      if (e.button === 1) {
        pan = true;
        return;
      }
      if (e.button === 2) {
        if (defs[this.mode]?.building) {
          this.mode = "";
          c.preview = undefined;
          return;
        }
        this.command(p, e.shiftKey);
        return;
      }
      if (this.mode) {
        if (!defs[this.mode]) {
          this.command(p, e.shiftKey);
          return;
        }
        const a = this.list,
          i = index(p);
        if (c.valid(p) && a[0] && fits(w, this.mode, i, 0)) {
          this.issue({ kind: "buy", key: this.mode, tile: i });
          this.mode = "";
          this.msg("Construcción iniciada");
          c.preview = undefined;
        } else this.msg("Faltan recursos o la ubicación está bloqueada");
        return;
      }
      drag = true;
      c.box = [x, y, 0, 0];
    };
    el.onpointermove = (e) => {
      const x = e.offsetX,
        y = e.offsetY,
        p = c.at(x, y);
      if (pan) c.pan(-e.movementX, -e.movementY);
      if (drag && c.box) {
        c.box[2] = x - c.box[0];
        c.box[3] = y - c.box[1];
      }
      if (config.edge && !pan && !drag)
        this.edge = {
          x: x < 9 ? -1 : x > c.width - 9 ? 1 : 0,
          y: y < 6 ? -1 : y > c.height - 6 ? 1 : 0,
        };
      const n = sizes[this.mode];
      if (n) {
        const a = point(index(p)),
          d = n % 2 ? 0 : 0.5;
        c.preview = {
          x: a.x + d,
          y: a.y + d,
          size: n,
          ok: fits(w, this.mode, index(p), 0),
        };
      }
      el.style.cursor = n
        ? "crosshair"
        : (cursors[this.target(p).icon] ?? "default");
    };
    el.onpointerleave = () => {
      this.edge = { x: 0, y: 0 };
      c.preview = undefined;
    };
    el.onpointerup = (e) => {
      pan = false;
      if (!drag || !c.box) return;
      const [x, y, a, b] = c.box,
        own = w.units.filter((u) => !u.owner && !u.inside);
      let list = own.filter((u) => {
        const p = c.screen(u);
        return (
          !u.building &&
          (p.x - x) * (p.x - x - a) <= 0 &&
          (p.y - y) * (p.y - y - b) <= 0
        );
      });
      if (Math.hypot(a, b) < 6) {
        const hit = this.target(c.at(x, y)).b;
        list =
          hit && !hit.owner
            ? [hit]
            : own
                .filter((u) => {
                  const p = c.screen(u);
                  return (
                    Math.abs(x - p.x) < (u.building ? 41 : 15) * c.zoom &&
                    p.y - y >= 0 &&
                    p.y - y < (u.building ? 95 : 45) * c.zoom
                  );
                })
                .slice(0, 1);
      } else if (list.some((u) => u.type !== "Aldeano"))
        list = list.filter((u) => u.type !== "Aldeano");
      const ids = list.map((u) => u.id);
      c.selection = e.shiftKey
        ? [
            ...c.selection.filter((i) => !ids.includes(i)),
            ...ids.filter((i) => !c.selection.includes(i)),
          ]
        : ids;
      c.box = undefined;
      drag = false;
      this.page = 0;
    };
    el.ondblclick = () => {
      const e = this.list[0];
      if (e)
        c.selection = w.units
          .filter((u) => {
            const p = c.screen(u);
            return (
              !u.owner &&
              !u.inside &&
              u.type === e.type &&
              p.x >= 0 &&
              p.y >= 0 &&
              p.x < c.width &&
              p.y < c.height
            );
          })
          .map((u) => u.id);
    };
    el.onwheel = (e) => {
      e.preventDefault();
      c.anchor = { x: e.offsetX - c.width / 2, y: e.offsetY - c.height / 2 };
      c.target = Math.max(
        0.8,
        Math.min(1.2, c.target * Math.exp(-e.deltaY * 0.0015)),
      );
    };
    m.onpointerdown = m.onpointermove = (e) => {
      if (e.buttons === 1) {
        m.setPointerCapture(e.pointerId);
        const x = e.offsetX / m.clientWidth - 0.5,
          y = e.offsetY / m.clientHeight;
        this.focus({ x: 56 * (y + x), y: 56 * (y - x) });
      }
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.repeat) return;
      if (k === "escape") {
        if (this.panel) this.panel = "";
        else if (this.mode) {
          this.mode = "";
          c.preview = undefined;
        } else this.panel = "Menú";
        return;
      }
      if (this.panel) return;
      this.held.set(k, performance.now());
      if (k === "p" || k === "f3") {
        e.preventDefault();
        this.paused = !this.paused;
      }
      if (k === "f9") {
        e.preventDefault();
        c.debug = !c.debug;
      }
      if (k === " ") {
        e.preventDefault();
        this.focus(point(w.location));
      }
      if (k === "h") {
        this.focus(point(w.base));
        c.selection = w.units
          .filter((u) => !u.owner && u.type === "Ciudad")
          .map((u) => u.id);
        this.page = 0;
      }
      if (k === ".") this.idle();
      if (k === "delete" && this.list.length) this.panel = "Demoler";
      if (/^[1-9]$/.test(k)) {
        e.preventDefault();
        if (e.ctrlKey) {
          this.groups[k] = e.shiftKey
            ? [...new Set([...(this.groups[k] ?? []), ...c.selection])]
            : [...c.selection];
          this.msg("Grupo " + k + " guardado");
        } else {
          c.selection = this.groups[k] ?? [];
          if (
            this.lastGroup === k &&
            performance.now() - this.lastTime < 400 &&
            this.list[0]
          )
            this.focus(this.list[0]);
          this.lastTime = performance.now();
          this.lastGroup = k;
          this.page = 0;
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(),
        t = this.held.get(k);
      this.held.delete(k);
      if (
        this.panel ||
        !t ||
        k.length !== 1 ||
        !keys.includes(k) ||
        ("wasd".includes(k) && performance.now() - t > 150)
      )
        return;
      const act =
        this.actions[
          keys.indexOf(k) +
            (this.page * 8 < this.actions.length ? this.page * 8 : 0)
        ];
      if (act) this.action(act);
      else if (k === "a") this.mode = "Avance";
      else if (k === "s") this.stop();
    };
    const blur = () => {
      this.held.clear();
      this.edge = { x: 0, y: 0 };
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }
}
