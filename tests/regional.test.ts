import { describe, it, expect } from "vitest";
import { initial } from "../src/rules";
import { regions, suit } from "../src/regional";
import {
  earned,
  migrateWardrobe,
  unlockLane,
  regional,
  equip,
  emptyWardrobe,
} from "../src/scarves";
const all = {
  ...initial,
  stage: "lane" as const,
  scroll: true,
  rivers: true,
  strength: true,
  roots: true,
  strings: true,
  light: true,
};
describe("Regional wardrobe", () => {
  it("requires review for release", () => expect(regional).toBe(false));
  it("grants only earned scarves and reserves Nalanda for six", () => {
    for (let mask = 0; mask < 64; mask++) {
      const s = {
        ...initial,
        scroll: !!(mask & 1),
        rivers: !!(mask & 2),
        strength: !!(mask & 4),
        roots: !!(mask & 8),
        strings: !!(mask & 16),
        light: !!(mask & 32),
      };
      const expected = regions.filter((_, i) => mask & (1 << i));
      expect(earned(s, true)).toEqual(
        mask === 63 ? [...expected, "nalanda"] : expected,
      );
      expect(migrateWardrobe(s, null, true).equipped).toBe("red");
    }
  });
  it.each(regions)("persists %s only on earned outfits", (id) => {
    const s = { ...all, wardrobe: migrateWardrobe(all, null, true) };
    const i = regions.indexOf(id);
    expect(equip(s, suit(id))).toBe(false);
    expect(unlockLane(s, i, true)).toBe(true);
    expect(unlockLane(s, i, true)).toBe(false);
    expect(equip(s, suit(id))).toBe(true);
    expect(migrateWardrobe(s, s.wardrobe, true)).toEqual(s.wardrobe);
    expect(migrateWardrobe(initial, s.wardrobe, true)).toEqual(emptyWardrobe());
    expect(migrateWardrobe(s, s.wardrobe, false).equipped).toBe("red");
    expect(s.stamps).toEqual([]);
  });
});
