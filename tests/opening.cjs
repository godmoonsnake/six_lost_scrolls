const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    await p.addInitScript(() => {
      window.voiceEnds = [];
      const Original = window.Audio;
      window.Audio = class extends Original {
        constructor(url) {
          super(url);
          this.addEventListener("ended", () =>
            window.voiceEnds.push(this.src.split("/").pop()),
          );
        }
      };
    });
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    const shot = async (n) => {
      await p.screenshot({ path: "test-results/" + n + ".jpg" });
      console.log(n, await p.locator("body").getAttribute("data-state"));
    };
    const scene = async (s) =>
      p.waitForSelector('body[data-scene="' + s + '"]', { timeout: 18000 });
    const at = async (t) =>
      p.waitForFunction((t) => Number(document.body.dataset.cueTime) >= t, t, {
        timeout: 23000,
      });
    const click = (a) => p.click("[data-do=" + a + "]");
    await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
    await scene("boot");
    await shot("leathmind");
    await at(4);
    await shot("card");
    await scene("cold");
    for (const t of [
      3, 10, 25, 32, 35, 39.9, 42.7, 45.4, 48.3, 51, 53.6, 59, 66, 71,
    ]) {
      await at(t);
      await shot("cold" + t);
    }
    await at(74);
    assert.match(await p.innerText("body"), /I promise/);
    await scene("ink");
    const completed = await p.evaluate(() => window.voiceEnds);
    console.log("Finished audio", completed);
    for (const name of [
      "question",
      "dadu-temp",
      "mynah",
      "reflection",
      "couriers",
      "promise",
      "radio",
      "resolve",
    ])
      assert.equal(
        completed.filter((s) => s === name + ".wav").length,
        1,
        name,
      );
    await at(2);
    await shot("ink");
    await scene("title");
    await shot("cover");
    await click("shelf");
    await click("book");
    await scene("primer");
    for (let i = 0; i < 6; i++) {
      await at(i * 10 + 2);
      await shot("page" + i);
    }
    await scene("shelf");
    await click("close");
    await click("new");
    await scene("lane");
    await p.waitForTimeout(1200);
    await shot("spawn");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
