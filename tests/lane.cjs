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
  try {
    if (!electron)
      await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
    await require("./skip-opening.cjs")(p);
    await wait("title");
    await p.waitForTimeout(300);
    const state = (s) => p.waitForSelector('body[data-state="' + s + '"]');
    const travel = async (i) => {
      await key("m");
      await state("map");
      for (let j = 0; j < i; j++) await key("ArrowDown");
      await key("e");
      await p.waitForSelector('body[data-state=walk][data-near="' + i + '"]');
    };
    const save = () =>
      p.evaluate(() =>
        JSON.parse(localStorage.getItem("scrolls.hampi.preview.1")),
      );
    const load = async (data) => {
      await key("Escape");
      await click("title");
      await wait("title");
      await p.evaluate(
        (data) =>
          localStorage.setItem("scrolls.hampi.preview.1", JSON.stringify(data)),
        data,
      );
      await p.reload();
      await click("continue");
    };
    await click("new");
    await wait("lane");
    await p.waitForSelector(".lane-caption");
    await shot("study");
    await key("g");
    await state("emotes");
    await key("d");
    await key("e");
    await state("walk");
    await key("Tab");
    await state("journal");
    await key("Tab");
    await key("h");
    await p.getByText(/Next stop/).waitFor();
    await key("Escape");
    await state("pause");
    await key("Escape");
    await travel(8);
    await p.waitForTimeout(700);
    await shot("lane");
    const fps = await p.evaluate(
      () =>
        new Promise((resolve) => {
          let start,
            frames = 0;
          const ctx = document.querySelector("canvas").getContext("2d"),
            draw = ctx.drawImage;
          ctx.drawImage = function (...a) {
            if (a[3] === 2400 && a[4] === 1600) frames++;
            return draw.apply(this, a);
          };
          requestAnimationFrame(function tick(t) {
            if (!start) start = t;
            if (t - start >= 2000) {
              ctx.drawImage = draw;
              resolve(Math.round((10000 * frames) / (t - start)) / 10);
            } else {
              requestAnimationFrame(tick);
            }
          });
        }),
    );
    console.log("Lane renders/sec", fps);
    await key("e");
    await key("e");
    await state("walk");
    await travel(9);
    await key("e");
    await state("notes");
    await key("Escape");
    for (let i = 0; i < 6; i++) {
      await travel(i);
      await key("e");
      await state("place");
      await key("e");
      await state("room");
      await p.waitForTimeout(140);
      await shot("lobby" + i);
      await key("e");
      await key("Escape");
      await state("walk");
      if (i) {
        await key("e");
        await key("ArrowDown");
        await key("e");
        await state("walk");
      }
    }
    await travel(7);
    await key("e");
    await key("e");
    await state("walk");
    const first = await save();
    assert.equal(first.visited, 63);
    const powers = [
      "scroll",
      "rivers",
      "strength",
      "roots",
      "strings",
      "light",
    ];
    assert.ok(powers.every((k) => first[k] === false));
    await load({
      ...first,
      quiet: true,
      ...Object.fromEntries(powers.map((k) => [k, true])),
    });
    await wait("lane");
    await p.waitForSelector(
      'body[data-houses="' + Array(6).fill("restored").join(",") + '"]',
    );
    const hub = require("../content/hub.json");
    for (const [i, { door }] of hub.houses.entries()) {
      await travel(i);
      await p.keyboard.down("Shift");
      await p.keyboard.down("s");
      await p.waitForFunction(
        (y) => +document.body.dataset.laneY > y + 129,
        door.y,
      );
      await p.keyboard.up("s");
      await p.keyboard.up("Shift");
      await p.waitForSelector("body[data-moving=false]");
      const y = +(await p.locator("body").getAttribute("data-lane-y"));
      const cy = Math.min(1240, Math.max(360, door.y - 75, y - 137));
      const cx = Math.min(1760, Math.max(640, door.x));
      const b = await p.locator("canvas").boundingBox();
      await p.mouse.click(
        b.x + ((640 + door.x - cx) * b.width) / 1280,
        b.y + (Math.max(55, 360 + door.y - 278 - cy) * b.height) / 720,
      );
      await p.waitForFunction(
        (q) =>
          +document.body.dataset.laneY === q.y &&
          +document.body.dataset.laneX === q.x,
        door,
      );
      console.log("Walked to", i);
      if (i === 2) await shot("restored");
    }
    await key("Tab");
    await state("journal");
    await shot("heritage");
    await key("Tab");
    await load({ ...(await save()), stage: "konark", sun: 13, quiet: false });
    await wait("konark");
    for (let i = 0; i < 4; i++) await key("e");
    await wait("lane");
    await p.waitForSelector('body[data-near="5"]');
    await p.waitForTimeout(950);
    await shot("sunbeam");
    await travel(7);
    await shot("nalanda");
    await key("e");
    await key("e");
    await wait("konark");
    await p.waitForSelector('body[data-part="14"]');
    await p.reload();
    await click("continue");
    await wait("konark");
    await p.waitForSelector('body[data-part="14"]');
    if (!electron) {
      await p.goto(require("node:url").pathToFileURL("dist/preview.html").href);
      await require("./skip-opening.cjs")(p);
      await click("new");
      await wait("lane");
      await travel(1);
      await key("e");
      await state("place");
      assert.equal(await p.locator("[data-do=room]").count(), 0);
      assert.match(await p.locator("body").innerText(), /Future chapter/i);
      await key("e");
      await state("walk");
      await travel(0);
      await key("e");
      await key("e");
      await state("room");
      await click("door");
      await wait("arrival");
    }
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
