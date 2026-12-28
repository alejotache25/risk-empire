export const regions = [
  "Valdoria",
  "Islas del Sol",
  "Nácar",
  "Siroco",
  "Oriente",
  "Alba",
];
export const bonus = [5, 2, 5, 3, 7, 2];
export const biomes = [
  "Pradera",
  "Bosque",
  "Sierra",
  "Desierto",
  "Tundra",
  "Costa",
];
export const yields = [[0], [1], [2, 3], [2], [1, 3], [0, 2]];
const names =
  "Aster Brezo Corvo Dalia Ebro Faro Greda Hiedra Iris Jade Kora Lima Marea Nimbo Olmo Pico Quilla Roca Salvia Tajo Umbral Vera Wadi Xara Yermo Zafir Arce Bronce Cima Duna Estela Fénix Grana Hurón Índigo Junco Loto Mirto Nube Ópalo Pino Rubí".split(
    " ",
  );
const layouts = [
  [105, 86, 3, 9],
  [155, 415, 2, 4],
  [438, 76, 3, 7],
  [472, 388, 3, 6],
  [803, 64, 4, 12],
  [858, 437, 2, 4],
];
export const lands = layouts
  .flatMap(([x, y, w, n], region) =>
    Array.from({ length: n }, (_, i) => ({
      region,
      x: x + (i % w) * 88 + (Math.floor(i / w) % 2) * 44,
      y: y + Math.floor(i / w) * 78,
    })),
  )
  .map((p, id) => ({
    ...p,
    id,
    name: names[id],
    biome: (id * 5 + p.region) % 6,
    links: [] as number[],
  }));
export const routes = [
  [0, 31],
  [6, 9],
  [5, 13],
  [10, 23],
  [19, 20],
  [15, 26],
  [18, 30],
  [25, 38],
  [35, 38],
  [37, 39],
];
for (const a of lands)
  for (const b of lands)
    if (
      a !== b &&
      ((a.region === b.region && Math.hypot(a.x - b.x, a.y - b.y) < 92) ||
        routes.some((r) => r.includes(a.id) && r.includes(b.id)))
    )
      a.links.push(b.id);
lands.forEach((a) => {
  Object.freeze(a.links);
  Object.freeze(a);
});
Object.freeze(lands);
