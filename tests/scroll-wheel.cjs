const { chromium, _electron } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const desktop=process.argv.includes("--desktop");
  const path=require("node:path");
  const b = desktop ? await _electron.launch({executablePath:path.resolve(process.env.DUEL_BUILD||"out","The Six Lost Scrolls-win32-x64/SixLostScrolls.exe"),args:["--user-data-dir="+path.resolve("test-results","wheel-"+Date.now())]}) : await chromium.launch({ channel: "chrome" });
  try {
    const p = desktop ? await b.firstWindow() : await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.setDefaultTimeout(6500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    if(!desktop)await p.goto(require("url").pathToFileURL("dist/index.html").href);
    await require("./skip-opening.cjs")(p);
    const click = (a) => p.click("[data-do=" + a + "]");
    const key = (k) => p.keyboard.press(k);
    const state = (s) => p.waitForSelector("body[data-state=" + s + "]");
    const data = () => p.evaluate(() => ({ ...document.body.dataset }));
    const shot = (name) =>
      p.screenshot({ path: (desktop?"test-results/desktop/":"test-results/browser/") + name + ".jpg" });
    await click("collector");
    await click("skip");
    await state("brief");
    await key("e");
    await state("active");
    await p.waitForTimeout(120);
    await shot("duelHUD");
    await key("e");
    await key("1");
    await key("6");
    await p.waitForTimeout(80);
    assert.equal((await data()).used, "0");
    const box=await p.locator("canvas").boundingBox();
    const tap=(x,y)=>p.mouse.click(box.x+x*box.width/1280,box.y+y*box.height/720);
    await tap(871,607);
    await state("wheel");
    const before = await data();
    await p.waitForTimeout(310);
    assert.equal((await data()).clock, before.clock);
    await key("d");
    await shot("scroll-wheel");
    await key("Escape");
    await state("active");
    await key("q");
    await state("wheel");
    await click("pick1");
    await state("active");
    await p.waitForFunction(() => +document.body.dataset.used === 2);
    await p.keyboard.down("d");
    await p.waitForFunction(() => document.body.dataset.castReady === "true");
    await p.keyboard.up("d");
    await tap(537,605);
    await p.waitForFunction(() => document.body.dataset.ward === "armour");
    await shot("echo-cast");
    assert.deepEqual(errors, []);
    console.log("Wheel, shortcuts, pointer and paused time passed");
  } finally {
    await b.close();
  }
})();
