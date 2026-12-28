import { Story, Setup } from "../../ui/Screens";
import { Options } from "../../ui/Options";
import { SaveManager } from "../../core/SaveManager";
import { type Settings } from "../../data/maps";
import { Settings2, Castle, FolderOpen } from "lucide-react";
import { useState } from "react";
import { Swords, BookOpen, ChevronRight, Crown, X, Shield } from "lucide-react";
import { create, type Game } from "../../engine/risk";
import { Village } from "../../ui/Village";
import { Editor, Chronicles } from "../../ui/Aravon";
import { recordings } from "../../core/replay";
import { defaults, maps } from "../../data/maps";
import { Map, Play, Scroll, GraduationCap, Pencil } from "lucide-react";
export const colors = [
  "#60b5ff",
  "#ff7967",
  "#76d69c",
  "#f9c258",
  "#cd91ff",
  "#56e0e6",
  "#a4aeb8",
];
export const names = [
  "Azur",
  "Carmesí",
  "Jade",
  "Ámbar",
  "Violeta",
  "Turquesa",
  "Neutral",
];
export const modes = [
  "Humano",
  "Fácil",
  "Equilibrada",
  "Agresiva",
  "Defensiva",
];
export function Guide() {
  return (
    <>
      <h2>Manual de campaña</h2>
      <p>
        Refuerza tus dominios haciendo clic en ellos. Selecciona un origen con
        al menos dos tropas y un vecino rival para atacar. En los dados, el
        defensor gana los empates. Puedes fortificar una vez por turno entre
        dominios conectados.
      </p>
      <p>
        Conquista para recibir una carta al acabar el turno. Canjea tres iguales
        o tres distintas. Cada bioma aporta reservas al inicio del turno para tu
        próxima batalla.
      </p>
      <p>
        En la arena destruye la ciudad enemiga al sur. Selecciona con clic o
        arrastre y ordena con clic derecho. Envía aldeanos a recolectar o
        construir. Crea casas para aumentar la población.
      </p>
      <p>
        WASD o flechas para mover la cámara, rueda para zoom, H para volver.
        Pulsa A y haz clic para avanzar atacando, S para detener, punto para
        buscar aldeanos y P para pausar. Espacio lleva a la última alerta. Ctrl
        + número guarda un grupo. El número lo recupera. Shift suma o quita
        unidades. F9 alterna las rutas y el rendimiento. Usa el molino para
        habilitar granjas y el monasterio para guardar reliquias con un monje.
      </p>
    </>
  );
}
export function Menu({
  saved,
  open,
  play,
  load,
  watch,
}: {
  watch: (i: number) => void;
  play: (v: Settings) => void;
  load: () => void;
  saved?: Game;
  open: (g: Game) => void;
}) {
  const [panel, set] = useState(""),
    [players, P] = useState([0, 2, 3]),
    [secret, M] = useState(false),
    [classic, C] = useState(false),
    [cap, K] = useState(80);
  return (
    <main className="menu">
      <Village />
      <div className="frame" />
      <section className="hero">
        <div className="orn">
          <span />
          <Crown size={38} strokeWidth={1.35} />
          <span />
        </div>
        <h1>
          Reinos<small>de</small>Ceniza
        </h1>
        <div className="tag">ARAVON &nbsp; ◆ &nbsp; AÑO 400</div>
        <div className="actions">
          <button className="gold" onClick={() => set("chronicles")}>
            <Swords />
            Campaña
            <ChevronRight />
          </button>
          <button onClick={() => set("quick")}>
            <Castle />
            Escaramuza
            <ChevronRight />
          </button>
          <button onClick={() => set("story")}>
            <Map />
            Conquista
            <ChevronRight />
          </button>
          <button onClick={() => play({ ...defaults, mission: -1, biome: 0 })}>
            <GraduationCap />
            Tutorial
            <ChevronRight />
          </button>
          <button onClick={() => set("editor")}>
            <Pencil />
            Editor de mapas
            <ChevronRight />
          </button>
          <button onClick={() => set("replays")}>
            <Play />
            Repeticiones
            <ChevronRight />
          </button>
          <button onClick={() => set("load")}>
            <FolderOpen />
            Cargar partida
            <ChevronRight />
          </button>
          <button onClick={() => set("options")}>
            <Settings2 />
            Opciones
            <ChevronRight />
          </button>
          <button onClick={() => set("help")}>
            <BookOpen />
            Cómo jugar
            <ChevronRight />
          </button>
        </div>
      </section>
      <footer>
        <Shield size={15} /> REINOS DE CENIZA <b>◆</b> EDICIÓN LOCAL
      </footer>
      {panel && (
        <div className="veil">
          <article
            className={
              ["chronicles", "editor", "quick"].includes(panel)
                ? "wide " + panel
                : ""
            }
          >
            <button className="close" onClick={() => set("")}>
              <X />
            </button>
            {panel === "chronicles" ? (
              <Chronicles play={play} />
            ) : panel === "editor" ? (
              <Editor play={play} />
            ) : panel === "replays" ? (
              <>
                <h2>Repeticiones</h2>
                <p>Las cinco últimas partidas tácticas terminadas.</p>
                <div className="menuList">
                  {recordings().map((r, i) => (
                    <button key={i} onClick={() => watch(i)}>
                      <Scroll />
                      {maps[r.settings.biome]} · {Math.floor(r.end / 60)} s ·{" "}
                      {["Victoria", "Derrota", "", "Retirada"][r.result]}
                    </button>
                  ))}
                </div>
              </>
            ) : panel === "story" ? (
              <Story next={() => set("setup")} />
            ) : panel === "options" ? (
              <Options />
            ) : panel === "quick" ? (
              <Setup play={play} />
            ) : panel === "load" ? (
              <>
                <h2>Cargar partida</h2>
                <div className="menuList">
                  {SaveManager.exists() && (
                    <button onClick={load}>Continuar batalla</button>
                  )}
                  {saved && saved.winner < 0 && (
                    <button onClick={() => open(saved)}>
                      Continuar · Ronda {saved.round}
                    </button>
                  )}
                  {!SaveManager.exists() && !saved && (
                    <p>Aún no tienes partidas guardadas.</p>
                  )}
                </div>
              </>
            ) : panel === "help" ? (
              <Guide />
            ) : (
              <>
                <h2>Conquista</h2>
                <label>
                  Victoria
                  <select
                    value={+secret}
                    onChange={(e) => M(!!+e.target.value)}
                  >
                    <option value="0">Dominación</option>
                    <option value="1">Misión secreta</option>
                  </select>
                </label>
                <label>
                  Despliegue
                  <select
                    value={+classic}
                    onChange={(e) => C(!!+e.target.value)}
                  >
                    <option value="0">Rápido</option>
                    <option value="1">Por turnos</option>
                  </select>
                </label>
                <label>
                  Población máxima
                  <select value={cap} onChange={(e) => K(+e.target.value)}>
                    {[60, 80, 100].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Imperios
                  <select
                    value={players.length}
                    onChange={(e) =>
                      P(
                        Array.from(
                          { length: +e.target.value },
                          (_, i) => players[i] ?? 2,
                        ),
                      )
                    }
                  >
                    {[2, 3, 4, 5, 6].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                {players.map((v, i) => (
                  <label key={i} style={{ color: colors[i] }}>
                    ◆ &nbsp;{names[i]}
                    <select
                      value={v}
                      onChange={(e) =>
                        P(
                          players.map((u, j) =>
                            j === i ? +e.target.value : u,
                          ),
                        )
                      }
                    >
                      {modes.map((s, j) => (
                        <option key={s} value={j}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                <button
                  className="gold w-full"
                  disabled={!players.includes(0)}
                  onClick={() => open(create(players, secret, classic, cap))}
                >
                  Iniciar campaña <ChevronRight />
                </button>
              </>
            )}
          </article>
        </div>
      )}
    </main>
  );
}
