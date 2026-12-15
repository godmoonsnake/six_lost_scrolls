const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const visit = require("./lane-transition.cjs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(8000);
    await p.goto(pathToFileURL(process.argv[2] || "dist/index.html").href);
    await require("./skip-opening.cjs")(p);
    const chapters = [
      "arrival",
      "dholavira",
      "kerala",
      "meghalaya",
      "abhaneri",
      "konark",
    ];
    const flags = ["scroll", "rivers", "strength", "roots", "strings", "light"];
    const stages = [
      "map",
      "journal",
      "dholavira",
      "kerala",
      "meghalaya",
      "abhaneri",
    ];
    for (let i = 0; i < 6; i++) {
      const old = {
        version: 1,
        stage: stages[i],
        round: 3,
        slow: false,
        mute: true,
        quiet: true,
        desert: 11,
        kerala: 10,
        mountain: 9,
        well: 14,
      };
      flags.forEach((key, j) => (old[key] = j < i));
      await p.evaluate(
        (s) =>
          localStorage.setItem("scrolls.hampi.preview.1", JSON.stringify(s)),
        old,
      );
      await p.reload();
      await p.click("[data-do=continue]");
      await p.waitForSelector("body[data-scene=lane]");
      const states = flags.map((_, j) =>
        j < i ? "restored" : j === i ? "painted" : "sketched",
      );
      assert.equal(
        await p.locator("body").getAttribute("data-houses"),
        states.join(","),
      );
      await visit(p, i);
      await p.waitForSelector("body[data-scene=" + chapters[i] + "]");
      await p.reload();
      await p.click("[data-do=continue]");
      await p.waitForSelector("body[data-scene=" + chapters[i] + "]");
      console.log("Migrated and resumed", chapters[i]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

