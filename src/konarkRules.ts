export const wrap = (n: number, r = 8) => ((n % r) + r) % r;
// Drive gears wind in half-spoke increments. A mirror rotation turns
// the outgoing ray through twice the angle of its normal.
export const gears = [
  [
    [1, 1, 0],
    [0, 1, -1],
    [0, 0, 1],
  ],
  [
    [1, -1, 0],
    [0, 1, 1],
    [2, 0, 1],
  ],
  [
    [1, 1, -1],
    [-2, 1, 1],
    [1, -2, 1],
  ],
];
export const goals = [
  [1, 4, 2],
  [5, 1, 7],
  [2, 6, 3],
];
export function turn(stage: number, state: number[], i: number, d: number) {
  return state.map((x, j) => wrap(x + d * gears[stage - 1][i][j]));
}
export const starts = goals.map((v, j) =>
  [
    [2, -2, 1],
    [-3, 2, -2],
    [3, -3, 3],
  ][j].reduce((a, d, i) => turn(j + 1, a, i, -d), v),
);
export const skies = [
  [94, 165],
  [255, 89],
  [446, 97],
];
export const mirrors = [
  [251, 526],
  [468, 386],
  [703, 511],
];
export const wheel = [1036, 329];
export const spoke = (stage: number) => [3, 6, 5][stage - 1];
export function target(stage: number) {
  const a = (spoke(stage) * Math.PI) / 4;
  return [wheel[0] + 149 * Math.cos(a), wheel[1] + 149 * Math.sin(a)];
}
export function beam(stage: number, angles: number[]) {
  let points = [skies[stage - 1], ...mirrors, target(stage)],
    path = points.slice(0, 2),
    tilts: number[] = [];
  for (let i = 0; i < 3; i++) {
    let [a, b] = points[i],
      [x, y] = points[i + 1],
      [u, v] = points[i + 2],
      incoming = Math.atan2(y - b, x - a),
      outgoing = Math.atan2(v - y, u - x),
      error = wrap(angles[i] - goals[stage - 1][i]);
    let tilt = (incoming + outgoing) / 2 + (error * Math.PI) / 8;
    tilts.push(tilt);
    if (path.length === i + 2 && path.at(-1) === points[i + 1]) {
      const ray = 2 * tilt - incoming;
      path.push(
        error
          ? [x + 1550 * Math.cos(ray), y + 1550 * Math.sin(ray)]
          : points[i + 2],
      );
    }
  }
  return { path, tilts, aligned: path.at(-1) === points[4] };
}
export const dances = [
  [0, 2, 4, 1, 5],
  [2, 4, 0, 5, 3, 1, 2],
];
export function phrase(stage: number, variation: number) {
  let seen = dances[stage - 5].map((v) => wrap(v + variation, 6));
  return {
    seen,
    answer: stage === 5 ? seen : [...seen].reverse().map((n) => wrap(n + 3, 6)),
  };
}
export const pads = [174, 482, 796, 1103];
export const rounds = [
  [1, 3, 0],
  [2, 0, 3, 1],
];
export const routes: Record<
  number,
  { end: number; obstacles: [number, string][] }
> = {
  7: {
    end: 3640,
    obstacles: [
      [460, "jump"],
      [893, "echo"],
      [1290, "water"],
      [1770, "roots"],
      [2320, "guard"],
      [2740, "string"],
      [3260, "roll"],
    ],
  },
  11: {
    end: 4350,
    obstacles: [
      [480, "jump"],
      [905, "roll"],
      [1280, "sun"],
      [1760, "roots"],
      [2290, "jump"],
      [2720, "guard"],
      [3150, "string"],
      [3710, "roll"],
      [4020, "sun"],
    ],
  },
  12: {
    end: 5195,
    obstacles: [
      [360, "roll"],
      [702, "jump"],
      [1060, "sun"],
      [1430, "echo"],
      [1770, "string"],
      [2280, "roll"],
      [2600, "guard"],
      [2910, "water"],
      [3400, "roots"],
      [3970, "jump"],
      [4320, "sun"],
      [4630, "roll"],
      [4990, "jump"],
    ],
  },
};
export const widths: Record<string, number> = {
  jump: 163,
  water: 302,
  roots: 339,
  string: 336,
};
export const sealStart = [0, 2, 3, 1, 2, 0];
export const unlock = (v: number[], i: number, d: number) =>
  v.map((val, j) => wrap(val + (i === j ? d : (i + 1) % 6 === j ? -d : 0), 4));
