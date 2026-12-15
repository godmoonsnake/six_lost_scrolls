const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { start } = require("../desktop/chotu.cjs");
const root = path.resolve("production/chotu"),
  profile = fs.mkdtempSync(path.resolve("test-results/selection-"));
const original = os.cpus;
const launches = [],
  live = new Map();
os.cpus = () => [{ model: "Intel Core Ultra mock" }];
const utility = {
  fork(script, [cache, device]) {
    const child = new EventEmitter();
    launches.push(device);
    live.set(device, child);
    child.kill = () => child.emit("exit", 0);
    process.nextTick(() => {
      if (device === "discover")
        child.emit("message", {
          available: [
            { id: "NPU" },
            { id: "GPU", integrated: true, name: "Intel Arc Graphics" },
          ],
        });
      else if (device === "NPU") child.emit("exit", 1);
      else
        child.emit("message", {
          ready: true,
          device,
          median: device === "CPU" ? 1 : 2,
        });
    });
    return child;
  },
};
async function check() {
  const first = start(root, profile, utility);
  await first.ready;
  assert.deepEqual(launches, ["discover", "NPU", "GPU", "CPU"]);
  assert.equal(first.stats().device, "CPU");
  assert.deepEqual(first.stats().failed, ["NPU"]);
  first.stop();
  launches.length = 0;
  const second = start(root, profile, utility);
  await second.ready;
  assert.deepEqual(launches, ["discover", "CPU"]);
  live.get("CPU").emit("exit", 1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(second.stats().device, "GPU");
  assert.deepEqual(second.stats().failed, ["NPU", "CPU"]);
  second.stop();
  console.log("Simulated device ranking, cache and crash recovery passed");
}
check().finally(() => (os.cpus = original));
