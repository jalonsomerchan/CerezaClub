import { piece, type Level, type Piece } from "./catalog.ts";
export const worlds = [
  "Cerezos en flor del Jerte",
  "Garganta de los Infiernos",
  "Castillo de Granadilla",
  "Trujillo medieval",
  "Dehesa extremeña",
  "Monfragüe",
  "Cáceres monumental",
  "Mérida romana",
  "Alcazaba de Badajoz",
  "Fortaleza de los insectos",
];
// Left to right, uppercase marks a guard at the summit, lowercase a sheltered guard
const plans = [
  "aC BaC cAB CbC bCA CaB AcC CBcA CcBa bCCa",
  "DcA bDC CdB DDc adC CDb dBC DcAB bDAC DdCb",
  "EaC cEA eBC CEd dEB EbAC EeC AeCD BEbc eDEa",
  "FbC fDA EFb Fca FaBC dfCE FeDC eFfB FBdA CFfA",
  "GcB AgC GdE gEa FGe GcAD gDfB EGbc fGeD BgFa",
  "HeD hBCe CHfD Hfc HgAe gHEd dHfB GhCe HhFb eGHd",
  "IfH iCG DIe Ieh IfHg gIBd iGdF HIcg FiEh hIGf",
  "JgEI jFhC JHeF JigD JgEh hJfB FjIe GjHc jIgF HJiE",
  "KghI kGHd KIfg KjCe KfHi iKjF JkGe kHId FkJi jKHi",
  "LhKI lIgF LKgH LiJf kLHj LjKg hLkI JlKg kLjH LkJl",
];
export function tower(code: string, x: number, i: number): Piece[] {
  const t = code.toUpperCase().charCodeAt(0) - 65,
    b = code === code.toLowerCase(),
    out: Piece[] = [];
  let y = 570;
  const add = (dx: number, dy: number, k: number, m: number) =>
    out.push(piece(x + dx, y - dy, k, m));
  const guard = () => {
    const big = i > 24 && (i + x + t) % 3 === 0;
    out.push(
      piece(
        x,
        y - (big ? 25 : 20),
        13,
        (i + t + Math.floor(x / 10)) % Math.min(6, 1 + Math.floor(i / 4)),
        big,
      ),
    );
  };
  // Rolling foundations, stepped keeps, porticos and gatehouses.
  if (t === 1 && !b) {
    for (const d of [-32, 32]) add(d, 25, 11, 0);
    y -= 50;
  }
  if (t === 3 && i % 2) {
    add(0, 12, 7, 2);
    y -= 24;
    add(0, 30, 6, 1);
    y -= 60;
  }
  if (t === 4) {
    for (const d of [-42, 42]) add(d, 37, 10, 0);
    y -= 74;
    add(0, 10, 3, 2);
    y -= 20;
  }
  if (t === 6) {
    for (const d of [-36, 36]) add(d, 24, 8, 2);
    y -= 48;
    add(0, 10, 3, 0);
    y -= 20;
  }
  if (t === 9) {
    for (let j = 0; j < 2; j++) {
      add(0, 30, 6, j ? 0 : 2);
      y -= 60;
    }
  }
  if (t === 10) {
    add(0, 30, 6, 2);
    y -= 60;
  }
  if (t === 11) {
    add(0, 30, 6, 3);
    y -= 60;
  }
  if (t === 8 && i % 2) {
    for (const d of [-30, 30]) add(d, 25, 11, 1);
    y -= 50;
  }

  if (t === 7 || t === 11) {
    add(-38, 19, 1, 2);
    add(38, 19, 1, 2);
    y -= 38;
  }
  for (let f = 0; f < [1, 1, 2, 1, 2, 2, 1, 2, 3, 2, 3, 3][t]; f++) {
    const m = t < 3 ? 0 : t === 3 ? 1 : (t + f + i) % 3;
    if (
      (!f && b) ||
      (!b && t !== 5 && f === 1 && i >= 30 && (i + x + t) % 3 === 0)
    )
      guard();
    for (const s of [-1, 1]) {
      const mat = s === 1 && t >= 8 && f === 0 ? 3 : m;
      if ((t === 1 || t === 4 || t === 7 || t === 10) && !b && !f) {
        add(s * 43, 22, 0, mat);
        add(s * 43, 66, 0, mat);
      } else add(s * 46, 42, 5, mat);
    }
    y -= [1, 4, 7, 10].includes(t) && !b && !f ? 88 : 84;
    if (t === 7 && f === 1 && i % 10 === 0) {
      add(0, 11, 4, 0);
      y -= 22;
    } else {
      add(0, 10, 3, t >= 5 ? (m + 1) % 3 : 0);
      y -= 20;
    }
  }
  if (b) {
    add(0, 15, 2, t % 3);
  } else {
    guard();
    if (t >= 4) {
      add(-47, 15, 12, 0);
      add(47, 15, 12, 0);
    }
  }
  if (t === 5 || t === 8) add(0, -60, 9, 2);
  return out;
}
export const levels: Level[] = plans.flatMap((row, w) =>
  row.split(" ").map((plan, j) => {
    const i = w * 10 + j,
      n = plan.length,
      roster = [
        [0],
        [1, 0],
        [2, 0, 1],
        [3, 1, 0],
        [4, 2, 0],
        [5, 3, 1],
        [6, 0, 2],
        [5, 6, 3, 1],
        [3, 4, 6, 2],
        [6, 5, 2, 3],
      ][w];
    const items = [...plan].flatMap((c, k) =>
      tower(
        c,
        (n === 4 ? 844 : 870) +
          (k - (n - 1) / 2) * (158 + (j % 4) * 6) +
          ((j % 3) - 1) * 25,
        i,
      ),
    );
    const traps = [
      ["c", "r", "d", "rc", "cd", "r", "cc", "d", "r", "cd"],
      ["", "p", "w", "g", "c", "r", "w", "p", "cg", "wr"],
      ["d", "cc", "p", "g", "pp", "dr", "w", "dd", "wp", "cg"],
      ["w", "g", "cp", "p", "gd", "dc", "dp", "pc", "rr", "gw"],
      ["p", "d", "cw", "g", "r", "pr", "gp", "wc", "dc", "rd"],
      ["pg", "w", "gc", "p", "rd", "dp", "cr", "wg", "dr", "pg"],
      ["d", "gg", "p", "r", "gd", "gw", "pr", "cd", "pg", "wc"],
      ["g", "gp", "gc", "gr", "gd", "gw", "gg", "cg", "rg", "pg"],
      ["wd", "gg", "pw", "dg", "rw", "dp", "pp", "wr", "wp", "wg"],
      ["wp", "pd", "gw", "wg", "gp", "pr", "dp", "gg", "pw", "pg"],
    ][w][j];
    const left = items.reduce((min, p) => Math.min(min, p.x), 1200);
    [...traps].forEach((a, k) => {
      const x = left - 142 - k * (traps === "rr" ? 158 : 144);
      if (x < 290) return;
      if (a === "c") items.push(piece(x, 545, 11), piece(x, 495, 11));
      if (a === "w") items.push(piece(x, 546, 8, 2));
      if (a === "p") items.push(piece(x, 380 - (j % 3) * 55, 9, 3));
      if (a === "d")
        for (let q = 0; q < 3; q++)
          items.push(piece(x + (q - 1) * 34, 528, 5, q % 2));
      if (a === "g")
        items.push(
          piece(x, 540, 6, 2),
          piece(x, 480, 6, 0),
          piece(x, 426, 8, 2),
        );
      if (a === "r") items.push(piece(x, 558, 7, 2), piece(x, 531, 2, 0));
    });
    return {
      version: 1,
      x: 175,
      y: 440,
      goal: 0,
      ammo: Array.from({ length: n + 1 }, (_, k) =>
        (i === 52 || i === 93) && k === 0
          ? 2
          : roster[(k + (j % roster.length)) % roster.length],
      ),
      items,
    };
  }),
);
