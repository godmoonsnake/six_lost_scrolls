import review from "../content/scarf-review.json";
import type { initial } from "./rules";
import { powers } from "./laneRules";

import {
  regions,
  type Region,
  type Suit,
  regionOf,
  suit,
  colour,
  tailor,
  home,
  keeperLine,
} from "./regional";
export type Gift = Region | "nalanda" | Suit;
export type Scarf = "red" | Gift;
export type Wardrobe = { equipped: Scarf; gifts: Gift[] };
type Save = typeof initial;
const mode = import.meta.env.MODE;
export const reviewMode =
  import.meta.env.DEV && (mode === "scarves" || mode === "outfits");
const cleared = (r: { approved: boolean; status: string }) =>
  r?.approved === true && r.status === "approved";
export const approved = [review.karnataka, review.nalanda].every(cleared);
export const enabled = reviewMode || approved;
export const regional =
  (reviewMode && mode === "outfits") ||
  (approved &&
    cleared(review.regional) &&
    regions.every((k) => cleared(review[k])));
export const designs: Scarf[] = ["red", "karnataka", "nalanda"];
if (regional) designs.push(...regions.slice(1), ...regions.map(suit));
export const names: Record<string, string> = {
  red: "Original red",
  nalanda: "Nalanda",
};
export const messages: Record<string, string> = {
  nalanda:
    "Guru Sanjukta   •   We made this scarf for you. Each of its six bands remembers a place where you found a scroll.",
};
regions.forEach((id, i) => {
  names[id] = home(i);
  names[suit(id)] = home(i) + " outfit";
  messages[id] = keeperLine(i);
});
export const isSuit = (id: string) => id.endsWith("-lane");
export function emptyWardrobe(): Wardrobe {
  return { equipped: "red", gifts: [] };
}
export function earned(s: Save, active = regional): Gift[] {
  const list: Gift[] = [];
  if (s.scroll && s.stage !== "echo") list.push("karnataka");
  const held = powers(s);
  if (active)
    regions.forEach((k, i) => {
      if (i && held[i]) list.push(k);
    });
  if (held.every(Boolean)) list.push("nalanda");
  return list;
}
export function migrateWardrobe(
  s: Save,
  raw: unknown,
  active = regional,
): Wardrobe {
  const src = raw as Partial<Wardrobe> | null;
  const valid = earned(s, active);
  if (s.stage === "echo" && s.scroll && !valid.includes("karnataka"))
    valid.unshift("karnataka");
  const receipts = src?.gifts;
  const gifts: Gift[] = Array.isArray(receipts)
    ? valid.filter((k) => receipts.includes(k))
    : earned(s, active);
  if (active && Array.isArray(receipts))
    for (const id of regions)
      if (gifts.includes(id) && receipts.includes(suit(id)))
        gifts.push(suit(id));
  return { equipped: gifts.find((k) => k === src?.equipped) ?? "red", gifts };
}
export function unlockLane(s: Save, i: number, active = regional) {
  const id = regions[i];
  if (
    !active ||
    !id ||
    !powers(s)[i] ||
    !s.wardrobe.gifts.includes(id) ||
    s.wardrobe.gifts.includes(suit(id))
  )
    return false;
  s.wardrobe = { ...s.wardrobe, gifts: [...s.wardrobe.gifts, suit(id)] };
  return true;
}
export function grant(s: Save, homecoming = false) {
  const gifts = s.wardrobe.gifts;
  const added = earned(
    homecoming && s.stage === "echo" ? { ...s, stage: "lane" } : s,
  ).filter((k) => !gifts.includes(k));
  s.wardrobe = { ...s.wardrobe, gifts: [...gifts, ...added] };
  return added;
}
export function equip(s: Save, id: Scarf) {
  if (id !== "red" && !s.wardrobe.gifts.includes(id)) return false;
  s.wardrobe = { ...s.wardrobe, equipped: id };
  return true;
}

// Source-cell boundaries, never screen coordinates. A colour mask confines
// work to the original folds. Keep the dancer's stonework and boat crew intact.
const sheets: Record<string, [number, number]> = {
  meeralane: [4, 3],
  meeramotes: [4, 4],
  stance: [2, 2],
  run: [4, 2],
  rest: [3, 2],
  action: [4, 4],
  odissi: [3, 1],
  swimmer: [2, 2],
  crew: [1, 1],
};
function motif(section: number, x: number, y: number) {
  switch (section) {
    case 0:
      return Math.abs(y - 0.5) < (x < 0.5 ? 0.32 : 0.13);
    case 1:
      return (x - 0.5) ** 2 + (y - 0.5) ** 2 < 0.09;
    case 2:
      return y > 0.28 && y < 0.72;
    case 3:
      return Math.abs(y - 0.22 - Math.abs(x - 0.5)) < 0.18;
    case 4:
      return Math.abs(y - 0.5 - 0.26 * Math.sin(6.283 * x)) < 0.17;
    default:
      return Math.abs(x - 0.5) + Math.abs(y - 0.5) < 0.47;
  }
}
const hues = [
  [122, 47, 161],
  [196, 52, 121],
  [21, 116, 118],
  [39, 92, 181],
  [211, 79, 32],
  [118, 44, 127],
];
export function weave(img: HTMLImageElement, key: string, id: Gift) {
  const [cols, rows] = sheets[key],
    c = document.createElement("canvas");
  const w = (c.width = img.naturalWidth),
    h = (c.height = img.naturalHeight);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const pixels = g.getImageData(0, 0, w, h),
    p = pixels.data;
  const lane = key.startsWith("meera");
  const region = regionOf(id);
  const fabric = lane && isSuit(id) ? p.slice() : undefined;
  if (region >= 0) id = regions[region];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const cellW = w / cols,
        cellH = h / rows;
      const left = Math.round(i * cellW),
        top = Math.round(j * cellH);
      const x0 = left + Math.floor(cellW * (key === "crew" ? 0.24 : 0));
      const x1 =
        left +
        Math.floor(
          cellW *
            (key === "crew"
              ? 0.58
              : key === "swimmer"
                ? 0.79
                : key === "action"
                  ? 0.89
                  : 0.72),
        );
      const y0 =
        top +
        Math.floor(
          cellH * (key === "crew" ? 0.47 : key === "odissi" ? 0.31 : 0),
        );
      const y1 =
        top +
        Math.floor(
          cellH *
            (key === "crew"
              ? 0.61
              : key === "odissi"
                ? 0.72
                : key === "action"
                  ? 0.86
                  : 0.68),
        );
      let start = x1,
        end = x0;
      const edges = new Int32Array(x1 - x0);
      for (let x = x0; x < x1; x++)
        for (let y = y0; y < y1; y++) {
          const n = (y * w + x) * 4,
            r = p[n],
            green = p[n + 1],
            b = p[n + 2];
          if (
            p[n + 3] < 64 ||
            r < 58 ||
            r < green * 2.3 ||
            r < b * 1.65 ||
            green - b > r * 0.13
          )
            continue;
          // Reject isolated red pixels, such as lips, beads and compression noise.
          const d = n + 4 * w;
          if (
            p[d] < 48 ||
            p[d] < p[d + 1] * 2 ||
            p[d + 1] - p[d + 2] > p[d] * 0.15
          )
            continue;
          start = Math.min(x, start);
          end = Math.max(x, end);
          edges[x - x0] = y + 1;
        }
      if (end <= start) continue;
      for (let x = start; x <= end; x++) {
        const u = (x - start) / (end - start);
        // The braid obscures the middle. Fit all six bands on the free end,
        // leaving a plain collar. The smaller action poses use a clean gold edge.
        const along = lane ? Math.min(1, u * 1.85) : u;
        const section = Math.min(5, Math.floor(along * 6)),
          v = along * 6 - section;
        const tone = id === "karnataka" ? [64, 77, 183] : hues[section];
        const edge = edges[x - x0];
        for (let y = y0; y < edge; y++) {
          const n = (y * w + x) * 4,
            r = p[n],
            green = p[n + 1],
            b = p[n + 2];
          if (
            p[n + 3] < 32 ||
            r < 35 ||
            r < green * 1.9 ||
            r < b * 1.45 ||
            green - b > r * 0.15
          )
            continue;
          const depth = (edge - y) / cellH;
          const border = u < 0.135 || depth < 0.018;
          const gold =
            id === "karnataka"
              ? (u > 0.105 && u < 0.14) ||
                depth < 0.009 ||
                (lane && depth < 0.033 && motif(0, (u * 12) % 1, depth * 30))
              : lane
                ? depth < 0.008 ||
                  (along < 1 && motif(section, v, (depth * 16) % 1))
                : depth < 0.013;
          const col =
            region > 0
              ? colour(region, u, depth, depth < 0.013 || u < 0.055, lane)
              : gold
                ? [244, 193, 92]
                : id === "karnataka" && border
                  ? [202, 47, 65]
                  : tone;
          const light = Math.min(1.16, (r + green * 0.3) / 206);
          const mix = Math.min(
            1,
            (r - green * 1.9) / 32,
            (r * 0.15 - green + b) / 9,
          );
          for (let k = 0; k < 3; k++)
            p[n + k] += mix * (col[k] * light - p[n + k]);
        }
      }
    }
  if (fabric) tailor(p, fabric, w, h, cols, rows, region);
  g.putImageData(pixels, 0, 0);
  return c;
}
export class Costume {
  readonly swaps = new Map<HTMLImageElement, HTMLCanvasElement>();
  private id: Scarf = "red";
  private stage = "";
  prepare(images: Record<string, HTMLImageElement>, stage: string, id: Scarf) {
    if (stage !== "lane" && isSuit(id)) id = regions[regionOf(id)];
    const group =
      stage === "lane"
        ? "lane"
        : stage === "title"
          ? "title"
          : stage === "kerala" || stage === "konark" || stage === "dholavira"
            ? stage
            : "common";
    if (this.stage === group && this.id === id) return;
    this.stage = group;
    this.id = id;
    const keys =
      id === "red" || group === "title"
        ? []
        : group === "lane"
          ? ["meeralane", "meeramotes", "stance"]
          : [
              "rest",
              "action",
              "run",
              ...(group === "kerala"
                ? ["stance", "crew", "swimmer"]
                : group === "konark"
                  ? ["odissi", "stance"]
                  : group === "dholavira"
                    ? ["swimmer"]
                    : []),
            ];
    for (const [img, c] of this.swaps)
      if (
        id === "red" ||
        c.dataset.scarf !== id ||
        !keys.some((k) => images[k] === img)
      ) {
        this.swaps.delete(img);
        c.width = c.height = 0;
      }
    if (id === "red") return;
    for (const k of keys) {
      const img = images[k];
      if (!img?.naturalWidth || this.swaps.has(img)) continue;
      try {
        const c = weave(img, k, id);
        c.dataset.scarf = id;
        this.swaps.set(img, c);
      } catch {
        /* An unreadable file or a missing sheet keeps the original pose. */
      }
    }
  }
}
