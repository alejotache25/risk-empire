import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Menu, names } from "./components/shared/Menu";
import { MapScreen } from "./components/strategic/Map";
import { Arena } from "./ui/Arena";
import { type Game } from "./engine/risk";
import { strategic } from "./engine/aiStrategic";
import { enter, leave, skirmish } from "./engine/bridge";
import { SaveManager, type Battle } from "./core/SaveManager";
import { Results } from "./ui/Screens";
import "./style.css";
import "./ui/empire.css";
const key = "bruma-campaign-v1";
function App() {
  const [saved, store] = useState<Game | undefined>(() =>
    JSON.parse(localStorage.getItem(key) ?? "null"),
  );
  const [g, set] = useState<Game>(),
    [battle, B] = useState<Battle>(),
    [result, R] = useState(-1);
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
  function launch(b: Battle) {
    SaveManager.write(b);
    B(b);
    R(-1);
  }
  if (battle) {
    const { w, settings, a, b, k, game } = battle;
    function next(r: number) {
      if (game) {
        leave(game, w, a, b, k, r);
        save(game);
      } else set(undefined);
      B(undefined);
      R(-1);
      SaveManager.clear();
    }
    if (result >= 0)
      return (
        <Results
          w={w}
          result={result}
          next={() => next(result)}
          retry={() =>
            launch({
              ...battle,
              w: settings ? skirmish(settings) : enter(game!, b, k),
            })
          }
        />
      );
    return (
      <Arena
        battle={battle}
        finish={(r) => {
          if (r === 4) {
            B(undefined);
            set(undefined);
          } else if (r === 2) next(r);
          else R(r);
        }}
      />
    );
  }
  if (!g)
    return (
      <Menu
        saved={saved}
        open={save}
        play={(settings) =>
          launch({ w: skirmish(settings), settings, a: -1, b: -1, k: 5 })
        }
        load={() => {
          const b = SaveManager.load();
          set(b.game);
          B(b);
        }}
      />
    );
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
  return (
    <MapScreen
      key={g.round + "-" + g.turn}
      g={g}
      save={() => save(g)}
      home={() => set(undefined)}
      battle={(a, b, k) => launch({ a, b, k, game: g, w: enter(g, b, k) })}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
