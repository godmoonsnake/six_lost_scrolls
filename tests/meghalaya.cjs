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
  p.setDefaultTimeout(11500);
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
          stage: "kerala",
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
    await click("continue");
    await require("./lane-transition.cjs")(p,3);
    await part(0);
    await shot("welcome");
    const play = async (seq) => {
      for (let k of seq) {
        await key(k);
        await delay(205);
      }
    };
    const begin = async (n) => {
      await part(n);
      await e();
      await state("active");
    };
    const exit = async () => {
      await state("portal");
      await delay(390);
      await e();
    };
    await play("eeeee");
    await begin(1);
    if (!electron) {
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
    await delay(750);
    await shot("ravine");
    await play("wdsswd");
    await exit();
    await begin(2);
    await play("wssd");
    await shot("braid");
    await play("wwsswd");
    await exit();
    await begin(3);
    await delay(430);
    await shot("gorge");
    const run = async (actions) => {
      await p.keyboard.down("d");
      for (let [x, k] of actions) {
        await at(x);
        await key(k);
        if (x === 4270) await shot("burning");
      }
      await state("portal");
      await p.keyboard.up("d");
      await exit();
    };
    await run([
      [382, "w"],
      [756, "s"],
      [1020, "f"],
      [1319, "w"],
      [1640, "s"],
      [1835, "w"],
    ]);
    await begin(4);
    let i = 0;
    for (let k of [
      "a",
      "d",
      "d",
      "w",
      "Space",
      "a",
      "a",
      "a",
      "a",
      "Space",
      "d",
      "d",
      "d",
      "w",
      "Space",
      "a",
      "a",
      "a",
      "d",
      "Space",
      "d",
      "d",
      "a",
      "d",
      "Space",
      "a",
      "a",
      "d",
      "d",
      "d",
    ]) {
      await key(k);
      await p.waitForFunction(
        (n) => Number(document.body.dataset.hold) === n,
        ++i,
      );
      await delay(175);
      if ([7, 12, 17, 22, 27].includes(i)) await key("s");
      if (i === 26) await shot("summit");
      if (i === 5 || i === 15) await key("f");
      if (i === 6) await shot("cliff");
    }
    await exit();
    await part(5);
    await delay(500);
    await shot("fire");
    await play("eee");
    await begin(6);
    await run([
      [473, "w"],
      [870, "s"],
      [1030, "q"],
      [1660, "s"],
      [1950, "w"],
      [2780, "f"],
      [3380, "s"],
      [3690, "w"],
      [4030, "s"],
      [4270, "q"],
      [4930, "s"],
      [5230, "w"],
      [5650, "f"],
      [6210, "s"],
      [6492, "w"],
      [6760, "q"],
      [7260, "s"],
    ]);
    await part(7);
    await delay(600);
    if (!electron) {
      await p.waitForTimeout(600);
      fs.writeFileSync(
        "out/Meghalaya-Hard.webm",
        Buffer.from(await p.evaluate(() => window.finishRecording()), "base64"),
      );
    }
    await play("eeeeee");
    await begin(8);
    await delay(180);
    await walkTo(353);
    await key("q");
    await hold("w", 1500);
    await walkTo(540);
    await key("q");
    await walkTo(1090);
    await exit();
    await wait("lane");
    await shot("page4");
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


