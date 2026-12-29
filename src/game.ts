import { sling } from "./sling";
import Phaser from "phaser";
import { Sim, step } from "./physics";
import { fruit, size, type Level } from "./catalog";
import { Mode } from "./modes";
import { sound, useProfile } from "./store";
import { branch, bg, sprite as face, block, ground, line, dot } from "./art";
export type HUD = {
  score: number;
  left: number;
  enemy: number;
  f: number;
  msg: string;
  flight: boolean;
};
export function play(
  parent: HTMLElement,
  l: Level,
  w: number,
  id: number,
  d: number,
  hud: (h: HUD) => void,
  finish: (win: boolean, score: number, shots: number, hits: number) => void,
) {
  let paused = false,
    ended = false,
    drag = false,
    pan = false,
    last = 0,
    offset = 0,
    aim = false,
    vx = 22,
    vy = -4,
    acc = 0,
    prev = "",
    pressed = true;
  const s = new Sim(l),
    mode = id >= 0 ? new Mode(s, id, d) : null;
  let X = l.x,
    Y = l.y;
  const effects: {
    x: number;
    y: number;
    msg: string;
    col: string;
    t: number;
  }[] = [];
  const keys = new Set<string>();
  function fire() {
    if (paused || ended || s.balls.length || !aim) return;
    aim = drag = false;
    if (vx < 1) return;
    s.shoot(vx, vy);
    sound(270 + s.balls[0].plugin.f! * 45);
  }
  function power() {
    if (!s.powered) {
      s.power();
      sound(800);
    }
  }
  function key(e: KeyboardEvent) {
    if (paused || ended) return;
    if (e.code === "Space") e.preventDefault();
    keys.add(e.code);
    if (e.code === "Space" && !e.repeat) {
      if (s.balls.length) power();
      else {
        aim = true;
        fire();
      }
    }
  }
  function up(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", up);
  class Field extends Phaser.Scene {
    layer!: Phaser.Textures.CanvasTexture;
    sky!: Phaser.GameObjects.Image;
    preload() {
      this.load.image("sky", bg(w));
    }
    create() {
      this.sky = this.add.image(600, 337, "sky").setDisplaySize(1260, 680);
      this.layer = this.textures.createCanvas("field", 1200, 675)!;
      this.add.image(0, 0, "field").setOrigin(0);
      for (let i = 0; i < 240; i++) s.update();
      if (!s.stable || s.damage) throw Error("Estructura inestable");
      const hit = s.hit;
      s.hit = (a, b) => {
        hit(a, b);
        if (a.speed > 3 && b.label === "floor") sound(410);
      };
      s.fx = (x, y, msg, col) => {
        if (effects.length < 45) effects.push({ x, y, msg, col, t: 0 });
        if (msg === "+500" || msg === "¡BUM!" || msg === "+100") {
          if (useProfile.getState().effects)
            this.cameras.main.shake(100, 0.003);
          if (useProfile.getState().vibrate) navigator.vibrate?.(16);
          sound(msg === "+500" ? 950 : 90);
        }
      };
      this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
        if (paused || ended) return;
        if (s.balls.length) {
          power();
          return;
        }
        if (Math.hypot(p.x + offset - X, p.y - Y) < 105) {
          drag = true;
          aim = false;
        } else {
          pan = true;
          last = p.x;
        }
      });
      this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
        if (paused) return;
        if (pan) {
          offset += last - p.x;
          last = p.x;
        }
        if (drag) {
          aim = true;
          vx = Math.max(0, (X - p.x - offset) / 5);
          vy = (Y - p.y) / 5;
          limit();
        }
      });
      this.input.on("pointerup", () => {
        pan = false;
        if (drag) fire();
        drag = false;
      });
      this.input.on("pointerupoutside", () => {
        pan = drag = aim = false;
      });
    }
    update(_: number, dt: number) {
      if (paused || ended) return;
      const pad = navigator.getGamepads?.()[0];
      const dx =
        Number(keys.has("ArrowRight")) -
        Number(keys.has("ArrowLeft")) +
        (pad?.axes[0] || 0);
      const dy =
        Number(keys.has("ArrowDown")) -
        Number(keys.has("ArrowUp")) +
        (pad?.axes[1] || 0);
      if (!s.balls.length && Math.hypot(dx, dy) > 0.16) {
        aim = true;
        vx += dx * dt * 0.009;
        vy += dy * dt * 0.009;
        limit();
      }
      if (pad?.buttons[0]?.pressed && !pressed) {
        if (s.balls.length) power();
        else {
          aim = true;
          fire();
        }
      }
      pressed = !!pad?.buttons[0]?.pressed;
      acc += Math.min(100, dt);
      while (acc >= step) {
        acc -= step;
        s.update();
        mode?.update();
        if ((!mode && s.won) || mode?.end) {
          end(!mode || id !== 4 || mode.hits > 0);
          break;
        }
        if (
          s.done ||
          (mode?.scored && s.age > 105) ||
          (id === 1 && s.age > 115) ||
          (id === 5 && s.age > 185)
        ) {
          if (id === 4 && s.balls[0]) {
            X = l.x = Phaser.Math.Clamp(s.balls[0].position.x, 130, 800);
            Y = l.y = 515;
          }
          s.clear();
          s.age = 0;
          mode?.reset();
          if (s.used >= l.ammo.length) {
            end(!!mode && s.score > 0);
            break;
          }
        }
      }
      const b = s.balls[0],
        f = b?.plugin.f ?? l.ammo[s.used] ?? 0;
      const h = {
        score: s.score,
        left: l.ammo.length - s.used,
        enemy: s.enemies.length,
        f,
        msg: mode?.status || "",
        flight: !!b,
      };
      const str = JSON.stringify(h);
      if (str !== prev) {
        hud(h);
        prev = str;
      }
      const cam = this.cameras.main;
      if (!pan && !drag)
        offset +=
          ((b ? b.position.x - cam.width * 0.42 : X - 175) - offset) *
          Math.min(1, dt * 0.006);
      offset = Phaser.Math.Clamp(offset, 0, 1200 - cam.width);
      cam.scrollX = offset;
      this.sky.x = 600 + (offset / 1200 - 0.5) * 46;
      const c = this.layer.context;
      c.clearRect(0, 0, 1200, 675);
      if ((w === 0 || id === 1) && useProfile.getState().quality)
        branch(c, this.time.now / 1000);
      ground(c);
      mode?.draw(c);
      if (cam.width < 1100 && !b) {
        c.save();
        c.translate(offset + cam.width - 196, 96);
        c.fillStyle = "#322137aa";
        c.beginPath();
        c.roundRect(0, 0, 180, 85, 12);
        c.fill();
        c.scale(0.15, 0.14);
        mode?.draw(c);
        for (const o of s.live) {
          const p = o.plugin.p!;
          if (p.k === 13) dot(c, o.position.x, o.position.y, 28, "#bbff30");
          else block(c, p, o.position.x, o.position.y, o.angle);
        }
        dot(c, X, Y, 24, "#ff3154");
        c.strokeStyle = "white";
        c.lineWidth = 7;
        c.strokeRect(offset, 0, cam.width, 590);
        c.restore();
      }
      if (!mode)
        l.ammo
          .slice(s.used + (b ? 0 : 1), s.used + (b ? 3 : 4))
          .forEach((a, i) =>
            face(
              c,
              X - 54 - i * 37,
              551,
              16,
              a,
              false,
              (this.time.now / 1000 + i) % 4 < 0.16 ? 1 : 0,
            ),
          );
      const t = this.time.now / 1000;
      if (useProfile.getState().quality)
        for (let i = 0; i < 19; i++)
          dot(
            c,
            (i * 297 + Math.sin(t + i) * 40) % 1200,
            (i * 131 + t * 37) % 600,
            4,
            "#ffcee8ba",
            0,
            2,
          );
      for (const u of s.live) {
        const p = u.plugin.p!,
          { x, y } = u.position;
        if (p.k === 9) line(c, "#493338", 4, p.x, p.y - 92, x, y);
        if (p.k === 13) {
          const fear =
            b && Math.hypot(x - b.position.x, y - b.position.y) < 210;
          face(
            c,
            x,
            y + Math.sin(t * 3 + x) * 1.3,
            size(p)[0] / 2,
            p.m,
            true,
            fear || u.speed > 1 ? 2 : (t + x) % 4 < 0.16 ? 1 : 0,
          );
          if (u.plugin.cold > s.tick) dot(c, x, y, 27, "#58efffa0", 1);
        } else
          block(
            c,
            p,
            x - (p.k === 6 ? 8 * Math.sin(u.angle) : 0),
            y + (p.k === 6 ? 8 * Math.cos(u.angle) : 0),
            u.angle,
            1 - u.plugin.hp / u.plugin.max,
            u.plugin.cold > s.tick,
          );
      }
      const px = X - (aim ? vx * 5 : 0),
        py = Y - (aim ? vy * 5 : 0);
      sling(c, X, Y, px, py, f, s.age, t);
      if (aim)
        for (let i = 1; i < 38; i++) {
          const n = i * 1.35,
            x = X + n * vx,
            y = Y + n * vy + n * (n + 0.5) * 0.138889;
          if (y > 565) break;
          dot(c, x, y, Math.max(2, 6 - i * 0.11), "#fff", 1);
        }
      for (const u of s.balls) {
        const { x, y } = u.position;
        face(c, x, y, fruit[f][2], f, false, 2);
      }
      for (let i = effects.length - 1; i >= 0; i--) {
        const a = effects[i];
        a.t += dt / 650;
        if (a.t > 1) {
          effects.splice(i, 1);
          continue;
        }
        c.save();
        c.globalAlpha = 1 - a.t;
        if (useProfile.getState().effects) {
          if (a.msg === "+500") {
            c.save();
            c.translate(a.x + 35 * a.t, a.y - 140 * Math.sin(a.t * 3));
            c.rotate(a.t * 9);
            face(c, 0, 0, 19 * (1 - a.t * 0.45), 0, true, 2);
            c.restore();
          }
          for (let j = 0; j < 10; j++)
            dot(
              c,
              a.x + Math.cos(j * 7) * 85 * a.t,
              a.y + Math.sin(j * 7) * 85 * a.t + 40 * a.t * a.t,
              5,
              a.col,
            );
          c.strokeStyle = a.col;
          c.lineWidth = 5;
          c.beginPath();
          c.arc(a.x, a.y, a.t * (a.msg.startsWith("¡") ? 185 : 48), 0, 7);
          c.stroke();
        }
        c.font = '30px "Lilita One"';
        c.strokeStyle = "#44212b";
        c.lineWidth = 5;
        c.fillStyle = a.col;
        c.strokeText(a.msg, a.x - 25, a.y - a.t * 85);
        c.fillText(a.msg, a.x - 25, a.y - a.t * 85);
        c.restore();
      }
    }
  }
  function limit() {
    const a = Math.max(1, Math.hypot(vx, vy) / 24);
    vx = Math.max(0, vx / a);
    vy /= a;
  }
  function end(win: boolean) {
    ended = true;
    finish(
      win,
      s.score + (win && !mode ? 300 * (l.ammo.length - s.used) : 0),
      s.used,
      mode?.hits || 0,
    );
  }
  const width = () =>
    Math.min(
      1200,
      Math.max(
        490,
        Math.round((675 * parent.clientWidth) / parent.clientHeight),
      ),
    );
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: width(),
    height: 675,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    transparent: true,
    scene: Field,
    audio: { noAudio: true },
    banner: false,
  });
  const resize = () => game.scale.resize(width(), 675);
  window.addEventListener("resize", resize);
  return {
    pause(v: boolean) {
      paused = v;
      pressed = true;
      drag = aim = pan = false;
      keys.clear();
    },
    destroy() {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("resize", resize);
      game.destroy(true);
    },
  };
}
