import { Atlas, borders } from "./Coast";
import { useState } from "react";
import { Crown, Home, Shield, Swords, Dices } from "lucide-react";
import {
  lands,
  regions,
  routes,
  bonus,
  biomes,
  yields,
} from "../../data/mapData";
import { missions, suits } from "../../data/cardsAndMissions";
import { resources } from "../../data/unitBuildingDefs";
import {
  type Game,
  trade,
  combo,
  forced,
  place,
  owned,
  connected,
  fortify,
  end,
  dice,
  reward,
} from "../../engine/risk";
import { colors, names, modes } from "../shared/Menu";
export function MapScreen({
  g,
  save,
  home,
  battle,
}: {
  g: Game;
  save: () => void;
  home: () => void;
  battle: (a: number, b: number, k: number) => void;
}) {
  const [a, A] = useState(-1),
    [b, B] = useState(-1),
    [k, K] = useState(1),
    [secret, S] = useState(false),
    [hover, H] = useState(-1);
  const p = g.turn,
    t = g.teams[p],
    z = g.zones,
    phase = g.phase,
    attack = phase === "Ataque",
    deploy = phase === "Despliegue",
    bot = g.players[p],
    info = lands[hover] ?? lands[b] ?? lands[a];
  const eligible = (i: number) =>
    a >= 0 &&
    (attack
      ? lands[a].links.includes(i) && z[i].owner !== p
      : connected(g, a, i));
  function commit() {
    A(-1);
    B(-1);
    K(1);
    save();
  }
  function select(i: number) {
    if (bot) return;
    if (deploy || phase === "Refuerzo") {
      place(g, i);
      commit();
    } else if (eligible(i)) {
      B(i);
      K(z[a].count - 1);
    } else {
      A(z[i].owner === p && z[i].count > 1 ? i : -1);
      B(-1);
    }
  }
  const color = (i: number) =>
    colors[z[i].owner >= g.players.length ? 6 : z[i].owner];
  return (
    <main className="campaign">
      <header>
        <button onClick={home} title="Menú">
          <Home />
        </button>
        <h2>
          <Crown /> Imperios de Bruma
        </h2>
        <span>Ronda {g.round}</span>
        <strong style={{ color: colors[p] }}>
          {names[p]} · {modes[bot]}
        </strong>
        <b>{phase}</b>
      </header>
      <div className="board">
        <section className="atlas">
          <div className="hint">
            {bot
              ? "El rival está jugando…"
              : deploy
                ? "Distribuye tus tropas · " + t.left
                : phase === "Refuerzo"
                  ? forced(t.hand.length)
                    ? "Canjea tus cartas para continuar"
                    : "Haz clic en tus dominios · " + g.reserve + " refuerzos"
                  : a < 0
                    ? "Elige un origen con dos o más tropas"
                    : attack
                      ? "Elige un dominio rival conectado"
                      : "Elige un destino aliado conectado"}
          </div>
          <svg viewBox="0 -35 1180 630">
            <defs>
              <pattern
                id="sea"
                width="35"
                height="35"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 18q5 -3 10 0t10 0"
                  stroke="#9bced2"
                  fill="none"
                  opacity=".095"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#sea)" />
            {routes.map(([i, j]) => (
              <path
                key={i + "-" + j}
                d={
                  i === 0
                    ? "M63 86L10 86M1175 86L1146 112"
                    : "M" +
                      (lands[i].x + (lands[j].x - lands[i].x) * 0.2) +
                      " " +
                      (lands[i].y + (lands[j].y - lands[i].y) * 0.2) +
                      "L" +
                      (lands[j].x + (lands[i].x - lands[j].x) * 0.2) +
                      " " +
                      (lands[j].y + (lands[i].y - lands[j].y) * 0.2)
                }
                stroke="#f8cf8c"
                strokeWidth="3"
                strokeDasharray="6 7"
              />
            ))}
            <Atlas />
            {lands.map(({ x, y, id: i, name, region }) => (
              <g
                key={i}
                transform={"translate(" + x + " " + y + ")"}
                className="land"
                onMouseEnter={() => H(i)}
                onMouseLeave={() => H(-1)}
                onClick={() => select(i)}
              >
                {lands[i - 1]?.region !== region && (
                  <text y="-64" x="60" fill="#ecc784" fontSize="17">
                    {regions[region].toUpperCase()} +{bonus[region]}
                  </text>
                )}
                <path
                  d={borders[i]}
                  fill={color(i)}
                  fillOpacity={a === i || b === i ? 0.8 : 0.5}
                  stroke={
                    a === i || b === i
                      ? "white"
                      : eligible(i)
                        ? "#ffe28c"
                        : "#4b3826"
                  }
                  strokeWidth={eligible(i) || a === i ? 4 : 1.6}
                />
                <path d={borders[i]} fill="url(#hills)" />
                <text
                  y="-8"
                  stroke="#2b170a"
                  strokeWidth="3"
                  paintOrder="stroke"
                  fill="#fff4cd"
                  fontSize="16"
                >
                  {name}
                </text>
                <circle
                  cy="13"
                  r="16"
                  fill="#301f13"
                  strokeWidth="3"
                  stroke={color(i)}
                />
                <text y="19" fill="white" fontSize="17">
                  {z[i].count}
                </text>
              </g>
            ))}
          </svg>
          <div className="hint">
            {info
              ? info.name +
                " · " +
                biomes[info.biome] +
                " · " +
                yields[info.biome].map((i) => " +5 " + resources[i]).join(" ")
              : g.log}
          </div>
        </section>
        <aside>
          <h3>Consejo de guerra</h3>
          {g.teams.map((_, i) => (
            <label
              key={i}
              style={{ color: colors[i >= g.players.length ? 6 : i] }}
            >
              ◆ {names[i >= g.players.length ? 6 : i]}{" "}
              <span>{owned(g, i).length} dominios</span>
            </label>
          ))}
          {!bot && (
            <>
              <p>{t.stock.map((n, i) => resources[i] + " " + n).join(" · ")}</p>
              {g.secret && (
                <button onClick={() => S(!secret)}>
                  {secret ? missions[t.mission] : "Ver misión secreta"}
                </button>
              )}
              <h3>Cartas · {t.hand.length}</h3>
              <p>
                {t.hand
                  .map((i) =>
                    i >= 42 ? "Comodín" : suits[i % 3] + " " + lands[i].name,
                  )
                  .join(", ") || "Conquista para ganar una carta."}
              </p>
              {phase === "Refuerzo" && combo(g).length > 0 && (
                <button
                  onClick={() => {
                    trade(g);
                    commit();
                  }}
                >
                  Canjear +{reward(g.trade)}
                </button>
              )}
              {b >= 0 && a >= 0 && (
                <>
                  <h3>
                    {lands[a].name} → {lands[b].name}
                  </h3>
                  <label>
                    Tropas <b>{k}</b>
                  </label>
                  <input
                    className="w-full"
                    type="range"
                    min="1"
                    max={z[a].count - 1}
                    value={k}
                    onChange={(e) => K(+e.target.value)}
                  />
                  {attack ? (
                    <>
                      <button className="gold" onClick={() => battle(a, b, k)}>
                        <Swords />
                        Batalla táctica
                      </button>
                      {["Tirada única", "Blitz"].map((l, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            dice(g, a, b, k, !!i);
                            commit();
                          }}
                        >
                          <Dices />
                          {l}
                        </button>
                      ))}
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        fortify(g, a, b, k);
                        commit();
                      }}
                    >
                      Mover y terminar
                    </button>
                  )}
                </>
              )}
              {attack && (
                <button
                  onClick={() => {
                    g.phase = "Fortificar";
                    commit();
                  }}
                >
                  <Shield />
                  Fortificar
                </button>
              )}
              {(attack || phase === "Fortificar") && (
                <button
                  onClick={() => {
                    end(g);
                    commit();
                  }}
                >
                  Terminar turno
                </button>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
