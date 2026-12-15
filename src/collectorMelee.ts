import { clamp } from "./combat";
export const blows = {
  jab: { label: "Jab", reach: 144, height: 159, damage: 6, wind: 0.32 },
  cross: { label: "Cross", reach: 157, height: 116, damage: 9, wind: 0.37 },
  kick: { label: "Side kick", reach: 182, height: 105, damage: 13, wind: 0.46 },
  sweep: { label: "Sweep", reach: 178, height: 32, damage: 11, wind: 0.45 },
};
export type Blow = keyof typeof blows;
const strings: Blow[][][] = [
  [
    ["jab", "kick"],
    ["cross", "sweep"],
  ],
  [
    ["jab", "cross", "sweep"],
    ["sweep", "jab", "kick"],
  ],
  [
    ["cross", "jab", "sweep", "kick"],
    ["jab", "kick", "cross", "sweep"],
  ],
];
export class Exchange {
  steps: Blow[];
  index = 0;
  clock = 0;
  wind = 0;
  checked = false;
  constructor(
    stage: number,
    count: number,
    public face: number,
  ) {
    this.steps = strings[stage][count % 2];
    this.prepare();
  }
  prepare() {
    this.wind = this.clock = this.spec.wind + (this.index === 0 ? 0.26 : 0);
    this.checked = false;
  }
  get move() {
    return this.steps[this.index];
  }
  get spec() {
    return blows[this.move];
  }
  get hint() {
    return this.move === "jab"
      ? "S duck"
      : this.move === "sweep"
        ? "W jump"
        : "Space roll";
  }
}

// Articulated pieces in a 400-square coordinate space around the painted lunge.
type Point = [number, number];
export function paintExchange(
  c: CanvasRenderingContext2D,
  art: HTMLImageElement,
  m: Exchange,
  quiet: boolean,
) {
  const size = Math.max(art.width, art.height),
    w = (art.width * 400) / size,
    h = (art.height * 400) / size;
  function piece(
    points: number[],
    a: Point,
    b: Point,
    angle = 0,
    sx = 1,
    sy = 1,
  ) {
    c.save();
    c.translate(...b);
    c.rotate(angle);
    c.scale(sx, sy);
    c.translate(-a[0], -a[1]);
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.clip();
    c.drawImage(art, 200 - w / 2, 200 - h / 2, w, h);
    c.restore();
  }
  const angle = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  function bone(poly: number[], a: Point, b: Point, start: Point, end: Point) {
    const ratio =
      Math.hypot(end[0] - start[0], end[1] - start[1]) /
      Math.hypot(b[0] - a[0], b[1] - a[1]);
    piece(poly, a, start, angle(start, end) - angle(a, b), ratio, 1);
  }
  function bend(a: Point, b: Point, length: number, sign: number): Point {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1;
    const k =
      (sign * Math.sqrt(Math.max(0, length * length - (d * d) / 4))) / d;
    return [a[0] + dx / 2 - dy * k, a[1] + dy / 2 + dx * k];
  }
  const smooth = (n: number) => {
    const u = clamp(n, 0, 1);
    return u * u * (3 - 2 * u);
  };
  const drive =
    smooth(1 - m.clock / 0.165) * (1 - smooth((-m.clock - 0.055) / 0.18));
  const load = Math.sin(Math.PI * smooth(1 - m.clock / m.wind));
  const kicking = m.move === "kick" || m.move === "sweep",
    low = m.move === "sweep",
    cross = m.move === "cross";
  c.translate(-175, -297);
  const hip: Point = [
    180 + (kicking ? 14 : -17) * drive,
    213 + load * 8 + (low ? 21 : 0) * drive,
  ];
  const rotation =
    0.32 + load * 0.16 + (kicking ? 0.34 : cross ? -0.46 : -0.29) * drive;
  const body = (x: number, y: number): Point => [
    hip[0] + (x - 181) * Math.cos(rotation) - (y - 213) * Math.sin(rotation),
    hip[1] + (x - 181) * Math.sin(rotation) + (y - 213) * Math.cos(rotation),
  ];
  const foot: Point = [292 - 41 * (kicking ? drive : 0), 279];
  bone(
    [172, 207, 221, 212, 301, 264, 290, 289, 210, 247, 176, 230],
    [198, 223],
    [293, 276],
    hip,
    foot,
  );
  piece([283, 277, 295, 262, 333, 300, 304, 302], [293, 276], foot);
  const ankle: Point = [
    85 + 11 * load - (m.spec.reach - 112) * (kicking ? drive : 0),
    278 - (kicking ? load * 52 + drive * (m.spec.height - 16) : 0),
  ];
  const knee = bend(hip, ankle, 65, 1);
  bone(
    [87, 226, 98, 201, 178, 198, 191, 231, 97, 237],
    [174, 217],
    [107, 218],
    hip,
    knee,
  );
  bone(
    [68, 274, 97, 204, 123, 212, 92, 282],
    [108, 216],
    [83, 276],
    knee,
    ankle,
  );
  piece(
    [35, 300, 76, 264, 97, 275, 96, 304],
    [83, 276],
    ankle,
    kicking ? 0.65 * drive : 0,
  );
  function arm(front: boolean) {
    const strike = !kicking && cross === front ? drive : 0;
    const shoulder = body(front ? 177 : 136, 157);
    const guard = body(front ? 117 : 79, front ? 164 : 151);
    const fist: Point = [
      guard[0] + (204 - m.spec.reach - guard[0]) * strike,
      guard[1] + (297 - m.spec.height - guard[1]) * strike,
    ];
    const elbow = bend(shoulder, fist, 48, -1);
    bone(
      [71, 145, 127, 145, 137, 177, 68, 173],
      [123, 158],
      [77, 158],
      shoulder,
      elbow,
    );
    bone(
      [39, 145, 91, 145, 92, 173, 40, 172],
      [87, 158],
      [45, 158],
      elbow,
      fist,
    );
    piece([214, 209, 218, 183, 244, 181, 248, 211], [234, 188], fist, 1.25);
  }
  // Pivot the free end of the cloak separately so it clears his legs.
  piece(
    [250, 96, 400, 96, 400, 224, 250, 224],
    [250, 145],
    body(181, 145),
    rotation * 0.31,
    1.43,
    1,
  );
  arm(false);
  piece(
    [
      94, 97, 192, 96, 192, 148, 182, 164, 205, 218, 187, 247, 151, 207, 136,
      181, 113, 164, 119, 149, 94, 141,
    ],
    [181, 213],
    hip,
    rotation,
  );
  arm(true);
  if (!quiet && drive > 0.2) {
    c.save();
    c.globalAlpha = drive * 0.84;
    c.lineCap = "round";
    c.strokeStyle = "#ffd799";
    c.lineWidth = 4;
    c.shadowColor = "#ff6338";
    c.shadowBlur = 10;
    const x = 175 - m.spec.reach + 12,
      y = 297 - m.spec.height;
    c.beginPath();
    c.moveTo(x + 82, y + (kicking ? 48 : -12));
    c.quadraticCurveTo(x + 27, y + (low ? 17 : -12), x, y);
    c.stroke();
    c.restore();
  }
}
