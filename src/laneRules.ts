import hub from "../content/hub.json";
import type { initial } from "./rules";
export type Point = { x: number; y: number };
export const stops = [
  ...hub.houses.map((h) => h.door),
  hub.study,
  hub.gate,
  hub.banyan,
  hub.board,
];
export const spawn = { x: hub.study.x, y: hub.study.y + 52 };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (x: number, l: number, r: number) =>
  Math.max(l, Math.min(r, x));
export const walls = stops.map(({ x, y }, i) => {
  let w = i === 8 ? 102 : i === 9 ? 49 : 159;
  return { l: x - w, r: x + w, t: y - (i === 9 ? 75 : 155), b: y - 37 };
});
export function walkable({ x, y }: Point) {
  return (
    x >= 68 &&
    x <= hub.width - 68 &&
    y >= 68 &&
    y <= hub.height - 68 &&
    !walls.some((w) => x > w.l && x < w.r && y > w.t && y < w.b)
  );
}
export function clear(a: Point, b: Point) {
  if (!walkable(a) || !walkable(b)) return false;
  return walls.every((w) => {
    let lo = 0,
      hi = 1;
    for (const [start, end, min, max] of [
      [a.x, b.x, w.l, w.r],
      [a.y, b.y, w.t, w.b],
    ]) {
      if (start === end) {
        if (start <= min || start >= max) return true;
        continue;
      }
      let l = (min - start) / (end - start),
        r = (max - start) / (end - start);
      lo = Math.max(lo, Math.min(l, r));
      hi = Math.min(hi, Math.max(l, r));
    }
    return lo >= hi;
  });
}
const corners = walls
  .flatMap((w) =>
    [w.l - 3, w.r + 3].flatMap((x) =>
      [w.t - 3, w.b + 3].map((y) => ({ x, y })),
    ),
  )
  .filter(walkable);
export function pathTo(from: Point, target: Point) {
  if (clear(from, target)) return [target];
  const pts = [from, ...corners, target],
    d = pts.map(() => Infinity),
    prev: number[] = [],
    done = new Set<number>();
  d[0] = 0;
  while (true) {
    let k = -1,
      min = Infinity;
    d.forEach((v, i) => {
      if (!done.has(i) && v < min) {
        k = i;
        min = v;
      }
    });
    if (k < 0) return [];
    if (k === pts.length - 1) {
      let path: Point[] = [];
      while (k > 0) {
        path.unshift(pts[k]);
        k = prev[k];
      }
      return path;
    }
    done.add(k);
    pts.forEach((v, i) => {
      let cost = d[k] + distance(pts[k], v);
      if (!done.has(i) && cost < d[i] && clear(pts[k], v)) {
        prev[i] = k;
        d[i] = cost;
      }
    });
  }
}
export function slide(p: Point, x: number, y: number) {
  const next = { ...p };
  if (walkable({ x: p.x + x, y: p.y })) next.x += x;
  if (walkable({ x: next.x, y: p.y + y })) next.y += y;
  return next;
}
export function powers(s: typeof initial) {
  return [s.scroll, s.rivers, s.strength, s.roots, s.strings, s.light];
}
export function available(s: typeof initial, i: number, preview = false) {
  return !preview || i === 0 ? powers(s).slice(0, i).every(Boolean) : false;
}
export function houseState(s: typeof initial, i: number, preview = false) {
  if (preview && i > 0) return "sketched";
  return powers(s)[i]
    ? "restored"
    : available(s, i, preview)
      ? "painted"
      : "sketched";
}
export function goal(s: typeof initial, preview = false) {
  let n = powers(s).indexOf(false);
  return preview && s.scroll ? 6 : n < 0 ? 7 : n;
}
