import { useState, useMemo } from "react";
import { defaults, maps, type Settings, hints } from "../data/maps";
import { missions, story } from "../data/story";
import { generate, point, index } from "../sim/mapGen";
import { art } from "../render/rtsRenderer";
import { colors, civs } from "../data/civs";
export const completed = () =>
  JSON.parse(localStorage.getItem("aravon-progress") || "[]") as number[];
export function campaign(m: number, ally = 0): Settings {
  return {
    ...defaults,
    mission: m,
    ally,
    seed: 802 + m * 43,
    biome: missions[m - 1],
    startAge: m < 5 ? 0 : m < 8 ? 1 : m < 10 ? 2 : 3,
    difficulty: m < 5 ? 0 : m < 10 ? 1 : 2,
    civ: m === 5 ? ally : m === 10 ? 2 : 1,
    objective: m === 12 && !ally ? 1 : 0,
    ffa: m === 11 ? 1 : 0,
    stock: m >= 7 ? 2 : 1,
  };
}
export function Chronicles({ play }: { play: (v: Settings) => void }) {
  const done = completed(),
    [m, set] = useState(
      story.findIndex((_, i) => !done.includes(i + 1)) + 1 || 12,
    ),
    [ally, choose] = useState(0);
  const nodes = story
    .map((_, i) => [
      10 + (i % 4) * 25 + (i % 3) * 3,
      18 + Math.floor(i / 4) * 32 + Math.sin(i * 3.7) * 9,
    ])
    .map(([x, y], i) => [i >= 4 && i < 8 ? 100 - x : x, y]);
  const [name, body, goal] = story[m - 1];
  return (
    <>
      <h2>Aravon · Los pasos de Mara</h2>
      <p>Cuatro siglos después del Día de la Ceniza, el Faro vuelve a latir.</p>
      <div className="journey">
        <div className="chart">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path
              fill="#837040"
              stroke="#e4bc72"
              strokeWidth=".6"
              d="M2 10L22 4 31 13 52 3 69 8 78 5 97 10 95 27 84 35 98 44 95 67 82 66 91 87 72 97 60 89 44 96 32 87 14 95 3 83 9 63 3 52 7 28Z"
            />
            <path
              d="M22 4Q15 26 50 30T65 57 Q54 69 32 62T28 92"
              stroke="#364d47"
              strokeWidth="2"
              fill="none"
            />
            <polyline
              fill="none"
              stroke="#f3d591"
              strokeWidth=".7"
              strokeDasharray="2 1"
              points={nodes.join(" ")}
            />
          </svg>
          {nodes.map(([x, y], i) => (
            <button
              key={i}
              title={story[i][0]}
              className={
                i === m - 1 ? "gold" : done.includes(i + 1) ? "won" : ""
              }
              style={{ left: x + "%", top: y + "%" }}
              onClick={() => {
                set(i + 1);
                choose(0);
              }}
            >
              {done.includes(i + 1) ? "✓" : i + 1}
            </button>
          ))}
        </div>
        <section>
          <small>
            ACTO {Math.ceil(m / 4)} · MISIÓN {m}/12
          </small>
          <h3>{name}</h3>
          <p>{body}</p>
          <b>{goal}</b>
          <p>{maps[missions[m - 1]]}</p>
          {(m === 5 || m === 12) && (
            <label>
              Decisión
              <select value={ally} onChange={(e) => choose(+e.target.value)}>
                {(m === 5
                  ? ["Solmira", "Brumosos"]
                  : ["Encender", "Apagar"]
                ).map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className="gold w-full"
            onClick={() => play(campaign(m, ally))}
          >
            Iniciar misión
          </button>
        </section>
      </div>
    </>
  );
}
export function MapPreview({
  v,
  paint,
}: {
  v: Settings;
  paint?: (tile: number) => void;
}) {
  const src = useMemo(() => {
    const map = generate(v.seed, v.biome, v.size),
      canvas = document.createElement("canvas");
    canvas.width = canvas.height = 448;
    const g = canvas.getContext("2d")!;
    map.terrain.forEach((t, i) => {
      const p = point(i),
        n = map.nodes.get(i);
      g.fillStyle =
        t === 2
          ? "#1a120b"
          : t === 1
            ? "#286177"
            : n
              ? ["#da7247", "#294528", "#f5be46", "#ccc6ac"][n.kind]
              : [
                  "#9f964b",
                  "#a79c56",
                  "#bca865",
                  "#cbb574",
                  "#caaa6b",
                  "#f4e7ac",
                ][map.height[i]];
      g.fillRect(p.x * 8, p.y * 8, 8, 8);
    });
    for (const { item, tile } of v.edits) {
      const p = point(tile);
      g.fillStyle =
        (
          {
            Agua: "#136484",
            Suelo: "#a79852",
            Bosque: "#24401e",
            Ámbar: "#ffcc33",
            Piedra: "#c9b98e",
            Bayas: "#ed7335",
          } as Record<string, string>
        )[item] ?? colors[+item[0]];
      g.fillRect(p.x * 8, p.y * 8, 8, 8);
    }
    for (const [i, t] of [map.base, 3135 - map.base].entries()) {
      const p = point(t);
      g.fillStyle = colors[i];
      g.fillRect(p.x * 8 - 10, p.y * 8 - 10, 28, 28);
      g.strokeStyle = "white";
      g.strokeRect(p.x * 8 - 10, p.y * 8 - 10, 28, 28);
    }
    return canvas.toDataURL();
  }, [v]);
  return (
    <img
      src={src}
      alt={maps[v.biome]}
      draggable={false}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        paint?.(
          index({
            x: Math.floor((56 * (e.clientX - r.x)) / r.width),
            y: Math.floor((56 * (e.clientY - r.y)) / r.height),
          }),
        );
      }}
    />
  );
}
export function Editor({ play }: { play: (v: Settings) => void }) {
  const [v, set] = useState<Settings>(
      () =>
        JSON.parse(localStorage.getItem("aravon-map") || "null") ?? defaults,
    ),
    [tool, T] = useState("Bosque");
  function save(next: Settings) {
    set(next);
    localStorage.setItem("aravon-map", JSON.stringify(next));
  }
  return (
    <>
      <h2>Editor de mapas</h2>
      <div className="journey">
        <MapPreview
          v={v}
          paint={(tile) =>
            save({ ...v, edits: [...v.edits, { tile, item: tool }] })
          }
        />
        <section>
          <label>
            Mapa
            <select
              value={v.biome}
              onChange={(e) => save({ ...v, biome: +e.target.value })}
            >
              {maps.map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Pincel
            <select value={tool} onChange={(e) => T(e.target.value)}>
              {[
                "Suelo",
                "Agua",
                "Bosque",
                "Bayas",
                "Ámbar",
                "Piedra",
                "0/Aldeano",
                "0/Milicia",
                "0/Arquero",
                "1/Milicia",
                "1/Caballero",
              ].map((k) => (
                <option key={k} value={k}>
                  {k.replace("0/", "Aliado · ").replace("1/", "Rival · ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Victoria
            <select
              value={v.objective}
              onChange={(e) => save({ ...v, objective: +e.target.value })}
            >
              {["Conquista", "Faro", "Reliquias"].map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <p>
            Clic sobre el mapa para pintar. Las bases y las unidades iniciales
            tienen prioridad. El diseño se guarda automáticamente.
          </p>
          <button
            disabled={!v.edits.length}
            onClick={() => save({ ...v, edits: v.edits.slice(0, -1) })}
          >
            Deshacer · {v.edits.length}
          </button>
          <button className="gold w-full" onClick={() => play(v)}>
            Jugar escenario
          </button>
        </section>
      </div>
    </>
  );
}
export function Factions({
  v,
  set,
}: {
  v: Settings;
  set: (v: Settings) => void;
}) {
  return (
    <>
      <div className="factions">
        {civs.map((a, i) => (
          <button
            className={i === v.civ ? "picked" : ""}
            key={i}
            onClick={() => set({ ...v, civ: i })}
          >
            <img src={art.sprite(a.unit, a.color, 3).toDataURL()} />
            <span>
              {a.name}
              <small>{a.unit}</small>
            </span>
          </button>
        ))}
      </div>
      <p>{civs[v.civ].bonus}</p>
      <div className="preview">
        <MapPreview v={v} />
        <div>
          <b>{maps[v.biome]}</b>
          <p>{hints[v.biome]}</p>
        </div>
      </div>
    </>
  );
}
