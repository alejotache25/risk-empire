import { useState, useRef, useEffect } from "react";
import { create } from "zustand";
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Menu,
  Network,
  Users,
  UserRound,
  Shield,
  Swords,
  Flag,
  BookOpen,
  ChevronsRight,
  Footprints,
  Target,
} from "lucide-react";
import { type Battle, SaveManager } from "../core/SaveManager";
import { Controller, keys } from "./controller";
import { ai } from "../sim/aiRts";
import { step, Clock } from "../sim/simulation";
import { market } from "../sim/orders";
import { visible } from "../sim/ecs";
import { render, art } from "../render/rtsRenderer";
import { mini } from "../render/minimapRenderer";
import {
  audio,
  config,
  persist,
  sounds,
  startAudio,
} from "../audio/AudioEngine";
import { ages } from "../data/ages";
import { defs, resources } from "../data/unitBuildingDefs";
import { upgrades } from "../data/techs";
import { civs } from "../data/civs";
import { catalog, pop } from "../sim/production";
import { Options } from "./Options";
import { Guide } from "../components/shared/Menu";
const useHud = create(() => ({ version: 0 }));
const iconCache = new Map<string, string>();
function portrait(k: string, color = "#236ecc", age = 0) {
  const id = k + color + age;
  if (!iconCache.has(id))
    iconCache.set(id, art.sprite(k, color, age).toDataURL());
  return iconCache.get(id);
}
function info(k: string) {
  const d = defs[k],
    v = catalog[k],
    desc =
      upgrades.find((u) => u[0] === k)?.[4] ??
      (
        {
          Forja: "+1 ataque",
          Malla: "+1 defensa física y de proyectil",
          Carretilla: "Aumenta carga y velocidad",
          Bastiones: "+3 resistencia contra asedio",
          Cultivo: "Recolección de comida más rápida",
          Élite: "+25% vida y +2 daño",
        } as Record<string, string>
      )[k];
  return (
    k +
    " · " +
    v.cost
      .map((n, i) => (n ? n + " " + resources[i] : ""))
      .filter(Boolean)
      .join(" · ") +
    " · " +
    v.trainTime +
    " s · " +
    (d
      ? "Vida " + d.maxHp + " · Ataque " + d.attack
      : (desc ?? "Avanzar de edad"))
  );
}
export function Arena({
  battle,
  finish,
}: {
  battle: Battle;
  finish: (r: number) => void;
}) {
  const { w } = battle,
    [u] = useState(() => new Controller(w, battle.settings?.speed)),
    c = u.c,
    canvas = useRef<HTMLCanvasElement>(null),
    map = useRef<HTMLCanvasElement>(null);
  useHud((s) => s.version);
  useEffect(() => {
    startAudio();
    sounds.emit("age");
    const el = canvas.current!,
      m = map.current!,
      release = u.bind(el, m),
      clock = new Clock();
    let last = performance.now(),
      hud = 0,
      frame = 0,
      lastSave = last,
      frames = 0,
      sample = last,
      seen = false,
      age = w.sides[0].age,
      alert = w.alert;
    function loop(now: number) {
      const dt = (now - last) / 1000;
      last = now;
      c.width = el.clientWidth;
      c.height = el.clientHeight;
      c.weather = config.weather;
      if (!u.panel) u.pan(Math.min(0.05, dt));
      const alpha = clock.advance(dt, u.paused || u.panel ? 0 : u.speed, () => {
        if (w.winner < 0) {
          step(w);
          if (w.tick % 30 === 0) ai(w);
        }
      });
      if (w.winner >= 0) {
        finish(w.winner);
        return;
      }
      if (now - lastSave > 60000) {
        SaveManager.write(battle);
        lastSave = now;
        u.msg("Partida guardada");
      }
      if (!seen && w.units.some((e) => e.owner && visible(w, e))) {
        u.msg("Avistamos al enemigo");
        seen = true;
      }
      if (age !== w.sides[0].age) {
        age = w.sides[0].age;
        u.msg("Nueva edad · " + ages[age]);
      }
      if (alert !== w.alert) {
        alert = w.alert;
        u.msg("¡Nos atacan! · Espacio para acudir");
      }
      render(el, w, c, alpha);
      audio(w, c.x / 48);
      frames++;
      if (now - sample >= 1000) {
        c.fps = Math.round((frames * 1000) / (now - sample));
        frames = 0;
        sample = now;
      }
      if (now - hud >= 100) {
        hud = now;
        mini(m, w, c, u.mapMode);
        useHud.setState((s) => ({ version: s.version + 1 }));
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      release();
    };
  }, []);
  const list = u.list,
    e = list[0],
    s = w.sides[0],
    color = civs[s.civ].color,
    population = pop(w, 0),
    inside = w.units.filter((a) => a.inside === e?.id);
  const panel = (k: string) => (u.panel = k);
  const save = () => {
    SaveManager.write(battle);
    u.msg("Partida guardada");
    panel("");
  };
  const page = u.page * 8 < u.actions.length ? u.page : 0;
  return (
    <main className="arena">
      <header>
        {[1, 0, 2, 3].map((i) => (
          <span className="stock" title={resources[i]} key={i}>
            <img src={portrait(["Bayas", "Roble", "Oro", "Piedra"][i])} />
            {Math.floor(s.stock[i])}
          </span>
        ))}
        <span title="Población">
          <Users />
          {population.join("/")}
        </span>
        <button title="Aldeano inactivo (.)" onClick={() => u.idle()}>
          <UserRound />
          {
            w.units.filter(
              (a) =>
                !a.owner &&
                !a.inside &&
                a.type === "Aldeano" &&
                a.order === "IDLE",
            ).length
          }
        </button>
        <strong className="era">✦ &nbsp; {ages[s.age]} &nbsp; ✦</strong>
        <button
          onClick={() =>
            (u.speed = u.speed === 1 ? 1.5 : u.speed === 1.5 ? 2 : 1)
          }
        >
          {u.speed}×
        </button>
        <button
          title={u.paused ? "Reanudar" : "Pausa (P)"}
          onClick={() => (u.paused = !u.paused)}
        >
          {u.paused ? <Play /> : <Pause />}
        </button>
        <button
          title="Árbol tecnológico"
          onClick={() => panel("Árbol tecnológico")}
        >
          <Network />
        </button>
        <button
          title="Audio"
          onClick={() => {
            config.mute = !config.mute;
            persist();
          }}
        >
          {config.mute ? <VolumeX /> : <Volume2 />}
        </button>
        <button title="Menú" onClick={() => panel("Menú")}>
          <Menu /> Menú
        </button>
      </header>
      <canvas className="field" ref={canvas} />
      {(u.paused || u.mode || w.tick < u.until) && (
        <div className="notice">
          {u.paused
            ? "Pausa · P para reanudar"
            : u.mode
              ? u.mode + " · Clic para confirmar"
              : u.message}
        </div>
      )}
      <section className="dock">
        <div className="details">
          {e ? (
            <>
              <h3>
                {e.type} {list.length > 1 ? " · " + list.length : ""}
              </h3>
              {list.length > 1 ? (
                <div className="muster">
                  {list.map((a) => (
                    <button
                      key={a.id}
                      title={a.type}
                      onClick={() => (c.selection = [a.id])}
                    >
                      <img src={portrait(a.type, color, s.age)} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="unit">
                  <img src={portrait(e.type, color, s.age)} />
                  <div>
                    <progress value={e.hp} max={e.maxHp} />
                    <br />
                    {Math.ceil(e.hp)} / {Math.ceil(e.maxHp)}
                    <span>
                      <Swords />
                      {e.attack} <Shield />
                      {e.meleeArmor}/{e.pierceArmor}
                    </span>
                    <span>
                      <Target />
                      {e.range}
                      <Footprints />
                      {e.speed.toFixed(1)}
                    </span>
                  </div>
                </div>
              )}
              {e.progress < 1 && (
                <span>Obra {Math.floor(e.progress * 100)}%</span>
              )}
              {e.load > 0 && resources[e.kind] + " " + e.load}
              {e.queue.length > 0 && (
                <div>
                  {population[0] >= population[1] && defs[e.queue[0]]
                    ? "Necesitas casas · "
                    : ""}
                  {e.queue.join(" · ")}{" "}
                  <progress
                    value={e.timer}
                    max={catalog[e.queue[0]].trainTime * 60}
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <h3>{civs[s.civ].name}</h3>Selecciona una unidad o un edificio.
              <p>Pulsa H para volver a la ciudad.</p>
            </>
          )}
        </div>
        <div className="commands">
          <div className="gridOrders">
            {u.actions.slice(page * 8, page * 8 + 8).map((k, i) => (
              <button
                key={k}
                title={info(k)}
                disabled={e.progress < 1}
                onClick={() => u.action(k)}
              >
                <small>{keys[i]}</small>
                {defs[k] ? (
                  <img src={portrait(k, color, s.age)} />
                ) : (
                  <BookOpen />
                )}
                {k}
              </button>
            ))}
            {e && !e.building && (
              <>
                <button onClick={() => (u.mode = "Avance")}>
                  <Swords />
                  Avance
                </button>
                <button onClick={() => (u.mode = "Patrulla")}>
                  <Flag />
                  Patrulla
                </button>
                <button onClick={() => u.stop()}>Parar</button>
                <button onClick={() => (u.formation = (u.formation + 1) % 3)}>
                  {["Línea", "Cuadro", "Flanqueo"][u.formation]}
                </button>
                <button
                  onClick={() => {
                    const n = (e.stance + 1) % 4;
                    list.forEach((a) => (a.stance = n));
                  }}
                >
                  {
                    ["Agresivo", "Defensivo", "Mantener", "Sin atacar"][
                      e.stance
                    ]
                  }
                </button>
              </>
            )}
            {u.actions.length > 8 && (
              <button
                onClick={() =>
                  (u.page = (page + 1) % Math.ceil(u.actions.length / 8))
                }
              >
                <ChevronsRight />
                Más
              </button>
            )}
            {e?.building && (
              <button onClick={() => (u.mode = "Reunión")}>
                <Flag />
                Reunión
              </button>
            )}
            {inside.length > 0 && (
              <button onClick={() => inside.forEach((a) => (a.inside = 0))}>
                Salir ({inside.length})
              </button>
            )}
            {e?.type === "Mercado" &&
              e.progress === 1 &&
              [0, 1, 3].flatMap((r) =>
                [true, false].map((b) => (
                  <button
                    key={r + String(b)}
                    onClick={() =>
                      u.msg(
                        market(w, 0, r, b)
                          ? "Intercambio realizado"
                          : "Recursos insuficientes",
                      )
                    }
                  >
                    {b ? "Comprar" : "Vender"} {resources[r]} ·{" "}
                    {Math.round(w.prices[r] * (b ? 1.25 : 0.75))} oro
                  </button>
                )),
              )}
          </div>
        </div>
        <div className="mini">
          <canvas ref={map} width="640" height="360" />
          <button onClick={() => (u.mapMode = (u.mapMode + 1) % 3)}>
            {["Estándar", "Económico", "Militar"][u.mapMode]}
          </button>
        </div>
      </section>
      {u.panel && (
        <div className="veil">
          <article className={u.panel === "Árbol tecnológico" ? "tree" : ""}>
            <button className="close" onClick={() => panel("")}>
              ✕
            </button>
            {u.panel === "Menú" ? (
              <>
                <h2>Consejo de guerra</h2>
                <div className="menuList">
                  <button
                    className="gold"
                    onClick={() => {
                      u.paused = false;
                      panel("");
                    }}
                  >
                    Reanudar
                  </button>
                  <button onClick={save}>Guardar partida</button>
                  <button onClick={() => panel("Opciones")}>Opciones</button>
                  <button onClick={() => panel("Ayuda")}>Cómo jugar</button>
                  {!battle.settings && (
                    <button onClick={() => finish(2)}>
                      Resolver con dados
                    </button>
                  )}
                  <button onClick={() => finish(3)}>Retirada</button>
                  <button
                    onClick={() => {
                      save();
                      finish(4);
                    }}
                  >
                    Guardar y salir
                  </button>
                </div>
              </>
            ) : u.panel === "Opciones" ? (
              <Options />
            ) : u.panel === "Ayuda" ? (
              <Guide />
            ) : u.panel === "Demoler" ? (
              <>
                <h2>Eliminar selección</h2>
                <p>Se perderán {list.length} unidades o edificios.</p>
                <button
                  onClick={() => {
                    list.forEach((a) => (a.hp = 0));
                    panel("");
                  }}
                >
                  Confirmar
                </button>
              </>
            ) : (
              <>
                <h2>Árbol tecnológico</h2>
                <p>
                  {civs[s.civ].bonus} · Unidad exclusiva de castillo:{" "}
                  {civs[s.civ].unit}
                </p>
                <div className="branches">
                  {ages.map((a, j) => (
                    <section key={j}>
                      <h3>{a}</h3>
                      {Object.keys(catalog)
                        .filter(
                          (k) =>
                            catalog[k].age === j &&
                            (!defs[k] ||
                              defs[k].producer !== "Castillo" ||
                              k === civs[s.civ].unit),
                        )
                        .map((k) => (
                          <div key={k} title={info(k)}>
                            {s.tech.includes(k) ? "✓ " : ""}
                            {k}
                            <small>{catalog[k].producer}</small>
                          </div>
                        ))}
                    </section>
                  ))}
                </div>
              </>
            )}
          </article>
        </div>
      )}
    </main>
  );
}
