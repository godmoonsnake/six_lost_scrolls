import { it, expect, vi, afterEach } from "vitest";
import { Meghalaya } from "../src/meghalaya";
import { initial, restore } from "../src/rules";
afterEach(() => vi.unstubAllGlobals());
function level(mountain: number) {
  vi.stubGlobal("document", { body: { dataset: {} } });
  const h = {
    save: { ...initial, mountain },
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
  const game = new Meghalaya(h);
  game.reset();
  game.input("use");
  return { game, h };
}
it("loads pre-Meghalaya saves and bounds the chapter", () => {
  for (const mountain of [undefined, 10, -1, 2.5]) {
    const restored = restore(
      JSON.stringify({
        ...initial,
        stage: "kerala",
        version: 1,
        kerala: 10,
        strength: true,
        mountain,
        roots: undefined,
      }),
    );
    expect(restored).toMatchObject({
      mountain: 0,
      roots: false,
      strength: true,
      kerala: 10,
    });
  }
});
it("starts rain on movement, respects undo and times out", () => {
  const { game: g } = level(2);
  g.tick(60);
  expect(g.failed).toBe("");
  g.input("up");
  g.input("undo");
  g.input("up");
  expect(g.path).toEqual([2, 1]);
  g.input("undo");
  expect(g.path).toEqual([2]);
  g.tick(33);
  expect(g.hearts).toBe(2);
  g.input("use");
  expect(g.elapsed).toBe(0);
});
it("requires a rescue, then preserves it after a slip", () => {
  const { game: g } = level(4);
  for (const k of [
    "left",
    "right",
    "right",
    "up",
    "jump",
    "left",
    "force",
    "left",
    "left",
    "down",
    "left",
    "left",
    "jump",
    "right",
  ]) {
    g.input(k);
    g.tick(0.6);
  }
  expect(g.row).toBe(11);
  g.tick(7);
  expect(g.hearts).toBe(2);
  g.input("use");
  expect(g.row).toBe(10);
  expect(g.bird).toBe(true);
});
it("restarts the chase at the moss arch, clearing the fire and later growth", () => {
  const { game: g, h } = level(6);
  g.x = 3570;
  g.burn = 3370;
  h.held.add("right");
  g.tick(0.016);
  h.held.clear();
  g.grown.add(4440);
  for (let i = 0; i < 60; i++) g.tick(1 / 60);
  expect(g.hearts).toBe(2);
  g.input("use");
  expect(g.x).toBe(3570);
  expect(g.grown.has(4440)).toBe(false);
  expect(g.burn).toBeLessThan(g.x - 200);
});
it("cannot cross the final gap without both Root Call actions", () => {
  const { game: g, h } = level(8);
  h.held.add("right");
  for (let i = 0; i < 120; i++) g.tick(1 / 60);
  expect(g.x).toBe(400);
  g.input("grow");
  h.held.add("up");
  for (let i = 0; i < 155; i++) g.tick(1 / 60);
  expect(g.x).toBe(610);
  expect(g.won).toBe(false);
  g.input("grow");
  for (let i = 0; i < 120; i++) g.tick(1 / 60);
  expect(g.won).toBe(true);
});
it("spends the entire sap budget and reaches all buds", () => {
  const { game: g } = level(2);
  for (const a of [
    "up",
    "down",
    "down",
    "right",
    "up",
    "up",
    "down",
    "down",
    "up",
    "right",
  ])
    g.input(a);
  expect(g.count).toBe(4);
  expect(g.sap).toBe(0);
  expect(g.won).toBe(true);
});
it("requires a brace at each torrent and consumes all three hearts before the retry screen", () => {
  const { game: g } = level(4);
  for (let life = 2; life >= 0; life--) {
    g.row = 7;
    g.col = 4;
    g.input("left");
    expect(g.row).toBe(7);
    g.tick(10);
    expect(g.hearts).toBe(life);
  }
  expect(g.failed).toBeTruthy();
  g.input("use");
  expect(g.hearts).toBe(3);
});
