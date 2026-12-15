import { it, expect, vi, afterEach } from "vitest";
import { chooseHint, contentVersion, defaultOnline } from "../src/hintRouter";
const body = {
  puzzle: "hampi-1",
  round: 3,
  attempts: [
    [1, 2, 3],
    [1, 2, 3],
  ],
  tier: 0,
};
const choice = {
  kind: "order",
  tier: 0,
  variant: 0,
  device: "CPU",
  version: contentVersion,
};
const route = (
  desktop: boolean,
  local?: () => Promise<typeof choice | null>,
  online = defaultOnline(desktop),
) => chooseHint(body, "order", desktop, local, online, "/v1/hints");
function stub(version = contentVersion) {
  const api = vi.fn(async () =>
    Response.json(
      { kind: "order", tier: 0, variant: 0 },
      { headers: { "X-Hint-Version": version } },
    ),
  );
  vi.stubGlobal("fetch", api);
  return api;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("desktop stays offline even on error and prefers local with permission", async () => {
  const api = stub();
  expect(
    (
      await route(true, async () => {
        throw Error();
      })
    ).detail,
  ).toBe("Offline hint");
  expect((await route(true, async () => choice, true)).detail).toBe(
    "CPU (local)",
  );
  expect(api).not.toHaveBeenCalled();
  expect((await route(true, async () => null, true)).detail).toBe("Cloud");
});
it("web opt out, default online and exact request bytes", async () => {
  const api = stub();
  await route(false, undefined, false);
  expect(api).not.toHaveBeenCalled();
  expect((await route(false)).detail).toBe("Cloud");
  expect(api).toHaveBeenCalledWith(
    "/v1/hints",
    expect.objectContaining({
      body: '{"puzzle":"hampi-1","round":3,"attempts":[[1,2,3],[1,2,3]],"tier":0}',
    }),
  );
});
it("rejects version, membership and tier mismatches", async () => {
  const api = stub("stale");
  for (const bad of [
    { version: "stale" },
    { tier: 1 },
    { kind: "glyph" },
    { variant: 2 },
  ]) {
    expect(
      (await route(true, async () => ({ ...choice, ...bad }), true)).detail,
    ).toBe("Offline hint");
  }
  expect(api).not.toHaveBeenCalled();
  expect((await route(false)).detail).toBe("Offline hint");
});
it("shares one 2500 ms deadline", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  const stall = () => new Promise<null>(() => {});
  const api = vi.fn(stall);
  vi.stubGlobal("fetch", api);
  const result = route(true, stall, true);
  await vi.advanceTimersByTimeAsync(2000);
  expect(api).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(500);
  expect((await result).detail).toBe("Offline hint");
});

it("uses the remaining cloud budget immediately when local is unavailable", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  const api = vi.fn(async () => {
    await new Promise((r) => setTimeout(r, 1900));
    return Response.json(choice, {
      headers: { "X-Hint-Version": contentVersion },
    });
  });
  vi.stubGlobal("fetch", api);
  const result = route(true, async () => null, true);
  await vi.advanceTimersByTimeAsync(1);
  expect(api).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1900);
  expect((await result).detail).toBe("Cloud");
});
it("rejects cloud tier and variant violations and a missing version", async () => {
  for (const bad of [{ tier: 1 }, { variant: -1 }, { kind: "glyph" }, null]) {
    vi.stubGlobal("fetch", async () =>
      Response.json(
        { ...choice, ...bad },
        { headers: bad ? { "X-Hint-Version": contentVersion } : {} },
      ),
    );
    expect((await route(false)).detail).toBe("Offline hint");
  }
});
it("keeps local and cloud content identical to reviewed Hampi lines", async () => {
  const { createHash } = await import("node:crypto");
  const { default: story } = await import("../assets/hampi/story.json");
  const { default: local } = await import("../production/chotu/story.json");
  for (const s of [story, local])
    expect(
      createHash("sha256")
        .update(JSON.stringify([s.sequence, s.hints]))
        .digest("hex"),
    ).toBe(contentVersion);
});
