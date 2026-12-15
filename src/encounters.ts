// Coordinates in the 1280 x 720 playfield.
export const cover = [165, 468, 782, 1115];
export const keys = [323, 953];
export const resonators = [206, 494, 786, 1074];
export const songs = [
  [0, 2],
  [3, 1, 0],
  [1, 3, 0, 2],
];
export const bridges = [
  { start: 2080, end: 2800 },
  { start: 5184, end: 5880 },
];
export function scouts(time: number) {
  return [0, 1].map((i) => {
    const phase = time * 0.99 + i * 2.4;
    return {
      position: 355 + i * 575 + Math.sin(phase) * 163,
      facing: Math.cos(phase) > 0 ? 1 : -1,
    };
  });
}
export function exposed(
  x: number,
  time: number,
  crouch: boolean,
  lure: number,
) {
  if (lure > 0 || (crouch && cover.some((cx) => Math.abs(cx - x) < 49)))
    return false;
  return scouts(time).some((s) => {
    const d = (x - s.position) * s.facing;
    return d >= -25 && d < 236;
  });
}
export function attack(phase: number, beat: number) {
  const patterns = [
    ["jump", "duck"],
    ["duck", "jump", "duck"],
    ["jump", "jump", "duck", "jump", "duck"],
  ];
  const list = patterns[phase];
  return list[beat % list.length];
}
export function dodged(type: string, height: number, slide: number) {
  return type === "jump" ? height > 62 : height < 8 && slide > 0;
}
export function highPath(x: number) {
  return bridges.findIndex(({ start, end }) => x >= start - 30 && x <= end);
}
export function canHook(x: number) {
  return bridges.findIndex(({ start }) => x >= start - 245 && x <= start - 45);
}
