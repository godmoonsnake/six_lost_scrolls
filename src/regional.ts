import hub from "../content/hub.json";
export const regions = [
  "karnataka",
  "gujarat",
  "kerala",
  "meghalaya",
  "rajasthan",
  "odisha",
] as const;
export type Region = (typeof regions)[number];
export type Suit = `${Region}-lane`;
export const suit = (id: Region): Suit => `${id}-lane`;
export const regionOf = (id: string) =>
  regions.findIndex((k) => k === id || suit(k) === id);
export const home = (i: number) => hub.houses[i].state;
export const lines: Record<Region, string> = {
  karnataka:
    "This is for you, Meera. Its contrasting border takes inspiration from the Ilkal saris of Karnataka.",
  gujarat:
    "See the tiny dots? Bandhani makers tie cloth before dyeing it. The mirror trim is a separate detail.",
  kerala:
    "I chose a gold edge for you, like the kasavu border on a cream sari from Kerala.",
  meghalaya:
    "Think of the weavers of Ri Bhoi, who spin and weave eri silk, known locally as Ryndia.",
  rajasthan:
    "Follow these ripples, Meera. Leheriya dyers make waves that run diagonally across the cloth.",
  odisha:
    "In Sambalpuri Bandha, the yarns are tied and dyed before the weaver brings the pattern together.",
};
export const keeperLine = (i: number) =>
  hub.houses[i].lobby.keeper + "   •   " + lines[regions[i]];
// Original game palettes. These colours and shapes have no ceremonial attribution.
const palettes = [
  [
    [64, 77, 183],
    [202, 47, 65],
    [244, 193, 92],
  ],
  [
    [176, 26, 96],
    [28, 115, 116],
    [255, 232, 175],
  ],
  [
    [252, 241, 208],
    [190, 120, 25],
    [255, 200, 70],
  ],
  [
    [42, 82, 147],
    [135, 47, 52],
    [238, 211, 161],
  ],
  [
    [218, 64, 25],
    [139, 32, 90],
    [255, 199, 80],
  ],
  [
    [111, 36, 96],
    [39, 38, 72],
    [255, 212, 152],
  ],
];
export function colour(
  i: number,
  u: number,
  d: number,
  edge: boolean,
  detail: boolean,
) {
  const [main, trim, light] = palettes[i];
  if (!detail) return edge ? light : main;
  const x = (u * 9) % 1,
    y = (d * 14) % 1;
  if (i === 2)
    return d < 0.024 || u < 0.11 ? trim : d < 0.036 || u < 0.15 ? light : main;
  if (i === 4)
    return (u * 7 + d * 8 + 0.09 * Math.sin(u * 26)) % 1 < 0.28
      ? light
      : edge
        ? trim
        : main;
  if (i === 3)
    return edge || (d > 0.031 && d < 0.042) ? light : u < 0.13 ? trim : main;
  if (edge) return trim;
  if (i === 1)
    return (x - 0.5) ** 2 + (y - 0.5) ** 2 < (u < 0.17 ? 0.1 : 0.035)
      ? light
      : u < 0.17
        ? trim
        : main;
  if (i === 5)
    return Math.abs(Math.floor(x * 8) - 3.5) +
      Math.abs(Math.floor(y * 8) - 3.5) ===
      3
      ? light
      : u < 0.12
        ? trim
        : main;
  return d < 0.03 ? light : u < 0.18 ? trim : main;
}
// Only the original teal fabric in the lane sheets. Keep shadows, seams,
// painted highlights, leather, scarf, face and silhouette.
export function tailor(
  p: Uint8ClampedArray,
  original: Uint8ClampedArray,
  w: number,
  h: number,
  cols: number,
  rows: number,
  i: number,
) {
  const cw = w / cols,
    ch = h / rows;
  for (let y = 0; y < h; y++) {
    const v = (y % ch) / ch;
    if (v < 0.15 || v > 0.78) continue;
    for (let x = 0; x < w; x++) {
      const n = 4 * (y * w + x),
        r = original[n],
        g = original[n + 1],
        b = original[n + 2];
      if (
        p[n + 3] < 60 ||
        g < 25 ||
        g < r * 1.34 ||
        b < r * 1.28 ||
        b < g * 0.67 ||
        b > g * 1.28
      )
        continue;
      const u = (x % cw) / cw;
      const hem =
        v > 0.42 && original[n + 4 * w * Math.ceil(ch * 0.028) + 1] < g * 0.65;
      const col = colour(i, u, hem ? 0.01 : v, hem, true);
      const t = Math.min(1.13, (g * 0.65 + b * 0.35) / 130);
      const mix = Math.min(0.92, (Math.min(g, b) - r) / 27);
      for (let k = 0; k < 3; k++) p[n + k] += mix * (t * col[k] - p[n + k]);
    }
  }
}
