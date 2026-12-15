const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path");
const desktop = process.argv.includes("--desktop"),
  preview = process.argv.includes("--preview");
(async () => {
  const server = preview
    ? await (
        await import("vite")
      ).createServer({
        mode: "sunbeam",
        server: { host: "127.0.0.1", port: 5219, hmr: false },
      })
    : null;
  await server?.listen();
  const app = desktop
    ? await require("./perf-run.cjs").launch()
    : await chromium.launch({ channel: "chrome" });
  try {
    const p = desktop
      ? await app.firstWindow()
      : await app.newPage({ viewport: { width: 1280, height: 720 } });
    p.on("console", (m) => {
      if (m.type() === "warning" || m.type() === "error")
        console.log(m.text().slice(0, 120));
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (a) =>
        p
          .locator('[data-do="' + a + '"]')
          .first()
          .click(),
      key = (k) => p.keyboard.press(k);
    const shot = (n) =>
      p.screenshot({ path: "test-results/wing/" + n + ".jpg", quality: 94 });
    const wing = p.locator("#sky-wing");
    const store = "scrolls.hampi.preview.1",
      saved = () =>
        p.evaluate((k) => JSON.parse(localStorage.getItem(k)), store);
    if (server) await p.goto(server.resolvedUrls.local[0]);
    else if (!desktop) {
      await p.route("http://localhost/**", (rt) => {
        const f = path.resolve(
          "dist",
          "." + new URL(rt.request().url()).pathname,
        );
        return f.startsWith(path.resolve("dist") + path.sep) && fs.existsSync(f)
          ? rt.fulfill({ path: f })
          : rt.abort();
      });
      await p.goto("http://localhost/index.html");
    }
    await require("./skip-opening.cjs")(p);
    await p.evaluate(
      (k) =>
        localStorage.setItem(
          k,
          JSON.stringify({
            version: 1,
            stage: "lane",
            round: 3,
            slow: false,
            mute: false,
            quiet: false,
            scroll: true,
            light: true,
            roots: true,
            strings: true,
            rivers: true,
            strength: true,
          }),
        ),
      store,
    );
    async function go(q) {
      await p.evaluate(
        (q) => localStorage.setItem("scrolls.canvasQuality", q),
        q,
      );
      await p.reload();
      await click("continue");
      await p.waitForSelector("body[data-scene=lane]");
      await key("m");
      await click("warp7");
    }
    async function enter() {
      await key("e");
      await click("wing");
      await wing.waitFor();
      await p.waitForTimeout(250);
    }
    async function exit() {
      await key("Escape");
      await wing.waitFor({ state: "detached" });
      assert.equal(await p.locator("#stage canvas").count(), 1);
    }
    if (desktop)
      for (const q of ["LOW", "BALANCED", "HIGH"]) {
        await go(q);
        await enter();
        const measurements = await p.evaluate(async () => {
          const gl = document
            .querySelector("#sky-wing canvas")
            .getContext("webgl2");
          const info = gl.getExtension("WEBGL_debug_renderer_info");
          const times = [];
          let index = 0;
          await new Promise((done) => {
            const tick = (t) => {
              times.push(t);
              const i = Math.floor((t - times[0]) / 700);
              if (i !== index) {
                window.dispatchEvent(
                  new KeyboardEvent("keyup", {
                    code: index % 2 ? "KeyD" : "KeyA",
                  }),
                );
                index = i;
                window.dispatchEvent(
                  new KeyboardEvent("keydown", {
                    code: index % 2 ? "KeyD" : "KeyA",
                  }),
                );
              }
              if (t - times[0] < 12000) requestAnimationFrame(tick);
              else done();
            };
            requestAnimationFrame(tick);
          });
          window.dispatchEvent(
            new KeyboardEvent("keyup", { code: index % 2 ? "KeyD" : "KeyA" }),
          );
          const gaps = times
            .slice(1)
            .map((t, i) => t - times[i])
            .sort((a, b) => a - b);
          return {
            gpu: info
              ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
              : "masked",
            width: gl.drawingBufferWidth,
            frames: times.length,
            fps: (1000 * gaps.length) / (times.at(-1) - times[0]),
            p99: gaps[Math.floor(gaps.length * 0.99)],
            worst: gaps.at(-1),
            over50: gaps.filter((n) => n > 50).length,
          };
        });
        console.log(q, JSON.stringify(measurements));
        assert(measurements.fps >= 59);
        await exit();
      }
    if (desktop) {
      console.log("Wing performance passed");
      return;
    }
    await go("HIGH");
    await enter();
    await shot("start");
    console.log("Entered", await wing.getAttribute("data-turns"));
    await key("e");
    await key("e");
    await shot("turn");
    assert.equal(await wing.getAttribute("data-lit"), "1");
    await exit();
    await go("HIGH");
    await enter();
    assert.equal(await wing.getAttribute("data-lit"), "1");
    const walk = async (k, ms) => {
      await p.keyboard.down(k);
      await p.waitForTimeout(ms);
      await p.keyboard.up(k);
    };
    await key("p");
    const frozen = await saved();
    await walk("s", 200);
    assert.deepEqual(await saved(), frozen);
    await key("p");
    await walk("s", 470);
    await key("e");
    console.log((await saved()).wing);
    assert.equal(await wing.getAttribute("data-lit"), "2");
    await walk("d", 1450);
    await key("e");
    await key("e");
    console.log((await saved()).wing);
    await shot("third");
    assert.equal(await wing.getAttribute("data-lit"), "3");
    await walk("w", 750);
    await key("q");
    console.log((await saved()).wing);
    assert.equal(await wing.getAttribute("data-lit"), "4");
    await p.waitForTimeout(3200);
    await shot("won");
    await exit();
    assert.deepEqual((await saved()).stamps, ["5/wing"]);
    await enter();
    await key("r");
    await exit();
    assert.deepEqual((await saved()).stamps, ["5/wing"]);
    const cdp = await p.context().newCDPSession(p);
    const samples = [];
    for (let i = 0; i < 15; i++) {
      await enter();
      await p.evaluate(() => {
        (window.wingRefs ??= []).push(
          new WeakRef(document.getElementById("sky-wing")),
        );
        window.oldContext = document
          .querySelector("#sky-wing canvas")
          .getContext("webgl2");
      });
      await exit();
      assert(
        await p.evaluate(() => {
          const lost = window.oldContext.isContextLost();
          delete window.oldContext;
          return lost;
        }),
      );
      await cdp.send("HeapProfiler.collectGarbage");
      assert(
        await p.evaluate(() => window.wingRefs.every((ref) => !ref.deref())),
      );
      const heap = (await cdp.send("Runtime.getHeapUsage")).usedSize;
      samples.push(heap);
      console.log(
        "Wing cleanup",
        i + 1,
        heap,
        await cdp.send("Memory.getDOMCounters"),
      );
    }
    assert(samples.at(-1) - samples[5] < 2 * 1024 * 1024);
    await enter();
    await p.evaluate(() =>
      document
        .querySelector("#sky-wing canvas")
        .getContext("webgl2")
        .getExtension("WEBGL_lose_context")
        .loseContext(),
    );
    await wing.waitFor({ state: "detached" });
    await p.waitForSelector("body[data-scene=lane]");
    assert.deepEqual(errors, []);
    console.log("Sunbeam passed");
  } finally {
    await app.close();
    await server?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
