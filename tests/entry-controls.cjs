const { chromium, _electron } = require("playwright");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const path = require("node:path");
const desktop = process.argv.includes("--desktop");
(async () => {
  const b = desktop
    ? await _electron.launch({
        executablePath: path.resolve(
          "out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe",
        ),
        args: [
          "--user-data-dir=" +
            path.resolve("test-results", "entry-" + Date.now()),
        ],
      })
    : await chromium.launch({ channel: "chrome" });
  try {
    const p = desktop
      ? await b.firstWindow()
      : await b.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    const scene = (s) => p.waitForSelector("body[data-scene=" + s + "]");
    const key = (k) => p.keyboard.press(k),
      click = (a) => p.click("[data-do=" + a + "]");
    const save = () =>
      p.evaluate(() => localStorage.getItem("scrolls.hampi.preview.1"));
    if (!desktop) await p.goto(pathToFileURL("dist/index.html").href);
    await scene("boot");
    await click("cc");
    await click("entryQuiet");
    await click("entryMute");
    assert.match(await p.locator("body").innerText(), /Captions off/);
    await key("Escape");
    await scene("title");
    const now = Date.now();
    await p.reload();
    await scene("title");
    console.log("Reload to title ms", Date.now() - now);
    await click("shelf");
    await click("intro");
    await scene("cold");
    await key("Escape");
    await scene("cold");
    assert.equal(await p.locator(".opening-cap").count(), 0);
    await click("cc");
    await p.waitForSelector(".opening-cap");
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await p.waitForSelector("body[data-state=paused]");
    const time = () => p.locator("body").getAttribute("data-cue-time");
    const start = await time();
    await p.waitForTimeout(250);
    assert.equal(start, await time());
    await click("resume");
    await p.waitForTimeout(1200);
    await key("Enter");
    await scene("shelf");
    await click("close");
    await click("shelf");
    await click("book");
    await scene("primer");
    await p.locator("canvas").click({ position: { x: 150, y: 220 } });
    await scene("shelf");
    await click("close");
    await click("new");
    await scene("lane");
    await p.waitForTimeout(900);
    await key("Tab");
    await click("shelf");
    const previous = await save();
    await click("book");
    await scene("primer");
    for (let i = 0; i < 5; i++) await click("next");
    await click("cards");
    await scene("cards");
    await click("close");
    await scene("primer");
    await click("next");
    await scene("shelf");
    await click("intro");
    await p.waitForTimeout(1300);
    await click("skip");
    await scene("shelf");
    await click("close");
    await scene("lane");
    assert.equal(await save(), previous);
    if (!desktop) {
      await p.route("**/story.webp*", (r) => r.abort());
      await p.reload();
      await scene("title");
      await click("shelf");
      await click("intro");
      await p.waitForSelector("body[data-state=fallback]");
      await p.waitForSelector(".opening-cap");
      await p.waitForTimeout(1250);
      await key("Escape");
      await scene("shelf");
      await click("close");
      await scene("title");
    }
    assert.deepEqual(errors, []);
    console.log("Controls, replay, pause, captions and saves passed");
  } finally {
    await b.close();
  }
})();
