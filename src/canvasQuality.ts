import { profile } from "./profiles";
const modes = ["HIGH", "BALANCED", "LOW"] as const;
let index = 0;
try {
  index = Math.max(
    0,
    modes.findIndex((v) => v === localStorage.getItem("scrolls.canvasQuality")),
  );
} catch {}
export const quality = {
  get name() {
    return modes[index];
  },
  get stride() {
    return 1 << index;
  },
  blur(radius: number) {
    return radius >> index;
  },
  cycle() {
    if(profile.demo)return;
    index = (index + 1) % modes.length;
    try {
      localStorage.setItem("scrolls.canvasQuality", modes[index]);
    } catch {}
  },
};
