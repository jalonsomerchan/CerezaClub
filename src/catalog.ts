import { z } from "zod";
export const fruit = [
  ["Roja", "#ff263e", 22, 1, 0.26, "Arrastra hacia atrás y suelta"],
  ["Doble", "#fe4e88", 19, 1, 0.32, "Pulsa en vuelo para dividirla"],
  [
    "Explosiva",
    "#972863",
    22,
    1.1,
    0.2,
    "Pulsa cerca del castillo para explotar",
  ],
  ["Gigante", "#bf2338", 31, 2, 0.15, "Apunta a los cimientos"],
  ["Elástica", "#ff9821", 21, 1, 0.96, "Aprovecha los rebotes"],
  ["Helada", "#40dffa", 22, 1, 0.25, "Pulsa para congelar y debilitar"],
  ["Perforadora", "#8251de", 20, 1.4, 0.15, "Atraviesa madera y cristal"],
] as const;
export const bugs = [
  "Gusano",
  "Avispa",
  "Escarabajo",
  "Hormiga",
  "Oruga",
  "Pulgón",
];
export const materials = [
  ["Madera", "#df8837", 0.001, 0.65, 0.14, 9],
  ["Cristal", "#86ebff", 0.0008, 0.42, 0.18, 4],
  ["Piedra", "#9396b0", 0.002, 0.86, 0.08, 18],
  ["Metal", "#52667a", 0.003, 0.55, 0.12, 32],
] as const;
export const shapes = [
  "Bloque",
  "Ladrillo",
  "Tejado",
  "Viga",
  "Dintel",
  "Columna",
  "Arco",
  "Plataforma",
  "Rueda",
  "Péndulo",
  "Puerta",
  "Caja",
  "Remate",
  "Insecto",
];
export const sizes = [
  [44, 44],
  [76, 38],
  [120, 44],
  [128, 20],
  [176, 22],
  [26, 84],
  [120, 60],
  [154, 24],
  [48, 48],
  [52, 52],
  [46, 74],
  [50, 50],
  [30, 30],
  [40, 40],
];
const int = (n: number) => z.number().int().min(0).max(n);
export const schema = z.object({
  version: z.literal(1),
  x: int(1100).min(100),
  y: int(520).min(90),
  ammo: z.array(int(6)).min(1).max(25),
  goal: int(100000),
  items: z
    .array(
      z
        .object({
          x: int(1200),
          y: int(570),
          k: int(13),
          m: int(5),
          a: z.number().min(-360).max(360),
          big: z.boolean(),
        })
        .refine((p) => p.k === 13 || p.m < 4),
    )
    .min(1)
    .max(120),
});
export type Level = z.infer<typeof schema>;
export type Piece = Level["items"][number];
export function piece(
  x: number,
  y: number,
  k: number,
  m = 0,
  big = false,
): Piece {
  return { x, y, k, m, a: 0, big };
}
export function size(p: Piece) {
  return p.k === 13 && p.big ? [50, 50] : sizes[p.k];
}
