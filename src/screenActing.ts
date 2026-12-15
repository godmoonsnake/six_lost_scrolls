import curves from "../content/performance.json";
import { Fighter, pose } from "./combat";
import { paint } from "./paintedRig";
type C = CanvasRenderingContext2D;
type Art = Record<string, HTMLImageElement>;
const { sin, cos, PI } = Math;
export const takes = [
  ["question", 4],
  ["mynah", 27.15],
  ["reflection", 31.25],
  ["couriers", 54.5],
  ["promise", 60.46],
  ["resolve", 67.91],
] as const;
export function speech(t: number) {
  for (const [name, start] of takes) {
    const a = curves[name],
      pos = (t - start) * 40,
      i = Math.floor(pos);
    if (i >= 0 && i < a.length)
      return (a[i] + ((a[i + 1] ?? 0) - a[i]) * (pos - i)) / 100;
  }
  return 0;
}
const ramp = (x: number) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
function path(c: C, d: string, col: string) {
  c.fillStyle = col;
  c.fill(new Path2D(d));
}
function oval(
  c: C,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, PI * 2);
  c.fill();
}
function pivot(c: C, x: number, y: number, a: number) {
  c.translate(x, y);
  c.rotate(a);
  c.translate(-x, -y);
}
const blink = (t: number) =>
  Math.max(
    0,
    ...[
      3.86, 6.78, 12.12, 15.87, 19.01, 22.81, 25.67, 27.92, 29.5, 31.21, 33.26,
      68.13, 70.75, 73.45,
    ].map((n) => ramp(1 - Math.abs(t - n) / 0.126)),
  );

// The portrait atlas is kept at its original coordinates. The head pivots at
// the base of the neck, while the shoulder and scarf layer breathes below it.
export function closeUp(
  c: C,
  im: Art,
  t: number,
  x: number,
  y: number,
  scale: number,
  mirror = false,
) {
  const img = im.portraits,
    voice = speech(t);
  const decision = t > 66 ? ramp((t - 68.3) / 1.5) : 0;
  const alarm = t < 8 ? ramp((t - 3.7) / 0.53) : t > 30 && t < 36 ? 1 : 0;
  const down =
    t < 9
      ? 0.19 + 0.13 * ramp((t - 4.4) / 1.1)
      : t > 66
        ? 0.15 - 0.22 * decision
        : t > 30
          ? 0
          : 0.18 + 0.16 * ramp((t - 23.8) / 2);
  const nod = 0.018 * sin(3.2 * t) + 0.012 * voice + 0.036 * sin(6 * t) * voice;
  c.save();
  c.translate(x, y + 3 * sin(t * 2.1));
  c.scale(mirror ? -scale : scale, scale);
  c.translate(-323, -227);
  const base = () => c.drawImage(img, 62, 22, 513, 591, 62, 22, 513, 591);
  const scarf = new Path2D(
    "M62 356 L207 362 Q337 393 403 395 L525 431 L575 620 H62Z",
  );
  c.save();
  c.clip(scarf);
  base();
  c.restore();
  c.save();
  pivot(c, 332, 345, down + nod);
  c.beginPath();
  c.rect(60, 15, 522, 412);
  c.clip();
  base();
  // Move the brows separately. The skin feathers hide the resting brows.
  const sorrow =
    t > 10 && t < 28
      ? ramp((t - 12) / 2) * (0.58 + 0.42 * ramp((t - 23) / 2))
      : 0;
  const worry = alarm + 1.45 * sorrow - decision * 0.85;
  const skin = (x: number, y: number, rx: number, ry: number, col: string) => {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0.62, 0, 0, 1);
    g.addColorStop(0, col);
    g.addColorStop(1, col + "00");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  skin(404, 165, 35, 21, "#ffa954");
  c.save();
  c.translate(0, -6 * worry + voice * 2);
  pivot(c, 375, 173, -0.185 * worry);
  path(
    c,
    "M357 185 Q378 158 417 158 Q426 161 424 170 Q390 166 357 185",
    "#331812",
  );
  c.restore();
  const lid = blink(t),
    gaze = decision * 3 - 4 * sin(t * 2) - 4;
  c.save();
  c.clip(
    new Path2D("M373 218 Q394 188 413 199 Q420 208 420 225 Q396 233 373 218"),
  );
  c.fillStyle = "#fff1da";
  c.fillRect(366, 185, 61, 50);
  const eye = 408 + gaze;
  oval(c, eye, 212, 11.8, 17, "#46210e");
  oval(c, eye + 1, 211, 7.5, 13, "#140d0b");
  oval(c, eye - 4, 205, 3.2, 3, "#fff9e9");
  c.restore();
  if (lid > 0) {
    if (lid > 0.55) {
      skin(399, 209, 39, 24, "#f79749");
      skin(462, 200, 13, 21, "#df7735");
    }
    for (const [a, b, w, h] of [
      [370, 195, 52, 34],
      [452, 182, 20, 33],
    ]) {
      c.save();
      c.translate(a, b);
      c.scale(w / 52, h / 34);
      c.beginPath();
      c.moveTo(-3, 25);
      c.quadraticCurveTo(29, -20, 51, 2);
      c.lineTo(54, 6 + lid * 24);
      c.quadraticCurveTo(26, -15 + lid * 61, -3, 25);
      c.fillStyle = "#ed9147";
      c.fill();
      c.beginPath();
      c.moveTo(-6, 23);
      c.quadraticCurveTo(26, -15 + lid * 61, 53, 6 + lid * 24);
      c.strokeStyle = "#2e120d";
      c.lineWidth = 4;
      c.stroke();
      c.restore();
    }
  }
  // Lip aperture and corners follow the recorded syllable envelope.
  skin(452, 284, 39, 22, "#ffad65");
  c.save();
  c.translate(453, 281);
  c.rotate(-0.11);
  const w = 22 + decision * 4 - voice * 5,
    gape = 1.1 + voice * 11 + alarm * 1.6;
  c.scale(w / 24, 1);
  if (sorrow) {
    c.translate(0, 4 * sorrow);
  }
  path(
    c,
    sorrow > 0.2
      ? "M-26 3 Q-12 -5 -4 -5 Q8 -7 24 1 Q5 6 -8 5 Z"
      : "M-26 0 Q-11 -4 -3 -4 Q5 -7 24 -1 Q15 12 0 10 Q-12 9 -26 0",
    "#c85431",
  );
  c.beginPath();
  c.moveTo(-26, 1 - decision * 4 + 3 * sorrow);
  c.quadraticCurveTo(3, -gape - 5 * sorrow, 24, sorrow);
  c.quadraticCurveTo(
    6,
    gape * 1.65 - 5 * sorrow,
    -26,
    1 - decision * 4 + 3 * sorrow,
  );
  c.fillStyle = "#571d17";
  c.fill();
  if (voice > 0.31) {
    c.clip();
    oval(c, 1, -3, 17, 3.3, "#fff2da");
    oval(c, 2, 9, 13, 4, "#e06e56");
  }
  c.restore();
  c.restore();
  c.save();
  c.clip(
    new Path2D(
      "M188 428 Q231 358 310 382 Q386 422 398 384 L503 413 L560 614 H120Z",
    ),
  );
  base();
  c.restore();
  c.restore();
}
export function bird(c: C, im: Art, t: number) {
  const amp = speech(t);
  c.save();
  c.translate(868, 373 + sin(t * 5) * 5);
  c.scale(-1.15, 1.15);
  c.translate(-352, -842);
  pivot(
    c,
    330,
    901,
    0.055 * sin(7 * t) + 0.13 * amp - 0.16 * ramp((t - 28.7) / 0.3),
  );
  const draw = () =>
    c.drawImage(im.portraits, 73, 695, 464, 529, 73, 695, 464, 529);
  const beak = new Path2D(
    "M420 774 Q469 749 543 778 L544 808 L480 801 L451 792 L420 786Z",
  );
  c.save();
  c.beginPath();
  c.rect(60, 670, 510, 570);
  const mask = new Path2D();
  mask.rect(60, 670, 510, 570);
  mask.addPath(beak);
  c.clip(mask, "evenodd");
  draw();
  c.restore();
  c.save();
  pivot(c, 424, 777, -0.52 + 0.53 * amp);
  c.clip(beak);
  draw();
  c.restore();
  if (blink(t) > 0.3) oval(c, 401, 752, 18, 17 * blink(t), "#503325");
  c.restore();
}
const actor = new Fighter();
export function reach(c: C, im: Art, t: number, flip: boolean) {
  const step = ramp((t - 33.28) / 1.45),
    touch = ramp((t - 34.08) / 1.58),
    lean = touch * 18;
  const f = actor;
  f.x = 0;
  f.y = 0;
  const p = pose(f, t * 0.48);
  p.hip = [0, -120 + 5 * sin(PI * step)];
  p.neck = [4 + lean, -189 + 5 * sin(PI * step) + 1.6 * sin(t * 3)];
  p.head = [7 + lean + 3 * step, p.neck[1] - 24];
  p.foot = [
    18 + 54 * ramp(step * 2) - 32 * step,
    -9 - 30 * sin(PI * ramp(step * 2)),
  ];
  p.back = [
    -26 - 38 * step + 31 * ramp(step * 2 - 1),
    -9 - 23 * sin(PI * ramp(step * 2 - 1)),
  ];
  p.hand = [28 + 76 * touch, -113 - 79 * touch - 19 * sin(touch * PI)];
  p.rear = [9 - 58 * touch, -105 - 13 * step];
  c.save();
  c.translate(flip ? 1280 : 0, 0);
  c.scale(flip ? -1 : 1, 1);
  c.translate(329 + 104 * step, 639);
  c.scale(1.95, 1.95);
  paint(c, f, t, im, p);
  c.restore();
}
