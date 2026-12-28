export { ages } from "./ages";
import { upgrades } from "./techs";
export const tech: Record<
  string,
  { producer: string; age: number; cost: number[]; trainTime: number }
> = Object.fromEntries(
  [
    "Feudal",
    "Castillos",
    "Imperial",
    "Forja",
    "Malla",
    "Carretilla",
    "Bastiones",
    "Cultivo",
    "Élite",
  ].map((name, i) => [
    name,
    {
      producer: i < 3 || i === 5 || i === 7 ? "Ciudad" : "Herrería",
      age: [0, 1, 2, 1, 1, 1, 2, 2, 3][i],
      cost: [
        [500],
        [800, 0, 200],
        [1000, 0, 800],
        [100, 0, 50],
        [120, 0, 50],
        [100, 50],
        [0, 100, 0, 100],
        [150, 50],
        [300, 0, 250],
      ][i],
      trainTime: i < 3 ? 16 : 10,
    },
  ]),
);
for (const [name, producer, age, cost] of upgrades)
  tech[name] = { producer, age, cost, trainTime: 12 };
