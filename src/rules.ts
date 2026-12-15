import { restoreStamps } from "./rewards";
import { freshWing,readWing } from "./sunbeamRules";
import { emptyWardrobe, migrateWardrobe } from "./scarves";
import { spawn, walkable, stops, available } from "./laneRules";
export const route = [
  "lane",
  "title",
  "legend",
  "study",
  "map",
  "arrival",
  "bazaar",
  "lesson",
  "patrol",
  "pillars",
  "escape",
  "warden",
  "wheels",
  "victory",
  "echo",
  "journal",
  "dholavira",
  "kerala",
  "meghalaya",
  "abhaneri",
  "konark",
] as const;
export type Stage = (typeof route)[number];
export const initial = {
  wing: freshWing(),
  wardrobe: emptyWardrobe(),
  stage: "title" as Stage,
  lanePos: { ...spawn },
  laneFace: "down",
  stamps: [] as string[],
  visited: 0,
  round: 3,
  scroll: false,
  slow: false,
  mute: false,
  quiet: false,
  halfway: false,
  linked: false,
  guardian: false,
  cleared: false,
  relics: 0,
  phase: 0,
  variation: 0,
  desert: 0,
  rivers: false,
  shell: false,
  sun: 0,
  light: false,
  finished: false,
  well: 0,
  clues: 0,
  strings: false,
  mountain: 0,
  roots: false,
  kerala: 0,
  strength: false,
};
export function restore(raw: string | null) {
  const s = JSON.parse(raw || "null");
  if (
    !s ||
    s.version !== 1 ||
    !route.includes(s.stage) ||
    ![3, 4, 5].includes(s.round) ||
    ["slow", "mute", "quiet", "scroll"].some((k) => typeof s[k] !== "boolean")
  )
    throw Error("Bad checkpoint");
  const restored = {
    ...initial,
    ...s,
    stamps: restoreStamps(s.stamps),
    stage: s.stage === "map" ? "lane" : s.stage,
    lanePos:
      s.lanePos &&
      Number.isFinite(s.lanePos.x) &&
      Number.isFinite(s.lanePos.y) &&
      walkable(s.lanePos)
        ? { x: s.lanePos.x, y: s.lanePos.y }
        : { ...spawn },
    laneFace: ["up", "down", "left", "right"].includes(s.laneFace)
      ? s.laneFace
      : "down",
    visited:
      Number.isInteger(s.visited) && s.visited >= 0 && s.visited < 64
        ? s.visited
        : 0,
    desert:
      Number.isInteger(s.desert) && s.desert >= 0 && s.desert <= 12
        ? s.desert
        : 0,
    rivers: s.rivers === true,
    shell: s.shell === true,
    kerala:
      Number.isInteger(s.kerala) && s.kerala >= 0 && s.kerala <= 10
        ? s.kerala
        : 0,
    mountain:
      Number.isInteger(s.mountain) && s.mountain >= 0 && s.mountain <= 9
        ? s.mountain
        : 0,
    well: Number.isInteger(s.well) && s.well >= 0 && s.well <= 14 ? s.well : 0,
    clues:
      Number.isInteger(s.clues) && s.clues >= 0 && s.clues <= 3 ? s.clues : 0,
    sun: Number.isInteger(s.sun) && s.sun >= 0 && s.sun <= 22 ? s.sun : 0,
    light: s.light === true,
    finished: s.finished === true,
    strings: s.strings === true,
    roots: s.roots === true,
    strength: s.strength === true,
    variation: [0, 1, 2, 3].includes(s.variation) ? s.variation : 0,
    relics: [0, 1, 2, 3].includes(s.relics) ? s.relics : 0,
    phase: [0, 1, 2].includes(s.phase) ? s.phase : 0,
  } as typeof initial;
  restored.wardrobe = migrateWardrobe(restored,s.wardrobe);
  restored.wing=readWing(s.wing);
  return restored;
}
export function errorType(target: number[], input: number[]) {
  return [...target].sort().join("") === [...input].sort().join("")
    ? "order"
    : "glyph";
}
export function onFloor(x: number, spans: number[][]) {
  return spans.some(([l, r]) => x >= l - 9 && x <= r + 9);
}
export function rotate(value: number, step: number) {
  return (value + step + 8) % 8;
}

export const gaps = [
  [832, 960],
  [2080, 2216],
  [2592, 2728],
  [4176, 4312],
  [5184, 5336],
  [5670, 5814],
];
export const beams = [1472, 3180, 3744, 4712, 6250];
export const checkpoint = 3520;
export const finish = 7100;
export const stretches = gaps
  .map(([edge], i) => [i ? gaps[i - 1][1] : 0, edge])
  .concat([[gaps.at(-1)![1], finish + 950]]);
export const obstacles = [
  ...gaps.map(([edge]) => ({ edge, jump: true })),
  ...beams.map((edge) => ({ edge, jump: false })),
].sort((a, b) => a.edge - b.edge);
export function gearTurn(
  pair: number[],
  index: number,
  step: number,
  linked: boolean,
) {
  const result = pair.slice();
  result[index] = rotate(pair[index], step);
  if (linked)
    result[1 - index] = rotate(pair[1 - index], index === 0 ? step : -2 * step);
  return result;
}
export function gearHint(start: number[], goal: number[]) {
  const queue = [{ pair: start, first: "" }];
  const seen = new Set<string>();
  while (queue.length) {
    const { pair, first } = queue.shift()!;
    if (seen.has(pair.join())) continue;
    seen.add(pair.join());
    if (pair.every((n, i) => n === goal[i])) return first;
    for (const index of [0, 1])
      for (const step of [1, -1]) {
        queue.push({
          pair: gearTurn(pair, index, step, true),
          first:
            first ||
            "Turn the " +
              (index ? "right" : "left") +
              " wheel one step " +
              (step > 0 ? "clockwise." : "counterclockwise."),
        });
      }
  }
  throw Error("Unreachable constellation");
}

// The campaign owns completion and replay transitions. Journal Lane only requests a destination.
export function returnHouse(s: typeof initial) {
  switch (s.stage) {
    case "journal":
      return 0;
    case "dholavira":
      return s.desert === 11 ? 1 : -1;
    case "kerala":
      return s.kerala === 10 ? 2 : -1;
    case "meghalaya":
      return s.mountain === 9 ? 3 : -1;
    case "abhaneri":
      return s.well === 14 ? 4 : -1;
    case "konark":
      return -1;
    default:
      return -1;
  }
}
export function enterLane(s: typeof initial, i: number) {
  return {
    ...s,
    stage: "lane" as Stage,
    cleared: false,
    lanePos: { ...stops[i] },
    laneFace: "down",
  };
}
export function chapterEntry(s: typeof initial, i: number, preview: boolean) {
  const stages: Stage[] = [
    "arrival",
    "dholavira",
    "kerala",
    "meghalaya",
    "abhaneri",
    "konark",
  ];
  if (i === 7 && available(s, 6, preview))
    return { ...s, stage: "konark" as Stage, sun: 14 };
  if (!stages[i] || !available(s, i, preview)) return null;
  let next = { ...s, stage: stages[i], cleared: false };
  if (!i) {
    next.round = 3;
    next.phase = 0;
    next.guardian = next.halfway = next.linked = false;
  }
  if (i === 1) next.desert = 0;
  if (i === 2) next.kerala = 0;
  if (i === 3) next.mountain = 0;
  if (i === 4) next.well = 0;
  if (i === 5) next.sun = 0;
  return next;
}
