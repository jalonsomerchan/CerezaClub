import M from "matter-js";
import { Sim, type Orb, build } from "./physics.ts";
import { type Level, piece } from "./catalog.ts";
import { levels } from "./levels.ts";
import { dot, line } from "./art.ts";
export const modes = [
  "Cereza Basket",
  "Invasión",
  "Dianas",
  "Rebotes",
  "Cereza Golf",
  "Demolición",
  "Tiro de precisión",
];
export const tips = [
  "Encesta desde arriba y encadena aciertos",
  "Pulsa en vuelo para frenar la invasión",
  "Apunta a las dianas pequeñas para sumar más",
  "Rebota antes de alcanzar la estrella",
  "Entra en la copa con el mínimo de tiros",
  "Derriba todo lo posible en 60 segundos",
  "Aterriza en el centro de la marca",
];
export function arcade(id: number, d: number): Level {
  return {
    ...levels[0],
    items: id === 5 ? levels[39 + d * 10].items : [],
    ammo: Array(id === 5 || id === 1 ? 99999 : 10 - d * 2).fill(
      [0, 2, 0, 4, 0, 3, 0][id],
    ),
  };
}
export class Mode {
  id: number;
  d: number;
  s: Sim;
  time = 0;
  life = 3;
  chain = 0;
  hits = 0;
  bounce = false;
  scored = false;
  end = false;
  x = 850;
  y = 380;
  r = 70;
  rims: Orb[] = [];
  targets: { x: number; y: number; r: number }[] = [];
  constructor(s: Sim, id: number, d: number) {
    this.s = s;
    this.id = id;
    this.d = d;
    this.r = 77 - d * 11;
    const pad = (x: number, y: number, w: number, h: number) =>
      s.add(
        M.Bodies.rectangle(x, y, w, h, {
          isStatic: true,
          restitution: 0.94,
          label: "pad",
        }),
      );
    if (id === 0) this.rims = [pad(0, 0, 12, 16), pad(0, 0, 12, 16)];
    if (id === 2)
      for (let i = 0; i < 3; i++)
        this.targets.push({
          x: 650 + i * 185,
          y: 240 + 125 * (i % 2),
          r: this.r - i * 13,
        });
    if (id === 3) {
      pad(575, 480, 230, 18);
      pad(810, 200, 170, 18);
      this.x = 1010;
    }
    if (id === 4) {
      this.y = 570;
      pad(630, 550 - d * 28, 38, 40 + d * 56);
    }
    if (id === 6) this.y = 570;
    s.hit = (_, b) => {
      if (b.label === "floor" || b.label === "pad") this.bounce = true;
    };
  }
  get status() {
    return this.id === 1
      ? "Vidas " + this.life + " · Oleada " + (1 + Math.floor(this.time / 1200))
      : this.id === 5
        ? Math.ceil((7200 - this.time) / 120) + " s"
        : this.id === 0
          ? "Racha " + this.chain
          : "Aciertos " + this.hits;
  }
  reset() {
    if (!this.scored) this.chain = 0;
    this.scored = this.bounce = false;
    if ([0, 3, 6].includes(this.id)) {
      this.x = 760 + ((this.s.used * 137) % 300);
      if (this.id !== 6) this.y = 250 + ((this.s.used * 83) % 210);
    }
  }
  point(n: number) {
    this.hits++;
    this.scored = true;
    this.chain++;
    this.s.score += n;
    this.s.fx(this.x, this.y, "+" + n, "#fff66d");
  }
  update() {
    const s = this.s,
      id = this.id;
    this.time++;
    if (id === 5) {
      this.end = this.time >= 7200;
      this.hits += s.list.filter((b) => b.plugin.dead).length;
      s.list = s.live;
      if (!s.balls.length && s.list.filter((b) => !b.isStatic).length < 4) {
        for (const b of s.live) s.remove(b);
        s.list = [];
        for (const p of s.level.items) {
          const b = build(p);
          s.add(b);
          s.list.push(b);
          if (p.k === 9)
            M.Composite.add(
              s.e.world,
              M.Constraint.create({
                pointA: { x: p.x, y: p.y - 92 },
                bodyB: b,
                stiffness: 0.94,
                damping: 0.1,
              }),
            );
        }
      }
      return;
    }
    if (id === 1) {
      if (
        this.time %
          Math.max(
            92,
            350 - this.d * 60 - 20 * Math.floor(this.time / 1200),
          ) ===
        1
      ) {
        const p = piece(
          1150,
          210 + ((this.time * 73) % 290),
          13,
          this.time % 6,
        );
        const b = s.add(
          M.Bodies.circle(p.x, p.y, 20, {
            plugin: { p, hp: 3, max: 3, cold: 0 },
          }),
        );
        s.list.push(b);
      }
      for (const b of s.live) {
        M.Body.setVelocity(b, {
          x: -1.3 - this.d * 0.4 - this.time / 12000,
          y: -0.1 + Math.cos(this.time / 40) * 0.3,
        });
        if (b.position.x < 220) {
          s.remove(b);
          if (--this.life <= 0) this.end = true;
        }
      }
      s.list = s.live;
      this.hits = Math.floor(s.score / 500);
    }
    if (id === 0) {
      const x =
        this.x + (this.d || s.used > 1 ? Math.sin(this.time / 95) * 95 : 0);
      this.rims.forEach((b, i) =>
        M.Body.setPosition(b, { x: x + (i ? 1 : -1) * this.r, y: this.y }),
      );
    }
    const b = s.balls[0];
    if (!b || this.scored) return;
    const { x, y } = b.position;
    if (
      id === 0 &&
      Math.abs(x - this.rims[0].position.x - this.r) < this.r - 8 &&
      y >= this.y &&
      y < this.y + 15 &&
      b.velocity.y > 0
    )
      this.point(100 * (this.chain + 1));
    if (id === 2)
      for (const t of this.targets)
        if (Math.hypot(x - t.x, y - t.y) < t.r) {
          this.x = t.x;
          this.y = t.y;
          this.point(Math.round(10000 / t.r));
          t.y = 160 + ((t.y + 71) % 340);
          break;
        }
    if (id === 3 && this.bounce && Math.hypot(x - this.x, y - this.y) < this.r)
      this.point(300);
    if (
      id === 4 &&
      y > 534 &&
      Math.abs(x - this.x) < this.r / 2 &&
      b.velocity.y >= 0
    ) {
      this.point(1100 - s.used * 100);
      this.end = true;
    }
    if (id === 6 && this.bounce) {
      const dist = Math.abs(x - this.x);
      this.point(Math.max(0, 1000 - Math.round(dist * (5 + this.d * 3))));
    }
  }
  draw(c: CanvasRenderingContext2D) {
    const { id, x, y, r } = this;
    if (id === 0) {
      const a = this.rims[0].position.x;
      for (let i = 0; i <= 6; i++) {
        line(
          c,
          "white",
          4,
          a + (i * r) / 3,
          y,
          a + r * 0.3 + i * r * 0.23,
          y + 65,
        );
        line(c, "#fff9", 2, a, y + i * 10, a + 2 * r, y + i * 10);
      }
      line(c, "#cb321c", 10, a, y, a + 2 * r, y);
    }
    if (id === 2 || id === 3 || id === 6)
      for (const t of id === 2 ? this.targets : [{ x, y, r }])
        for (let i = 5; i > 0; i--)
          dot(
            c,
            t.x,
            t.y,
            (t.r * i) / 5,
            i % 2 ? "#ff3e42" : "white",
            1,
            id === 6 ? i * 3 : (t.r * i) / 5,
          );
    if (id === 3) {
      for (const b of this.s.e.world.bodies)
        if (b.label === "pad")
          line(
            c,
            "#fecd32",
            18,
            b.bounds.min.x,
            b.position.y,
            b.bounds.max.x,
            b.position.y,
          );
      c.fillStyle = "#ffda17";
      c.font = "52px serif";
      c.fillText("★", x - 24, y + 17);
    }
    if (id === 4) {
      line(c, "white", 5, x, y, x, y - 134);
      line(c, "#ff3344", 4, x, y - 134, x + 59, y - 111, x, y - 98);
      c.fillStyle = "#ff3344";
      c.fill();
      dot(c, x, y, r / 2, "#432134", 0, 10);
      line(c, "#724126", 38, 630, 570, 630, 530 - 56 * this.d);
    }
  }
}
