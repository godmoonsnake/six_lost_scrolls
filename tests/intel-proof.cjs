// Offline worker measurements only. No player records or model training.
const { app, utilityProcess } = require("electron");
const { resolve } = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { digest, catalogue } = require("../production/chotu/rank.cjs");
const { start } = require("../desktop/chotu.cjs");
const dir = resolve("test-results", "proof-" + Date.now());
fs.mkdirSync(dir, { recursive: true });
app.setPath("userData", dir);
async function run() {
  const engine = start(resolve("production/chotu"), dir, utilityProcess);
  const records = [],
    times = [];
  try {
    await engine.ready;
    const stats = engine.stats();
    assert.ok(stats.device, "OpenVINO device required for measurement");
    for (const task of Object.keys(catalogue)) {
      for (const signal of [0, 1]) {
        for (const reverse of [false, true]) {
          const start = performance.now();
          const answer = await engine.choose({
            puzzle: "coach",
            tier: 0,
            task,
            version: digest,
            signal,
            reverse,
          });
          const ms = performance.now() - start;
          assert.ok(
            answer &&
              answer.device === stats.device &&
              answer.kind === task &&
              answer.version === digest &&
              answer.signal === signal &&
              Number.isFinite(answer.score),
          );
          records.push({ task, signal, reverse, choice: answer.variant, ms });
          times.push(ms);
        }
      }
    }
    const focused = [];
    for (const task of Object.keys(catalogue)) {
      for (const signal of [0, 1])
        for (const focus of [1, 2, 3]) {
          const answer = await engine.choose({
            puzzle: "coach",
            tier: 1,
            task,
            version: digest,
            signal,
            focus,
          });
          assert.ok(
            answer && answer.focus === focus && answer.device === stats.device,
          );
          focused.push({ task, signal, focus, choice: answer.variant });
        }
    }
    const invariant = [],
      unstable = [];
    for (let i = 0; i < records.length; i += 4) {
      const [a, b, c, d] = records.slice(i, i + 4);
      if (a.choice === c.choice) invariant.push(a.task);
      if (a.choice !== b.choice || c.choice !== d.choice) unstable.push(a.task);
    }
    times.sort((a, b) => a - b);
    const report = {
      digest,
      stats,
      focusCases: focused.length,
      focusDifferences: focused.filter((r) => r.choice !== r.signal).length,
      count: times.length,
      median: times[Math.floor(times.length / 2)],
      p95: times[Math.ceil(times.length * 0.95) - 1],
      max: times.at(-1),
      invariant,
      unstable,
    };
    console.log(JSON.stringify(report));
    fs.writeFileSync(
      "test-results/coach-proof.json",
      JSON.stringify({ ...report, records, focused }, null, 2),
    );
    assert.equal(
      await engine.choose({
        puzzle: "coach",
        task: "lane",
        tier: 0,
        signal: 0,
        version: "wrong",
      }),
      null,
    );
  } finally {
    engine.stop();
  }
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
