import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Menu, names } from "./components/shared/Menu";
import { MapScreen } from "./components/strategic/Map";
import { Arena } from "./components/rts/Arena";
import { type Game } from "./engine/risk";
import { ai } from "./engine/rts/aiRts";
import { strategic } from "./engine/aiStrategic";
import { enter, leave } from "./engine/bridge";
import "./style.css";
const key = "bruma-campaign-v1";
function App() {
  const [saved, store] = useState<Game | undefined>(() =>
    JSON.parse(localStorage.getItem(key) ?? "null"),
  );
  const [g, set] = useState<Game>(),
    [battle, B] = useState<{
      a: number;
      b: number;
      k: number;
      w: ReturnType<typeof enter>;
    }>();
  function save(game: Game) {
    const copy = { ...game };
    localStorage.setItem(key, JSON.stringify(copy));
    store(copy);
    set(copy);
  }
  useEffect(() => {
    if (g && g.winner < 0 && g.players[g.turn] && !battle) {
      const id = setTimeout(
        () => {
          strategic(g);
          save(g);
        },
        g.phase === "Despliegue" ? 110 : 780,
      );
      return () => clearTimeout(id);
    }
  }, [g, battle]);
  if (!g) return <Menu saved={saved} open={save} />;
  if (g.winner >= 0)
    return (
      <div className="veil">
        <article>
          <h2>Victoria de {names[g.winner]}</h2>
          <p>Campaña completada en {g.round} rondas.</p>
          <button onClick={() => set(undefined)}>Menú principal</button>
        </article>
      </div>
    );
  if (battle)
    return (
      <Arena
        w={battle.w}
        ai={ai}
        finish={(result) => {
          leave(g, battle.w, battle.a, battle.b, battle.k, result);
          B(undefined);
          save(g);
        }}
      />
    );
  return (
    <MapScreen
      key={g.round + "-" + g.turn}
      g={g}
      save={() => save(g)}
      home={() => set(undefined)}
      battle={(a, b, k) => B({ a, b, k, w: enter(g, b, k) })}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
