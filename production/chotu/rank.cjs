const { cpus } = require("node:os");
const { createHash } = require("node:crypto");
const { join } = require("node:path");
const story = require("./story.json");
const version = createHash("sha256")
  .update(JSON.stringify([story.sequence, story.hints]))
  .digest("hex");
function candidates({ puzzle, round, tier, attempts }) {
  if (
    puzzle !== "hampi-1" ||
    ![3, 4, 5].includes(round) ||
    ![0, 1].includes(tier) ||
    !Array.isArray(attempts) ||
    ![1, 2].includes(attempts.length) ||
    !attempts.every(
      (a) =>
        Array.isArray(a) &&
        a.length === round &&
        a.every((v) => [1, 2, 3, 4].includes(v)),
    )
  )
    throw Error("payload");
  const target = story.sequence.slice(0, round);
  const latest = attempts.at(-1);
  const kind =
    [...latest].sort().join("") === [...target].sort().join("")
      ? "order"
      : "glyph";
  const misses = target.flatMap((v, i) => (v === latest[i] ? [] : [i + 1]));
  const repeated =
    attempts.length === 2 && attempts[0].join("") === latest.join("");
  return {
    kind,
    lines: story.hints[kind][tier],
    query:
      (repeated ? "Repeated " : "") +
      (kind === "order"
        ? "notes traded places in the playing order"
        : "wrong animal carving for the sound") +
      " at positions " +
      misses.join(", "),
  };
}
const catalogue = require("./coach.json");
const digest = createHash("sha256")
  .update(JSON.stringify(catalogue))
  .digest("hex");
const approaches = [
  "",
  "What should I watch or listen for?",
  "How do I move, act or recover?",
  "What earlier lesson can I remember?",
];
const observations = require("./observations.json");
const observationVersion = createHash("sha256")
  .update(JSON.stringify(observations))
  .digest("hex");
function coaching({
  task,
  signal,
  tier,
  version,
  reverse = false,
  focus = 0,
  done = false,
  evidence,
}) {
  if (
    typeof task !== "string" ||
    typeof done !== "boolean" ||
    ![0, 1, 2, 3].includes(focus) ||
    !Object.hasOwn(catalogue, task) ||
    version !== digest ||
    ![0, 1].includes(signal) ||
    ![0, 1].includes(tier) ||
    typeof reverse !== "boolean"
  )
    throw Error("Invalid coaching context");
  if (evidence) {
    const { code, previous, count, hash } = evidence;
    if (
      hash !== observationVersion ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 6 ||
      typeof code !== "string" ||
      !Object.hasOwn(observations, code) ||
      (previous !== undefined &&
        (typeof previous !== "string" ||
          !Object.hasOwn(observations, previous)))
    )
      throw Error("observation");
    const [fact, ...lines] = observations[code];
    const history =
      count > 1
        ? "Repeated mistake. How can I practise differently?"
        : previous && previous !== code
          ? "Previous problem: " + observations[previous][0]
          : "";
    const query = [fact, approaches[focus], history].join(" ");
    return { query, lines: reverse ? lines.reverse() : lines };
  }
  const pair = catalogue[task];
  const query =
    (done
      ? "Review what worked. "
      : tier
        ? "Another approach for "
        : "Help me with ") +
    pair[signal][2] +
    (focus ? " " + approaches[focus] : "");
  const lines = pair.map(([, line]) => line);
  return { query, lines: reverse ? lines.reverse() : lines };
}
async function boot() {
  const { TextRerankPipeline } = await import("openvino-genai-node");

  const device = process.argv[3];
  const post = (msg) => process.parentPort.postMessage(msg);
  if (device === "discover") {
    const core = new (require("openvino-node").addon.Core)();
    const available = [];
    for (const id of core.getAvailableDevices()) {
      if (!/^(GPU|NPU)(\.\d+)?$/.test(id)) continue;
      try {
        const name = String(core.getProperty(id, "FULL_DEVICE_NAME"));
        const integrated =
          id.startsWith("GPU") &&
          String(core.getProperty(id, "DEVICE_TYPE")).toUpperCase() ===
            "INTEGRATED";
        if (id.startsWith("NPU") || integrated)
          available.push({ id, name, integrated });
      } catch {}
    }
    return post({ available });
  }
  const p = await TextRerankPipeline(join(__dirname, "model"), {
    device,
    config: { top_n: 1, max_length: 64, pad_to_max_length: true },
    ovProperties: { CACHE_DIR: process.argv[2] },
  });
  const choose = async (payload) => {
    if (payload.puzzle === "coach") {
      const { query, lines } = coaching(payload);
      const [[index, score]] = await p.rerank(query, lines);
      if (!Number.isFinite(score) || ![0, 1].includes(index))
        throw Error("rank");
      const variant = payload.reverse ? 1 - index : index;
      return {
        evidence: payload.evidence,
        kind: payload.task,
        signal: payload.signal,
        focus: payload.focus ?? 0,
        done: payload.done ?? false,
        tier: payload.tier,
        variant,
        version: digest,
        device,
        score,
      };
    }
    const { kind, lines, query } = candidates(payload);
    const [[variant, score]] = await p.rerank(query, lines);
    if (!Number.isFinite(score) || ![0, 1].includes(variant) || !lines[variant])
      throw Error("id");
    return { kind, tier: payload.tier, variant, version, device };
  };

  const samples = [];
  for (let i = 0; i < 6; i++) {
    const t = performance.now();
    await choose({
      puzzle: "hampi-1",
      round: 3,
      tier: i % 2,
      attempts: [i % 2 ? [1, 4, 2] : [1, 2, 3]],
    });
    if (i) samples.push(performance.now() - t);
  }
  process.parentPort.on("message", async ({ data: { id, payload } }) => {
    const start = performance.now();
    try {
      const result = await choose(payload);
      process.parentPort.postMessage({
        id,
        result,
        ms: performance.now() - start,
      });
    } catch {
      process.parentPort.postMessage({ id, result: null });
    }
  });

  post({ ready: true, device, median: samples.sort((a, b) => a - b)[2] });
}
if (process.parentPort)
  boot().catch((e) => {
    console.warn("Chotu device unavailable", e.message);
    process.parentPort.postMessage({ ready: false });
  });
module.exports = { candidates, version, coaching, digest, catalogue };
