import { lands, bonus, yields } from "../../data/mapData";
import { deck } from "../../data/cardsAndMissions";
function shuffle(a: number[]) {
  a = [...a];
  for (let i = a.length - 1; i; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function create(
  players: number[],
  secret = false,
  classic = false,
  cap = 80,
) {
  const n = Math.max(3, players.length),
    missions = shuffle([0, 1, 2, 3]);
  const g = {
    players,
    cap,
    secret,
    turn: 0,
    round: 1,
    winner: -1,
    phase: classic ? "Despliegue" : "Refuerzo",
    reserve: 0,
    captured: false,
    trade: 0,
    deck: shuffle(deck),
    discard: [] as number[],
    log: "Comienza la campaña",
    zones: lands.map(() => ({ owner: -1, count: 1 })),
    teams: Array.from({ length: n }, (_, i) => ({
      hand: [] as number[],
      stock: [0, 0, 0, 0],
      left: 55 - n * 5,
      mission: missions[i % 4],
    })),
  };
  shuffle(lands.map((l) => l.id)).forEach((id, i) => {
    g.zones[id].owner = i % n;
    g.teams[i % n].left--;
  });
  g.teams.forEach((t, i) => {
    if (!classic || i >= players.length) {
      const a = owned(g, i);
      while (t.left > 0) {
        a[Math.floor(Math.random() * a.length)].count++;
        t.left--;
      }
    }
  });
  if (!classic) start(g);
  return g;
}
export type Game = ReturnType<typeof create>;
export const owned = (g: Game, p = g.turn) =>
  g.zones.filter((z) => z.owner === p);
export const regionsHeld = (g: Game, p = g.turn) =>
  bonus.filter((_, i) =>
    lands.every((l) => l.region !== i || g.zones[l.id].owner === p),
  );
export function start(g: Game) {
  g.phase = "Refuerzo";
  g.captured = false;
  g.reserve =
    Math.max(3, Math.floor(owned(g).length / 3)) +
    regionsHeld(g).reduce((a, b) => a + b, 0);
  for (const l of lands)
    if (g.zones[l.id].owner === g.turn)
      for (const r of yields[l.biome]) g.teams[g.turn].stock[r] += 5;
  check(g);
}
export function check(g: Game) {
  const a = owned(g),
    r = regionsHeld(g).length;
  if (
    a.length === 42 ||
    (g.secret &&
      g.players.every((_, i) => i === g.turn || !owned(g, i).length)) ||
    (g.secret &&
      [
        a.length >= 22,
        a.filter((z) => z.count >= 2).length >= 16,
        r >= 3,
        r >= 2 && a.length >= 19,
      ][g.teams[g.turn].mission])
  )
    g.winner = g.turn;
}
export const reward = (n: number) => (n < 5 ? 4 + n * 2 : 15 + 5 * (n - 5));
export const forced = (size: number, kill = false) => size >= (kill ? 6 : 5);
export function combo(g: Game) {
  const h = g.teams[g.turn].hand;
  let best: number[] = [];
  for (const a of h)
    for (const b of h)
      if (b > a)
        for (const c of h)
          if (c > b) {
            const set = [a, b, c];
            if (c >= 42 || new Set(set.map((x) => x % 3)).size !== 2) {
              if (set.some((i) => g.zones[i]?.owner === g.turn)) return set;
              best = set;
            }
          }
  return best;
}
export function trade(g: Game) {
  const set = combo(g),
    t = g.teams[g.turn];
  if (!set.length) return;
  const match = set.find((i) => g.zones[i]?.owner === g.turn);
  if (match !== undefined) g.zones[match].count += 2;
  g.discard.push(...set);
  t.hand = t.hand.filter((c) => !set.includes(c));
  g.reserve += reward(g.trade++);
}
export function place(g: Game, id: number, k = 1) {
  const t = g.teams[g.turn],
    z = g.zones[id];
  if (z.owner !== g.turn) return;
  if (g.phase === "Despliegue") {
    z.count++;
    t.left--;
    if (g.teams.every((t) => !t.left)) {
      g.turn = 0;
      start(g);
    } else
      do {
        g.turn = (g.turn + 1) % g.players.length;
      } while (!g.teams[g.turn].left);
  } else if (
    g.phase === "Refuerzo" &&
    k > 0 &&
    k <= g.reserve &&
    !forced(t.hand.length)
  ) {
    z.count += k;
    g.reserve -= k;
    if (!g.reserve) g.phase = "Ataque";
  }
  check(g);
}
export function connected(g: Game, a: number, b: number) {
  const seen = new Set([a]);
  for (const i of seen)
    for (const j of lands[i].links)
      if (g.zones[j].owner === g.turn) seen.add(j);
  return a !== b && seen.has(b) && g.zones[a].owner === g.turn;
}
export function end(g: Game) {
  if (g.captured) {
    if (!g.deck.length) {
      g.deck = shuffle(g.discard);
      g.discard = [];
    }
    if (g.deck.length) g.teams[g.turn].hand.push(g.deck.pop()!);
  }
  do {
    if (++g.turn === g.players.length) {
      g.turn = 0;
      g.round++;
    }
  } while (!owned(g).length);
  start(g);
}
export function fortify(g: Game, a: number, b: number, k: number) {
  if (
    g.phase === "Fortificar" &&
    connected(g, a, b) &&
    k > 0 &&
    g.zones[a].count > k
  ) {
    g.zones[a].count -= k;
    g.zones[b].count += k;
    check(g);
    if (g.winner < 0) end(g);
  }
}
export function compare(a: number[], b: number[]) {
  const sort = (x: number, y: number) => y - x;
  a.sort(sort);
  b.sort(sort);
  let lost = 0,
    n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] <= b[i]) lost++;
  return [lost, n - lost];
}
export function settle(
  g: Game,
  a: number,
  b: number,
  sent: number,
  left: number,
  def: number,
) {
  const from = g.zones[a],
    to = g.zones[b],
    old = to.owner;
  from.count -= sent;
  to.count = def;
  if (!def) {
    to.owner = g.turn;
    to.count = Math.max(1, left);
    g.captured = true;
    if (!owned(g, old).length) {
      const h = g.teams[g.turn].hand;
      h.push(...g.teams[old].hand.splice(0));
      if (forced(h.length, true)) {
        while (g.teams[g.turn].hand.length >= 5) trade(g);
        g.phase = "Refuerzo";
      }
    }
  } else from.count += left;
  check(g);
}
export function dice(g: Game, a: number, b: number, k: number, blitz: boolean) {
  const roll = (n: number) =>
    Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
  let left = k,
    d = g.zones[b].count;
  do {
    const x = roll(Math.min(left, 3)),
      y = roll(Math.min(d, 2)),
      [u, v] = compare(x, y);
    left -= u;
    d -= v;
    g.log =
      x.join(" · ") +
      "   vs   " +
      y.join(" · ") +
      (d ? "" : "  •  Conquista de " + lands[b].name);
  } while (blitz && left && d);
  settle(g, a, b, k, left, d);
}
