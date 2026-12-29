import { levels } from "../src/levels.ts";
import { Sim, check } from "../src/physics.ts";
import { schema } from "../src/catalog.ts";
import fs from "node:fs";
type Shot = [number, number, number];
function fire(s: Sim, [x, y, t]: Shot) {
  s.shoot(x, y);
  do {
    if (s.age === t) s.power();
    s.update();
  } while (!s.done && !s.won);
  s.clear();
}
const all: Shot[][] = [];
for (const [i, l] of levels.entries()) {
  schema.parse(l);
  for (const hz of [30, 60, 90, 120, 144]) check(l, hz);
  function replay() {
    const s = new Sim(l);
    for (let n = 0; n < 240; n++) s.update();
    for (const shot of shots) fire(s, shot);
    return s;
  }
  const shots: Shot[] = [];
  let s = replay();
  while (!s.won && shots.length < l.ammo.length) {
    let best = -Infinity,
      choice: Shot = [22, -4, 45];
    for (const {
      position: { x, y },
    } of s.enemies) {
      for (const vx of [22, 18, 14, 10, 8, 6]) {
        const t = (x - l.x) / vx,
          vy = (y - l.y) / t - (t + 0.5) * 0.138889;
        if (Math.hypot(vx, vy) > 24) continue;
        const shot: Shot = [vx, vy, Math.round(2 * t - 10)];
        const trial = replay();
        fire(trial, shot);
        const rating = trial.score - trial.enemies.length * 2000;
        if (rating > best) {
          best = rating;
          choice = shot;
        }
        if (trial.enemies.length < s.enemies.length) break;
      }
      if (best > s.score - s.enemies.length * 2000 + 1900) break;
    }
    shots.push(choice);
    fire(s, choice);
  }
  if (!s.won || !replay().won) {
    console.log("FAIL", i + 1);
    process.exitCode = 1;
  }
  all.push(shots);
}
if (!process.exitCode)
  fs.writeFileSync("tests/solutions.json", JSON.stringify(all));
