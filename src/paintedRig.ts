import { Fighter, pose, type Point } from "./combat";
type C = CanvasRenderingContext2D;
type Art = Record<string, HTMLImageElement>;
// Landmarks in the 600 x 600 design grid of the original Kerala costume sheets.
// Each cutout has two binding points and an outline in the source artwork.
type Cut = [Point, Point, number[]];
type Costume = {
  head: Cut;
  body: Cut;
  thigh: Cut;
  shin: Cut;
  boot: Cut;
  arm: Cut;
  wrist: Cut;
  tail?: Cut;
};
const meera: Costume = {
  head: [
    [154, 38],
    [151, 66],
    [108, 4, 197, 3, 196, 57, 166, 62, 156, 70, 139, 60, 131, 59, 110, 56],
  ],
  body: [
    [153, 365],
    [147, 449],
    [
      119, 363, 138, 355, 166, 364, 186, 367, 184, 389, 172, 390, 167, 427, 225,
      459, 219, 471, 180, 503, 151, 515, 83, 495, 79, 469, 117, 422, 129, 427,
      132, 410, 111, 393,
    ],
  ],
  thigh: [
    [184, 188],
    [215, 208],
    [173, 202, 217, 168, 245, 181, 228, 227, 197, 229],
  ],
  shin: [
    [215, 208],
    [215, 266],
    [194, 202, 230, 197, 238, 266, 192, 266, 201, 248, 190, 222],
  ],
  boot: [
    [213, 274],
    [230, 274],
    [201, 257, 225, 257, 229, 267, 254, 278, 252, 296, 192, 296],
  ],
  arm: [
    [178, 81],
    [198, 112],
    [170, 69, 202, 93, 205, 111, 193, 122, 175, 101, 169, 92],
  ],
  wrist: [
    [195, 111],
    [224, 90],
    [188, 106, 210, 93, 211, 76, 238, 74, 244, 106, 194, 127, 188, 118],
  ],
  tail: [
    [120, 68],
    [31, 98],
    [120, 69, 121, 81, 100, 100, 82, 119, 35, 132, 20, 81, 84, 49],
  ],
};
const captain: Costume = {
  head: [
    [142, 312],
    [142, 338],
    [102, 281, 159, 281, 171, 301, 159, 327, 149, 343, 128, 340, 112, 335],
  ],
  body: [
    [144, 335],
    [143, 419],
    [
      136, 329, 157, 329, 177, 338, 166, 370, 167, 392, 181, 403, 188, 496, 156,
      481, 154, 415, 100, 443, 104, 399, 112, 371, 110, 344,
    ],
  ],
  thigh: [
    [121, 432],
    [108, 494],
    [103, 428, 142, 418, 143, 487, 120, 517, 85, 512, 83, 466],
  ],
  shin: [
    [108, 491],
    [98, 554],
    [87, 483, 137, 479, 121, 534, 104, 556, 85, 556],
  ],
  boot: [
    [94, 564],
    [78, 564],
    [84, 548, 108, 548, 103, 588, 50, 588, 55, 567],
  ],
  arm: [
    [185, 351],
    [201, 398],
    [168, 332, 195, 334, 216, 390, 211, 409, 189, 408, 169, 370],
  ],
  wrist: [
    [201, 396],
    [205, 449],
    [188, 384, 214, 388, 220, 449, 211, 469, 183, 458, 190, 426],
  ],
  tail: [
    [157, 302],
    [218, 325],
    [157, 295, 208, 301, 239, 333, 208, 352, 169, 332, 158, 319],
  ],
};
const amma: Costume = {
  head: [
    [143, 33],
    [142, 62],
    [102, 5, 182, 3, 190, 39, 173, 55, 157, 56, 144, 69, 131, 60, 113, 56],
  ],
  body: [
    [144, 58],
    [139, 138],
    [
      132, 54, 154, 54, 176, 64, 163, 98, 171, 125, 185, 186, 136, 211, 93, 177,
      111, 119, 120, 87, 114, 66,
    ],
  ],
  thigh: [
    [122, 146],
    [110, 202],
    [105, 135, 142, 126, 143, 193, 127, 215, 89, 206],
  ],
  shin: [
    [108, 203],
    [100, 246],
    [89, 193, 131, 197, 110, 251, 87, 251],
  ],
  boot: [
    [99, 258],
    [83, 258],
    [87, 240, 111, 240, 110, 276, 64, 276, 70, 256],
  ],
  arm: [
    [173, 81],
    [187, 119],
    [159, 68, 186, 64, 198, 117, 181, 128, 166, 108],
  ],
  wrist: [
    [187, 119],
    [195, 161],
    [176, 108, 196, 106, 214, 163, 190, 177, 180, 144],
  ],
};
function joint(a: Point, b: Point, length: number, side: number): Point {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = Math.max(1, Math.hypot(dx, dy));
  const h = (side * Math.sqrt(Math.max(0, length * length - (d * d) / 4))) / d;
  return [(a[0] + b[0]) / 2 - dy * h, (a[1] + b[1]) / 2 + dx * h];
}
export function paint(
  c: C,
  f: Fighter,
  t: number,
  images: Art,
  joints = pose(f, t),
) {
  const { neck, hip, head, hand, rear, foot, back } = joints;
  const hero = !f.enemy,
    big = f.captain,
    kit = hero ? meera : big ? captain : amma;
  const img = hero ? images.stance : images.opponents;
  const mirror = hero ? 1 : -1;
  function piece(
    [a, b, outline]: Cut,
    from: Point,
    to: Point,
    width: number,
    flip = mirror,
  ) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1];
    const ax = b[0] - a[0],
      ay = b[1] - a[1];
    c.save();
    c.translate(...from);
    c.rotate(Math.atan2(dy, dx));
    c.scale(Math.hypot(dx, dy) / Math.hypot(ax, ay), width * flip);
    c.rotate(-Math.atan2(ay, ax));
    c.translate(-a[0], -a[1]);
    c.beginPath();
    for (let i = 0; i < outline.length; i += 2)
      c.lineTo(outline[i], outline[i + 1]);
    c.closePath();
    c.clip();
    c.drawImage(img, 0, 0, 600, 600);
    c.restore();
  }
  function under(a: Point, b: Point, w: number, col: string) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
  }
  const arm = (end: Point, far: boolean) => {
    const shoulder: Point = [neck[0] + (far ? 13 : -15), neck[1] + 12];
    const elbow = joint(shoulder, end, 47, 1);
    const skin = hero ? "#d77f39" : big ? "#91431e" : "#af6223";
    under(shoulder, elbow, big ? 22 : 14, skin);
    under(elbow, end, big ? 18 : 12, skin);
    piece(kit.arm, shoulder, elbow, hero ? 0.98 : 1);
    piece(kit.wrist, elbow, end, hero ? 1 : 0.94);
  };
  const leg = (end: Point) => {
    const knee = joint(hip, end, 65, -1);
    const fabric = hero ? "#473636" : "#d99e54";
    under(hip, knee, 31, fabric);
    under(knee, end, 15, hero ? "#773b20" : fabric);
    piece(kit.thigh, hip, knee, hero ? 1.05 : 0.86);
    piece(kit.shin, knee, end, hero ? 0.95 : 0.9);
    const tilt = end[1] < -64 ? -0.96 : 0;
    piece(
      kit.boot,
      end,
      [end[0] + 14 * Math.cos(tilt), end[1] + 14 * Math.sin(tilt)],
      0.8,
    );
  };
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.dir * f.scale, f.scale);
  if (f.rolling > 0) {
    c.translate(0, -55);
    c.rotate(f.travel * f.dir * (1 - f.rolling / 0.47) * 2 * Math.PI);
    c.translate(0, 55);
  }
  if (f.stun > 0) c.rotate(-0.11);
  if (kit.tail) {
    const origin: Point = hero
      ? [neck[0] - 18, neck[1] + 2]
      : [head[0] - 12, head[1] - 11];
    piece(
      kit.tail,
      origin,
      [
        origin[0] - (hero ? 95 : 57),
        origin[1] + 24 + 9 * Math.sin(t * 9) - 24 * f.pace,
      ],
      0.9,
    );
  }
  const front =
    f.move === "palm" ||
    f.move === "rush" ||
    f.move === "hook" ||
    f.move === "heavy" ||
    f.move === "feint";
  arm(front ? rear : hand, true);
  leg(back);
  leg(foot);
  const twist = f.move === "spin" ? Math.cos(Math.PI * 2 * f.progress) : 1;
  piece(
    kit.body,
    neck,
    hip,
    (hero ? 0.83 : 0.91) * (0.57 + 0.43 * Math.abs(twist)),
  );
  if (hero) {
    // Cover the hand in the original palm-strike pose with the plain tunic panel.
    piece(
      [
        [442, 66],
        [443, 151],
        [
          423, 64, 448, 67, 446, 85, 437, 94, 451, 101, 450, 123, 440, 131, 424,
          127, 420, 86,
        ],
      ],
      [neck[0] - 8, neck[1] + 4],
      [hip[0] - 7, hip[1] + 1],
      0.79,
    );
  }
  under(neck, head, 16, hero ? "#de8542" : "#ac5d24");
  if (hero) {
    const base: Point = [head[0] - 19, head[1] + 5];
    piece(
      [
        [116, 52],
        [98, 144],
        [
          112, 51, 135, 46, 122, 68, 105, 94, 118, 93, 101, 153, 86, 159, 92,
          106, 108, 79,
        ],
      ],
      base,
      [base[0] - 26 - f.pace * 31, base[1] + 78 + 6 * Math.sin(t * 8)],
      0.84,
    );
  }
  piece(kit.head, head, neck, 0.89 * (twist < 0 ? -1 : 1));
  arm(front ? hand : rear, false);
  c.restore();
}
