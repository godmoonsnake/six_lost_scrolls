import { describe, it, expect } from "vitest";
import {
  lit,
  turnWing,
  freshWing,
  nearWing,
  readWing,
  stations,
} from "../src/sunbeamRules";
import { initial, restore } from "../src/rules";
import { campaignReward, stampPage } from "../src/rewards";
describe("Sky Library", () => {
  it("migrates and sanitizes wing checkpoints", () => {
    expect(readWing({ x: Infinity, z: -2, turns: [0, 0, 0, 0] })).toEqual(
      freshWing(),
    );
    expect(readWing({ x: 3, z: -2, turns: [3, -1, 0, 0] })).toEqual(
      freshWing(),
    );
    expect(
      restore(JSON.stringify({ ...initial, version: 1, wing: undefined })).wing,
    ).toEqual(freshWing());
  });
  it("links adjacent mirrors reversibly and solves at each height", () => {
    const s = freshWing();
    turnWing(s, 0, 1);
    expect(s.turns).toEqual([1, 3, 0, 0]);
    turnWing(s, 0, -1);
    expect(s).toEqual(freshWing());
    for (const [i, count] of [2, 1, 2, 3].entries()) {
      s.x = stations[i][0];
      s.z = stations[i][2];
      expect(nearWing(s)).toBe(i);
      for (let j = 0; j < count; j++) turnWing(s, i, 1);
      expect(lit(s)).toBe(i + 1);
    }
    turnWing(s, 1, -1);
    expect(lit(s)).toBe(4);
  });
  it("has no unsolvable positions", () => {
    for (let mask = 0; mask < 256; mask++) {
      const s = freshWing();
      s.turns = s.turns.map((_, i) => (mask >> (2 * i)) & 3);
      for (let n = 0; n < 12 && lit(s) < 4; n++) turnWing(s, lit(s), 1);
      expect(lit(s)).toBe(4);
    }
  });
  it("grants a unique optional stamp without expanding the regular challenges", () => {
    const earned = campaignReward([], 5, "wing")!;
    const saved = restore(
      JSON.stringify({ ...initial, version: 1, stamps: earned.stamps }),
    );
    expect(campaignReward(saved.stamps, 5, "wing")).toBeUndefined();
    expect(stampPage(5, saved.stamps)).toContain("Sky Library");
  });
});
