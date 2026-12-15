const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
(async () => {
  const desktop = process.argv.includes("--desktop");
  const app = desktop
    ? await require("./perf-run.cjs").launch()
    : await chromium.launch({ channel: "chrome" });
  try {
    const p = desktop
      ? await app.firstWindow()
      : await app.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const key = (k) => p.keyboard.press(k),
      click = (k) =>
        p
          .locator('[data-do="' + k + '"]')
          .first()
          .click(),
      wait = (k) => p.waitForSelector('body[data-state="' + k + '"]'),
      shot = (n) =>
        p.screenshot({
          path: "test-results/ending/" + n + ".jpg",
          quality: 95,
        });
    fs.mkdirSync("test-results/ending", { recursive: true });
    await p.route("http://localhost/**", (rt) => {
      const f = path.resolve(
        "dist",
        "." + new URL(rt.request().url()).pathname,
      );
      return f.startsWith(path.resolve("dist") + path.sep) && fs.existsSync(f)
        ? rt.fulfill({ path: f })
        : rt.abort();
    });
    if (!desktop) await p.goto("http://localhost/index.html");
    await require("./skip-opening.cjs")(p);
    const store = "scrolls.hampi.preview.1",
      saved = () =>
        p.evaluate((k) => JSON.parse(localStorage.getItem(k)), store);
    await p.evaluate(
      (k) =>
        localStorage.setItem(
          k,
          JSON.stringify({
            stage: "konark",
            version: 1,
            sun: 17,
            slow: false,
            mute: false,
            quiet: false,
            round: 3,
            scroll: true,
            rivers: true,
            strength: true,
            roots: true,
            strings: true,
            light: true,
          }),
        ),
      store,
    );
    await p.reload();
    await click("continue");
    await wait("story");
    await click("skip");
    await wait("journal");
    await shot("sundial");
    const before = await saved();
    assert(before.finished);
    await wait("ending");
    await p.waitForTimeout(2850);
    await shot("wheel");
    await p.waitForTimeout(2800);
    await shot("family");
    await p.waitForTimeout(4700);
    await shot("light");
    await wait("endcredits");
    await shot("credits");
    for (const who of [
      "Pranav Halaharavi",
      "Noah Jonathan J",
      "Rahul J",
      "P. Shashidhar Nag Reddy",
    ])
      assert((await p.textContent("#ui")).includes(who));
    await click("ending");
    await wait("ending");
    await key("e");
    await wait("endcredits");
    await key("Enter");
    await wait("journal");
    await key("e");
    await wait("ending");
    await click("skip");
    await wait("endcredits");
    assert.deepEqual(await saved(), before);
    await click("lane");
    await p.waitForSelector("body[data-scene=lane]");
    assert((await saved()).finished);
    assert.deepEqual(errors, []);
    console.log(
      "Sundial, automatic ending, full credits, replay, skip, checkpoint and Lane passed",
    );
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
