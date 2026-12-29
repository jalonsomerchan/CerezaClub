import M from "matter-js";
import { fruit, materials, size, type Level, type Piece } from "./catalog.ts";
const { Engine, Body, Bodies, Composite, Events, Constraint } = M;
export const step = 1000 / 120;
export type Orb = M.Body & {
  plugin: {
    p?: Piece;
    f?: number;
    hp: number;
    max: number;
    cold: number;
    dead?: boolean;
  };
};
export function build(p: Piece) {
  const [w, h] = size(p),
    { x, y, k, m } = p;
  const [, , density, friction, restitution, strength] =
    materials[k === 13 ? 0 : m];
  const hp =
    k === 13 ? (p.big ? 6 : 3) + m * 0.3 : strength * Math.sqrt((w * h) / 2000);
  const opts = {
    density,
    friction,
    frictionStatic: 2,
    restitution,
    frictionAir: 0.006,
    isStatic: k === 7,
    sleepThreshold: 45,
    plugin: { p, hp, max: hp, cold: 0 },
  };
  let b =
    (k >= 8 && k <= 9) || k === 13
      ? Bodies.circle(x, y, w / 2, opts, 24)
      : k === 2
        ? Bodies.fromVertices(
            x,
            y,
            [
              [
                { x: 0, y: h },
                { x: w / 2, y: 0 },
                { x: w, y: h },
              ],
            ],
            opts,
          )
        : k === 6
          ? Body.create({
              ...opts,
              parts: [
                Bodies.rectangle(x, y - 20, w, 20),
                ...[-50, 50].map((dx) =>
                  Bodies.rectangle(x + dx, y + 10, 20, 40),
                ),
              ],
            })
          : Bodies.rectangle(x, y, w, h, opts);
  Body.setAngle(b, (p.a * Math.PI) / 180);
  return b as Orb;
}
export class Sim {
  e = Engine.create({
    enableSleeping: true,
    positionIterations: 14,
    velocityIterations: 10,
    constraintIterations: 4,
  });
  list: Orb[] = [];
  balls: Orb[] = [];
  score = 0;
  tick = 0;
  used = 0;
  age = 0;
  powered = false;
  damage = false;
  level: Level;
  fx = (_x: number, _y: number, _s: string, _c: string) => {};
  hit = (_a: Orb, _b: Orb) => {};
  constructor(level: Level) {
    this.level = level;
    this.add(
      Bodies.rectangle(600, 620, 1700, 100, {
        isStatic: true,
        friction: 1,
        label: "floor",
      }),
    );
    for (const p of level.items) {
      const b = build(p);
      this.list.push(b);
      this.add(b);
      if (p.k === 9)
        Composite.add(
          this.e.world,
          Constraint.create({
            pointA: { x: p.x, y: p.y - 92 },
            bodyB: b,
            stiffness: 0.94,
            damping: 0.1,
          }),
        );
    }
    Events.on(this.e, "collisionStart", (ev) => {
      for (const pair of ev.pairs) {
        const a = pair.bodyA.parent as Orb,
          b = pair.bodyB.parent as Orb;
        const speed =
          Math.abs(
            M.Vector.dot(
              M.Vector.sub(a.velocity, b.velocity),
              pair.collision.normal,
            ),
          ) * 2;
        for (const [u, v] of [
          [a, b],
          [b, a],
        ]) {
          if (u.plugin.f != null) this.hit(u, v);
          const p = u.plugin.p;
          if (!p || speed < (p.k === 13 ? 2.1 : 3.3)) continue;
          if (v.plugin.f === 6 && p.k !== 13 && p.m < 2) {
            this.hurt(u, 100);
            Body.setVelocity(v, {
              x: Math.max(14, v.velocity.x * 2),
              y: v.velocity.y * 2,
            });
          } else
            this.hurt(
              u,
              speed *
                (v.plugin.f === 3 ? 2.5 : v.plugin.f != null ? 1.4 : 0.85),
            );
        }
      }
    });
  }
  add(b: M.Body) {
    Composite.add(this.e.world, b);
    return b as Orb;
  }
  // Matter ignores sleeping pairs. Remember the contacts at rest so a
  // disappearing or sliding support wakes its neighbours even without impact.
  private rest = new Map<
    M.Body,
    { body: M.Body; x: number; y: number; angle: number }[]
  >();
  private refreshRest() {
    for (const b of this.e.world.bodies) {
      if (b.isStatic) continue;
      if (!b.isSleeping) {
        this.rest.delete(b);
        continue;
      }
      let contacts = this.rest.get(b);
      if (!contacts) {
        contacts = [];
        for (const other of this.e.world.bodies) {
          if (other === b || !M.Bounds.overlaps(b.bounds, other.bounds))
            continue;
          if (!M.Query.collides(b, [other]).length) continue;
          contacts.push({
            body: other,
            x: other.position.x,
            y: other.position.y,
            angle: other.angle,
          });
        }
        this.rest.set(b, contacts);
      }
      if (
        (!contacts.length && b.plugin.p?.k !== 9) ||
        contacts.some(
          ({ body, x, y, angle }) =>
            body.plugin.dead ||
            Math.abs(body.position.x - x) > 0.25 ||
            Math.abs(body.position.y - y) > 0.25 ||
            Math.abs(body.angle - angle) > 0.004,
        )
      ) {
        M.Sleeping.set(b, false);
        this.rest.delete(b);
      }
    }
  }
  remove(b: Orb) {
    this.rest.delete(b);
    for (const [other, contacts] of this.rest) {
      if (contacts.some((c) => c.body === b)) {
        M.Sleeping.set(other, false);
        this.rest.delete(other);
      }
    }
    b.plugin.dead = true;
    Composite.remove(this.e.world, b);
    for (const c of this.e.world.constraints.slice())
      if (c.bodyB === b) Composite.remove(this.e.world, c);
  }
  hurt(b: Orb, d: number) {
    const a = b.plugin;
    if (a.dead || !a.p) return;
    this.damage = true;
    a.hp -= d * (a.cold > this.tick ? 3 : 1);
    const dead = a.hp <= 0,
      n = dead ? (a.p.k === 13 ? 500 : 100) : 20;
    this.score += n;
    this.fx(b.position.x, b.position.y, "+" + n, dead ? "#ffcd30" : "#fff");
    if (dead) this.remove(b);
  }
  get live() {
    return this.list.filter((b) => !b.plugin.dead);
  }
  get enemies() {
    return this.live.filter((b) => b.plugin.p?.k === 13);
  }
  get won() {
    return this.level.goal
      ? this.score >= this.level.goal
      : !this.enemies.length;
  }
  get stable() {
    return this.live.every(
      (b) =>
        b.isSleeping ||
        b.isStatic ||
        (b.speed < 0.015 && b.angularSpeed < 0.001),
    );
  }
  ball(x: number, y: number, f: number, vx: number, vy: number) {
    const [, , r, m, restitution] = fruit[f];
    const b = this.add(
      Bodies.circle(x, y, r, {
        density: 0.003 * m,
        frictionAir: 0,
        restitution,
        plugin: { f },
      }),
    );
    Body.setVelocity(b, { x: vx, y: vy });
    this.balls.push(b);
    return b;
  }
  shoot(vx: number, vy: number, f = this.level.ammo[this.used]) {
    this.clear();
    this.age = 0;
    this.powered = false;
    this.used++;
    return this.ball(this.level.x, this.level.y, f, vx, vy);
  }
  clear() {
    this.balls.forEach((b) => this.remove(b));
    this.balls = [];
    this.age = 0;
  }
  power() {
    const b = this.balls[0];
    if (!b || this.powered) return;
    this.powered = true;
    const { x, y } = b.position,
      f = b.plugin.f;
    if (f === 1) {
      const v = Body.getVelocity(b);
      this.ball(x, y - 40, 1, v.x, v.y - 4);
      Body.setVelocity(b, { x: v.x, y: v.y + 3 });
    }
    if (f === 2 || f === 5) {
      this.fx(
        x,
        y,
        f === 2 ? "¡BUM!" : "¡Hielo!",
        f === 2 ? "#ff9321" : "#70eeff",
      );
      for (const u of this.live) {
        const dx = u.position.x - x,
          dy = u.position.y - y,
          d = Math.hypot(dx, dy) || 1;
        if (d > 185) continue;
        if (f === 5) {
          u.plugin.cold = this.tick + 480;
          if (u.plugin.p?.k === 13) Body.setVelocity(u, { x: 0, y: 0 });
        } else if (!u.isStatic) {
          M.Sleeping.set(u, false);
          Body.setVelocity(u, { x: (14 * dx) / d, y: (12 * dy) / d - 5 });
        }
        this.hurt(u, f === 2 ? 25 * (1 - d / 200) : 2);
      }
    }
  }
  update() {
    this.tick++;
    if (this.balls.length) this.age++;
    Engine.update(this.e, step);
    this.refreshRest();
    for (const b of this.live)
      if (b.position.y > 720 || b.position.x < 0 || b.position.x > 1200)
        this.hurt(b, 999);
  }
  get done() {
    return (
      (this.age >= 600 && this.stable) ||
      this.age > 1200 ||
      (this.age > 90 &&
        this.balls.every(
          (b) =>
            b.isSleeping ||
            b.position.x > 1250 ||
            b.position.x < -40 ||
            b.position.y > 700,
        ) &&
        this.stable)
    );
  }
}
export function check(l: Level, hz = 60) {
  const s = new Sim(l);
  let t = 0;
  const origin = Bodies.circle(l.x, l.y, fruit[l.ammo[0]][2]);
  for (const b of [...s.list, origin]) {
    const others = s.e.world.bodies.filter((u) => u !== b);
    if (M.Query.collides(b, others).some((pair) => pair.depth > 0.1))
      throw Error("Piezas solapadas en " + b.position.x + ", " + b.position.y);
  }
  for (let frame = 0; frame < 10 * hz; frame++) {
    t += 1000 / hz;
    while (t + 1e-8 >= step) {
      t -= step;
      s.update();
      if (
        s.damage ||
        s.list.some((b) => {
          const p = b.plugin.p!;
          return !(
            Math.hypot(
              b.position.x - p.x,
              b.position.y - p.y + (p.k === 6 ? 8 : 0),
            ) < 4 && Math.abs(b.angle - (p.a * Math.PI) / 180) < 0.08
          );
        })
      )
        throw Error("Estructura inestable en paso " + s.tick);
    }
  }
  if (
    !s.stable ||
    s.tick !== 1200 ||
    s.list.some(
      (b) =>
        ![b.velocity.x, b.velocity.y, b.angularVelocity].every(Number.isFinite),
    )
  )
    throw Error("Sin reposo");
  return s;
}
