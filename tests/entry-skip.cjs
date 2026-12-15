const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({viewport:{width:1280,height:720}});
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
    const scene=s=>p.waitForSelector("body[data-scene="+s+"]");
    await scene("boot");
    await p.keyboard.press("Escape");
    await scene("title");
    await p.click("[data-do=shelf]");
    await p.click("[data-do=intro]");
    await scene("cold");
    for (const t of [35,71]){
      await p.waitForFunction(t=>+document.body.dataset.cueTime>=t,t,{timeout:55000});
      await p.screenshot({path:"test-results/last"+t+".jpg"});
      assert.equal(await p.locator("body").getAttribute("data-state"),"playing");
      console.log("Replay reached",t);
    }
    await scene("ink");
    await p.keyboard.press("Enter");
    await scene("shelf");
    await p.click("[data-do=close]");
    await scene("title");
    assert.equal(await p.evaluate(()=>localStorage.getItem("scrolls.hampi.preview.1")),null);
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
})();
