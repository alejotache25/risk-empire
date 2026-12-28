import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { Volume2, VolumeX, Pause, UserRound, Shield } from "lucide-react";
import { defs, resources } from "../../data/unitBuildingDefs";
import { ages } from "../../data/techTree";
import { type World, order, visible } from "../../engine/rts/ecs";
import { Clock, step } from "../../engine/rts/simulation";
import { buy, pop, choices, catalog } from "../../engine/rts/production";
import { point, index, dist, N } from "../../engine/rts/mapGen";
import { render, type View } from "../../render/rtsRenderer";
import { mini } from "../../render/minimapRenderer";
import { audio, enable } from "../../render/audioEngine";
const useHud = create(() => ({ version: 0 }));
const clamp = (x: number) => Math.max(0, Math.min(55, x));
const hot = "qertyuiopf";
export function Arena({
  w,
  ai,
  finish,
}: {
  w: World;
  ai: (w: World) => void;
  finish: (result: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    map = useRef<HTMLCanvasElement>(null);
  const [c] = useState(
    () =>
      ({
        x: 8,
        y: 8,
        z: 41,
        width: 1,
        height: 1,
        selection: [w.units.find((e) => !e.owner && e.type === "Ciudad")!.id],
      }) as View,
  );
  const [ui] = useState(() => ({
    speed: 1,
    last: 1,
    mute: false,
    mode: "",
    msg: "Destruye la ciudad enemiga al sureste",
    cycle: 0,
  }));
  useHud((s) => s.version);
  const selected = () =>
    w.units.filter((e) => !e.owner && c.selection.includes(e.id));
  function idle() {
    const a = w.units.filter(
        (e) => !e.owner && e.type === "Aldeano" && e.order === "IDLE",
      ),
      e = a[ui.cycle++ % a.length];
    if (e) {
      c.selection = [e.id];
      c.x = e.x;
      c.y = e.y;
    }
  }
  function action(k: string) {
    const e = selected()[0];
    if (!e || !k || e.progress < 1) return;
    if (defs[k]?.building) {
      ui.mode = k;
      ui.msg = "Clic en una casilla libre para construir · Esc cancela";
    } else
      ui.msg = buy(w, e, k)
        ? k + " en cola"
        : "Faltan recursos o la cola está llena";
  }
  function pause() {
    if (ui.speed) {
      ui.last = ui.speed;
      ui.speed = 0;
    } else ui.speed = ui.last;
  }
  useEffect(() => {
    enable();
    const el = canvas.current!,
      m = map.current!,
      clock = new Clock(),
      keys = new Map<string, number>(),
      groups: Record<string, number[]> = {};
    let last = performance.now(),
      hud = 0,
      frame = 0,
      zoom = c.z,
      mx = 0,
      my = 0,
      drag = false,
      pan = false;
    const pos = (x: number, y: number) => ({
      x: clamp(c.x + (x - c.width / 2) / c.z),
      y: clamp(c.y + (y - c.height / 2) / c.z),
    });
    const inside = (x: number, y: number) =>
      Math.abs(x - c.x) * c.z < c.width / 2 &&
      Math.abs(y - c.y) * c.z < c.height / 2;
    function command(x: number, y: number, advance = false) {
      const p = pos(x, y),
        i = index(p),
        a = selected(),
        b = w.units
          .filter(
            (e) => visible(w, e) && dist(e, p) < (e.building ? 0.76 : 0.55),
          )
          .sort((a, b) => dist(a, p) - dist(b, p))[0];
      let color = "#6effcc";
      for (const e of a) {
        if (e.building) {
          e.rally = i;
          continue;
        }
        if (advance) order(e, "ADVANCE", i);
        else if (b?.owner) {
          order(e, "ATTACK", i, b.id);
          color = "#ff6549";
        } else if (
          e.type === "Aldeano" &&
          b?.building &&
          (b.progress < 1 || b.hp < b.maxHp)
        )
          order(e, b.progress < 1 ? "BUILDING" : "REPAIRING", i, b.id);
        else if (e.type === "Aldeano" && w.nodes.has(i) && w.fog[i]) {
          order(e, "MOVING_TO_RESOURCE", i);
          color = "#ffce58";
        } else order(e, "MOVE", i);
      }
      c.pulse = { ...p, color, time: performance.now() };
      ui.mode = "";
      ui.msg = "Orden recibida";
    }
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      const x = e.offsetX,
        y = e.offsetY;
      if (e.button === 1) {
        pan = true;
        return;
      }
      if (e.button === 2) {
        command(x, y);
        return;
      }
      if (ui.mode === "A") {
        command(x, y, true);
        return;
      }
      if (ui.mode) {
        const a = selected().filter((e) => e.type === "Aldeano"),
          i = index(pos(x, y));
        if (a.length && buy(w, a[0], ui.mode, i)) {
          for (const u of a.slice(1)) order(u, "BUILDING", i, w.serial);
          ui.mode = "";
          ui.msg = "Construcción iniciada";
        } else ui.msg = "Faltan recursos o la posición está bloqueada";
        return;
      }
      drag = true;
      c.box = [x, y, 0, 0];
    };
    el.onpointermove = (e) => {
      if (pan) {
        c.x -= e.movementX / c.z;
        c.y -= e.movementY / c.z;
      }
      if (drag && c.box) {
        c.box[2] = e.offsetX - c.box[0];
        c.box[3] = e.offsetY - c.box[1];
      }
    };
    el.onpointerup = (e) => {
      pan = false;
      if (!drag || !c.box) return;
      const [x, y, a, b] = c.box,
        p = pos(x, y),
        q = pos(x + a, y + b),
        own = w.units.filter((e) => !e.owner);
      let list = own.filter(
        (u) =>
          !u.building &&
          (u.x - p.x) * (u.x - q.x) <= 0 &&
          (u.y - p.y) * (u.y - q.y) <= 0,
      );
      if (Math.hypot(a, b) < 6)
        list = own
          .filter((u) => dist(u, p) < (u.building ? 1 : 0.67))
          .sort((a, b) => dist(a, p) - dist(b, p))
          .slice(0, 1);
      else if (list.some((u) => u.type !== "Aldeano"))
        list = list.filter((u) => u.type !== "Aldeano");
      c.selection = list.map((u) => u.id);
      c.box = undefined;
      drag = false;
    };
    el.ondblclick = () => {
      const first = selected()[0];
      if (first)
        c.selection = w.units
          .filter((e) => !e.owner && e.type === first.type && inside(e.x, e.y))
          .map((e) => e.id);
    };
    el.onwheel = (e) => {
      e.preventDefault();
      mx = e.offsetX - c.width / 2;
      my = e.offsetY - c.height / 2;
      zoom = Math.min(83, Math.max(16, zoom * Math.exp(-e.deltaY * 0.001)));
    };
    m.onpointerdown = m.onpointermove = (e) => {
      if (e.buttons === 1) {
        m.setPointerCapture(e.pointerId);
        c.x = (e.offsetX / m.clientWidth) * N;
        c.y = (e.offsetY / m.clientHeight) * N;
      }
    };
    function down(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      if (e.repeat) return;
      keys.set(k, performance.now());
      if (k === " ") {
        e.preventDefault();
        pause();
      }
      if (k === "h") {
        c.x = 8;
        c.y = 8;
      }
      if (k === ".") idle();
      if (k === "escape") {
        ui.mode = "";
        ui.msg = "Orden cancelada";
      }
      if (/^[1-9]$/.test(k)) {
        e.preventDefault();
        if (e.ctrlKey) groups[k] = [...c.selection];
        else c.selection = groups[k] ?? [];
      }
      const u = selected()[0];
      if (u && k.length === 1 && hot.includes(k))
        action(choices(w, u)[hot.indexOf(k)]);
    }
    function up(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      if (performance.now() - (keys.get(k) ?? 0) < 185) {
        if (k === "a") {
          ui.mode = "A";
          ui.msg = "Clic para avanzar atacando";
        }
        if (k === "s") {
          ui.mode = "";
          ui.msg = "Unidades detenidas";
          for (const u of selected()) order(u, "IDLE");
        }
      }
      keys.delete(k);
    }
    const blur = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    function loop(now: number) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      c.width = el.clientWidth;
      c.height = el.clientHeight;
      const held = (k: string) =>
        Number(
          keys.has(k) &&
            now - keys.get(k)! > (k === "a" || k === "s" ? 185 : 0),
        );
      const z = c.z + (zoom - c.z) * 0.23;
      c.x = clamp(
        c.x +
          mx * (1 / c.z - 1 / z) +
          dt *
            13 *
            (held("d") + held("arrowright") - held("a") - held("arrowleft")),
      );
      c.y = clamp(
        c.y +
          my * (1 / c.z - 1 / z) +
          dt *
            13 *
            (held("s") + held("arrowdown") - held("w") - held("arrowup")),
      );
      c.z = z;
      const alpha = clock.advance(dt, ui.speed, () => {
        if (w.winner < 0) {
          step(w);
          if (w.tick % 10 === 0) ai(w);
        }
      });
      if (w.winner >= 0) {
        finish(w.winner);
        return;
      }
      render(el, w, c, alpha);
      audio(w, c.x, ui.mute);
      if (now - hud >= 125) {
        hud = now;
        mini(m, w, c);
        useHud.setState((s) => ({ version: s.version + 1 }));
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);
  const list = selected(),
    e = list[0],
    side = w.sides[0],
    population = pop(w, 0);
  return (
    <main className="arena">
      <header>
        {resources.map((r, i) => (
          <span key={r}>
            {r} <b>{Math.floor(side.stock[i])}</b>
          </span>
        ))}
        <b>♟ {population.join("/")}</b>
        <strong>{ages[side.age]}</strong>
        <button title="Aldeano inactivo (.)" onClick={idle}>
          <UserRound />
          {
            w.units.filter(
              (u) => !u.owner && u.order === "IDLE" && u.type === "Aldeano",
            ).length
          }
        </button>
        <button
          onClick={() =>
            (ui.speed = ui.speed === 1 ? 1.5 : ui.speed === 1.5 ? 2 : 1)
          }
        >
          {ui.speed}×
        </button>
        <button onClick={pause}>{ui.speed ? <Pause /> : "Reanudar"}</button>
        <button onClick={() => (ui.mute = !ui.mute)}>
          {ui.mute ? <VolumeX /> : <Volume2 />}
        </button>
        <button onClick={() => finish(2)}>Dados</button>
        <button onClick={() => finish(3)}>Retirada</button>
      </header>
      <canvas
        ref={canvas}
        className="field"
        style={{ cursor: ui.mode ? "cell" : "default" }}
      />
      <div className="notice">
        {!ui.speed ? "PAUSA · " : ""}
        {population[0] >= population[1] ? "Población al límite · " : ""}
        {ui.msg}
      </div>
      <section className="dock">
        <div>
          {e ? (
            <>
              <h3>
                <Shield />
                {e.type} {list.length > 1 ? "× " + list.length : ""}
              </h3>
              <progress value={e.hp} max={e.maxHp} /> {Math.ceil(e.hp)} /{" "}
              {e.maxHp}
              <p>
                Daño {e.attack} · Defensa {e.meleeArmor}/{e.pierceArmor}
              </p>
              {e.type === "Aldeano" && (
                <p>
                  Carga {e.load} · {resources[e.kind]}
                </p>
              )}
              {e.queue.length > 0 && (
                <>
                  <progress
                    value={e.timer}
                    max={catalog[e.queue[0]].trainTime * 20}
                  />
                  {e.queue.join(" · ")}
                </>
              )}
              {list.length > 1 &&
                [...new Set(list.map((u) => u.type))].join(" · ")}
            </>
          ) : (
            "Selecciona una unidad o edificio"
          )}
        </div>
        <div className="orders">
          {e &&
            choices(w, e).map((k, i) => {
              const d = defs[k],
                v = catalog[k];
              return (
                <button
                  key={k}
                  disabled={e.progress < 1}
                  title={
                    v.cost.map((n, j) => resources[j] + " " + n).join(" · ") +
                    " · " +
                    v.trainTime +
                    "s " +
                    (d ? " · Vida " + d.maxHp + " · Daño " + d.attack : "") +
                    " [" +
                    hot[i] +
                    "]"
                  }
                  onClick={() => action(k)}
                >
                  <small>{hot[i]}</small>
                  {k}
                </button>
              );
            })}
        </div>
        <canvas width="336" height="336" ref={map} />
      </section>
    </main>
  );
}
