import { wheel } from "./konarkRules";
export const team = [
  ["Pranav Halaharavi", "Sound Designer & Audio Engineer", "Lead Engineer"],
  ["Noah Jonathan J", "Lead Engineer"],
  ["Rahul J", "Lead Engineer"],
  ["P. Shashidhar Nag Reddy", "Story & Content Creator", "Lead Engineer"],
];
export const rollAt = 12;
export const endAt = rollAt + 3;
const tau = 2 * Math.PI;
const gold = "#ffda8b";
const smooth = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
export function ending(
  c: CanvasRenderingContext2D,
  images: Record<string, HTMLImageElement>,
  t: number,
  quiet: boolean,
) {
  const ramp = (start: number, len: number) => smooth((t - start) / len);
  const move = quiet ? 0 : 1;
  const phase = quiet ? 0 : Math.min(t, 26);
  const layer = (key: string, opacity: number) => {
    if (!opacity || !images[key]?.naturalWidth) return;
    c.globalAlpha = opacity;
    c.drawImage(images[key], 0, 0, 1280, 720);
    c.globalAlpha = 1;
  };
  const text = (
    s: string,
    x: number,
    y: number,
    size: number,
    tone: string,
    serif = true,
  ) => {
    c.font = serif
      ? "bold " + size + "px Georgia"
      : "600 " + size + "px Segoe UI, sans-serif";
    c.fillStyle = tone;
    c.fillText(s, x, y);
  };
  const point = (x: number, y: number, r: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#fffddd");
    g.addColorStop(0.14, "#ffdb76");
    g.addColorStop(0.47, "#ffa92466");
    g.addColorStop(1, "#ff9a1500");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  c.save();
  c.fillStyle = "#05171b";
  c.fillRect(0, 0, 1280, 720);
  c.textAlign = "center";
  layer("epilogue", 1);
  if (t < 9) {
    layer("solar", ramp(0, 1));
    c.globalAlpha = 1 - ramp(3.6, 1);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24 - Math.PI / 2;
      c.globalAlpha =
        (1 - ramp(3.6, 1)) * ramp(quiet ? 0.6 : 0.55 + i * 0.1, 0.48);
      point(
        wheel[0] + 149 * Math.cos(a),
        wheel[1] + 149 * Math.sin(a),
        i % 4 ? 11 : 26,
      );
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    layer("reunion", ramp(3.5, 1.4));
    layer("epilogue", ramp(7.1, 1.8));
  }
  const night = ramp(8.7, 3.6);
  c.fillStyle = "rgba(4,18,24," + (0.16 + 0.74 * night) + ")";
  c.fillRect(0, 0, 1280, 720);
  const light = ramp(2.45, 0.9) * (1 - ramp(10.7, 1.2));
  if (light) {
    c.save();
    c.globalAlpha = light;
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      // Six separate strokes lift off the wheel and fold into one star.
      const trail = (k: number) => {
        const f = quiet ? 0.84 : smooth((t - k * 0.62 - 2.55 - i * 0.12) / 7.6);
        const ring = Math.sin(f * Math.PI);
        const angle = a + f * 3.7;
        const x =
          wheel[0] +
          (485 - wheel[0]) * f +
          Math.cos(angle) * (149 * (1 - f) + ring * 385);
        const y =
          wheel[1] +
          (343 - wheel[1]) * f +
          Math.sin(angle) * (149 * (1 - f) + ring * 254);
        return [x, y];
      };
      if (move) {
        c.beginPath();
        for (let j = 0; j <= 24; j++) {
          const [x, y] = trail(j / 24);
          if (!j) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.lineWidth = 1.7;
        c.strokeStyle = "#fbc965aa";
        c.stroke();
      }
      const [x, y] = trail(0);
      point(x, y, 22);
    }
    c.restore();
  }
  const nearness = ramp(9.4, 1.45) * (1 - ramp(11.4, 1.45));
  if (nearness) {
    c.globalAlpha = nearness;
    point(485, 343, quiet ? 40 : 82);
    text("Six stories, six places. Keep them alive.", 640, 450, 34, "#fff2ce");
  }
  c.globalAlpha = night;
  for (let i = 1; i <= 54; i++)
    point(
      (i * 211) % 1280,
      (i * i * 71 + 720 - phase * (2 + (i % 6))) % 720,
      1.3 + (i % 3),
    );
  const roll = t - rollAt;
  if (roll >= 0) {
    c.globalAlpha = smooth(roll / 0.8);
    text("L E A T H M I N D", 640, 82, 23, gold, false);
    text("The Six Lost Scrolls", 640, 155, 59, "#fff3d3");
    c.strokeStyle = "#e7bb6a";
    c.lineWidth = 1;
    for (const y of [198, 503]) {
      c.beginPath();
      c.moveTo(157, y);
      c.lineTo(618, y);
      c.moveTo(662, y);
      c.lineTo(1123, y);
      c.stroke();
      c.save();
      c.translate(640, y);
      c.rotate(Math.PI / 4);
      c.strokeRect(-7, -7, 14, 14);
      c.restore();
    }
    team.forEach(([name, role, other], i) => {
      const f = smooth((roll - (quiet ? 0 : 0.36 + i * 0.32)) / 0.85);
      c.globalAlpha = f;
      const x = i % 2 ? 904 : 376,
        y = 268 + Math.floor(i / 2) * 134 + move * (1 - f) * 13;
      text(name, x, y, 32, "#fff5df");
      text(role, x, y + 36, 21, gold, false);
      if (other) text(other, x, y + 64, 21, gold, false);
    });
    c.globalAlpha = smooth((roll - 2) / 1);
    text("Thank you for playing", 640, 574, 30, "#ffebbd");
    text("T H E   E N D", 640, 618, 16, gold, false);
  }
  c.restore();
}
