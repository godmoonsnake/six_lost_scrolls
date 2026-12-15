const { app, utilityProcess } = require("electron");
const { start, devices } = require("../desktop/chotu.cjs");
const { version } = require("../production/chotu/rank.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const profile = resolve("test-results", "devices-" + Date.now());
fs.mkdirSync(profile, { recursive: true });
app.setPath("userData", profile);
const adapters = [
  { id: "GPU.1", name: "Intel Arc Graphics", integrated: false },
  { id: "GPU.0", name: "Intel Iris Xe Graphics", integrated: true },
  { id: "NPU" },
];
assert.deepEqual(devices("AMD Ryzen", adapters), ["CPU"]);
assert.deepEqual(devices("Intel Core i5-8250U", adapters), ["CPU"]);
assert.deepEqual(devices("11th Gen Intel Core i5-1135G7", adapters), [
  "GPU.0",
  "CPU",
]);
assert.deepEqual(devices("Intel Core Ultra 7", adapters), [
  "NPU",
  "GPU.0",
  "CPU",
]);
// Expected family is annotated independently of the implementation. The fixed ladder
// uses the existing errorType rule with variant 1, for both tiers.
const fixtures = [
  ["order", "312", "312"],
  ["order", "231", "213"],
  ["order", "1432", "1342"],
  ["order", "1324", "4321"],
  ["order", "13241", "13214"],
  ["order", "43211", "31241"],
  ["glyph", "112", "112"],
  ["glyph", "134", "134"],
  ["glyph", "1322", "1322"],
  ["glyph", "4324", "4324"],
  ["glyph", "13141", "13141"],
  ["glyph", "13244", "13244"],
  ["glyph", "444", "413"],
  ["glyph", "111", "221"],
  ["glyph", "3333", "2421"],
  ["glyph", "4444", "3131"],
  ["glyph", "32412", "41224"],
  ["glyph", "22431", "22222"],
  ["order", "132", "231"],
  ["glyph", "132", "432"],
  ["order", "1324", "3124"],
  ["glyph", "1324", "1424"],
  ["order", "13241", "12341"],
  ["glyph", "13241", "23241"],
];
async function test() {
  const root = resolve("production/chotu");
  const service = start(root, profile, utilityProcess);
  const t = performance.now();
  await service.ready;
  const stats = service.stats();
  console.log("startup ms", performance.now() - t, stats);
  assert.ok(stats.device);
  const absent = ["NPU", "GPU", "CPU"].filter(
    (k) => !stats.order.some((d) => d.startsWith(k)),
  );
  console.log("SKIP absent or ineligible", absent);
  for (const device of stats.order) {
    const dest = resolve(profile, device);
    fs.mkdirSync(resolve(dest, "chotu-cache-v1"), { recursive: true });
    fs.writeFileSync(
      resolve(dest, "chotu-cache-v1/devices.json"),
      JSON.stringify({
        ...stats,
        failed: stats.order.filter((d) => d !== device),
      }),
    );
    const single = start(root, dest, utilityProcess);
    await single.ready;
    assert.equal(single.stats().device, device);
    const times = [];
    let correct = 0,
      fixed = 0,
      different = 0;
    for (const [label, previous, current] of fixtures) {
      for (const tier of [0, 1]) {
        const round = current.length;
        const attempts = [previous, current].map((a) => Array.from(a, Number));
        const before = performance.now();
        const r = await single.choose({
          puzzle: "hampi-1",
          round,
          attempts,
          tier,
        });
        times.push(performance.now() - before);
        assert.equal(r?.device, device);
        assert.equal(r.version, version);
        assert.equal(r.tier, tier);
        assert.ok([0, 1].includes(r.variant));
        correct += Number(r.kind === label);
        different += Number(r.variant !== 1);
        const target = "13241".slice(0, round);
        fixed += Number(
          (Array.from(target).sort().join("") ===
          Array.from(current).sort().join("")
            ? "order"
            : "glyph") === label,
        );
      }
    }
    for (const [a, kind] of [
      [[1, 2, 3], "order"],
      [[1, 4, 2], "glyph"],
    ]) {
      const r = await single.choose({
        puzzle: "hampi-1",
        round: 3,
        tier: 0,
        attempts: [a, a],
      });
      assert.equal(r.kind, kind);
    }
    console.log("HELD OUT", device, {
      correct,
      fixed,
      different,
      total: times.length,
      median: times.sort((a, b) => a - b)[24],
      p95: times[45],
      max: times.at(-1),
    });
    assert.equal(correct, 48);
    single.stop();
  }
  service.stop();
}
app
  .whenReady()
  .then(test)
  .then(() => app.exit(0))
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
