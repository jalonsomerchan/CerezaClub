import { dot, ink, line, sprite } from "./art";
import { fruit } from "./catalog";

// Local coordinates are relative to the centre of the loaded pouch.
export function sling(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
  py: number,
  f: number,
  age: number,
  time: number,
) {
  c.save();
  c.translate(x, y);
  const base = 570 - y;
  const tension = Math.hypot(px - x, py - y) / 120;
  const kick = age ? Math.sin(age * 0.49) * Math.exp(-age / 12) : 0;
  const bend = kick * 9 - tension * 4;
  const fork = Math.min(53, base * 0.57);
  const pouchX = age ? kick * 29 : px - x;
  const pouchY = age ? 5 + kick * 7 : py - y;
  dot(c, 1, base, 39, "#3b31165c", 0, 7);
  function limb(side: number) {
    const ax = side * 39 + bend;
    const path = new Path2D();
    path.moveTo(0, base - 4);
    path.bezierCurveTo(-3, base * 0.67, 4, fork + 8, side * 7, fork);
    path.bezierCurveTo(side * 29, fork - 12, ax, 23, ax, -10);
    c.lineCap = "round";
    for (const [color, width, dx] of [
      [ink, 29, 0],
      ["#813619", 22, 0],
      ["#ce6422", 17, -2],
      ["#ffac41", 9, -5],
      ["#ffe28a", 3, -7],
    ] as const) {
      c.save();
      c.translate(dx, 0);
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke(path);
      c.restore();
    }
    dot(c, ax, -11, 11, "#ffd57b", 3, 6);
    dot(c, ax, -11, 5, "#b06028", 1, 2.5);
    c.save();
    c.translate(ax, 3);
    c.rotate(side * 0.09);
    for (let i = 0; i < 3; i++) {
      const h = i * 5;
      line(c, ink, 8, -12, h, 12, h - 2);
      line(c, "#f8a327", 5, -12, h, 12, h - 2);
      line(c, "#ffec93", 2, -10, h - 1, 4, h - 2);
    }
    c.restore();
  }
  function band(side: number) {
    const start = side * 39 + bend;
    const end = pouchX + side * 12;
    const yy = pouchY + 9;
    const width = 10 - 4 * tension;
    for (const [col, extra, dy] of [
      [ink, 4, 0],
      ["#9b2342", 0, 0],
      ["#ff7552", -4, -2],
    ] as const)
      line(c, col, width + extra, start, 5 + dy, end, yy + dy);
  }
  limb(1);
  band(1);
  if (!age)
    sprite(
      c,
      pouchX,
      pouchY,
      fruit[f][2],
      f,
      false,
      tension > 0.1 ? 2 : time % 3 < 0.12 ? 1 : 0,
    );
  band(-1);
  c.save();
  c.translate(pouchX, pouchY + 9);
  c.rotate(tension ? Math.atan2(y - py, x - px) : 0);
  c.beginPath();
  c.moveTo(-20, -3);
  c.quadraticCurveTo(0, 10, 20, -3);
  c.quadraticCurveTo(14, 17, 0, 16);
  c.quadraticCurveTo(-18, 16, -20, -3);
  c.fillStyle = "#aa4c28";
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.stroke();
  for (const d of [-1, 1]) dot(c, d * 11, 6, 2.5, "#ffd351", 1);
  c.restore();
  limb(-1);
  if (base > 90) {
    for (let i = 0; i < 6; i++) {
      const h = base - 11 - i * 7;
      line(c, ink, 10, -11, h, 11, h - 3);
      line(c, i % 2 ? "#9d2538" : "#d83937", 6, -11, h, 11, h - 3);
      line(c, "#ff8960", 2, -9, h - 1, -3, h - 2);
    }
    dot(c, 0, base - 54, 15, "#ffbf35", 3);
    dot(c, 0, base - 54, 10, "#b41f34", 2);
    dot(c, -3, base - 58, 3, "#ffefb0");
  }
  c.restore();
}
