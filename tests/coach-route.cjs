const { _electron } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  { resolve } = require("node:path");
const offline = process.argv.includes("--missing");
const route = [
  ["lane"],
  ["bazaar"],
  ["lesson"],
  ["patrol"],
  ["pillars"],
  ["pillars", { guardian: true }],
  ["escape"],
  ["warden"],
  ["wheels"],
  ["echo"],
  ...Object.entries({
    dholavira: ["desert", 1, 2, 3, 4, 5, 6, 7, 8, 10, 12],
    kerala: ["kerala", 1, 2, 3, 4, 5, 6, 7, 9],
    meghalaya: ["mountain", 1, 2, 3, 4, 6, 8],
    abhaneri: ["well", 1, 2, 3, 5, 6, 8, 9, 11, 13],
    konark: ["sun", 1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 14, 19, 20, 21],
  }).flatMap(([stage, [key, ...parts]]) =>
    parts.map((i) => [stage, { [key]: i }]),
  ),
];
async function run() {
  const key = "scrolls.hampi.preview.1";
  const prefix = "test-results/coach-" + (offline ? "missing" : "local");
  fs.mkdirSync(prefix, { recursive: true });
  const app = await _electron.launch({
    executablePath: resolve(
      "out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe",
    ),
    env: {
      ...process.env,
      SCROLLS_LOCAL_HINTS: offline ? "0" : "1",
      SCROLLS_PROOF_OFFLINE: "1",
    },
    args: ["--user-data-dir=" + resolve(prefix, String(Date.now()))],
  });
  const rows = [],
    errors = [],
    calls = [];
  try {
    const page = await app.firstWindow();
    page.setDefaultTimeout(11000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) calls.push(r.url());
    });
    await require("./skip-opening.cjs")(page);
    const click = (a) =>
      page
        .locator("[data-do=" + a + "]")
        .first()
        .click();
    for (const [stage, extra] of route) {
      const fixture = {
        version: 1,
        stage,
        slow: false,
        quiet: false,
        mute: true,
        round: 3,
        scroll: false,
        ...extra,
      };
      await page.evaluate(
        ([key, value]) => localStorage.setItem(key, JSON.stringify(value)),
        [key, fixture],
      );
      await page.reload();
      await click("continue");
      await page.waitForSelector("body[data-scene=" + stage + "]");
      if (extra?.kerala === 5) await click("skipScene");
      await click("pause");
      const read = () => page.evaluate((key) => localStorage.getItem(key), key);
      const before = await read();
      await click("coach");
      await page.waitForSelector("#coaching[data-source]");
      const result = await page
        .locator("#coaching")
        .evaluate((el) => ({
          ...el.dataset,
          line: el.querySelector("p").innerText,
        }));
      assert.match(result.source, offline ? /Offline hint/ : /OpenVINO/);
      assert.equal(before, await read());
      assert.ok(result.line.length > 10);
      if (!rows.some((r) => r.stage === stage) || extra?.sun === 21)
        await page.screenshot({
          path: prefix + "/" + stage + (extra?.sun || "") + ".png",
        });
      rows.push({ stage, ...extra, ...result });
      fs.writeFileSync(
        prefix + "/result.json",
        JSON.stringify({ rows, errors, calls }, null, 2),
      );
      console.log(rows.length, stage, result.task, result.source);
      await click("title");
      await page.waitForSelector("body[data-scene=title]");
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(calls, []);
  } finally {
    await app.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
