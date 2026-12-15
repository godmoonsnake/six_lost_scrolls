const { chromium, _electron } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const release = process.argv.includes("--offline-release");
const profile = release ? require("./release-offline.cjs") : process.argv.includes("--profile")
  ? require("./perf-run.cjs")
  : null;
const electron = !!profile || process.argv.includes("--desktop");
const folder = "test-results/" + (electron ? "desktop" : "browser");
fs.mkdirSync(folder, { recursive: true });
async function run() {
  const app = profile
    ? await profile.launch()
    : electron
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
  let passed = false;
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(16000);
  const click = (a) => p.locator('[data-do="' + a + '"]').click();
  const wait = async (scene) => {
    await p.waitForSelector('body[data-scene="' + scene + '"]');
    console.log(scene);
  };
  const key = (k) => p.keyboard.press(k);
  const shot = (name) =>
    profile
      ? Promise.resolve()
      : p.screenshot({ path: folder + "/" + name + ".jpg" });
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
    if (!electron)
      await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
    if (release) await profile.enter(p);
    else await require("./skip-opening.cjs")(p);
    await wait("title");
    await p.waitForTimeout(300);
    await shot("start");
    await click("new");
    await wait("lane");
    await key("m");
    await key("e");
    await key("e");
    await key("ArrowDown");
    await key("e");
    await wait("arrival");
    await click("next");
    await wait("bazaar");
    await walkTo(470);
    await key("w");
    await walkTo(570);
    await p.waitForTimeout(1300);
    await key("e");
    await p.getByText("Talk · E").waitFor();
    await p.keyboard.down("d");
    for (let i = 0; i < 32; i++) {
      await key("e");
      if (await p.locator("body[data-scene=lesson]").count()) break;
      await p.waitForTimeout(100);
    }
    await p.keyboard.up("d");
    await wait("lesson");
    await click("next");
    await click("next");
    await portal("hall-gate");
    await wait("patrol");
    await key("e");
    await key("f");
    await walkTo(310);
    await key("e");
    await walkTo(766);
    await p.keyboard.down("s");
    await shot("stealth");
    await p.waitForFunction(() => document.body.dataset.lure === "ready");
    await p.keyboard.up("s");
    await key("f");
    await walkTo(940);
    await key("e");
    await p.keyboard.down("a");
    await p.waitForFunction(() => +document.body.dataset.distance <= 660);
    await p.keyboard.up("a");
    await key("e");
    await portal("watch");
    await wait("pillars");
    await click("listen");
    await p.waitForSelector("[data-do=note0]");
    await shot("song");
    for (const [seq, expected] of [
      ["123", "trade places"],
      ["142", "carving"],
    ]) {
      for (const n of seq) await key(n);
      await key("h");
      await p.getByText(expected, { exact: false }).waitFor();
    }
    for (const seq of ["132", "1324", "13241"]) {
      await p.waitForSelector("[data-do=note0]");
      for (const n of seq) await key(n);
    }
    await p.waitForSelector("body[data-state=guardian]");
    for (const n of ["3", "1", "4", "2"]) {
      await p.waitForSelector("body[data-beat=wait]");
      await p.waitForSelector("body[data-beat=gold]");
      await key(n);
    }
    await portal("song-gate");
    await wait("escape");
    await p.reload();
    await click("continue");
    await wait("escape");
    await click("run");
    await click("retry");
    await click("run");
    for (const [edge, k] of [
      [832, "w"],
      [1472, "s"],
      [1970, "f"],
      [2360, "s"],
      [2680, "e"],
      [3180, "s"],
    ]) {
      await at(edge - 58);
      await key(k);
    }
    await at(3540);
    await click("retry");
    await key("w");
    for (const [edge, k] of [
      [3744, "s"],
      [4176, "w"],
      [4712, "s"],
      [5184, "w"],
      [5670, "w"],
      [6250, "s"],
    ]) {
      await at(edge - 58);
      await key(k);
    }
    await portal("chase-gate");
    await wait("warden");
    assert.equal(
      await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("scrolls.hampi.preview.1")).relics,
      ),
      1,
    );
    await key("e");
    await shot("boss");
    for (const verse of [
      [206, 786],
      [1074, 494, 206],
      [494, 1074, 206, 786],
    ]) {
      await p.waitForFunction(() => document.body.dataset.threat === "clear");
      for (const [index, pos] of verse.entries()) {
        const d = await p.evaluate(() => +document.body.dataset.distance);
        const dir = d < pos ? "d" : "a";
        await p.keyboard.down(dir);
        await p.waitForFunction(
          ([pos, dir]) =>
            dir === "d"
              ? +document.body.dataset.distance >= pos - 22
              : +document.body.dataset.distance <= pos + 22,
          [pos, dir],
        );
        await p.keyboard.up(dir);
        if (index % 2 === 0) {
          await p.waitForFunction(() =>
            ["jump", "duck"].includes(document.body.dataset.threat),
          );
          await key(
            await p.evaluate(() =>
              document.body.dataset.threat === "jump" ? "w" : "s",
            ),
          );
          await p.waitForFunction(
            () =>
              document.body.dataset.threat === "clear" &&
              +document.body.dataset.height === 576,
          );
        }
        await key("e");
      }
      await p.waitForTimeout(250);
    }
    await portal("boss-gate");
    await wait("wheels");
    for (const k of ["w", "w", "d", "s", "s"]) await key(k);
    await p.getByText("Linked •", { exact: false }).waitFor();
    await shot("wheel");
    for (const k of ["a", "w", "w", "w", "d", "w", "w"]) await key(k);
    await portal("scroll-gate");
    await wait("victory");
    await click("next");
    await wait("echo");
    await walkTo(467);
    await key("q");
    await key("f");
    await walkTo(770);
    await key("w");
    await p.waitForFunction(() => +document.body.dataset.height < 495);
    await key("q");
    await walkTo(920);
    await key("q");
    await portal("exit-gate");
    await wait("lane");
    await p.waitForSelector(
      'body[data-houses^="restored,painted"][data-near="0"]',
    );
    await shot("end");
    await p.reload();
    await click("continue");
    await wait("lane");
    await p.waitForSelector(
      'body[data-houses^="restored,painted"][data-near="0"]',
    );
    assert.deepEqual(errors, []);
    passed = true;
  } catch (e) {
    console.log(await p.locator("body").innerText());
    await shot("error");
    throw e;
  } finally {
    if (profile) await profile.finish(app,passed);
    else await app.close();
  }
}
run();
