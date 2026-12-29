import { levels } from "../src/levels.ts";
import { check, Sim } from "../src/physics.ts";
import { schema, piece } from "../src/catalog.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const shots = JSON.parse(fs.readFileSync("tests/solutions.json", "utf8"));
assert.equal(levels.length, 100);
for (const [i, l] of levels.entries()) {
  schema.parse(l);
  for (const hz of [30, 60, 90, 120, 144]) check(l, hz);
  assert.ok(shots[i].length <= l.ammo.length);
  for (const delay of [240, 480]) {
    const s = new Sim(l);
    for (let n = 0; n < delay; n++) s.update();
    for (const [x, y, t] of shots[i]) {
      assert.ok(Math.hypot(x, y) <= 24 && x >= 1);
      s.shoot(x, y);
      do {
        if (s.age === t) s.power();
        s.update();
      } while (!s.done && !s.won);
      s.clear();
      if (s.won) break;
    }
    if (!s.won || s.score < 500) {
      console.log("FAIL", i + 1, delay);
      process.exitCode = 1;
    }
  }
}
assert.throws(() => check({ ...levels[0], items: [piece(600, 150, 13)] }));
assert.throws(() => schema.parse({ ...levels[0], ammo: [7] }));
for (let f = 0; f < 7; f++) {
  const s = new Sim(levels[0]);
  const a = s.shoot(18, -7, f);
  for (let n = 0; n < 40; n++) s.update();
  assert.ok(Math.abs(a.position.y - (440 - 140 + 20 * 20.5 * 0.138889)) < 0.01);
  s.power();
  s.power();
  assert.equal(s.balls.length, f === 1 ? 2 : 1);
}
const miss = new Sim({ ...levels[0], ammo: [0] });
miss.shoot(2, -2);
while (!miss.done) miss.update();
assert.ok(!miss.won && miss.used === 1);
if (!process.exitCode)
  console.log(
    "100 niveles estables y resueltos, dos reinicios y cinco frecuencias",
  );
