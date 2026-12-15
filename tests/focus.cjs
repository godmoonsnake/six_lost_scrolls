// Exercise real native window states without dispatching synthetic blur events.
const assert = require("node:assert/strict");
const profile = require("./perf-run.cjs"),
  fs = require("node:fs"),
  path = require("node:path");
(async () => {
  const app = await profile.launch();
  const rows = [];
  try {
    const p = await app.firstWindow();
    // Keep this automated window away from the middle of the desktop.
    await app.evaluate(({ BrowserWindow }) => {
      const w = BrowserWindow.getAllWindows()[0];
      w.setBounds({ x: 8, y: 8, width: 800, height: 500 });
      // Prevent a stray minimize during setup from invalidating the
      // subsequent blur test. Enable it again for the actual minimize.
      w.setMinimizable(false);
    });
    await require("./skip-opening.cjs")(p);
    await p.evaluate(() =>
      localStorage.setItem(
        "scrolls.hampi.preview.1",
        JSON.stringify({
          version: 1,
          stage: "escape",
          round: 3,
          slow: false,
          quiet: false,
          mute: false,
          scroll: false,
        }),
      ),
    );
    await p.reload();
    await p.click("[data-do=continue]");
    await p.waitForSelector("[data-do=run]");
    // Keep accidental manual input out of the automated window. Native
    // focus, visibility and minimize events still go to the real game.
    const isolate = () => p.evaluate(() => {
      const badge = document.createElement("div");
      badge.textContent = "Automated pause check • please leave this window alone";
      badge.style.cssText = "position:fixed;top:0;left:0;z-index:9999;background:#18242a;color:white;padding:6px;pointer-events:none";
      document.body.appendChild(badge);
      for (const type of ["click", "keydown", "pointerdown"])
        window.addEventListener(type, (e) => {
          if (e.isTrusted) e.stopImmediatePropagation();
        }, true);
    });
    await isolate();
    const press = (name) => p.locator("[data-do=" + name + "]").evaluate(el => el.click());
    const sample = async (mode, seconds) => {
      await p.evaluate(() => {
        window.sample = { last: performance.now(), count: 0, worst: 0 };
        function tick() {
          const o = window.sample;
          if (!o) return;
          const t = performance.now();
          o.count++;
          o.worst = Math.max(o.worst, t - o.last);
          o.last = t;
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
      await new Promise((r) => setTimeout(r, seconds * 1000));
      const result = await p.evaluate(() => {
        const o = window.sample;
        delete window.sample;
        return {
          ...o,
          focus: document.hasFocus(),
          hidden: document.hidden,
          state: document.body.dataset.state,
          x: document.body.dataset.distance,
        };
      });
      rows.push({ mode, seconds, ...result });
      console.log(mode, result.count, result.worst, result.focus, result.state);
      return result;
    };
    for (const throttle of [true, false]) {
      await app.evaluate(({ BrowserWindow }, t) => {
        const w = BrowserWindow.getAllWindows()[0];
        global.mainTest = w;
        w.setAlwaysOnTop(false);
        w.webContents.setBackgroundThrottling(t);
        w.show();
        w.focus();
      }, throttle);
      const phase = throttle ? "control" : "updated";
      await sample(phase + "-visible", 3);
      await app.evaluate(({ BrowserWindow }) => {
        const w = global.mainTest;
        const other = (global.coverTest = new BrowserWindow({
          ...w.getBounds(),
          frame: false,
          show: false,
          focusable: false,
          backgroundColor: "#101a2d",
          skipTaskbar: true,
        }));
        other.setAlwaysOnTop(true);
        other.showInactive();
      });
      await sample(phase + "-covered", 6);
      await app.evaluate(() => {
        global.coverTest.destroy();
        if (global.mainTest.isMinimized()) global.mainTest.restore();
        global.mainTest.show();
        global.mainTest.focus();
      });
      await p.waitForFunction(() => !document.hidden);
      if (await p.locator("[data-do=resume]").count())
        await press("resume");
      await press("run");
      await p.waitForFunction(() => +document.body.dataset.distance > 180);
      await app.evaluate(({ BrowserWindow }) => {
        const w = global.mainTest;
        const other = (global.coverTest = new BrowserWindow({
          width: 200,
          height: 140,
          show: false,
          backgroundColor: "#101a2d",
          skipTaskbar: true,
        }));
        other.show();
        other.focus();
      });
      await p.waitForSelector("[data-do=resume]", {
        state: "attached",
        timeout: 5000,
      });
      const paused = await sample(phase + "-blur", 3);
      assert.equal(paused.state, "pause");
      await app.evaluate(() => {
        global.mainTest.setMinimizable(true);
        global.mainTest.minimize();
      });
      assert.ok(await app.evaluate(() => global.mainTest.isMinimized()));
      const mini = await sample(phase + "-minimized", 5);
      assert.equal(mini.x, paused.x);
      await app.evaluate(() => {
        global.coverTest.destroy();
        global.mainTest.restore();
        global.mainTest.setMinimizable(false);
        global.mainTest.show();
        global.mainTest.focus();
      });
      assert.equal(await p.getAttribute("body", "data-state"), "pause");
      await press("resume");
      await p.waitForFunction(
        (x) => +document.body.dataset.distance > +x,
        mini.x,
      );
      // Load the same checkpoint fresh for the second configuration.
      // This also discards any pending native events from the restored page.
      if (throttle) {
        await p.reload();
        await p.click("[data-do=continue]");
        await p.waitForSelector("[data-do=run]");
        await isolate();
      }
    }
  } finally {
    fs.writeFileSync(
      path.join(profile.dir, "focus.json"),
      JSON.stringify(rows, null, 2),
    );
    await profile.finish(app);
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
