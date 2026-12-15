import { expect, it } from "vitest";
import { Combat, pose } from "../src/combat";
const simulate = (b: Combat, n: number, ...commands: string[]) => {
  const held = new Set(commands);
  for (let i = 0; i < n; i++) b.tick(1 / 60, held);
};
const press = (b: Combat, a: string, ...commands: string[]) =>
  b.key(a, new Set(commands));
function arena(distance = 130) {
  const b = new Combat(5);
  b.foe.x = b.hero.x + distance;
  b.cool = 5;
  return b;
}
it("never damages a learner for waiting", () => {
  const b = new Combat(1);
  simulate(b, 1200);
  expect(b.hero.hp).toBe(100);
  expect(b.outcome).toBe(0);
});
it("requires contact, locks facing and resolves a swing once", () => {
  const b = arena(460);
  press(b, "punch");
  simulate(b, 22);
  expect(b.foe.hp).toBe(270);
  const near = arena();
  press(near, "kick");
  simulate(near, 21);
  expect(near.foe.hp).toBeLessThan(270);
  expect(near.chain).toBe(1);
});
it("evades a rush by moving out of range without a response key", () => {
  const b = arena(284);
  b.foe.start("rush");
  simulate(b, 54, "left");
  expect(b.hero.hp).toBe(100);
  const still = arena(284);
  still.foe.start("rush");
  simulate(still, 54);
  expect(still.hero.hp).toBeLessThan(100);
});
it("can roll through a rival and face the other direction", () => {
  const b = arena();
  press(b, "roll");
  simulate(b, 34);
  expect(b.hero.x).toBeGreaterThan(b.foe.x);
  expect(b.hero.dir).toBe(-1);
});
it("blocks a hook but a sweep needs a low guard", () => {
  for (const [move, crouch, damage] of [
    ["hook", false, false],
    ["low", false, true],
    ["low", true, false],
  ] as const) {
    const b = arena();
    b.foe.start(move);
    simulate(b, 44, "guard", crouch ? "down" : "");
    expect(b.hero.hp < 100).toBe(damage);
    if (!damage) expect(b.hero.guard).toBeLessThan(60);
  }
});
it("spends focus once and moves the striking leg through space", () => {
  const b = arena();
  press(b, "echo");
  expect(b.hero.move).toBe(null);
  b.hero.focus = 100;
  press(b, "echo");
  const start = pose(b.hero, 0).foot;
  simulate(b, 23);
  expect(pose(b.hero, 0).foot[0]).toBeGreaterThan(start[0] + 75);
  expect(b.hero.focus).toBe(0);
});
it("chains contact into a second palm and a kick", () => {
  const b = arena();
  press(b, "punch");
  simulate(b, 11);
  press(b, "punch");
  simulate(b, 15);
  press(b, "kick");
  simulate(b, 26);
  expect(b.best).toBe(3);
});
it("tracks the deck wave but leaves crouching fighters planted", () => {
  const b = new Combat(6);
  b.wave = 0.01;
  const x = b.hero.x;
  simulate(b, 10, "down");
  expect(b.hero.x).toBe(x);
  expect(b.foe.x).toBeLessThan(925);
});
