import { expect, it } from "vitest";
import { speech, takes } from "../src/screenActing";
import curves from "../content/performance.json";
import { readFileSync } from "node:fs";

it("uses matching animation curves and spoken takes without overlapping the next speaker", () => {
  // The radio has a 120 ms lead-in. Check its samples, not just the file start.
  const radio = readFileSync("assets/hampi/audio/radio.wav");
  const lead = Math.round(0.12 * radio.readUInt32LE(28));
  expect(radio.subarray(44, 44 + lead).every((v) => v === 0)).toBe(true);
  const ends = [8, takes[2][1], 35, takes[4][1], 64.12, 75.6];
  takes.forEach(([name, start], index) => {
    const data = readFileSync("assets/hampi/audio/" + name + ".wav");
    const duration = data.readUInt32LE(40) / data.readUInt32LE(28);
    expect(start + duration).toBeLessThanOrEqual(ends[index]);
    expect(Math.abs(duration - curves[name].length / 40)).toBeLessThan(0.014);
    expect(Math.max(...curves[name])).toBeGreaterThan(55);
    for (let i = 0; i < curves[name].length; i++) {
      expect(speech(start + i / 40)).toBeCloseTo(curves[name][i] / 100, 5);
    }
  });
});
it("rests between the dialogue cues and remains bounded through the full sequence", () => {
  for (const t of [0, 2, 9, 22, 38, 53, 65, 75.65, 76.9])
    expect(speech(t)).toBe(0);
  for (let i = 0; i < 77.6 * 60; i++) {
    const v = speech(i / 60);
    expect(v >= 0 && v <= 1).toBe(true);
  }
});

it("allows Dadu's recording to finish before Chotu and Meera's added promise to animate", () => {
  const dadu = readFileSync("assets/hampi/audio/dadu-temp.wav");
  expect(8 + dadu.readUInt32LE(40) / dadu.readUInt32LE(28)).toBeLessThan(
    takes[1][1],
  );
  expect(
    Math.max(...curves.resolve.slice(Math.ceil((72.7 - takes[5][1]) * 40))),
  ).toBeGreaterThan(55);
});
