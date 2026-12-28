import { Factions } from "./Aravon";
import { useState } from "react";
import { civs } from "../data/civs";
import { defaults, maps, type Settings } from "../data/maps";
import { chapter } from "../data/campaign";
import { ages } from "../data/ages";
import type { World } from "../sim/ecs";
import { art } from "../render/rtsRenderer";
import { pop } from "../sim/production";
export function Story({ next }: { next: () => void }) {
  return (
    <div className="story">
      <h2>{chapter.name}</h2>
      <img src={art.sprite("Monje", "#987432", 3).toDataURL()} />
      <p>{chapter.story}</p>
      <svg viewBox="0 0 380 94">
        <path
          d="M8 24 Q67 81 125 23 T245 53 T367 25"
          stroke="#623e22"
          fill="none"
          strokeDasharray="4 5"
        />
        {["Valdoria", "Nácar", "Oriente"].map((s, i) => (
          <g
            key={i}
            transform={
              "translate(" + (70 + i * 118) + " " + (i % 2 ? 22 : 50) + ")"
            }
          >
            <path
              fill="#705c31"
              d="M-28 3L-19 -15 -8 -6 4 -18 29 -5 20 8 0 12Z"
            />
            <text y="33" textAnchor="middle" fontFamily="Georgia">
              {s}
            </text>
          </g>
        ))}
      </svg>
      <b>Objetivo principal</b>
      <p>
        Unifica las seis regiones o cumple la misión que te asigne el consejo.
      </p>
      <b>Objetivo secundario</b>
      <p>{chapter.secondary}</p>
      <button className="gold w-full" onClick={next}>
        Reunir el consejo
      </button>
    </div>
  );
}
export function Setup({ play }: { play: (v: Settings) => void }) {
  const [v, set] = useState(defaults);
  return (
    <>
      <h2>Escaramuza</h2>
      <Factions v={v} set={set} />
      <div className="settings">
        {(
          [
            ["biome", "Terreno", maps],
            [
              "ffa",
              "Participantes",
              [
                "Duelo",
                "3 · Todos contra todos",
                "4 · Todos contra todos",
                "5 · Todos contra todos",
                "6 · Todos contra todos",
              ],
            ],
            [
              "objective",
              "Victoria",
              ["Conquista", "Faro · 5 min", "Reliquias · 2 min"],
            ],
            ["startAge", "Era inicial", ages],
            ["limit", "Población", ["50", "75", "100"]],
            ["size", "Tamaño", ["40 × 40", "48 × 48", "56 × 56"]],

            [
              "difficulty",
              "Rival",
              [
                "Fácil",
                "Normal",
                "Duro · +15% recolección",
                "Leyenda · +15% vida y recursos",
              ],
            ],
            ["stock", "Reservas", ["Escasas", "Normales", "Abundantes"]],
            ["speed", "Velocidad", ["1×", "1.5×", "2×"]],
          ] as [Exclude<keyof Settings, "edits">, string, string[]][]
        ).map(([k, title, a]) => (
          <label key={k}>
            {title}
            <select
              value={v[k]}
              onChange={(e) => set({ ...v, [k]: +e.target.value })}
            >
              {a.map((n, j) => (
                <option
                  key={n}
                  value={
                    k === "limit"
                      ? 50 + 25 * j
                      : k === "size"
                        ? 40 + j * 8
                        : k === "speed"
                          ? 1 + j * 0.5
                          : j
                  }
                >
                  {n}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Semilla
          <input
            type="number"
            value={v.seed}
            onChange={(e) => set({ ...v, seed: +e.target.value | 0 })}
          />
        </label>
      </div>
      <button className="gold w-full" onClick={() => play(v)}>
        Iniciar escaramuza
      </button>
    </>
  );
}
export function Results({
  w,
  result,
  retry,
  next,
  nextChapter,
}: {
  nextChapter?: (ally?: number) => void;
  w: World;
  result: number;
  retry: () => void;
  next: () => void;
}) {
  const [i, set] = useState(0);
  return (
    <div className="veil">
      <article className="results">
        <h2>{["Victoria", "Derrota", "Dados", "Retirada"][result]}</h2>
        <p>
          {w.reason ||
            (result === 1
              ? "Protege a los aldeanos y usa el terreno elevado."
              : "")}
        </p>
        <p>
          {Math.floor(w.tick / 3600)} min {Math.floor(w.tick / 60) % 60} s ·{" "}
          {w.sides[0].relics
            ? "Reliquia custodiada"
            : "Sin reliquias en custodia"}
        </p>
        <nav>
          {["Militar", "Economía", "Tecnología", "Sociedad", "Cronología"].map(
            (k, j) => (
              <button
                key={k}
                className={i === j ? "gold" : ""}
                onClick={() => set(j)}
              >
                {k}
              </button>
            ),
          )}
        </nav>
        {w.sides.map((s, p) => (
          <section key={p}>
            <h3>{civs[s.civ].name}</h3>
            {
              [
                Object.entries(s.losses)
                  .map(([k, n]) => k + " −" + n)
                  .join(" · ") +
                  " | " +
                  s.kills +
                  " bajas causadas · " +
                  w.units.filter(
                    (e) => e.owner === p && !e.building && e.type !== "Aldeano",
                  ).length +
                  " combatientes vivos",
                s.collected
                  .map((v) => Math.round((v * 3600) / Math.max(w.tick, 1)))
                  .join(" / ") +
                  " por minuto · grano, madera, ámbar y piedra rúnica",
                s.ageTimes
                  .map((t, i) => ages[i] + " " + Math.floor(t / 3600) + " min")
                  .join(" · ") +
                  " · " +
                  s.tech.join(", "),
                s.trained +
                  " entrenados · Población " +
                  pop(w, p).join("/") +
                  " · " +
                  s.relics +
                  " reliquias",
                "Población cada 10 segundos",
              ][i]
            }
          </section>
        ))}
        {i === 4 && (
          <svg viewBox="0 0 500 110">
            {w.sides.map((_, p) => (
              <polyline
                key={p}
                points={[
                  w.sides.map(() => 4),
                  ...w.history,
                  w.sides.map((_, j) => pop(w, j)[0]),
                ]
                  .map(
                    (r, j) =>
                      (j * 490) / (w.history.length + 1) + "," + (105 - r[p]),
                  )
                  .join(" ")}
                fill="none"
                stroke={civs[w.sides[p].civ].color}
                strokeWidth="3"
              />
            ))}
          </svg>
        )}
        <nav>
          {nextChapter &&
            (w.mission === 4 || w.mission === 11 ? (
              (w.mission === 4
                ? ["Aliarse con Solmira", "Aliarse con los Brumosos"]
                : ["Encender el Faro", "Apagar el Faro"]
              ).map((label, i) => (
                <button key={label} onClick={() => nextChapter(i)}>
                  {label}
                </button>
              ))
            ) : (
              <button onClick={() => nextChapter()}>Siguiente misión</button>
            ))}
          <button onClick={retry}>Reintentar</button>
          <button className="gold" onClick={next}>
            Continuar
          </button>
        </nav>
      </article>
    </div>
  );
}
