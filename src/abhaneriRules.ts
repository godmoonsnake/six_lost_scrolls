// Each column is the change caused by raising one string. The rings wrap.
export const links = [
  [
    [1, 1, 0, 0],
    [0, 1, -1, 0],
    [0, 0, 1, 1],
    [0, 0, 0, 1],
  ],
  [
    [1, -1, 0, 1],
    [0, 1, 1, 0],
    [1, 0, 1, -1],
    [0, 1, 0, 1],
  ],
  [
    [1, 1, 0, -1],
    [-1, 1, 1, 0],
    [0, -1, 1, 1],
    [1, 0, -1, 2],
  ],
];
export function pull(p: number, state: number[], i: number, sign: number) {
  return state.map((x, j) => (x + links[p - 1][i][j] * sign + 5) % 5);
}
export const start = [
  [0, 2, 1, 3],
  [1, 4, 2, 0],
  [4, 1, 0, 2],
];
export const targets = start.map((v, j) =>
  [
    [2, -1, 1, -1],
    [2, -2, 2, -1],
    [-2, 2, -2, 2],
  ][j].reduce((a, x, i) => pull(j + 1, a, i, x), v),
);
export const symbols = ["☀", "☾", "❀"];
export const offsets: Record<string, number> = {
  left: -1,
  right: 1,
  up: -7,
  down: 7,
};
export const keyOf = (a: number, b: number) =>
  Math.min(a, b) * 40 + Math.max(a, b);
export const flights = [
  [0, 1, 8, 9, 2, 3, 4, 11, 12, 19, 18, 17, 16, 23, 30, 31, 32, 33, 34],
  [
    6, 5, 12, 11, 18, 17, 10, 9, 8, 15, 22, 23, 24, 25, 26, 27, 34, 33, 32, 31,
    30, 29, 28,
  ],
];
const branches = [
  [
    [0, 7, 14, 15, 8],
    [1, 2],
    [3, 10, 17],
    [4, 5, 6, 13, 12],
    [14, 21, 22, 15],
    [21, 28, 29, 22],
    [17, 24, 25, 18],
    [19, 20, 27, 26, 25],
    [23, 24],
    [26, 33],
    [12, 13],
    [8, 15],
  ],
  [
    [6, 13, 20, 19, 12],
    [5, 4, 3, 10],
    [11, 10],
    [18, 19],
    [9, 2, 1, 0, 7, 8],
    [7, 14, 21, 22],
    [15, 16, 17],
    [16, 23],
    [18, 25],
    [20, 27],
    [21, 28],
    [24, 31],
    [26, 33],
  ],
];
export const maps = flights.map((path, m) => {
  let edges = new Set<number>();
  for (const chain of [path, ...branches[m]])
    for (let i = 1; i < chain.length; i++)
      edges.add(keyOf(chain[i - 1], chain[i]));
  return [...edges].map((k) => [Math.floor(k / 40), k % 40]);
});
// 0 sunlight, 1 moonlight, 2 roots, 3 strength, 4 water
export const gates = [
  [
    [8, 9, 1],
    [3, 4, 2],
    [11, 12, 0],
    [17, 16, 3],
    [23, 30, 1],
    [32, 33, 0],
    [24, 23, 3],
    [18, 25, 1],
  ],
  [
    [12, 11, 1],
    [18, 17, 3],
    [9, 8, 0],
    [15, 22, 2],
    [23, 24, 4],
    [25, 26, 1],
    [27, 34, 0],
    [32, 31, 4],
    [29, 28, 1],
    [16, 23, 2],
    [18, 25, 4],
    [24, 31, 0],
  ],
];
export const seals = [
    [9, 12, 30],
    [26, 8, 18],
  ],
  loops = [
    [10, 29, 27],
    [3, 14, 19, 21],
  ];
export const marks = (m: number) => (m ? [...seals[m]].reverse() : seals[m]);
export const xy = (i: number) => [
  170 + (i % 7) * 154,
  175 + Math.floor(i / 7) * 94 + (i % 2 ? 27 : -16),
];
export function gate(m: number, a: number, b: number) {
  return gates[m].find(([x, y]) => keyOf(a, b) === keyOf(x, y))?.[2] ?? -1;
}
export const stations = [
    [940, 325, 940],
    [925, 380, 880],
  ],
  stairs = [1120, 160, 1130],
  cover = [150, 465, 780, 1110];
export function guard(row: number, t: number, hard: boolean) {
  let phase = (t * (hard ? 177 : 146) + [410, 1300, 790][row]) % 1820;
  return { x: 185 + Math.min(phase, 1820 - phase), dir: phase < 910 ? 1 : -1 };
}
export const sundials = [
    [1, 4, 16, 31],
    [5, 17, 23, 27, 30],
  ],
  pools = [22, 34];
