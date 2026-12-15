export const cols = 23;
export const maps = [
  [
    ".#......*..#.#.........",
    ".#.####..#.#.#####.###.",
    ".#...#...#.#.....#...#.",
    ".#####.###.#####.#.#.#.",
    ".......#.#.|.....#.#.#.",
    ".#.##.##.#.#.#######.#.",
    "S..#...#...#...#.....#E",
    ".###.#...#.#.#...#####.",
    ".....#.#.#.#...#...#...",
    ".#####.#.#.#.#.###.#.##",
    "K..........#K......#...",
  ],
  [
    ".#.......#.#.....#K..#.",
    ".#.#####.#.#.###.#.#.#.",
    "...#*#...#.#...#...#...",
    "####.#..##.#.#.#######.",
    ".....#.....#.#.......#.",
    ".#########.###...#####.",
    "S........#.#...#......E",
    ".#######.#.#.#.#.#.####",
    ".#.........|.#...#..K..",
    ".#####.#####.######.##.",
    "K..........#...........",
  ],
  [
    "K......#...#.#..K......",
    "######...###.###.#####.",
    "..K....#...|.....#.....",
    ".##.####.#.#######.####",
    ".#.......#.#.......#...",
    ".####.####.#.#########.",
    "S#.......#.#..........E",
    ".#.#####.#.##.########.",
    "...#.#...#.#.........#.",
    "####.#.###.#.###.#####.",
    "....*......#...#....K..",
  ],
];
export const doors = maps.map((m) => m.join("").indexOf("E"));
export const switches = maps.map((m) => m.join("").indexOf("*"));
export const pickups = maps.map((m) =>
  [...m.join("")].flatMap((s, i) => (s === "K" ? [i] : [])),
);
export const starts = maps.map((m) => m.join("").indexOf("S"));
export const limits = [23, 29, 36];
export function step(map: string[], p: number, d: number, open = false) {
  const n = p + d;
  if (Math.abs(d) === 1 && Math.floor(n / cols) !== Math.floor(p / cols))
    return p;
  const tile = map[Math.floor(n / cols)]?.[n % cols];
  return !tile || tile === "#" || (tile === "|" && !open) ? p : n;
}
export function pathToExit(
  stage: number,
  at: number,
  keys: number[],
  open = false,
  map = maps[stage],
) {
  const queue = [{ at, keys, open, path: [] as number[] }];
  const seen = new Set<string>();
  for (const state of queue) {
    const id = [state.at, state.open, ...state.keys].join("/");
    if (seen.has(id)) continue;
    seen.add(id);
    if (!state.keys.length && state.at === doors[stage]) return state.path;
    for (const d of [1, -cols, cols, -1]) {
      const n = step(map, state.at, d, state.open);
      if (n !== state.at)
        queue.push({
          at: n,
          keys: state.keys.filter((k) => k !== n),
          open: state.open || n === switches[stage],
          path: [...state.path, n],
        });
    }
  }
  throw Error("Blocked storm route");
}
export const gears = [
  [[1, 6]],
  [
    [0, 10],
    [4, 13],
  ],
  [
    [1, 12],
    [6, 15],
    [2, 18],
    [3, 16],
  ],
];
export const valves = [
  [4, 6],
  [5, 10, 13],
  [5, 16, 7, 13],
];
export function twist(board: { mask: number }[], index: number, i: number) {
  board[i].mask = turn(board[i].mask);
  const pair = gears[index].find((g) => g.includes(i));
  if (pair) {
    const j = pair[0] === i ? pair[1] : pair[0];
    board[j].mask = turn(turn(turn(board[j].mask)));
  }
}
export function supplied(board: { mask: number }[], index: number) {
  const { wet, done } = flow(board, waterways[index].width);
  let last = -1;
  return (
    done &&
    valves[index].every((i) => {
      const k = wet.indexOf(i);
      if (k <= last) return false;
      last = k;
      return true;
    })
  );
}
// Channel ports are bit masks in clockwise order from north.
export const waterways = [
  { width: 3, route: [0, 1, 4, 3, 6, 7, 8] },
  { width: 4, route: [0, 4, 5, 1, 2, 6, 10, 9, 13, 14, 15] },
  { width: 5, route: [0, 1, 6, 5, 10, 15, 16, 11, 12, 7, 2, 3, 8, 13, 18, 19] },
];
export const turn = (mask: number) => ((mask << 1) & 15) | (mask >> 3);
export function channels(index: number) {
  const { width, route } = waterways[index];
  const count = route.at(-1)! + 1;
  const port = (d: number) =>
    d === -width ? 1 : d === 1 ? 2 : d === width ? 4 : 8;
  const board = Array.from({ length: count }, (_, i) => {
    const k = route.indexOf(i);
    const goal =
      k === -1
        ? 3
        : port(k === 0 ? -1 : route[k - 1] - i) |
          port(k === route.length - 1 ? 1 : route[k + 1] - i);
    return { goal, mask: goal };
  });
  board.forEach((_, i) => {
    if (gears[index].some((pair) => pair[1] === i)) return;
    for (let r = 0; r < 1 + ((i * 7 + index * 2) % 3); r++)
      twist(board, index, i);
  });
  return board;
}
export function flow(board: { mask: number }[], width: number) {
  const wet: number[] = [];
  let at = 0,
    entry = 8;
  while (board[at] && board[at].mask & entry && !wet.includes(at)) {
    wet.push(at);
    const out = board[at].mask ^ entry;
    if (out === 2 && at === board.length - 1) return { wet, done: true };
    if (
      (out === 8 && at % width === 0) ||
      (out === 2 && at % width === width - 1)
    )
      break;
    at += out === 1 ? -width : out === 2 ? 1 : out === 4 ? width : -1;
    entry = out === 1 ? 4 : out === 2 ? 8 : out === 4 ? 1 : 2;
  }
  return { wet, done: false };
}
export const solution = [1, 3, 2, 4, 2, 4, 1, 3, 4, 2, 3, 1, 3, 1, 4, 2];
export const locks = [0, 4, 10, 15];
export function peers(i: number, j: number) {
  return (
    (i % 5 === 0 && j % 5 === 0) ||
    ([3, 6, 9, 12].includes(i) && [3, 6, 9, 12].includes(j)) ||
    i % 4 === j % 4 ||
    Math.floor(i / 4) === Math.floor(j / 4) ||
    (Math.floor(i / 8) === Math.floor(j / 8) &&
      Math.floor((i % 4) / 2) === Math.floor((j % 4) / 2))
  );
}
export function conflict(board: number[], i: number) {
  return (
    !!board[i] && board.some((n, j) => i !== j && peers(i, j) && n === board[i])
  );
}
export const ledges = [
  [254, 474],
  [491, 380],
  [728, 467],
  [951, 368],
];
export const arches = [
  { x: 332, top: 0, bottom: 398 },
  { x: 612, top: 332, bottom: 720 },
  { x: 915, top: 0, bottom: 418 },
];
export const bubbles = [
  [232, 500],
  [534, 215],
  [830, 524],
];
export const cracks = [
  [136, 203, 226],
  [74, 85, 119],
  [81, 90, 91],
];
export const tower = [
  160, 350, 540, 730, 920, 1100, 910, 720, 530, 340, 530, 720, 910, 1100,
];
export const bells = [3, 6, 9, 12];
export const levelY = (i: number) => 590 - i * 118;
export const drift = (i: number, t: number) =>
  i % 3 === 2 ? Math.sin(t * 2 + i) * 34 : 0;
