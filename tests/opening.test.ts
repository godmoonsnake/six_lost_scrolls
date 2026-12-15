import { it, expect, vi, afterEach } from "vitest";
import { Opening } from "../src/opening";
import { initial } from "../src/rules";
import { OpeningArt } from "../src/openingArt";

function setup() {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k),
    setItem: (k: string, v: string) => data.set(k, v),
  });
  vi.stubGlobal("document", { body: { dataset: {} } });
  const exit = vi.fn(),
    save = { ...initial, mute: true, scroll: true, rivers: true };
  const host = {
    key: "test",
    save,
    refresh: vi.fn(),
    exit,
    art: new OpeningArt({}),
  };
  const entry = new Opening(host);
  return { exit, entry, data, save, host };
}
afterEach(() => vi.unstubAllGlobals());
it("runs cue 01 once then opens directly on the title", () => {
  const { host, entry, exit, data } = setup();
  entry.tick(6);
  expect(entry.mode).toBe("cold");
  entry.action("skip");
  expect(entry.mode).toBe("cold");
  entry.tick(74);
  expect(entry.mode).toBe("cold");
  expect(entry.line[2]).toContain("I promise");
  entry.tick(3.61);
  expect(entry.mode).toBe("ink");
  entry.tick(5);
  expect(exit).toHaveBeenCalledWith(false);
  expect(data.get("test.01")).toBe("seen");
  expect(new Opening(host).active).toBe(false);
});
it.each(["boot", "cold", "ink", "primer"] as const)(
  "skip %s uses the completion path exactly once",
  (m) => {
    const { entry, exit } = setup();
    entry.set(m);
    entry.tick(1.1);
    entry.action("skip");
    entry.tick(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(m === "primer");
  },
);
it.each(["intro", "book"])(
  "replay %s has no campaign writes, even in fallback",
  (a) => {
    const { save, data, entry, exit } = setup();
    const old = JSON.stringify(save);
    entry.action("shelf");
    entry.action(a);
    entry.fail();
    entry.toggle();
    expect(entry.ui()).toContain(a === "book" ? "The quest" : "Pune");
    entry.tick(2);
    entry.suspend();
    entry.tick(32);
    expect(entry.t).toBe(2);
    entry.action("resume");
    entry.tick(78);
    if (entry.mode === "ink") entry.tick(6);
    expect(entry.mode).toBe("shelf");
    expect(JSON.stringify(save)).toBe(old);
    expect(data.get("test.01")).toBeUndefined();
    expect(exit).not.toHaveBeenCalled();
  },
);
it("pauses the primer on the linked cards and finishes at the study", () => {
  const { entry, exit } = setup();
  entry.set("primer");
  entry.tick(53);
  entry.action("cards");
  entry.tick(25);
  expect(entry.t).toBe(53);
  entry.action("close");
  entry.tick(7);
  expect(exit).toHaveBeenCalledWith(true);
  expect(entry.fade).toBe(1);
});
