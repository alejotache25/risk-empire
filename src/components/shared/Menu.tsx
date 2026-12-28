import { useState } from "react";
import {
  Swords,
  BookOpen,
  ChevronRight,
  RotateCcw,
  Crown,
  X,
  Shield,
} from "lucide-react";
import { create, type Game } from "../../engine/risk";
import { Landscape } from "./Landscape";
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
        En la arena destruye la ciudad enemiga al sureste. Selecciona con clic o
        arrastre y ordena con clic derecho. Envía aldeanos a recolectar o
        construir. Crea casas para aumentar la población.
      </p>
      <p>
        WASD o flechas para mover la cámara, rueda para zoom, H para volver.
        Pulsa A y haz clic para avanzar atacando, S para detener, punto para
        buscar aldeanos y espacio para pausar. Ctrl + número guarda un grupo. El
        número lo recupera.
      </p>
    </>
  );
}
export function Menu({
  saved,
  open,
}: {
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
      <Landscape />
      <div className="frame" />
      <section className="hero">
        <div className="orn">
          <span />
          <Crown size={38} strokeWidth={1.35} />
          <span />
        </div>
        <h1>
          Imperios<small>de</small>Bruma
        </h1>
        <div className="tag">ESTRATEGIA &nbsp; • &nbsp; CONQUISTA</div>
        <div className="actions">
          <button className="gold" onClick={() => set("setup")}>
            <Swords />
            Nueva campaña
            <ChevronRight />
          </button>
          {saved && saved.winner < 0 && (
            <button onClick={() => open(saved)}>
              <RotateCcw />
              Continuar · Ronda {saved.round}
              <ChevronRight />
            </button>
          )}
          <button onClick={() => set("help")}>
            <BookOpen />
            Cómo jugar
            <ChevronRight />
          </button>
        </div>
      </section>
      <footer>
        <Shield size={15} /> IMPERIOS DE BRUMA <b>◆</b> EDICIÓN LOCAL
      </footer>
      {panel && (
        <div className="veil">
          <article>
            <button className="close" onClick={() => set("")}>
              <X />
            </button>
            {panel === "help" ? (
              <Guide />
            ) : (
              <>
                <h2>Nueva campaña</h2>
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
