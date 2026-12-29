import { levels } from "../src/levels.ts";
import { Sim } from "../src/physics.ts";
import fs from "node:fs";
const shots = JSON.parse(fs.readFileSync("tests/solutions.json", "utf8"));
for (const [i, l] of levels.entries()) {
  const moves = shots[i];
  function wins(delay: number) {
    const s = new Sim(l);
    for (let n = 0; n < delay; n++) s.update();
    for (const [x, y, t] of moves) {
      s.shoot(x, y);
      do {
        if (s.age === t) s.power();
        s.update();
      } while (!s.done && !s.won);
      s.clear();
      if (s.won) return true;
    }
    return false;
  }
  if (wins(480)) continue;
  console.log("Buscando", i + 1);
  let ok = false;
  outer: for (const diff of [
    0.1, -0.1, 0.3, -0.3, 0.5, -0.5, 1, -1, 2, -2, 0.05, -0.05, 3, -3,
  ]) {
    for (const shot of moves) {
      const orig = shot[1];
      shot[1] += diff;
      if (Math.hypot(shot[0], shot[1]) <= 24 && wins(480) && wins(240)) {
        ok = true;
        break outer;
      }
      shot[1] = orig;
    }
  }
  if (!ok) throw Error("Nivel " + (i + 1));
  fs.writeFileSync("tests/solutions.json", JSON.stringify(shots));
}
