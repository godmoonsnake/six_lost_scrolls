const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const app = await chromium.launch({ channel: "chrome" });
  try {
    const p = await app.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
    await require("./skip-opening.cjs")(p);
    await p.waitForSelector("[data-do=new]");
    await p.evaluate(() =>
      localStorage.setItem(
        "scrolls.hampi.preview.1",
        JSON.stringify({
          version: 1,
          stage: "dholavira",
          desert: 6,
          round: 3,
          scroll: true,
          mute: false,
          quiet: false,
          slow: false,
        }),
      ),
    );
    await p.reload();
    await p.click("[data-do=continue]");
    await p.waitForSelector("body[data-scene=dholavira][data-part='6']");
    await p.keyboard.press("e");
    await p.keyboard.press("s");
    await p.waitForTimeout(13500);
    await p.screenshot({ path: "test-results/browser/dust.jpg" });
    await p.waitForSelector("body[data-state=retry]", { timeout: 26000 });
    await p.keyboard.press("e");
    assert.equal(await p.getAttribute("body", "data-part"), "6");
    assert.equal(await p.getAttribute("body", "data-state"), "active");
    console.log("storm retry OK");
  } finally {
    await app.close();
  }
})();

