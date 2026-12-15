const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const desktop = process.argv.includes("--desktop");
const shots = process.argv.includes("--shots");
const folder = "test-results/vault";
fs.mkdirSync(folder, { recursive: true });
(async () => {
  const app = desktop
    ? await require("./perf-run.cjs").launch()
    : await chromium.launch({ channel: "chrome" });
  const p = desktop
    ? await app.firstWindow()
    : await app.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on("console", (m) => {
    if (m.text().includes("SecurityError")) errors.push(m.text());
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 150));
  });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  p.setDefaultTimeout(15000);
  const key = (k) => p.keyboard.press(k);
  const wait = (sel) => p.waitForSelector(sel);
  const id = "#vault-reveal";
  try {
    if (process.argv.includes("--file"))
      await p.goto(
        require("node:url").pathToFileURL(path.resolve("dist/index.html")).href,
      );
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
    const checkpoint = "scrolls.hampi.preview.1";
    const enter = async (quality, mode) => {
      await p.evaluate(
        ({ quality, mode, checkpoint }) => {
          localStorage.setItem("scrolls.canvasQuality", quality);
          localStorage.setItem(
            checkpoint,
            JSON.stringify({
              version: 1,
              round: 3,
              slow: false,
              stage: "konark",
              sun: 14,
              light: true,
              strings: true,
              roots: true,
              scroll: true,
              rivers: true,
              strength: true,
              mute: false,
              quiet: mode === "quiet",
            }),
          );
        },
        { quality, mode, checkpoint },
      );
      await p.reload();
      await p.click("[data-do=continue]");
      await wait("body[data-part='14']");
      await key("e");
      await wait("body[data-state=active]");
      for (const k of "wdsddsdwdwe") {
        await key(k);
        await p.waitForTimeout(70);
      }
      await wait("body[data-state=portal]");
      if (mode === "fallback" && !process.argv.includes("--file"))
        await p.evaluate(() => {
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (name, ...a) {
            return name === "webgl2" ? null : original.call(this, name, ...a);
          };
        });
      await key("e");
      await wait(id);
      const current = await p.getAttribute(id, "data-mode");
      console.log(quality, current);
      assert.equal(current, mode);
      assert.equal(
        await p.locator(id + " canvas").evaluate((el) => el.width),
        quality === "LOW" ? 1280 : 1600,
      );
      assert.equal(
        await p.evaluate(
          (k) => JSON.parse(localStorage.getItem(k)).sun,
          checkpoint,
        ),
        15,
      );
    };
    const check = async () => {
      await p.waitForSelector(id, { state: "detached", timeout: 38000 });
      await wait("body[data-part='15'][data-state=story]");
      assert.equal(await p.locator("#stage canvas").count(), 1);
      assert.match(await p.innerText("body"), /floor slides open/);
      await key("e");
      await p
        .getByText(/They saved it/)
        .first()
        .waitFor();
    };
    if (process.argv.includes("--file")) {
      await enter("LOW", "fallback");
      await key("Escape");
      await check();
    } else if (desktop || shots) {
      for (const q of desktop ? ["LOW", "BALANCED", "HIGH"] : ["HIGH"]) {
        await enter(q, "flight");
        console.log(
          await p.evaluate(() => {
            const gl = document
              .querySelector("#vault-reveal canvas")
              .getContext("webgl2");
            const info = gl.getExtension("WEBGL_debug_renderer_info");
            return info
              ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
              : "masked";
          }),
        );
        const start = Date.now();
        const timing = p.evaluate(
          () =>
            new Promise((resolve) => {
              const el = document.querySelector("#vault-reveal");
              const times = [];
              function tick(t) {
                if (el.isConnected) {
                  times.push(t);
                  requestAnimationFrame(tick);
                } else resolve(times);
              }
              requestAnimationFrame(tick);
            }),
        );
        if (shots)
          for (const s of [2, 6, 9, 13, 17, 23, 29]) {
            await p.waitForTimeout(Math.max(1, start + s * 1000 - Date.now()));
            await p.screenshot({
              path: folder + "/" + s + ".jpg",
              quality: 93,
            });
          }
        await check();
        const ts = await timing;
        const gaps = ts
          .slice(1)
          .map((t, i) => t - ts[i])
          .sort((a, b) => a - b);
        const span = ts.at(-1) - ts[0];
        console.log(
          q,
          JSON.stringify({
            span,
            frames: ts.length,
            fps: (1000 * gaps.length) / span,
            p99: gaps[Math.floor(gaps.length * 0.99)],
            worst: gaps.at(-1),
            over50: gaps.filter((t) => t > 50).length,
          }),
        );
        assert(span > 28000 && span < 33000);
      }
    } else {
      for (const [mode, skip] of [
        ["quiet", "Enter"],
        ["fallback", "click"],
        ["flight", "Escape"],
        ["flight", "Space"],
      ]) {
        await enter("LOW", mode);
        if (skip === "Escape") {
          await p.evaluate(() => window.dispatchEvent(new Event("blur")));
          await wait(id + "[data-paused]");
          await p.evaluate(() => window.dispatchEvent(new Event("focus")));
          await wait(id + ":not([data-paused])");
          await p.evaluate(() =>
            document
              .querySelector("#vault-reveal canvas")
              .getContext("webgl2")
              .getExtension("WEBGL_lose_context")
              .loseContext(),
          );
          await wait(id + "[data-mode=fallback]");
        }
        if (skip === "click") await p.click(id + " button");
        else await key(skip);
        await check();
      }
      await p.reload();
      await p.click("[data-do=continue]");
      await wait("body[data-part='15']");
      assert.equal(await p.locator(id).count(), 0);
    }
    assert.deepEqual(errors, []);
    console.log("Vault handoff passed");
  } catch (e) {
    console.log((await p.innerText("body")).slice(0, 480));
    throw e;
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
