export const hazards: [number, number[], string][] = [
  [4, [1], "Log"],
  [6.8, [0], "Wake"],
  [9.6, [1, 2], "Logs"],
  [12.399999999999999, [0, 1], "Wake"],
  [15.2, [2], "Rival"],
  [18, [0, 1], "Logs"],
  [20.799999999999997, [1, 2], "Wake"],
  [23.599999999999998, [0, 2], "Rival"],
  [26.4, [1, 2], "Logs"],
  [29.2, [0, 1], "Wake"],
  [32, [0, 2], "Rival"],
  [34.8, [1, 2], "Logs"],
];
export const beats = 48;
export const rival = 37;
export function timing(delta: number) {
  const distance = Math.abs(delta);
  return distance <= 0.145 ? 2 : distance <= 0.31 ? 1 : 0;
}
export const pearls = [
  [218, 451],
  [500, 190],
  [755, 495],
  [1075, 222],
];
export const finishNames = [
  "Gurukkal Amma",
  "First lesson",
  "The mixed drill",
  "The sunken oars",
  "Vallam Kali",
  "The captain",
  "The crosswind",
  "The last exchange",
  "Scroll of Strength",
  "The boathouse",
  "The river journal",
];
