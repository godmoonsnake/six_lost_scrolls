import { describe, it, expect, vi } from "vitest";
import {
  Notebook,
  notes,
  songMiss,
  observationVersion,
  strategy,
} from "../src/observations";
import { coach, type Snapshot } from "../src/assistance";
import tips from "../production/chotu/observations.json";
describe("Mistake-aware coaching", () => {
  it("keeps only six events from this challenge", () => {
    const book = new Notebook();
    book.enter("one");
    book.add("ice");
    book.remember(1);
    book.enter("one");
    book.add("ice");
    expect(book.read()).toMatchObject({ count: 2, lastAdvice: 1 });
    for (let i = 0; i < 6; i++) book.add("hold");
    book.add("ice");
    expect(book.read()).toMatchObject({ count: 1, lastAdvice: undefined });
    book.enter("two");
    expect(book.read()).toBeUndefined();
  });
  it("identifies the first difference without revealing any target notes", () => {
    notes.clear();
    songMiss([1, 3, 2], [3, 1, 2]);
    expect(notes.read()).toMatchObject({
      code: "order",
      detail: "The first difference was on beat 1.",
    });
    songMiss([1, 3, 2], [1, 4, 2]);
    expect(notes.read()?.code).toBe("glyph");
    songMiss([1, 3, 2], [1, 3, 2]);
    expect(notes.read()).toBeUndefined();
  });
  it("matches the exact signed-off observation catalogue", async () => {
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify(tips)),
    );
    expect(
      Array.from(new Uint8Array(bytes), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join(""),
    ).toBe(observationVersion);
  });
  it.each(Object.keys(tips) as (keyof typeof tips)[])(
    "keeps %s bounded and local",
    async (code) => {
      const sample: Snapshot = {
        task: "climb",
        signal: 1,
        region: 3,
        phase: 4,
        done: false,
        observation: { code, count: 2, detail: "local only", lastAdvice: 0 },
      };
      const call = vi.fn(async (p: any) => ({
        ...p,
        kind: p.task,
        variant: 0,
        device: "CPU",
        score: 0.6,
      }));
      const ranked = await coach(sample, true, call);
      expect(ranked.line).toContain("local only");
      expect(ranked.line).toContain(strategy(sample.observation!, 1));
      expect(ranked.line).not.toEqual(ranked.baseline);
      expect(JSON.stringify(call.mock.calls)).not.toContain("local only");
      expect((await coach(sample, true, call, true)).line).toBe(
        ranked.baseline,
      );
      expect(call).toHaveBeenCalledTimes(1);
      const wrong = await coach(sample, true, async (p) => ({
        ...(await call(p)),
        evidence: { ...p.evidence, hash: "invalid" },
      }));
      expect(wrong.source).toBe("Offline hint");
      expect(wrong.line).toContain("local only");
    },
  );
});
