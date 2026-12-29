import { fruit, materials, size, type Piece } from "./catalog.ts";
type C = CanvasRenderingContext2D;
export const ink = "#411f29";
export function dot(
  c: C,
  x: number,
  y: number,
  r: number,
  color: string,
  w = 0,
  ry = r,
) {
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, 7);
  c.fillStyle = color;
  c.fill();
  if (w) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.stroke();
  }
}
export function line(c: C, color: string, w: number, ...pts: number[]) {
  c.beginPath();
  c.lineCap = "round";
  c.lineJoin = "round";
  c.strokeStyle = color;
  c.lineWidth = w;
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}
export function face(
  c: C,
  x: number,
  y: number,
  r: number,
  id: number,
  bug = false,
  frame = 0,
) {
  c.save();
  c.translate(x, y);
  c.scale(r / 24, r / 24);
  const color = bug
    ? ["#8fd829", "#ffc122", "#584aca", "#db6340", "#32ca71", "#02bfaa"][id]
    : fruit[id][1];
  if (bug) {
    for (const d of [-1, 1]) {
      line(c, ink, 3, d * 7, -18, d * 14, -31);
      dot(c, d * 14, -31, 3, ink);
      dot(c, d * 12, 19, 6, ink, 0, 4);
      if (id === 1 || id === 5) dot(c, d * 22, -8, 10, "#dcfcff", 2, 14);
      if (id === 4 || id === 0) dot(c, d * 19, 6, 9, color, 2);
    }
  } else {
    line(c, ink, 5, -2, -18, 1, -31, 10, -41);
    c.save();
    c.translate(1, -32);
    c.rotate(-0.45);
    dot(c, -9, -5, 12, "#8bd832", 2, 6);
    c.restore();
    if (id === 1) dot(c, -16, -7, 14, color, 2);
    if (id === 2) dot(c, 12, -40, 6, "#ffb200", 2);
    if (id === 6) {
      line(c, ink, 3, 19, -9, 39, 0, 19, 10);
      c.fillStyle = "#cee5ff";
      c.fill();
    }
  }
  dot(c, 0, 0, 24, color, 2.7, id === 3 ? 21 : 23);
  const g = c.createLinearGradient(0, -20, 0, 24);
  g.addColorStop(0, "#ffffff50");
  g.addColorStop(0.5, "#fff0");
  g.addColorStop(1, "#50003280");
  c.fillStyle = g;
  c.fill();
  dot(c, -12, -15, 6, "#ffffffa0", 0, 3);
  if (bug && id === 2) line(c, ink, 5, -18, -12, 0, -18, 18, -12);
  for (const d of [-1, 1]) {
    const xx = d * 8;
    dot(c, xx, -2, 7, "white", 1.3, frame === 1 ? 1 : 10);
    if (frame !== 1) {
      dot(c, xx + (bug ? -2 : 2), -1, 4, ink, 0, 6);
      dot(c, xx + (bug ? -3 : 1), -4, 1.6, "white");
    }
    if (!bug || frame === 2)
      line(c, ink, 3, d * 15, -14, d * 2, frame === 2 ? -17 : -9 - (id % 3));
    dot(c, d * 16, 7, 4, "#ff8885", 0, 2);
  }
  if (frame === 2) dot(c, 0, 12, 5, ink, 0, 6);
  else {
    c.beginPath();
    c.moveTo(-8, 10);
    c.quadraticCurveTo(0, frame === 1 ? 5 : 22, 9, 9);
    c.strokeStyle = ink;
    c.lineWidth = 2.6;
    c.stroke();
  }
  c.restore();
}
export function block(
  c: C,
  p: Piece,
  x = p.x,
  y = p.y,
  angle = (p.a * Math.PI) / 180,
  damage = 0,
  cold = false,
) {
  const [w, h] = size(p),
    m = p.m;
  if (p.k === 13) {
    face(c, x, y, w / 2, m, true);
    return;
  }
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const color = cold ? "#66ebff" : materials[m][1];
  if ([8, 9].includes(p.k)) {
    dot(c, 0, 0, w / 2, color, 3);
    dot(c, 0, 0, 9, "#fece76", 3);
  } else {
    const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, "#fff6bb");
    g.addColorStop(0.2, color);
    g.addColorStop(0.75, color);
    g.addColorStop(1, ["#ae4a18", "#3285c8", "#5a526d", "#233146"][m]);
    c.fillStyle = g;
    c.strokeStyle = ["#773916", "#16789c", "#38324f", "#202438"][m];
    c.lineWidth = 2.5;
    c.beginPath();
    if (p.k === 2) {
      c.moveTo(-w / 2, h / 3);
      c.lineTo(0, (-2 * h) / 3);
      c.lineTo(w / 2, h / 3);
      c.closePath();
    } else if (p.k === 6) {
      for (const [a, b] of [
        [-60, 30],
        [-60, -30],
        [60, -30],
        [60, 30],
        [40, 30],
        [40, -10],
        [-40, -10],
        [-40, 30],
      ])
        c.lineTo(a, b);
      c.closePath();
    } else c.roundRect(-w / 2, -h / 2, w, h, 4);
    c.fill();
    c.stroke();
    c.clip();
    line(
      c,
      "#ffffff77",
      3,
      -w / 2 + 3,
      h / 2,
      -w / 2 + 3,
      -h / 2 + 3,
      w / 2,
      -h / 2 + 3,
    );
    if (!m) {
      if (h > w) c.rotate(Math.PI / 2);
      const l = Math.max(w, h) / 2;
      for (let j = -6; j <= 6; j += 6)
        line(c, "#913d184d", 1.6, -l, j, 0, j + 2, l * 0.4, j, l, j + 1);
      for (const d of [-1, 1]) dot(c, d * (l - 8), 0, 2.5, "#85411f");
    } else if (m === 1)
      for (const d of [-10, 2])
        line(c, "#ffffff99", d === 2 ? 3 : 8, d - 22, 34, d + 22, -34);
    else
      for (const d of [-1, 1])
        dot(c, d * (w / 2 - 7), d * (h / 2 - 7), 3, "#36344999");
    if (p.k === 11)
      for (const d of [-1, 1]) line(c, "#994619", 5, -20, d * 20, 20, -d * 20);
  }
  if (damage > 0.05)
    line(
      c,
      ink,
      2,
      -w * 0.25,
      -h / 2,
      1,
      -2,
      -4,
      4,
      damage > 0.45 ? w * 0.3 : 0,
      h * 0.45,
    );
  if (damage > 0.45) line(c, ink, 2, 1, -2, w * 0.23, 2, w / 2, -6);
  c.restore();
}
export function ground(c: C) {
  c.fillStyle = "#ad5631";
  c.fillRect(0, 570, 1200, 110);
  for (let i = 0; i < 1200; i += 36) {
    dot(c, i, 595, 22, "#744225", 0, 14);
    dot(c, i, 585, 24, "#47751c", 0, 19);
    dot(c, i, 580, 22, "#8cc822", 0, 16);
    dot(c, i, 574, 22, "#c7ed43", 0, 7);
    dot(c, i + 12, 626 + (i % 43), 10, "#883d2866", 0, 6);
  }
}
export const bg = (w: number) => (w ? "/bg" + w + ".webp" : "/valley.webp");

// Cache all three poses of each character together at twice display resolution.
let atlas: HTMLCanvasElement | undefined;
export function sprite(
  c: C,
  x: number,
  y: number,
  r: number,
  id: number,
  bug = false,
  frame = 0,
) {
  if (!atlas) {
    atlas = document.createElement("canvas");
    atlas.width = 13 * 192;
    atlas.height = 3 * 192;
    const ctx = atlas.getContext("2d")!;
    ctx.scale(2, 2);
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 13; col++)
        face(
          ctx,
          48 + 96 * col,
          48 + 96 * row,
          24,
          col < 7 ? col : col - 7,
          col >= 7,
          row,
        );
  }
  c.drawImage(
    atlas,
    (id + (bug ? 7 : 0)) * 192,
    frame * 192,
    192,
    192,
    x - r * 2,
    y - r * 2,
    r * 4,
    r * 4,
  );
}
export function branch(c: C, t: number) {
  c.save();
  c.translate(-8, 200);
  c.rotate(Math.sin(t * 0.84) * 0.016);
  line(c, "#58283a", 29, -10, 5, 45, -8, 118, -66, 199, -85);
  line(c, "#8e4a42", 10, -10, -1, 45, -14, 116, -70, 195, -89);
  line(c, "#612d39", 10, 72, -32, 122, -15, 150, -30);
  for (let i = 0; i < 35; i++) {
    const x = (i * 117) % 214,
      y = -x * 0.48 - 35 + ((i * 41) % 51);
    dot(c, x, y, 27, "#de6491", 0, 19);
    dot(c, x, y - 9, 24, "#ffb2c4", 0, 18);
    for (let j = 0; j < 5; j++)
      dot(
        c,
        x + Math.cos(j * 1.257) * 10,
        y - 12 + Math.sin(j * 1.257) * 9,
        7,
        "#fff0ed",
      );
    dot(c, x, y - 12, 4, "#ffb838");
  }
  c.restore();
}
