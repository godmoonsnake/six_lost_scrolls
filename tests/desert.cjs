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
    if (!electron)
      await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
    await require("./skip-opening.cjs")(p);
    await wait("title");
    await p.waitForTimeout(300);
    const r = require("../src/desertRules.ts");
    const state = async (s) =>
      p.waitForSelector('body[data-state="' + s + '"]');
    const part = async (n) => {
      await p.waitForSelector('body[data-part="' + n + '"]');
      console.log("part", n);
    };
    const e = () => key("e");
    const go = async (k, prop, value, sign = 1) => {
      await p.keyboard.down(k);
      await p.waitForFunction(
        ([field, n, s]) => s * Number(document.body.dataset[field]) >= n * s,
        [prop, value, sign],
      );
      await p.keyboard.up(k);
    };
    const right = (x) => go("d", "distance", x);
    const down = (y) => go("s", "height", y);
    const up = (y) => go("w", "height", y, -1);
    const point = async (x, y) => {
      const b = await p.locator("canvas").boundingBox();
      await p.mouse.click(
        b.x + (x * b.width) / 1280,
        b.y + (y * b.height) / 720,
      );
    };

    await p.evaluate(() =>
      localStorage.setItem(
        "scrolls.hampi.preview.1",
        JSON.stringify({
          version: 1,
          stage: "journal",
          scroll: true,
          round: 5,
          slow: false,
          mute: true,
          quiet: false,
        }),
      ),
    );
    await p.reload();
    await click("continue");
    await require("./lane-transition.cjs")(p,1);
    await part(0);
    await e();
    await e();
    await part(1);
    await shot("desert");
    for (const [x, y] of r.ledges) {
      await key("w");
      await right(x - 5);
      await p.waitForFunction(
        (n) =>
          +document.body.dataset.height === n &&
          document.body.dataset.ground === "true",
        y,
      );
    }
    await right(1010);
    await key("q");
    await p.keyboard.down("d");
    await state("portal");
    await p.keyboard.up("d");
    await state("portal");
    await e();
    await e();
    for (let j = 0; j < 3; j++) {
      await part(j + 2);
      if (j === 1) {
        await p.reload();
        await click("continue");
        await part(3);
      }
      await key("f");
      await state("active");
      await key("h");
      const { width: w, route } = r.waterways[j],
        board = r.channels(j);
      for (const i of route) {
        while (board[i].mask !== board[i].goal) {
          await point(
            640 - 56 * w + 56 + 112 * (i % w),
            363 - (56 * board.length) / w + 56 + 112 * Math.floor(i / w),
          );
          r.twist(board, j, i);
        }
      }
      await key("f");
      await state("portal");
      await shot("water" + j);
      await e();
    }
    await part(5);
    await e();
    await key("1");
    await key("h");
    await shot("seals");
    for (let i = 0; i < 16; i++)
      if (!r.locks.includes(i)) {
        await point(472 + 112 * (i % 4), 195 + 112 * Math.floor(i / 4));
        await key(String(r.solution[i]));
      }
    await state("portal");
    await e();
    await e();
    for (let j = 0; j < 3; j++) {
      await part(j + 6);
      let pos = r.starts[j];
      await shot("district" + j);
      const map = r.maps[j].slice();
      const shortcut = electron && j === 0;
      if (shortcut) map[8] = map[8].slice(0, 19) + "." + map[8].slice(20);
      for (const next of r.pathToExit(j, pos, r.pickups[j], false, map)) {
        if (shortcut && next === 203) await key("f");
        const k = { 1: "d", "-1": "a", 23: "s", "-23": "w" }[next - pos];
        await p.keyboard.down(k);
        await p.waitForFunction(
          (i) => +document.body.dataset.player === i,
          next,
        );
        await p.keyboard.up(k);
        if (r.pickups[j].includes(next) && !(shortcut && next === 242)) {
          await key("q");
          assert.match(await p.locator("[data-do=pour]").innerText(), /× 0/);
        }
        if (j === 0 && next === r.switches[0]) await shot("storm-mid");
        pos = next;
      }
      await state("portal");
      await e();
    }
    await part(9);
    await e();
    await e();
    await part(10);
    await shot("swim");
    if (!electron) {
      await key("Escape");
      await state("pause");
      await key("Escape");
      await hold("d", 200);
      await state("retry");
      await e();
      await state("active");
    }
    await right(226);
    await down(500);
    await right(453);
    await up(220);
    await right(817);
    await down(520);
    await p.keyboard.down("d");
    await state("portal");
    await p.keyboard.up("d");
    await state("portal");
    await e();
    await part(12);
    await e();
    await shot("tower");
    for (let i = 1; i < r.tower.length; i++) {
      const x = r.tower[i];
      const forward = x > r.tower[i - 1];
      await key("w");
      await go(forward ? "d" : "a", "distance", x, forward ? 1 : -1);
      await p.waitForFunction(
        (n) =>
          +document.body.dataset.height === n &&
          document.body.dataset.ground === "true",
        r.levelY(i),
      );
      if (r.bells.includes(i)) {
        await key("q");
        await shot("bell" + i);
      }
      console.log("ledge", i);
    }
    await state("portal");
    await e();
    await wait("lane");
    await shot("rivers");
    await p.reload();
    await click("continue");
    await wait("lane");
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log(await p.locator("body").innerText());
    await shot("error");
    throw e;
  } finally {
    await app.close();
  }
}
run();

