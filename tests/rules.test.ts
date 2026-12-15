import { it, expect } from "vitest";
import { restore, initial, rotate, errorType, onFloor } from "../src/rules";
it("restores valid checkpoints and rejects unsupported versions", () => {
  expect(
    restore(JSON.stringify({ ...initial, version: 1, stage: "wheels" })).stage,
  ).toBe("wheels");
  expect(() => restore(JSON.stringify({ ...initial, version: 2 }))).toThrow();
});
it("distinguishes mistakes at equal attempt counts", () => {
  expect(errorType([1, 3, 2], [1, 2, 3])).toBe("order");
  expect(errorType([1, 3, 2], [1, 4, 2])).toBe("glyph");
});
it("wraps wheels and respects gaps", () => {
  expect(rotate(0, -1)).toBe(7);
  expect(rotate(7, 1)).toBe(0);
  expect(
    onFloor(890, [
      [0, 832],
      [960, 2080],
    ]),
  ).toBe(false);
});
import {
  gearHint,
  gearTurn,
  stretches,
  gaps,
  checkpoint,
  finish,
} from "../src/rules";
it("can solve the linked lock from all 64 wheel positions", () => {
  for (let i = 0; i < 64; i++) {
    let pair = [i % 8, Math.floor(i / 8)];
    const goal = [1, 3];
    for (let turn = 0; turn < 9; turn++) {
      const clue = gearHint(pair, goal);
      if (!clue) break;
      pair = gearTurn(
        pair,
        clue.includes("left") ? 0 : 1,
        clue.includes("counter") ? -1 : 1,
        true,
      );
    }
    expect(pair).toEqual(goal);
  }
});
it("gives every gap a safe landing and both saves solid ground", () => {
  for (const [edge, end] of gaps) {
    expect(onFloor((edge + end) / 2, stretches)).toBe(false);
    for (const [speed, jump] of [
      [214, 800],
      [edge < checkpoint ? 268 : 312, 705],
    ]) {
      expect(
        onFloor(edge - 58 + speed * (jump / 800 - 1 / 60), stretches),
      ).toBe(true);
    }
  }
  for (const x of [110, checkpoint, finish])
    expect(onFloor(x, stretches)).toBe(true);
});
import { attack, canHook, exposed, dodged, scouts } from "../src/encounters";
it("lets cover and Chotu break a scout sightline", () => {
  const sx = scouts(0)[0].position;
  expect(exposed(sx, 0, false, 0)).toBe(true);
  expect(exposed(468, 0, true, 0)).toBe(false);
  expect(exposed(468, 0, false, 0)).toBe(true);
  expect(exposed(sx, 0, false, 1)).toBe(false);
});
it("distinguishes upper and lower dodges", () => {
  expect(attack(0, 0)).toBe("jump");
  expect(attack(1, 0)).toBe("duck");
  expect(dodged("jump", 95, 0)).toBe(true);
  expect(dodged("jump", 0, 1)).toBe(false);
  expect(dodged("duck", 0, 1)).toBe(true);
  expect(dodged("duck", 95, 0)).toBe(false);
});
it("allows two distinct high routes only at their anchors", () => {
  expect([1800, 1900, 2080, 5000, 5700].map(canHook)).toEqual([
    -1, 0, -1, 1, -1,
  ]);
});
