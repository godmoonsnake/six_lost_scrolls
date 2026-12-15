import { it, expect, vi, afterEach } from "vitest";
import { Konark } from "../src/konark";
import {
  starts,
  turn,
  beam,
  sealStart,
  unlock,
  phrase,
  routes,
  rounds,
} from "../src/konarkRules";
import { initial, restore } from "../src/rules";
afterEach(() => vi.unstubAllGlobals());
function level(sun: number) {
  vi.stubGlobal("document", { body: { dataset: {} } });
  const h = {
    save: { ...initial, sun },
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
  const game = new Konark(h);
  game.reset();
  game.input("use");
  return { game, h };
}
it("imports old journals without granting the last power", () => {
  let old = {
    ...initial,
    stage: "abhaneri",
    version: 1,
    well: 14,
    strings: true,
    sun: undefined,
    light: undefined,
    finished: undefined,
  };
  expect(restore(JSON.stringify(old))).toMatchObject({
    sun: 0,
    light: false,
    finished: false,
    strings: true,
  });
  expect(restore(JSON.stringify({ ...old, sun: 23 })).sun).toBe(0);
});
it.each([1, 2, 3, 14])("proves the minimum solution for puzzle %i", (p) => {
  const { game: g } = level(p),
    q: [number[], number[]][] = [[p === 14 ? sealStart : starts[p - 1], []]],
    seen = new Set<string>();
  for (const [v, seq] of q) {
    if (seen.has(String(v))) continue;
    seen.add(String(v));
    if (p === 14 ? v.every((x) => x === 0) : beam(p, v).aligned) {
      expect(seq.length).toBe(p === 14 ? 5 : [5, 7, 9][p - 1]);
      for (let i of seq) {
        g.selected = Math.abs(i) - 1;
        g.input(i > 0 ? "up" : "down");
      }
      g.input("use");
      expect(g.won).toBe(true);
      return;
    }
    for (let i = 0; i < v.length; i++)
      for (let d of [-1, 1])
        q.push([
          p === 14 ? unlock(v, i, d) : turn(p, v, i, d),
          [...seq, (i + 1) * d],
        ]);
  }
  throw Error("unreachable");
});
it.each([5, 6])("accepts all six variations in choreography %i", (p) => {
  for (let i = 0; i < 6; i++) {
    let { game: g } = level(p);
    g.variant = i;
    let { seen } = phrase(p, i);
    g.tick(g.demo + 0.01);
    for (const v of p === 5
      ? seen
      : [...seen].reverse().map((n) => (n + 3) % 6)) {
      if (g.flip !== v >= 3) g.input("space");
      g.input(["left", "up", "right"][v % 3]);
      g.input("use");
    }
    expect(g.won).toBe(true);
  }
});
it.each([7, 11, 12])("has a continuous full-speed route on roof %i", (p) => {
  const { game: g, h } = level(p);
  h.held.add("right");
  let next = 0;
  for (let frame = 0; frame < 1200 && !g.won; frame++) {
    let item = routes[p].obstacles[next];
    if (
      item &&
      g.x > item[0] - (item[1] === "jump" ? 61 : item[1] === "roll" ? 95 : 120)
    ) {
      let a = (
        {
          jump: "up",
          roll: "down",
          echo: "grow",
          roots: "grow",
          guard: "strike",
          sun: "use",
          string: "force",
          water: "down",
        } as Record<string, string>
      )[item[1]];
      if (item[1] === "water") h.held.add("down");
      g.input(a);
      next++;
    }
    g.tick(1 / 60);
  }
  expect(g.won).toBe(true);
  expect(g.life).toBe(3);
});
it.each([9, 10])(
  "prevents uncharged attacks and requires each crest in phase %i",
  (p) => {
    let { game: g } = level(p);
    g.input("use");
    expect(g.hits).toBe(0);
    for (let i = 0; i < rounds[p - 9].length; i++) {
      g.x = g.pad;
      g.input("strike");
      expect(g.guard).toBe(2);
      g.input(g.heavy ? "grow" : "force");
      g.input(g.heavy ? "kick" : "strike");
      expect(g.open).toBe(true);
      g.tick(0.96);
      g.input("use");
      expect(g.hits).toBe(i + 1);
    }
    expect(g.won).toBe(true);
  },
);
it("records the sixth scroll and ending at separate checkpoints", () => {
  let { game: g, h } = level(7);
  g.change(8);
  expect(h.save.light).toBe(true);
  expect(h.save.finished).toBe(false);
  g.change(18);
  expect(h.save.finished).toBe(true);
});
