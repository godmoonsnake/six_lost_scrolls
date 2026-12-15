const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
function devices(cpu, available) {
  const ultra = /core.*ultra/i.test(cpu);
  if (!/intel/i.test(cpu) || !(ultra || /i[3579]-1[1-4]\d{2}/i.test(cpu)))
    return ["CPU"];
  const npu = available.find((d) => ultra && /^NPU(\.\d+)?$/.test(d.id));
  const gpu = available.find(
    (d) =>
      d.integrated &&
      /^GPU(\.\d+)?$/.test(d.id) &&
      /Iris.*Xe|Arc|Xe Graphics/i.test(d.name),
  );
  return [npu?.id, gpu?.id, "CPU"].filter(Boolean);
}
function start(root, profile, utilityProcess) {
  const requested = /^(CPU|GPU|NPU)(\.\d+)?$/.test(process.env.SCROLLS_PROOF_DEVICE||"") ? process.env.SCROLLS_PROOF_DEVICE : "";
  const cpu = os.cpus()[0].model,
    worker = path.join(root, "rank.cjs");
  const cache = path.join(profile, requested ? "chotu-proof-"+requested : "chotu-cache-v1"),
    file = path.join(cache, "devices.json");
  const fingerprint =
    cpu +
    os.release() +
    require(path.join(root, "model/manifest.json")).revision;
  let saved = { fingerprint, failed: [], scores: {} };
  try {
    fs.mkdirSync(cache, { recursive: true });
    const prev = JSON.parse(fs.readFileSync(file, "utf8"));
    if (
      prev.fingerprint === fingerprint &&
      Array.isArray(prev.failed) &&
      prev.scores
    )
      saved = prev;
  } catch {}
  const persist = () => {
    try {
      fs.writeFileSync(file, JSON.stringify(saved));
    } catch {}
  };
  let live = null,
    stopped = false,
    seq = 0,
    pending = null;
  const children = new Set();
  function settle(result) {
    if (!pending) return;
    clearTimeout(pending.timer);
    pending.resolve(result);
    pending = null;
  }
  function stopChild(child) {
    children.delete(child);
    try {
      child.kill();
    } catch {}
  }
  function fail(device) {
    if (!saved.failed.includes(device)) saved.failed.push(device);
    delete saved.scores[device];
    persist();
  }
  function spawn(device) {
    return new Promise((resolve) => {
      let child;
      try {
        child = utilityProcess.fork(worker, [cache, device], {
          serviceName: "Chotu " + device,
        });
      } catch {
        return resolve(null);
      }
      children.add(child);
      let waiting = true;
      function finish(info) {
        if (!waiting) return;
        waiting = false;
        clearTimeout(timer);
        if (!info) stopChild(child);
        resolve(info);
      }
      const timer = setTimeout(() => finish(null), 30000);
      child.on("exit", () => {
        children.delete(child);
        finish(null);
        if (!stopped && live?.child === child) {
          live = null;
          settle(null);
          fail(device);
          void select();
        }
      });
      child.on("message", (msg) => {
        if (waiting) {
          if (device === "discover" && Array.isArray(msg.available))
            return finish({ child, ...msg });
          return finish(
            msg.ready && msg.device === device && Number.isFinite(msg.median)
              ? { child, ...msg }
              : null,
          );
        }
        if (child === live?.child && pending && msg.id === pending.id) {
          console.info("[Chotu]", device, msg.ms ?? "failed", "ms");
          settle(msg.result);
        }
      });
    });
  }
  let order = [];
  async function select() {
    if (stopped) return;
    const pool = [];
    const usable = order.filter((d) => !saved.failed.includes(d));
    const cached = usable.every((d) => Number.isFinite(saved.scores[d]));
    if (cached) usable.sort((a, b) => saved.scores[a] - saved.scores[b]);
    for (const device of usable) {
      if (stopped) return;
      const p = await spawn(device);
      if (stopped) return;
      if (!p) {
        fail(device);
        continue;
      }
      pool.push(p);
      if (cached) break;
      saved.scores[device] = p.median;
    }
    live =
      pool
        .filter((p) => children.has(p.child))
        .sort((a, b) => a.median - b.median)[0] || null;
    for (const p of pool) if (p !== live) stopChild(p.child);
    persist();
    console.info("[Chotu] ready", live?.device ?? "offline", saved.scores);
  }
  const ready = (async () => {
    let list = [];
    if (
      /Intel/i.test(cpu) &&
      /core.*ultra|i[3579]-1[1-4]\d{2}/i.test(cpu) &&
      !saved.failed.includes("discover")
    ) {
      const info = await spawn("discover");
      if (info) {
        list = info.available;
        stopChild(info.child);
      } else fail("discover");
    }
    order = devices(cpu, list);
    if(requested) order=order.filter(d=>d===requested||d.split(".")[0]===requested);
    await select();
  })().catch(() => {});
  return {
    ready,
    stats: () => ({ device: live?.device, order, ...saved }),
    choose(payload) {
      if (stopped || !live || pending) return Promise.resolve(null);
      return new Promise((resolve) => {
        const id = ++seq;
        pending = {
          id,
          resolve,
          timer: setTimeout(() => {
            settle(null);
            if (live) stopChild(live.child);
          }, 2500),
        };
        try {
          live.child.postMessage({ id, payload });
        } catch {
          settle(null);
        }
      });
    },
    stop() {
      stopped = true;
      settle(null);
      for (const child of children) stopChild(child);
    },
  };
}
module.exports = { start, devices };
