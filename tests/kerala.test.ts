import { it, expect, vi, afterEach } from "vitest";
import { Kerala } from "../src/kerala";
import { timing, beats, hazards } from "../src/keralaRules";
import { initial, restore } from "../src/rules";
afterEach(() => vi.unstubAllGlobals());
function play(part: number) {
  vi.stubGlobal("document", { body: { dataset: {} } });
  const h = {
    save: { ...initial, kerala: part },
    images: {},
    held: new Set<string>(),
    sprite: vi.fn(),
    sound: vi.fn(),
    portal: vi.fn(),
    music: vi.fn(),
    commit: vi.fn(),
    refresh: vi.fn(),
    btn: () => "",
  };
  const k = new Kerala(h);
  k.reset();
  if (part === 5) k.input("skipScene");
  k.input("use");
  return k;
}
it("validates chapter III checkpoints including old saves", () => {
  for (const kerala of [undefined, -1, 1.5, 12, 8, 10]) {
    const s = restore(JSON.stringify({ ...initial, version: 1, kerala }));
    expect(s.kerala).toBe(kerala === 10 || kerala === 8 ? kerala : 0);
  }
});
it("requires a discrete stroke and rejects offbeat spam", () => {
  expect([-0.35, -0.21, 0, 0.12, 0.25, 0.4].map(timing)).toEqual([
    0, 1, 2, 2, 1, 0,
  ]);
  const k = play(4);
  k.clock = 0.55;
  k.input("use");
  k.clock = 1;
  k.input("use");
  expect(k.grade).toBe(0);
});
it("a clean race is possible without the dive bonus or sprint", () => {
  const k = play(4);
  for (let i = 1; i <= beats; i++) {
    if (k.won) break;
    while (!k.won && k.clock < i - 0.65) k.tick(1 / 60);
    const lanes = hazards.find(([n]) => n > k.score)?.[1] || [];
    k.lane = [0, 1, 2].find((l) => !lanes.includes(l))!;
    while (!k.won && k.clock < i - 0.2) k.tick(1 / 60);
    if (!k.won) k.input("use");
  }
  while (!k.won && !k.failed && k.clock < 50) k.tick(1 / 60);
  expect(k.won).toBe(true);
});
it("sitting through every stroke loses and retry restores the race", () => {
  const k = play(4);
  for (let j = 0; j < 2000; j++) k.tick(1 / 60);
  expect(k.failed).toBe(true);
  k.input("use");
  expect(k.count).toBe(0);
  expect(k.part).toBe(4);
  expect(k.failed).toBe(false);
});
it("carries fight checkpoints across a reload and grants strength at the exit", () => {
  const k = play(5);
  k.battle.foe.hp = 180;
  k.tick(1 / 60);
  expect(k.part).toBe(6);
  k.reset();
  expect(k.battle.foe.hp).toBe(180);
  k.input("use");
  k.battle.foe.hp = 90;
  k.tick(1 / 60);
  expect(k.part).toBe(7);
  k.battle.foe.hp = 0;
  for (let i = 0; i < 135; i++) k.tick(1 / 60);
  expect(k.story.art).toBe("prizereturn");
  k.input("use");
  expect(k.won).toBe(true);
  k.input("use");
  expect(k.part).toBe(8);
});
it("ties the bow and course to strokes, then coasts to rest", () => {
  const k = play(4);
  for (let i = 0; i < 35; i++) k.tick(1 / 60);
  expect(k.score).toBe(0);
  const y = k.bow;
  k.input("use");
  for (let i = 0; i < 16; i++) k.tick(1 / 60);
  expect(k.bow).toBeLessThan(y - 10);
  expect(k.score).toBeGreaterThan(0.4);
  for (let i = 0; i < 220; i++) k.tick(1 / 60);
  expect(k.speed).toBeLessThan(0.001);
  expect(k.score).toBeCloseTo(1.12);
});
it("slows at the physical crossing only in the blocked lane", () => {
  const k = play(4);
  k.score = 3.99;
  k.speed = 1;
  k.tick(1 / 60);
  expect(k.impact).toBeGreaterThan(0);
  expect(k.speed).toBeLessThan(0.2);
  const safe = play(4);
  safe.score = 3.99;
  safe.speed = 1;
  safe.boat = safe.lane = 0;
  safe.tick(1 / 60);
  expect(safe.speed).toBeGreaterThan(0.9);
});
it("plays the prize theft and pursuit once, keeping the retry in combat", () => {
  const k = play(5);
  k.reset();
  expect(k.story.art).toBe("prizetheft");
  k.input("use");
  expect(k.story.art).toBe("prizechase");
  k.input("use");
  expect(k.story.speaker).toBe("The captain");
  k.input("use");
  expect(k.story.speaker).toBe("Meera");
  k.input("use");
  expect(k.story).toBeUndefined();
  expect(k.intro).toBe(true);
  k.input("use");
  k.result(false);
  k.input("use");
  expect(k.story).toBeUndefined();
  expect(k.intro).toBe(false);
});
