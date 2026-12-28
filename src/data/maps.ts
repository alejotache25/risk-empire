export const maps = [
  "Valle de la Primera Hoguera",
  "Bosque Partido",
  "Archipiélago de Ceniza",
  "Río Ceniza",
  "Las Tres Minas",
  "Colina del Faro",
];
export const hints = [
  "Bosques y bayas cerca del valle.",
  "Usa el claro central para rodear a los arqueros.",
  "Cubre los vados con lanceros.",
  "Domina el puente central con torres.",
  "Tres vetas de ámbar disputadas.",
  "Gana altura antes de atacar.",
];
export const defaults = {
  biome: 3,
  seed: 1527,
  size: 56,
  civ: 0,
  difficulty: 1,
  stock: 1,
  speed: 1,
  ffa: 0,
  objective: 0,
  limit: 100,
  mission: 0,
  ally: 0,
  startAge: 0,
  edits: [] as { tile: number; item: string }[],
};
export type Settings = typeof defaults;
