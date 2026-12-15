import { it, expect } from "vitest";
import {
  initial,
  restore,
  chapterEntry,
  enterLane,
  returnHouse,
} from "../src/rules";
import {
  stops,
  spawn,
  slide,
  walls,
  clear,
  pathTo,
  walkable,
  houseState,
  goal,
  powers,
} from "../src/laneRules";

it("derives every facade and gate from all 64 power combinations", () => {
  const keys = [
    "scroll",
    "rivers",
    "strength",
    "roots",
    "strings",
    "light",
  ] as const;
  for (let bits = 0; bits < 64; bits++) {
    const save = { ...initial };
    keys.forEach((k, i) => (save[k] = !!(bits & (1 << i))));
    const original = { ...save };
    keys.forEach((k, i) => {
      const open = (bits & ((1 << i) - 1)) === (1 << i) - 1;
      expect(houseState(save, i)).toBe(
        save[k] ? "restored" : open ? "painted" : "sketched",
      );
      expect(!!chapterEntry(save, i, false)).toBe(open);
      expect(houseState(save, i, true)).toBe(
        i ? "sketched" : save.scroll ? "restored" : "painted",
      );
      expect(!!chapterEntry(save, i, true)).toBe(i === 0);
      expect(powers(enterLane(save, i))).toEqual(powers(save));
    });
    expect(chapterEntry(save, 7, false)?.sun).toBe(
      bits === 63 ? 14 : undefined,
    );
    expect(chapterEntry(save, 7, true)).toBeNull();
    expect(goal(save)).toBe(bits === 63 ? 7 : powers(save).indexOf(false));
    expect(save).toEqual(original);
  }
});
it("routes to each entrance without crossing any collision rectangle", () => {
  for (const origin of [
    spawn,
    ...stops,
    ...walls.flatMap((w) => [
      { x: w.l, y: w.t + 8 },
      { x: w.r, y: w.b - 5 },
      { x: w.l + 1, y: w.t },
    ]),
  ]) {
    expect(walkable(origin)).toBe(true);
    for (const end of stops) {
      const path = pathTo(origin, end);
      expect(path.at(-1)).toEqual(end);
      let pos = origin;
      for (const p of path) {
        expect(clear(pos, p)).toBe(true);
        pos = p;
      }
    }
  }
  for (const w of walls) {
    const p = { x: w.l, y: w.t + 10 };
    expect(slide(p, 4, 4)).toEqual({ x: p.x, y: p.y + 4 });
    expect(slide(p, -4, 0).x).toBeLessThan(p.x);
  }
});
it("migrates the legacy map and keeps current chapter saves", () => {
  const old = {
    stage: "map",
    version: 1,
    round: 4,
    scroll: true,
    slow: false,
    quiet: true,
    mute: false,
  };
  const read = (extra = {}) => restore(JSON.stringify({ ...old, ...extra }));
  expect(read()).toMatchObject({
    stage: "lane",
    lanePos: spawn,
    visited: 0,
    laneFace: "down",
    scroll: true,
    quiet: true,
  });
  expect(
    read({ lanePos: { x: 400, y: 700 }, visited: 64, laneFace: "invalid" }),
  ).toMatchObject({ lanePos: spawn, laneFace: "down", visited: 0 });
  expect(read({ stage: "escape", halfway: true })).toMatchObject({
    stage: "escape",
    halfway: true,
  });
  expect(returnHouse(read({ stage: "journal" }))).toBe(0);
  expect(returnHouse(read({ stage: "kerala", kerala: 10 }))).toBe(2);
  expect(
    read({ stage: "lane", lanePos: stops[3], laneFace: "left", visited: 63 }),
  ).toMatchObject({ lanePos: stops[3], laneFace: "left", visited: 63 });
});
