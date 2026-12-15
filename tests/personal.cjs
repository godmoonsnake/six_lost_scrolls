const { _electron } = require("playwright"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
async function run() {
  const app = await _electron.launch({
    executablePath: path.resolve(
      "out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe",
    ),
    args: [
      "--user-data-dir=" + path.resolve("test-results", "verify-" + Date.now()),
    ],
    env: { ...process.env, SCROLLS_PROOF_OFFLINE: "1" },
  });
  const p = await app.firstWindow(),
    errors = [],
    rows = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^http/.test(r.url())) errors.push(r.url());
  });
  const full = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].isFullScreen(),
    );
  p.setDefaultTimeout(14000);
  const key = (k) => p.keyboard.press(k),
    click = (a) =>
      p
        .locator("[data-do=" + a + "]")
        .first()
        .click();
  const box = p.locator("#coaching"),
    wait = () => p.waitForSelector("#coaching[data-source]:not([data-busy]) p");
  const slot = "scrolls.hampi.preview.1";
  let closed = false;
  try {
    await require("./skip-opening.cjs")(p);
    assert.equal(await full(), true);
    for (const expected of [false, true]) {
      await app.evaluate(({ BrowserWindow }) => {
        const w = BrowserWindow.getAllWindows()[0];
        w.focus();
        for (const type of ["keyDown", "keyUp"])
          w.webContents.sendInputEvent({ type, keyCode: "F11" });
      });
      await p.waitForTimeout(700);
      assert.equal(await full(), expected);
    }
    console.log("Fullscreen and F11 passed");
    await click("quit");
    await key("Escape");
    await p.waitForSelector("[data-do=new]");
    await p.screenshot({ path: "test-results/quit-title.png" });
    async function enter(stage, extra = {}) {
      if (await p.locator("[data-do=title]").count()) await click("title");
      await p.waitForSelector("body[data-scene=title]");
      await p.evaluate(
        ([k, v]) => localStorage.setItem(k, JSON.stringify(v)),
        [
          slot,
          {
            version: 1,
            stage,
            round: 3,
            mute: true,
            quiet: false,
            slow: false,
            scroll: false,
            ...extra,
          },
        ],
      );
      await p.reload();
      await click("demo");
      await click("demoDebug");
      await click("back");
      await click("continue");
      await p.waitForSelector("body[data-scene=" + stage + "]");
    }
    async function compare(id) {
      if (!(await p.locator("[data-do=coach]").count())) await click("pause");
      const before = await p.evaluate((k) => localStorage.getItem(k), slot);
      await click("coach");
      await wait();
      const row = await box.evaluate((b) => ({
        ...b.dataset,
        text: b.querySelector("p").textContent,
      }));
      console.log(JSON.stringify(row));
      assert.match(row.source, /OpenVINO/);
      assert.equal(row.observation, id);
      assert.ok(
        await box.locator("details:last-of-type").evaluate((el) => el.open),
      );
      await p.screenshot({
        path: "test-results/personal-" + id + rows.length + ".png",
      });
      await box.getByText("Run fixed", { exact: true }).click();
      await wait();
      row.fixed = await box.locator("p").innerText();
      assert.notEqual(row.fixed, row.text);
      assert.equal(
        await p.evaluate((k) => localStorage.getItem(k), slot),
        before,
      );
      rows.push(row);
      fs.writeFileSync(
        "test-results/personal.json",
        JSON.stringify(rows, null, 2),
      );
      return row;
    }
    await enter("pillars");
    await click("listen");
    await p.waitForSelector("[data-do=note0]");
    for (const seq of ["312", "312", "142"]) {
      for (const n of seq) await key(n);
      const row = await compare(seq === "142" ? "glyph" : "order");
      if (rows.length === 2) {
        assert.match(row.text, /twice/);
        assert.notEqual(rows[0].variant, row.variant);
      }
      await click("resume");
    }
    await click("pause");
    await click("quit");
    await click("cancelQuit");
    await enter("dholavira", { desert: 2 });
    await key("e");
    await key("f");
    await compare("flow");
    await enter("kerala", { kerala: 1 });
    await key("e");
    await key("j");
    await p.waitForTimeout(820);
    await compare("whiff");
    await enter("meghalaya", { mountain: 1 });
    await key("e");
    await key("w");
    await key("w");
    await key("w");
    await compare("anchor");
    await enter("abhaneri", { well: 1 });
    await key("e");
    await key("e");
    await compare("strings");
    await enter("konark", { sun: 1 });
    await key("e");
    await key("e");
    await compare("mirror");
    await enter("konark", { sun: 14 });
    await key("e");
    await key("e");
    await compare("seal");
    await enter("konark",{sun:19,light:true});
    await key("e");
    await p.waitForTimeout(300);
    await key("e");
    await compare("reach");
    assert.deepEqual(errors, []);
    await click("quit");
    const exit = app.waitForEvent("close", { timeout: 8000 });
    await click("quitNow");
    await exit;
    closed = true;
    console.log("Quit and mistake comparison passed");
  } catch (e) {
    console.error(
      errors,
      await p
        .locator("body")
        .innerText()
        .catch(() => ""),
    );
    throw e;
  } finally {
    if (!closed) await app.close().catch(() => {});
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
