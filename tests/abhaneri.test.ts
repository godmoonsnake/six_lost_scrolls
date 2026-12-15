import { it, expect, vi, afterEach } from "vitest";
import { Abhaneri } from "../src/abhaneri";
import {
  start,
  targets,
  pull,
  flights,
  gate,
  maps,
  sundials,
  pools,
  offsets,
  guard,
} from "../src/abhaneriRules";
import { initial, restore } from "../src/rules";
afterEach(() => vi.unstubAllGlobals());
function level(well: number) {
  vi.stubGlobal("document", { body: { dataset: {} } });
  const h = {
    save: { ...initial, well },
    held: new Set<string>(),
    images: {},
    sound: vi.fn(),
    commit: vi.fn(),
    sprite: vi.fn(),
    portal: vi.fn(),
    music: vi.fn(),
    refresh: vi.fn(),
    btn: () => "",
  };
  const game = new Abhaneri(h);
  game.reset();
  game.input("use");
  return { game, h };
}
it("imports Chapter IV progress without granting the fifth scroll", () => {
  let old = {
    ...initial,
    stage: "meghalaya",
    version: 1,
    roots: true,
    mountain: 9,
    well: undefined,
    clues: undefined,
    strings: undefined,
  };
  expect(restore(JSON.stringify(old))).toMatchObject({
    well: 0,
    clues: 0,
    strings: false,
    roots: true,
    mountain: 9,
  });
  expect(restore(JSON.stringify({ ...old, well: 15, clues: 4 }))).toMatchObject(
    { well: 0, clues: 0 },
  );
});
it.each([1, 2, 3])(
  "solves act %i within budget and proves the minimum",
  (p) => {
    let { game: g, h } = level(p);
    const q: [number[], number[]][] = [[start[p - 1], []]],
      seen = new Set<string>();
    for (let [v, moves] of q) {
      if (seen.has(String(v))) continue;
      seen.add(String(v));
      if (String(v) === String(targets[p - 1])) {
        expect(moves.length).toBe([5, 7, 8][p - 1]);
        for (let m of moves) {
          g.cord = Math.abs(m) - 1;
          g.input(m > 0 ? "up" : "down");
        }
        g.input("use");
        expect(g.won).toBe(true);
        expect(h.save.clues).toBe(p);
        return;
      }
      for (let i = 0; i < 4; i++)
        for (let sign of [-1, 1])
          q.push([pull(p, v, i, sign), [...moves, (i + 1) * sign]]);
    }
    throw Error("no solution");
  },
);
it.each([0, 1])(
  "can traverse stair layer %i, including its power gates",
  (m) => {
    let { game: g } = level(5 + m);
    for (let [i, b] of flights[m].slice(1).entries()) {
      let a = flights[m][i],
        k = gate(m, a, b);
      expect(maps[m].some((pair) => pair.includes(a) && pair.includes(b))).toBe(
        true,
      );
      if (sundials[m].includes(a)) g.input("space");
      if (m && pools.includes(a)) g.input("use");
      if (k === 2 || k === 3) {
        g.input(Object.keys(offsets).find((s) => offsets[s] === b - a)!);
        expect(g.pos).toBe(a);
        g.input(["space", "space", "grow", "force", "use"][k]);
      }
      g.input(Object.keys(offsets).find((s) => offsets[s] === b - a)!);
      g.tick(0.22);
      expect(g.pos).toBe(b);
    }
    expect(g.got).toBe(3);
    expect(g.won).toBe(true);
  },
);
it("shelters a stationary spawn, and binds the actual patrol", () => {
  const { game: g, h } = level(9);
  g.tick(10);
  expect(g.t).toBe(0);
  expect(g.hidden).toBe(true);
  h.held.add("right");
  g.tick(0.2);
  h.held.clear();
  g.input("grow");
  const x = g.patrol.x;
  g.tick(0.8);
  expect(g.patrol.x).toBeCloseTo(x);
  expect(guard(0, 1, true).x).not.toEqual(x);
});
it("alerts in the cone, breaks contact at a screen, and punishes rushing over brass", () => {
  const { game: g, h } = level(9);
  g.entered = true;
  g.hide = false;
  g.x = 780;
  g.tick(0.1);
  expect(g.alert).toBeGreaterThan(0);
  g.input("space");
  g.tick(0.4);
  expect(g.alert).toBe(0);
  g.x = 610;
  h.held.add("right");
  g.tick(0.016);
  expect(g.noise).toBeGreaterThan(0);
});
it("rejects early strikes and drops the stone after a counter", () => {
  const { game: g } = level(11);
  g.enemy = g.player;
  g.input("strike");
  expect(g.hp).toBe(4);
  g.phase = 2;
  g.input("strike");
  expect(g.hp).toBe(3);
  g.tick(1.05);
  expect(g.life).toBe(2);
});
it("requires the lever pattern before swinging", () => {
  const { game: g } = level(13);
  g.input("space");
  expect(g.launch).toBe(0);
  for (let i of [0, 1, 3]) {
    g.cord = i;
    g.input("grow");
  }
  g.input("space");
  g.tick(1);
  expect(g.won).toBe(true);
});
