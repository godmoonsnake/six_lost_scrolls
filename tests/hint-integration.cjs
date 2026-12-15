const { chromium, _electron } = require("playwright");
const { resolve } = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { version } = require("../production/chotu/rank.cjs");
async function run(desktop) {
  const app = desktop
    ? await _electron.launch({
        executablePath: resolve(
          "out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe",
        ),
        args: ["--user-data-dir=" + resolve("test-results/hint-" + Date.now())],
      })
    : await chromium.launch({ channel: "chrome" });
  const p = desktop ? await app.firstWindow() : await app.newPage();
  p.setDefaultTimeout(14000);
  let calls = [];
  try {
    await p.route("http://**/*", (rt) => {
      const u = new URL(rt.request().url());
      if (u.pathname === "/v1/hints") {
        calls.push(rt.request().postData());
        return rt.fulfill({
          headers: { "X-Hint-Version": version },
          json: { kind: "order", tier: 0, variant: 0 },
        });
      }
      const f = resolve("dist", "." + u.pathname);
      return f.startsWith(resolve("dist") + require("path").sep) &&
        fs.existsSync(f)
        ? rt.fulfill({ path: f })
        : rt.abort();
    });
    if (!desktop) await p.goto("http://localhost/index.html");
    await require("./skip-opening.cjs")(p);
    const button = (a) => p.locator('[data-do="' + a + '"]').first();
    const click = (a) => button(a).click();
    await click("settings");
    assert.equal(
      await button("onlineHints").textContent(),
      "Online hints " + (desktop ? "off" : "on"),
    );
    await click("onlineHints");
    assert.equal(
      await button("onlineHints").textContent(),
      "Online hints " + (desktop ? "on" : "off"),
    );
    await click("onlineHints");
    await p.evaluate(() =>
      localStorage.setItem(
        "scrolls.hampi.preview.1",
        JSON.stringify({
          version: 1,
          stage: "pillars",
          round: 3,
          slow: false,
          quiet: false,
          mute: true,
          scroll: false,
        }),
      ),
    );
    await p.reload();
    await click("continue");
    await click("listen");
    for (const n of [0, 1, 2]) await click("note" + n);
    await click("hint");
    await p
      .getByText(/Chotu noticed/)
      .first()
      .waitFor();
    const feedback = await p.locator(".message").textContent();
    console.log(desktop ? "desktop" : "web", feedback);
    assert.match(feedback, /right sounds.*order changed/);
    assert.doesNotMatch(feedback, /last two|swapped notes|1.?3.?2/i);
    assert.match(
      feedback,
      desktop
        ? /CPU \(local\)|NPU(\.\d+)? \(local\)|GPU(\.\d+)? \(local\)/
        : /Cloud/,
    );
    assert.deepEqual(
      calls,
      desktop
        ? []
        : ['{"puzzle":"hampi-1","round":3,"attempts":[[1,2,3]],"tier":0}'],
    );
    await p.screenshot({
      path: "test-results/hint-" + (desktop ? "desktop" : "web") + ".jpg",
    });
  } catch (e) {
    console.error(await p.locator("body").innerText());
    throw e;
  } finally {
    await app.close();
  }
}
run(false)
  .then(() => run(true))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
