import { Sim } from "../src/physics.ts";
import { arcade, Mode } from "../src/modes.ts";
import { levels } from "../src/levels.ts";
import assert from "node:assert/strict";
for (const id of [0, 2, 3, 4, 6]) {
  let best = 0;
  for (let x = 10; x <= 23 && !best; x += 1) {
    for (let y = -15; y <= 4 && !best; y += 0.5) {
      if (Math.hypot(x, y) > 24) continue;
      const s = new Sim(arcade(id, 0)),
        m = new Mode(s, id, 0);
      s.shoot(x, y);
      for (let t = 0; t < 270 && !m.scored; t++) {
        s.update();
        m.update();
      }
      best = s.score;
    }
  }
  assert.ok(best > 0, "Sin aciertos en modo " + id);
}
for (const id of [1, 5]) {
  const s = new Sim(arcade(id, 1)),
    m = new Mode(s, id, 1);
  while (!m.end && m.time <= 7200) {
    s.update();
    m.update();
  }
  if (id === 1) assert.equal(m.life, 0);
  else assert.equal(m.time, 7200);
}
for (const f of [2, 5, 6]) {
  const s = new Sim(levels[0]);
  s.shoot(22, -4, f);
  for (let t = 0; t < 50; t++) s.update();
  s.power();
  if (f === 5) assert.ok(s.live.some((b) => b.plugin.cold > s.tick));
  if (f === 6) for (let t = 0; t < 50; t++) s.update();
  assert.ok(s.score > 0);
}
console.log("Modos y habilidades verificados");
