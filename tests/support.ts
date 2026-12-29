import M from "matter-js";
import { Sim } from "../src/physics.ts";
import { tower, levels } from "../src/levels.ts";
import assert from "node:assert/strict";
for (const code of ["A", "C"]) {
  for (const move of [false, true]) {
    const s = new Sim({ ...levels[0], items: tower(code, 845, 0) });
    for (let n = 0; n < 240; n++) s.update();
    const b = s.enemies[0],
      height = b.position.y;
    assert.ok(b.isSleeping);
    const support = s.list[2];
    if (move) M.Body.translate(support, { x: 200, y: 0 });
    else s.hurt(support, 1000);
    for (let n = 0; n < 100; n++) s.update();
    assert.ok(
      b.plugin.dead || b.position.y > height + (code === "C" ? 18 : 95),
      "El insecto debe caer al perder la viga",
    );
  }
}
console.log("Caída tras romper o desplazar apoyos, con una y dos plantas");
