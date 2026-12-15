import { expect, it } from "vitest";
import { Jump, Feedback, feel, exploration } from "../src/gameFeel";
import { ledges } from "../src/desertRules";

// Independent reference from the two original 60 Hz exploration integrators.
for (const [name, speed, gravity, walk] of [
  ["bazaar", 600, 1600, 260],
  ["buried gate", 715, 1500, 325],
] as const) {
  const reference: number[] = [];
  let vy = -speed, y = 0;
  do {
    vy += gravity * (1 / 60);
    y += vy * (1 / 60);
    reference.push(y);
  } while (y < 0);

  function play(release: number) {
    const j = new Jump();
    j.begin(0, speed, gravity);
    return reference.map((_, i) => j.step(i < release));
  }

  it(name + " keeps maximum height, landing frame and horizontal range", () => {
    const full = play(100);
    expect(Math.abs(Math.min(...full) - Math.min(...reference))).toBeLessThanOrEqual(2);
    expect(full.findIndex(y => y >= 0)).toBe(reference.length - 1);
    expect(Math.abs((full.findIndex(y => y >= 0) + 1 - reference.length) * walk / 60)).toBeLessThanOrEqual(2);
    const acc = (i: number) => full[i-1] - 2 * full[i] + full[i+1];
    expect(acc(full.length-4) / acc(4)).toBeCloseTo(1.4, 5);
    expect(full.filter(y => y < Math.min(...full) + 0.1).length).toBeGreaterThanOrEqual(2);
  });

  it(name + " checks every release and all original platform crossings", () => {
    const planes = name === "bazaar" ? [0, -96, 96] :
      [0, ...ledges.map(([,y],i) => y - (i ? ledges[i-1][1] : 576))];
    let last = 0;
    for (let release=0; release<=reference.length; release++) {
      const j = new Jump();
      j.begin(0, speed, gravity);
      let peak = 0;
      for (const [i, original] of reference.entries()) {
        const feet = j.step(i < release);
        peak = Math.min(peak, feet);
        expect(j.reference).toBeCloseTo(original, 8);
        for (const plane of planes)
          expect(j.protect(feet, plane) >= plane).toBe(original >= plane);
      }
      expect(peak).toBeLessThanOrEqual(last + 1e-8);
      last = peak;
    }
    expect(Math.min(...play(0)) - Math.min(...play(100))).toBeGreaterThan(20);
  });
}

it("only corrects rising feet within two units of the upper corner", () => {
  const j = new Jump();
  j.begin(544, 600, 1600);
  expect(j.lip(449,448)).toBe(448);
  expect(j.lip(451,448)).toBe(451);
  for (let i=0;i<30;i++) j.step(true);
  expect(j.lip(449,448)).toBe(449);
});
it("limits impact to two ticks, respects quiet mode and clears on reset", () => {
  const f = new Feedback();
  f.hit();
  expect(f.offset(true)).toBe(0);
  expect(f.offset(false)).toBeGreaterThan(0);
  for(let i=0;i<feel.holdFrames;i++) {
    expect(f.stopped).toBe(true);
    f.tick();
  }
  expect(f.stopped).toBe(false);
  f.reset();
  expect(f.offset(false)).toBe(0);
});
it("keeps rhythm, patrol, all timed rooms and bosses outside the feature", () => {
  for (const stage of ["escape","pillars","warden","echo","patrol","kerala","konark","meghalaya","abhaneri"])
    expect(exploration(stage)).toBe(false);
  for (let part=0;part<13;part++)
    expect(exploration("dholavira",part)).toBe(part===1);
  expect(exploration("bazaar")).toBe(true);
});
