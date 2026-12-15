import { paint } from "./paintedRig";
import { Combat, clamp, type Point } from "./combat";
type C = CanvasRenderingContext2D;
const pi = Math.PI,
  gold = "#ffd480",
  teal = "#58ffdc",
  ink = "#110e20",
  red = "#ff7257";
function line(c: C, a: Point, b: Point, w: number, col: string) {
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
}
function dot(c: C, p: Point, r: number, col: string) {
  c.beginPath();
  c.arc(...p, r, 0, 2 * pi);
  c.fillStyle = col;
  c.fill();
}
function label(c: C, s: string, x: number, y: number, n = 21, col = gold) {
  c.font = "bold " + n + "px Georgia";
  c.fillStyle = col;
  c.textAlign = "center";
  c.fillText(s, x, y);
}
export function fightArt(
  c: C,
  b: Combat,
  quiet: boolean,
  images: Record<string, HTMLImageElement>,
) {
  const t = quiet ? 0 : b.time;
  const impact = b.effects.find((v) => v.kind === "hit" && v.age < 0.13);
  c.save();
  const shade = c.createLinearGradient(0, 0, 0, 720);
  shade.addColorStop(0, "#130d23ba");
  shade.addColorStop(0.5, "#2818322c");
  shade.addColorStop(1, "#090a19bc");
  c.fillStyle = shade;
  c.fillRect(0, 0, 1280, 720);
  if (b.boss && b.phase > 0 && !quiet) {
    for (let i = 0; i < 112; i++) {
      const x = ((i * 117 + t * 235) % 1380) - 60,
        y = (i * 179 + t * 671) % 780;
      line(c, [x, y], [x - 6, y - 21], 1.6, "#ffeec44f");
    }
  }
  c.save();
  c.translate(0, b.boss ? 531 + Math.sin(t * 2.6) * 8 : 564);
  if (impact && !quiet) c.translate(6 * Math.sin(t * 148), -3);
  const h = b.hero,
    f = b.foe;
  for (const body of [h, f]) {
    c.fillStyle = "#130c20a8";
    c.beginPath();
    c.ellipse(body.x, 1, 78 + body.y * 0.14, 10, 0, 0, pi * 2);
    c.fill();
    if (body.move && body.attack && body.extension > 0.05) {
      const kick = ["sweep", "kick", "low", "spin", "flying"].includes(
        body.move,
      );
      c.save();
      c.translate(body.x, body.y - 87);
      c.scale(body.dir * body.scale, body.scale);
      const angle = ["low", "sweep"].includes(body.move) ? 0.32 : -0.43;
      c.beginPath();
      c.arc(0, 0, kick ? 153 : 116, angle - 0.7, angle + 0.65);
      c.lineWidth = kick ? 13 : 7;
      c.strokeStyle = body.enemy ? "#ff9a4699" : "#5efce698";
      c.stroke();
      c.restore();
    }
    if (body.rolling > 0 || body.dash > 0 || body.move === "spin") {
      for (let i = 2; i > 0; i--) {
        c.save();
        c.globalAlpha = 0.18 / i;
        c.translate(-i * body.dir * 31, 0);
        paint(c, body, t, images);
        c.restore();
      }
    }
  }
  if (b.counter && f.move === "heavy" && f.age < 0.68) {
    c.save();
    c.translate(f.x + 18 * f.dir, -154);
    c.shadowColor = "#ff5928";
    c.shadowBlur = 20;
    c.beginPath();
    c.arc(0, 0, 132, -2.7, -0.34);
    c.strokeStyle = "#ff963e";
    c.lineWidth = 6;
    c.stroke();
    for (let i = 0; i < 14; i++)
      dot(
        c,
        [((i * 47) % 185) - 92, -30 - ((t * 230 + i * 34) % 114)],
        3,
        gold,
      );
    c.restore();
  }
  c.save();
  if (b.victory && b.part !== 1) {
    const collapse = clamp(b.victory * 2.7, 0, 1);
    c.translate(f.x, 0);
    c.scale(1, 1 - 0.45 * collapse);
    c.rotate(f.dir * collapse * 0.22);
    c.translate(-f.x, 0);
  }
  paint(c, f, t, images);
  c.restore();
  paint(c, h, t, images);
  for (const fx of b.effects) {
    const u = fx.age / 0.44;
    c.save();
    c.translate(fx.x, fx.y);
    c.globalAlpha = 1 - u;
    const col =
      fx.kind === "guard" ? teal : fx.kind === "dust" ? "#ffe8ae93" : gold;
    if (fx.kind !== "dust") {
      c.beginPath();
      c.arc(0, 0, 12 + u * (fx.kind === "slam" ? 245 : 90), 0, 2 * pi);
      c.lineWidth = 6 * (1 - u);
      c.strokeStyle = col;
      c.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 16 + u * (84 + i * 6);
      const dy =
        fx.kind === "dust" ? -Math.abs(Math.sin(a)) * 0.33 : Math.sin(a);
      line(
        c,
        [Math.cos(a) * r * 0.65, dy * r * 0.65],
        [Math.cos(a) * r, dy * r],
        3 * (1 - u),
        col,
      );
    }
    c.restore();
  }
  if (b.surge > 0) {
    for (let j = 0; j < 44; j++)
      dot(
        c,
        [
          1280 - j * 31,
          10 - 45 * Math.sin((b.surge * pi) / 0.65) + Math.sin(j + t * 8) * 18,
        ],
        24,
        "#a7f9fdab",
      );
  }
  c.restore();
  c.restore();
}
export function fightHUD(c: C, b: Combat) {
  const h = b.hero,
    f = b.foe;
  c.save();
  c.fillStyle = "#0c101fee";
  c.beginPath();
  c.roundRect(25, 15, 948, 114, 14);
  c.fill();
  const bar = (
    x: number,
    y: number,
    w: number,
    r: number,
    color: string,
    rev = false,
  ) => {
    c.fillStyle = "#443746";
    c.fillRect(x, y, w, 11);
    c.fillStyle = color;
    c.fillRect(x + (rev ? 1 - r : 0) * w, y, w * r, 11);
  };
  label(c, "MEERA", 95, 48, 21, teal);
  label(c, b.boss ? "CAPTAIN" : "AMMA", 865, 48, 21, red);
  label(
    c,
    b.boss
      ? ["I   •   The rush", "II   •   Crosswind", "III   •   Last bend"][
          b.phase
        ]
      : "Kalari   •   " + b.part,
    500,
    48,
    24,
  );
  bar(48, 63, 428, h.hp / 100, teal);
  bar(520, 63, 428, f.hp / (b.boss ? 270 : b.part === 1 ? 100 : 65), red, true);
  if (b.boss)
    for (const i of [1, 2])
      line(c, [520 + (428 * i) / 3, 61], [520 + (428 * i) / 3, 76], 3, ink);
  bar(48, 83, 256, h.energy / 100, gold);
  bar(313, 83, 163, h.guard / 60, "#b1b4ff");
  bar(520, 83, 167, f.guard / 60, "#b1b4ff", true);
  bar(697, 83, 251, h.focus / 100, h.focus === 100 ? gold : "#39cced", true);
  label(c, "Stamina", 168, 116, 16);
  label(c, "Guard", 394, 116, 16);
  label(c, "Guard", 608, 116, 16);
  label(
    c,
    h.focus === 100
      ? "Q  •  Spin ready"
      : "Focus   " + Math.floor(h.focus) + "%",
    816,
    116,
    16,
  );
  let msg =
    b.part === 1
      ? ["punch", "kick", "roll"]
          .map(
            (k, i) =>
              (b.lesson.has(k) ? "✓ " : "") +
              ["J  Palm", "K  Kick", "Space  Roll"][i],
          )
          .join("     ")
      : "";
  if (b.noticeTime > 0) msg = b.notice;
  if (b.chain >= 2) msg = b.chain + " hit combo";
  if (b.phase && b.wave < 1.38) msg = "Wave approaching  •  Crouch or jump";
  if (b.banner > 0)
    msg =
      b.phase === 1
        ? "Crosswind   ◆   Checkpoint"
        : "Last bend   ◆   Checkpoint";
  if (msg) {
    c.fillStyle = "#120f20e6";
    c.beginPath();
    c.roundRect(382, 146, 516, 49, 12);
    c.fill();
    label(c, msg, 640, 179, 23);
  }
  c.restore();
}
