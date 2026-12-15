import { describe, it, expect } from "vitest";
import { initial, restore, chapterEntry } from "../src/rules";
import { enabled, equip, grant, emptyWardrobe } from "../src/scarves";
function load(fields: object) {
  const state = {
    ...initial,
    version: 1,
    stage: "lane",
    wardrobe: undefined,
    ...fields,
  };
  return restore(JSON.stringify(state));
}
const six = {
  scroll: true,
  rivers: true,
  strength: true,
  roots: true,
  strings: true,
  light: true,
};
describe("Scarf receipts", () => {
  it("keeps unreviewed scarves out of the default build", () =>
    expect(enabled).toBe(false));
  it("migrates one or six scrolls without changing the original outfit", () => {
    expect(load({ scroll: true }).wardrobe).toEqual({
      equipped: "red",
      gifts: ["karnataka"],
    });
    expect(load(six).wardrobe).toEqual({
      equipped: "red",
      gifts: ["karnataka", "nalanda"],
    });
  });
  it("waits for the first homecoming and never grants twice", () => {
    const s = load({ stage: "echo", scroll: true });
    expect(s.wardrobe).toEqual(emptyWardrobe());
    s.stage = "lane";
    expect(grant(s)).toEqual(["karnataka"]);
    expect(grant(s)).toEqual([]);
    expect(equip(s, "nalanda")).toBe(false);
    Object.assign(s, six);
    expect(grant(s)).toEqual(["nalanda"]);
    expect(grant(s)).toEqual([]);
  });
  it("persists equipment through replays without changing gameplay or stamps", () => {
    const s = load(six),
      before = { ...s };
    expect(equip(s, "nalanda")).toBe(true);
    expect({ ...s, wardrobe: before.wardrobe }).toEqual(before);
    const next = chapterEntry(s, 0, false)!;
    expect(load(next).wardrobe).toEqual(s.wardrobe);
    expect(equip(s, "red")).toBe(true);
    expect(s.wardrobe.gifts.length).toBe(2);
  });
  it("rejects forged gifts, duplicates and invalid choices", () => {
    expect(
      load({ wardrobe: { equipped: "nalanda", gifts: ["nalanda"] } }).wardrobe,
    ).toEqual(emptyWardrobe());
    expect(
      load({
        ...six,
        wardrobe: { equipped: "x", gifts: ["karnataka", "karnataka", "x"] },
      }).wardrobe,
    ).toEqual({ equipped: "red", gifts: ["karnataka"] });
  });
});
