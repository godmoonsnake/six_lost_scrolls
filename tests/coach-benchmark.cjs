const { app, utilityProcess } = require("electron");
const { resolve, join } = require("node:path");
const { mkdirSync, writeFileSync, readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const root = resolve("out/The Six Lost Scrolls-win32-x64/resources/chotu");
const { start } = require("../desktop/chotu.cjs");
const { catalogue, digest } = require(join(root, "rank.cjs"));
const tasks = Object.keys(catalogue);
for (const name of ["rank.cjs", "coach.json", "model/manifest.json"]) {
  assert.ok(
    readFileSync(join(root, name)).equals(
      readFileSync(join("production/chotu", name)),
    ),
    name,
  );
}
const dir = resolve("test-results", "benchmark-" + Date.now());
mkdirSync(dir, { recursive: true });
app.setPath("userData", dir);
const mode = process.env.SCROLLS_PROOF_DEVICE || "Auto";
assert.match(mode, /^(Auto|CPU|GPU|NPU)(\.\d+)?$/);
const power =
  process.env.SCROLLS_POWER === "battery" ? "battery" : "unspecified";
async function run() {
  const runs = [],
    samples = [];
  for (let k = 0; k < 3; k++) {
    const t = performance.now(),
      worker = start(root, join(dir, String(k)), utilityProcess);
    try {
      await worker.ready;
      const cold = performance.now() - t,
        { device, fingerprint } = worker.stats();
      assert.ok(device, mode + " unavailable, no result recorded");
      const rows = [];
      for (let i = 0; i < 100; i++) {
        const task = tasks[(100 * k + i) % tasks.length],
          signal = (k + i) % 2,
          focus = i % 4;
        const start = performance.now();
        const result = await worker.choose({
          puzzle: "coach",
          version: digest,
          task,
          tier: Number(focus > 0),
          signal,
          focus,
        });
        const ms = performance.now() - start;
        assert.ok(
          result &&
            result.kind === task &&
            result.version === digest &&
            result.device === device &&
            result.signal === signal &&
            result.focus === focus,
        );
        rows.push({ task, signal, focus, ms });
        samples.push(ms);
      }
      runs.push({ device, fingerprint, cold, rows });
    } finally {
      worker.stop();
    }
  }
  samples.sort((a, b) => a - b);
  const summary = {
    mode,
    power,
    digest,
    cold: runs.map((r) => r.cold),
    devices: runs.map((r) => r.device),
    count: samples.length,
    median: samples[149],
    p95: samples[284],
    max: samples[299],
  };
  const out = join("test-results", "benchmark-" + mode + "-" + power + ".json");
  writeFileSync(out, JSON.stringify({ summary, runs }, null, 2));
  console.log(summary);
  assert.ok(summary.p95 < 250 && summary.max < 2500);
}
app
  .whenReady()
  .then(run)
  .then(
    () => app.exit(0),
    (e) => {
      console.error(e);
      app.exit(1);
    },
  );
