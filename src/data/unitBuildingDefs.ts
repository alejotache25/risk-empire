export const resources = ["Grano", "Madera", "Ámbar", "Piedra rúnica"];
export type Cost = number[];
export const defs: Record<
  string,
  {
    type: string;
    cooldown: number;
    role: string;
    counter: string;
    producer: string;
    age: number;
    cost: Cost;
    maxHp: number;
    attack: number;
    range: number;
    speed: number;
    meleeArmor: number;
    pierceArmor: number;
    armorClasses: string[];
    bonusDamage: Record<string, number>;
    trainTime: number;
    lineOfSight: number;
    building: boolean;
  }
> = {};
function define(
  type: string,
  producer: string,
  age: number,
  cost: Cost,
  maxHp: number,
  attack = 0,
  range = 1.4,
  speed = 0,
  cls = "edificio",
  bonusDamage: Record<string, number> = {},
  meleeArmor = 1,
  pierceArmor = 2,
  trainTime = 8,
) {
  const spear = ["Lancero", "Piquero", "Alabardero"].includes(type);
  const [role, counter] = spear
    ? ["Frena caballería", "Arqueros"]
    : cls === "caballería"
      ? ["Incursiones", "Piqueros"]
      : cls === "asedio"
        ? ["Demolición", "Caballería"]
        : type === "Hostigador"
          ? ["Caza arqueros", "Caballería"]
          : cls === "arquero"
            ? ["Hostiga infantería", "Caballería"]
            : cls === "infantería"
              ? ["Primera línea", "Arqueros"]
              : speed
                ? ["Apoyo", "Incursiones"]
                : ["Edificio", "Asedio"];
  defs[type] = {
    role,
    counter,
    cooldown: ["Onagro", "Catapulta", "Lanzapiedras"].includes(type)
      ? 188
      : type === "Monje"
        ? 1200
        : range > 3
          ? 87
          : 60,
    type,
    producer,
    age,
    cost,
    maxHp,
    attack,
    range,
    speed,
    meleeArmor,
    pierceArmor,
    armorClasses: [cls],
    bonusDamage,
    trainTime,
    lineOfSight:
      type === "Ciudad"
        ? 7
        : type === "Explorador"
          ? 9
          : type === "Aldeano"
            ? 4
            : Math.max(5, range + 2),
    building: !speed,
  };
}
import { extraBuildings } from "./buildings";
import { extraUnits } from "./units";
for (const [name, age, cost, hp] of extraBuildings)
  define(name, "Aldeano", age, cost, hp);
for (const u of extraUnits) define(...u);
define("Ciudad", "", 0, [], 850, 9, 7);
define("Aldeano", "Ciudad", 0, [50], 32, 3, 1.4, 2.6, "civil");
define("Milicia", "Cuartel", 0, [45], 47, 6, 1.4, 2.5, "infantería");
define("Guardia", "Cuartel", 1, [60, 0, 15], 65, 9, 1.4, 2.6, "infantería");
define("Lancero", "Cuartel", 1, [40, 20], 52, 5, 1.5, 2.7, "infantería", {
  caballería: 12,
});
define("Piquero", "Cuartel", 1, [55, 35], 62, 6, 1.6, 2.7, "infantería", {
  caballería: 20,
});
define(
  "Espadachín",
  "Cuartel",
  2,
  [70, 0, 30],
  90,
  13,
  1.4,
  2.7,
  "infantería",
  {},
  3,
  4,
);
define("Alabardero", "Cuartel", 3, [80, 30], 90, 10, 1.6, 2.7, "infantería", {
  caballería: 28,
});
define(
  "Arquero",
  "Galería",
  1,
  [0, 30, 30],
  35,
  6,
  5,
  2.7,
  "arquero",
  {},
  0,
  0,
);
define(
  "Ballestero",
  "Galería",
  2,
  [0, 40, 45],
  48,
  9,
  6,
  2.6,
  "arquero",
  {},
  0,
  1,
);
for (const [i, t] of ["Explorador", "Caballero", "Paladín"].entries())
  define(
    t,
    "Establo",
    i + 1,
    [60 + i * 20, 0, i * 40],
    60 + i * 50,
    7 + i * 4,
    1.5,
    4,
    "caballería",
    { arquero: 7, asedio: 10 },
    i + 1,
    i + 1,
  );
define(
  "Ariete",
  "Taller",
  2,
  [0, 120, 60],
  160,
  3,
  1.6,
  1,
  "asedio",
  { edificio: 65 },
  1,
  90,
  14,
);
define(
  "Lanzapiedras",
  "Taller",
  3,
  [0, 200, 150],
  120,
  8,
  12,
  0.85,
  "asedio",
  { edificio: 105 },
  1,
  5,
  18,
);
for (const t of [
  "Casa",
  "Cuartel",
  "Aserradero",
  "Mina",
  "Granja",
  "Galería",
  "Establo",
  "Herrería",
])
  define(
    t,
    "Aldeano",
    +["Galería", "Establo", "Herrería"].includes(t),
    [0, t === "Casa" ? 30 : t === "Granja" ? 60 : 100],
    t === "Casa" ? 180 : 300,
  );
define("Faro eterno", "Aldeano", 3, [600, 800, 700, 600], 2200);
define("Torre", "Aldeano", 1, [0, 60, 0, 90], 400, 10, 8);
define("Castillo", "Aldeano", 2, [0, 150, 0, 200], 700, 14, 9);
