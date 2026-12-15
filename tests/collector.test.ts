import { it, expect, vi, afterEach } from "vitest";
import { initial, restore } from "../src/rules";
import { Konark } from "../src/konark";
afterEach(() => vi.unstubAllGlobals());
function setup(sun: number) {
  vi.stubGlobal("document", { body: { dataset: {} } });
  const h = {
    save: { ...initial, stage: "konark" as const, sun, light: true },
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
  const k = new Konark(h);
  k.reset();
  k.input("use");
  const b = k.fightEnd;
  const run = (n: number) => {
    for (let i = 0; i < n; i++) k.tick(1 / 60);
  };
  return { h, k, b, run };
}
it("cannot skip the duel through either story control", () => {
  const { k, h, b } = setup(15);
  k.input("skip");
  expect(h.save.sun).toBe(19);
  k.input("skip");
  expect(b.mode).toBe("brief");
  k.input("use");
  k.input("skip");
  expect(b.mode).toBe("active");
  expect(h.save.finished).toBe(false);
});
it.each([19, 20, 21, 22])("restores checkpoint %i", (sun) => {
  expect(
    restore(JSON.stringify({ ...initial, version: 1, stage: "konark", sun }))
      .sun,
  ).toBe(sun);
});
it("requires a close spin after Echo and blocks normal attacks", () => {
  const { b, run } = setup(19);
  b.x = 360;
  b.input("kick");
  run(49);
  expect(b.hp).toBe(b.maximum);
  b.input("use");
  expect(b.ward).toBe("armour");
  run(18);
  b.input("use");
  run(28);
  expect(b.ward).toBe("none");
  expect(b.hp).toBeLessThan(b.maximum);
});
it("requires Water before Roots and Strings within the binding window", () => {
  const { b, run } = setup(20);
  b.x = 570;
  b.input("wheel");
  b.input("pick3");
  expect(b.mode).toBe("wheel");
  b.input("cancel");
  expect(b.root).toBe(0);
  b.input("use");
  run(18);
  b.input("use");
  expect(b.ward).toBe("tether");
  run(18);
  b.input("use");
  run(10);
  expect(b.x).toBeLessThan(570);
  run(16);
  expect(b.ward).toBe("none");
  expect(b.distance).toBeLessThan(115);
});
it("reflects an actual orb back into the Collector to break his prism", () => {
  const { b, run } = setup(21);
  run(128);
  expect(b.bolts.some((v) => v.orb)).toBe(true);
  b.input("use");
  run(120);
  expect(b.ward).toBe("none");
});
it("ignores repeated attacks and protects the counter phase", () => {
  const { b } = setup(19);
  b.expose();
  b.hero.start("kick");
  b.hit();
  const hp = b.hp;
  b.hit();
  expect(b.hp).toBe(hp);
  b.hero.start("cross");
  b.hit();
  expect(b.counter).toBeGreaterThan(0);
  const next = b.hp;
  b.hero.start("kick");
  b.hit();
  expect(b.hp).toBe(next);
});
it("keeps help paused, handles defeat and retries only the current phase", () => {
  const { b, h, run } = setup(21);
  b.input("hint");
  run(45);
  expect(b.time).toBe(0);
  b.input("hint");
  run(3600);
  expect(b.mode).toBe("retry");
  b.input("use");
  expect(h.save.sun).toBe(21);
  expect(b.hp).toBe(b.maximum);
  expect(b.hero.hp).toBe(100);
});
it("requires explicit continuation after victory before reuniting with Dadu", () => {
  const { b, k, h, run } = setup(21);
  b.ward = "none";
  b.segment = 2;
  b.reversal = true;
  b.hp = 1;
  b.hero.start("kick");
  b.hit();
  expect(b.mode).toBe("portal");
  expect(h.save.sun).toBe(21);
  k.input("use");
  expect(h.save.sun).toBe(21);
  expect(b.mode).toBe("binding");
  run(65);
  expect(h.save.sun).toBe(22);
  k.input("skip");
  expect(h.save.sun).toBe(16);
});
it("keeps out-of-range casts free and pauses both sides of a manual selection", () => {
  const { b, run } = setup(19);
  b.input("use");
  expect(b.used).toBe(0);
  b.input("wheel");
  b.input("right");
  run(100);
  expect(b.time).toBe(0);
  b.input("use");
  expect(b.mode).toBe("active");
  expect(b.water).toBeGreaterThan(3);
  b.input("wheel");
  b.input("pick1");
  expect(b.mode).toBe("wheel");
  b.input("cancel");
  expect(b.cool[1]).toBe(5.4);
});
it("waits for an incoming orb before spending Sunbeam", () => {
  const { b } = setup(21);
  b.input("use");
  expect(b.shine).toBe(0);
  b.bolts.push({ x: 445, y: 452, vx: -415, orb: true, returned: false });
  b.input("use");
  expect(b.shine).toBeGreaterThan(0);
});
it("queues just the last early follow-up and clears it on a roll", () => {
  const { b, run } = setup(19);
  b.expose();
  b.input("strike");
  run(20);
  b.input("strike");
  b.input("kick");
  run(7);
  expect(b.hero.move).toBe("kick");
  run(33);
  b.input("strike");
  expect(b.buffered).toBe("strike");
  b.input("space");
  expect(b.buffered).toBe("");
});
it("does not start a second spell or waste its cooldown mid-cast", () => {
  const { b, run } = setup(20);
  b.x = 525;
  b.input("use");
  b.input("use");
  expect(b.ward).toBe("flood");
  expect(b.cool[3]).toBe(0);
  run(18);
  b.input("use");
  expect(b.ward).toBe("tether");
});
it("waits for binding and ignores duplicate finish inputs", () => {
  const { b, h, run } = setup(21);
  b.mode = "portal";
  b.input("use");
  run(15);
  const remaining = b.binding;
  b.input("use");
  expect(b.binding).toBe(remaining);
  expect(h.save.sun).toBe(21);
  run(55);
  expect(h.save.sun).toBe(22);
});

it.each([
  [19, 19],
  [20, 26],
  [21, 39],
])("lands each blow exactly once in phase %i", (sun, damage) => {
  const { b, run } = setup(sun);
  b.x = 360;
  b.expose();
  b.engage();
  run(210);
  expect(b.hero.hp).toBe(100 - damage);
  expect(b.melee).toBeNull();
});
it("commits to the eclipse follow-up and lets L break it", () => {
  const { b, run } = setup(19);
  b.counter = 0.01;
  b.haven = b.hero.x;
  b.set("rush", 2.6);
  run(1);
  expect(b.melee?.move).toBe("jab");
  run(26);
  b.input("guard");
  run(22);
  expect(b.hero.hp).toBe(100);
  expect(b.melee).toBeNull();
  expect(b.timer).toBeGreaterThan(1.7);
});
it("lets Meera duck the jab but still connects with the body kick", () => {
  const { b, h, run } = setup(19);
  b.x = 360;
  h.held.add("down");
  run(46);
  expect(b.hero.hp).toBe(100);
  run(50);
  expect(b.hero.hp).toBe(87);
});
it("freezes a combo in the wheel and lets a roll cross behind it", () => {
  const { b, run } = setup(19);
  b.x = 360;
  run(19);
  const before = b.melee!.clock;
  b.input("wheel");
  run(50);
  expect(b.melee!.clock).toBe(before);
  b.input("cancel");
  b.input("space");
  run(65);
  expect(b.hero.hp).toBe(100);
  expect(b.melee).toBeNull();
  expect(b.hero.x).toBeGreaterThan(b.x);
});
it("can jump a leading sweep and retreat outside the follow-up reach", () => {
  const { b, h, run } = setup(20);
  b.x = 360;
  b.exchanges = 1;
  run(30);
  b.input("up");
  run(20);
  expect(b.hero.hp).toBe(100);
  h.held.add("left");
  b.hero.x = 90;
  b.x = 640;
  run(65);
  expect(b.hero.hp).toBe(100);
});
