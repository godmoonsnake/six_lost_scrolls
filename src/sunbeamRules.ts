export const wingEnabled =
  import.meta.env.MODE === "sunbeam" ||
  import.meta.env.VITE_SUNBEAM_WING === "1";
export const targets = [2, 3, 1, 1];
export function freshWing() {
  return { x: -3.9, z: 0, turns: [0, 0, 0, 0] };
}
export type Wing = ReturnType<typeof freshWing>;
export function readWing(raw: unknown): Wing {
  const s = raw as Wing;
  if (
    !s ||
    !Number.isFinite(s.x) ||
    !Number.isFinite(s.z) ||
    Math.abs(s.x) > 5.8 ||
    Math.abs(s.z) > 3.3 ||
    !Array.isArray(s.turns) ||
    s.turns.length !== 4 ||
    !s.turns.every((i) => Number.isInteger(i) && i >= 0 && i < 4)
  )
    return freshWing();
  return { x: s.x, z: s.z, turns: s.turns.slice() };
}
export function lit(s: Wing) {
  const i = targets.findIndex((t, i) => t !== s.turns[i]);
  return i < 0 ? 4 : i;
}
// Brass gears link each mirror to the next. Locking the incoming ray first
// leaves every preceding adjustment intact.
export function turnWing(s: Wing, i: number, d: 1 | -1) {
  if (!Number.isInteger(i) || i < 0 || i > 3 || lit(s) === 4) return;
  s.turns[i] = (s.turns[i] + 4 + d) % 4;
  if (i < 3) s.turns[i + 1] = (s.turns[i + 1] + 4 - d) % 4;
}
export const stations = [
  [-3.9, 1.15, -1.4],
  [-3, 1.45, 2.35],
  [3, 1.85, 2.35],
  [3.9, 2.12, -1.4],
];
export function nearWing(s: Wing) {
  return stations.findIndex(([x, , z]) => Math.hypot(x - s.x, z - s.z) <= 1.65);
}
