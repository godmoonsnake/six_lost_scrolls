const fs = require("node:fs"),
  assert = require("node:assert/strict");
const load = (name) =>
  JSON.parse(fs.readFileSync("test-results/" + name + ".json", "utf8"));
const real = load("coach-local/result"),
  backup = load("coach-missing/result"),
  worker = load("coach-proof");
const auto = load("benchmark-Auto-unspecified").summary,
  cpu = load("benchmark-CPU-unspecified").summary;
const { digest } = require("../production/chotu/rank.cjs");
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
assert.ok([auto, cpu, worker].every((x) => x.digest === digest));
for (const set of [real, backup]) {
  assert.equal(set.rows.length, 57);
  assert.deepEqual(set.errors, []);
  assert.deepEqual(set.calls, []);
}
const region = (r) =>
  r.stage === "lane"
    ? "Journal Lane"
    : r.sun >= 14
      ? "Nalanda"
      : {
          dholavira: "Gujarat",
          kerala: "Kerala",
          meghalaya: "Meghalaya",
          abhaneri: "Rajasthan",
          konark: "Odisha",
        }[r.stage] || "Karnataka";
const regions = [...new Set(real.rows.map(region))];
const ms = real.rows.map((x) => Number(x.ms)).sort((a, b) => a - b);
const table = real.rows
  .map((r, i) => {
    const b = backup.rows[i];
    assert.equal(b.stage, r.stage);
    assert.equal(b.task, r.task);
    assert.match(r.source, /^OpenVINO/);
    assert.equal(b.source, "Offline hint");
    const label = region(r),
      n = r.desert ?? r.kerala ?? r.mountain ?? r.well ?? r.sun ?? "";
    return (
      '<tr data-area="' +
      label +
      '"><td>' +
      label +
      " " +
      n +
      "</td><td>" +
      escape(r.task) +
      "</td><td>" +
      escape(r.line) +
      "</td><td>" +
      escape(r.source) +
      "</td><td>" +
      Number(r.ms) +
      "</td><td>Passed</td></tr>"
    );
  })
  .join("");
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chotu • Offline evidence</title>
<style>
body{font:16px/1.6 system-ui;color:#122e30;background:#fcf8ed;margin:0 auto;max-width:1080px;padding:3vw}header{background:#072c32;color:#fff7dc;padding:30px;border-radius:20px}
h1,h2{font-family:Georgia,serif;line-height:1.2}h1{font-size:clamp(32px,6vw,60px);margin:16px 0}h2{margin-top:38px}
b,small{color:#926220}header b,header small{color:#ffda8b}
.stats{display:flex;flex-wrap:wrap;gap:22px;justify-content:space-between}.stats strong{display:block;font-size:30px}
table{border-collapse:collapse;width:100%;text-align:left}td,th{padding:12px 9px;border-bottom:1px solid #bcc6bd}th{background:#155054;color:white}tr:nth-child(even){background:#f1efdf}
select{font:inherit;border-radius:8px;background:white;padding:8px}div.scroll{overflow:auto;margin:16px 0}a{color:#135958}aside{padding:16px;border-left:4px solid #b27419;background:#f8eccd}
</style>
<header><small>LEATHMIND &nbsp; / &nbsp; THE SIX LOST SCROLLS &nbsp; / &nbsp; PART 11</small>
<h1>How Chotu chooses a clue</h1>
<p>Offline review • Windows x64 • ${escape(worker.stats.fingerprint.split("  ")[0])} • ${escape(worker.stats.device)} inference</p>
<div class="stats"><div><strong>57 / 57</strong>Local requests</div><div><strong>57 / 57</strong>Fallback checks</div><div><strong>${ms[54]} ms</strong>95th percentile</div><div><strong>0</strong>Observed web calls</div></div></header>
<h2>One request at each checkpoint</h2>
<p>Playwright opened a disposable save, entered Pause, requested advice and checked that the save stayed identical. The second run disabled the model. Electron blocked outbound web traffic in the test session. The count covers observed renderer HTTP(S) requests during the route. It does not measure all network activity on the PC.</p>
<label>Show results for <select id="filter"><option value="">All locations</option>${regions.map((r) => "<option>" + r + "</option>").join("")}</select></label> <output id="count">57 checks</output>
<div class="scroll"><table><thead><tr><th>Area / phase</th><th>Context</th><th>Selected coaching</th><th>Source</th><th>ms</th><th>Fallback</th></tr></thead><tbody>${table}</tbody></table></div>
<script>document.querySelector("select").onchange=function(){let n=0;for(const r of document.querySelectorAll("[data-area]")){r.hidden=!!this.value&&r.dataset.area!==this.value;if(!r.hidden)n++}document.getElementById("count").textContent=n+" checks"};</script>
<h2>What the model changed</h2>
<p>The rules restrict Chotu to two relevant, prewritten strategies. OpenVINO GenAI uses the existing INT8 reranker to select one. Of 104 ordinary test situations, ${worker.records.filter((r) => !r.reverse && r.signal !== r.choice).length} differed from the fixed choice. Reversing the candidate order changed the result for ${worker.unstable.length} pairs. Across ${worker.focusCases} follow-up requests, ${worker.focusDifferences} differed from the fixed choice. These are tuned engineering fixtures.</p>
<aside>Different advice is not evidence of better learning. No participants or judges provided scores. Physical Intel GPU, CPU, NPU and battery performance remain unverified here.</aside>
<h2>Warm worker latency</h2>
<p>Three new worker profiles per mode, each followed by 100 requests. Both modes selected CPU on this PC. Timings include IPC and inference. Other tests were running, so treat these as functional checks. The table above measures through the game client, excluding final painting.</p>
<div class="scroll"><table><tr><th>Mode</th><th>Starts (ms)</th><th>Requests</th><th>Median</th><th>p95</th><th>Worst</th></tr>
${[auto, cpu].map((r) => "<tr><td>" + escape(r.mode) + "</td><td>" + r.cold.map(Math.round).join(" / ") + "</td><td>" + r.count + "</td>" + [r.median, r.p95, r.max].map((t) => "<td>" + t.toFixed(2) + " ms</td>").join("") + "</tr>").join("")}</table></div>
<h2>Heritage in play</h2>
<p>These existing cards connect puzzles to the people and places behind them. In the game, the card remains locked until the corresponding power has been earned. Links below open external sources only when selected.</p>
${require("../content/hub.json")
  .houses.map(
    (h) =>
      "<p><b>" +
      escape(h.state) +
      "</b> · " +
      escape(h.lobby.card) +
      ' <a href="' +
      h.lobby.source +
      '">Source ↗</a></p>',
  )
  .join("")}
<p>The adventure is fiction. Respect site rules and never touch or climb historic stone.</p>
<small>Catalogue SHA-256 · ${digest}</small></html>`;
fs.writeFileSync("Part-11-Evidence.html", html);
