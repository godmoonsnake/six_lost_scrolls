import { describe, it, expect, vi } from "vitest";
import {
  coach,
  version,
  truthfulHint,
  routes,
  rowing,
  type Snapshot,
} from "../src/assistance";
import catalogue from "../production/chotu/coach.json";
import story from "../production/chotu/story.json";
const sample: Snapshot = {
  task: "climb",
  signal: 1,
  region: 3,
  phase: 4,
  done: false,
};
const good = {
  kind: "climb",
  tier: 0,
  signal: 1,
  focus: 0,
  done: false,
  version,
  variant: 0,
  device: "CPU",
  score: 0.5,
};
describe("Companion", () => {
  it("hashes the same catalogue as the worker", async () => {
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify(catalogue)),
    );
    expect(
      Array.from(new Uint8Array(bytes), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join(""),
    ).toBe(version);
    for (const pair of Object.values(catalogue)) {
      expect(pair).toHaveLength(2);
      expect(pair[0][1]).not.toBe(pair[1][1]);
      for (const row of pair) expect(row.every(Boolean)).toBe(true);
    }
  });
  it("maps every regional task", () => {
    expect(Object.values(routes).map((x) => Object.keys(x).length)).toEqual([
      10, 8, 6, 9, 14,
    ]);
    for (const row of Object.values(routes))
      for (const task of Object.values(row))
        expect(catalogue[task]).toBeTruthy();
  });
  it("requires a consistent timing trend", () => {
    expect(rowing([-0.3, -0.2, -0.2])).toBe("race");
    expect(rowing([-0.3, -0.2, -0.2, 0.2])).toBe("race");
    expect(rowing([-0.3, -0.2, -0.2, -0.2])).toBe("early");
    expect(rowing([0.3, 0.2, 0.2, 0.2])).toBe("late");
  });
  it("checks every wrong melody for false last-two claims", () => {
    let checks = 0;
    for (const n of [3, 4, 5]) {
      const target = story.sequence.slice(0, n),
        swap = target.slice();
      swap.splice(-2, 2, target[n - 1], target[n - 2]);
      for (let i = 0; i < 4 ** n; i++) {
        const last = target.map((_, j) => 1 + ((i >> (2 * j)) & 3));
        if (last.join() === target.join()) continue;
        for (const tier of story.hints.order) {
          for (const line of tier)
            if (truthfulHint(line, target, last).includes("last two"))
              expect(last).toEqual(swap);
          checks++;
        }
      }
    }
    expect(checks).toBe(2682);
  });
  it("sends only bounded local fields", async () => {
    const choose = vi.fn(async () => good);
    const result = await coach(sample, false, choose);
    expect(result.source).toContain("CPU");
    expect(choose.mock.calls[0]).toEqual([
      {
        puzzle: "coach",
        task: "climb",
        tier: 0,
        signal: 1,
        focus: 0,
        done: false,
        version,
      },
    ]);
    await coach(sample, false, choose, true);
    expect(choose).toHaveBeenCalledTimes(1);
  });
  it.each([
    { version: "old" },
    { kind: "roots" },
    { variant: 2 },
    { tier: 1 },
    { device: "fake" },
    { score: NaN },
    { focus: 2 },
    { signal: 0 },
    { done: true },
  ])("rejects %o", async (bad) => {
    const r = await coach(sample, false, async () => ({ ...good, ...bad }));
    expect(r.source).toBe("Offline hint");
    expect(r.line).toEqual(r.baseline);
  });
  it("bounds missing or stalled workers", async () => {
    expect((await coach(sample)).source).toBe("Offline hint");
    vi.useFakeTimers();
    try {
      const p = coach(sample, false, () => new Promise(() => {}));
      await vi.advanceTimersByTimeAsync(2501);
      expect((await p).source).toBe("Offline hint");
    } finally {
      vi.useRealTimers();
    }
  });
});
