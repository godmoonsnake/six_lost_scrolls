const fs = require("node:fs"),
  path = require("node:path");
const results = [];
for (const name of fs.readdirSync("test-results").sort()) {
  if (!/^(offline|canvas)-\d+$/.test(name)) continue;
  const dir = path.join("test-results", name);
  const file = path.join(dir, "canvas-session.jsonl");
  if (!fs.existsSync(file)) continue;
  const logs = fs
    .readFileSync(file, "utf8")
    .trim()
    .split(/\n/)
    .map((l) => JSON.parse(l));
  const hardware = logs.find((x) => x.type === "hardware");
  const meta = fs.existsSync(path.join(dir, "release.json"))
    ? JSON.parse(fs.readFileSync(path.join(dir, "release.json")))
    : null;
  if (meta && !meta.ok) continue;
  const frames = logs
    .filter((x) => x.type === "frames")
    .flatMap((x) => x.frames);
  const flagged = frames.filter(
    (r) =>
      (r[2] === "escape" && r[3] === "running") ||
      ([
        "lane",
        "bazaar",
        "patrol",
        "pillars",
        "warden",
        "wheels",
        "echo",
      ].includes(r[2]) &&
        r[3] === "active"),
  );
  const active = flagged.filter(
    (r) => r[2] === r[9] && (meta || r[2] === "escape"),
  );
  if (!active.length) continue;
  const times = active.map((r) => r[1]).sort((a, b) => a - b);
  const worst = active.reduce((a, b) => (a[1] >= b[1] ? a : b));
  results.push({
    name,
    quality: meta?.quality || "chase",
    gpu: hardware?.active?.deviceString,
    transitionOver50: flagged.filter((r) => r[2] !== r[9] && r[1] > 50).length,
    transitionWorst: Math.max(
      0,
      ...flagged.filter((r) => r[2] !== r[9]).map((r) => r[1]),
    ),
    frames: times.length,
    seconds: times.reduce((a, b) => a + b, 0) / 1000,
    p99: times[Math.ceil(times.length * 0.99) - 1],
    worst: worst[1],
    where: worst[2],
    over50: times.filter((t) => t > 50).length,
    blur: logs.filter((l) => l.type === "window-event" && l.event === "blur")
      .length,
  });
}
console.table(results);
fs.writeFileSync(
  "test-results/part11-frames.json",
  JSON.stringify(results, null, 2),
);
