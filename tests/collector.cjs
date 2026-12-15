const { chromium, _electron } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const electron = process.argv.includes("--desktop");
const folder = "test-results/" + (electron ? "desktop" : "browser");
fs.mkdirSync(folder, { recursive: true });
async function run() {
  const app = electron
    ? await _electron.launch({
        executablePath: path.resolve(
          "out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe",
        ),
        args: [
          "--user-data-dir=" + path.resolve(folder, "profile-" + Date.now()),
          "--disable-gpu",
        ],
      })
    : await chromium.launch({ channel: "chrome" });
  const p = electron
    ? await app.firstWindow()
    : await app.newPage({ viewport: { width: 1280, height: 720 } });
  p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.url(), r.status());
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(26000);
  const click = (a) => p.locator('[data-do="' + a + '"]').click();
  const wait = async (scene) => {
    await p.waitForSelector('body[data-scene="' + scene + '"]');
    console.log(scene);
  };
  const key = (k) => p.keyboard.press(k);
  const shot = (name) => p.screenshot({ path: folder + "/" + name + ".jpg" });
  const hold = async (k, ms) => {
    await p.keyboard.down(k);
    await p.waitForTimeout(ms);
    await p.keyboard.up(k);
  };
  const at = (x) =>
    p.waitForFunction((n) => Number(document.body.dataset.distance) >= n, x);
  async function portal(name) {
    await p.waitForSelector("[data-do=enter]");
    if (name) await shot(name);
    await key("e");
  }
  async function walkTo(x) {
    await p.keyboard.down("d");
    await at(x);
    await p.keyboard.up("d");
  }
  try {
    if (!electron) {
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

    await wait("title");
    await p.waitForTimeout(300);

    const state = async (s) =>
      p.waitForSelector('body[data-state="' + s + '"]');
    const part = async (n) => {
      await p.waitForSelector('body[data-part="' + n + '"]');
      console.log("part", n);
    };
    const e = () => key("e");

    const delay = (n) => p.waitForTimeout(n);
    await p.evaluate(() =>
      localStorage.setItem(
        "scrolls.hampi.preview.1",
        JSON.stringify({
          version: 1,
          stage: "abhaneri",
          well: 14,
          strings: true,
          clues: 3,
          mountain: 9,
          roots: true,
          kerala: 10,
          round: 3,
          scroll: true,
          rivers: true,
          mute: false,
          quiet: false,
          slow: false,
          strength: true,
        }),
      ),
    );
    await p.reload();
    await click("collector");
    await part(15);
    const exit = async () => {
      await state("portal");
      await delay(340);
      await e();
    };
    const begin = async (n) => {
      await part(n);
      await e();
      await state("active");
    };
    const story = async (n, name) => {
      await state("story");
      await delay(460);
      await shot(name);
      for (let j = 0; j < n; j++) {
        await e();
        await delay(105);
      }
    };

    if (process.argv.includes("--film")) {
      await p.evaluate(() => {
        const s = document.querySelector("canvas").captureStream(30),
          r = new MediaRecorder(s, {
            mimeType: "video/webm;codecs=vp9",
            videoBitsPerSecond: 5000000,
          }),
          data = [];
        r.ondataavailable = (e) => data.push(e.data);
        window.finishRecording = () =>
          new Promise((resolve) => {
            r.onstop = () => {
              const f = new FileReader();
              f.onload = () => resolve(f.result.split(",")[1]);
              f.readAsDataURL(new Blob(data));
            };
            r.stop();
          });
        r.start(500);
      });
    }
    await story(7, "library");
    await require("./collector-route.cjs")(p, shot);
    await story(5, "knot");
    await story(3, "dadu6");
    await story(4, "end6");
    await part(18);
    await delay(400);
    await shot("journal6");
    await delay(350);

    if (process.argv.includes("--film"))
      fs.writeFileSync(
        "out/Collector.webm",
        Buffer.from(await p.evaluate(() => window.finishRecording()), "base64"),
      );
    await p.reload();
    await click("continue");
    await wait("lane");
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log(await p.evaluate(() => ({ ...document.body.dataset })));
    console.log(await p.locator("body").innerText());
    await shot("error");
    throw e;
  } finally {
    await app.close();
  }
}
run();


