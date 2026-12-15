const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs");
const regional = process.argv.includes("--outfits");
const folder = regional ? "test-results/outfits" : "test-results/scarves";
fs.mkdirSync(folder, { recursive: true });
(async () => {
  const vite = await import("vite");
  const server = await vite.createServer({
    mode: regional ? "outfits" : "scarves",
    server: { host: "127.0.0.1", port: 0, hmr: false },
  });
  await server.listen();
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.drawImage;
      window.drawn = new Set();
      CanvasRenderingContext2D.prototype.drawImage = function (img, ...args) {
        if (this.canvas.parentElement?.id === "stage") {
          if (img.dataset?.scarf) drawn.add(img.dataset.scarf);
          if (img.src?.includes("action.png")) drawn.add("originalAction");
        }
        return original.call(this, img, ...args);
      };
    });
    const key = (k) => p.keyboard.press(k),
      click = (id) =>
        p
          .locator("[data-do=" + id + "]")
          .first()
          .click();
    const state = (s) => p.waitForSelector('body[data-state="' + s + '"]');
    const shot = async (n) => {
      await p.waitForTimeout(230);
      await p.screenshot({ path: folder + "/" + n + ".png" });
    };
    const storage = "scrolls.hampi.preview.1";
    const read = () =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), storage);
    const load = async (data) => {
      if (data && (await p.getAttribute("body", "data-scene")) === "lane") {
        await p.reload();
        await p.waitForSelector("body[data-scene=title]");
      }
      if (data)
        await p.evaluate(
          ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
          [storage, data],
        );
      await p.reload();
      await click("continue");
      await p.waitForSelector(
        "body:not([data-scene=title]):not([data-scene=transition])",
      );
    };
    const mirror = async () => {
      await state("walk");
      await key("e");
      await click("mirror");
      await state("mirror");
    };
    await p.goto(server.resolvedUrls.local[0]);
    await require("./skip-opening.cjs")(p);
    await click("new");
    await mirror();
    if (regional) {
      const ids = [
        "karnataka",
        "gujarat",
        "kerala",
        "meghalaya",
        "rajasthan",
        "odisha",
      ];
      const initialSave = await read();
      await click("next");
      await click("wear-gujarat");
      assert.deepEqual((await read()).wardrobe, { equipped: "red", gifts: [] });
      await shot("locked");
      const completed = {
        ...initialSave,
        scroll: true,
        rivers: true,
        strength: true,
        roots: true,
        strings: true,
        light: true,
        wardrobe: { equipped: "karnataka", gifts: ["karnataka"] },
      };
      await load(completed);
      await state("walk");
      assert.deepEqual((await read()).wardrobe.gifts, [...ids, "nalanda"]);
      const warp = async (i) => {
        await key("m");
        await click("warp" + i);
        await state("walk");
      };
      for (let i = 0; i < 6; i++) {
        await warp(i);
        if (i % 2) {
          await key("g");
          await click("swapWheel");
          await click("trick" + i);
        } else {
          await key("e");
          await click("room");
          await click("exhibit");
          await shot("bond" + i);
          await key("Escape");
        }
        await state("walk");
        assert((await read()).wardrobe.gifts.includes(ids[i] + "-lane"));
      }
      await warp(6);
      await mirror();
      for (let page = 0; page < 5; page++) {
        const buttons = p.locator('button[data-do^="wear-"]');
        const keys = await buttons.evaluateAll((b) =>
          b.map((n) => n.dataset.do),
        );
        assert(keys.length >= 2);
        for (const k of keys) {
          await click(k);
          assert.equal((await read()).wardrobe.equipped, k.slice(5));
        }
        await shot("page" + page);
        assert(
          await p.evaluate(() =>
            [...document.querySelectorAll(".bottom button")].every(
              (b) =>
                b.getBoundingClientRect().left >= 0 &&
                b.getBoundingClientRect().right <= innerWidth,
            ),
          ),
        );
        if (page < 4) await click("next");
      }
      await key("d");
      await key("e");
      assert.equal((await read()).wardrobe.equipped, "red");
      await key("a");
      await key("e");
      const wearing = await read();
      assert.equal(wearing.wardrobe.equipped, "odisha-lane");
      await load();
      await state("walk");
      await shot("lane");
      assert(await p.evaluate(() => drawn.has("odisha-lane")));
      await key("Tab");
      await click("textiles");
      let notes = "";
      for (let i = 0; i < 4; i++) {
        await click("leaf" + i);
        await shot("notes" + i);
        notes += await p.innerText("body");
      }
      for (const word of [
        "Ilkal",
        "Bandhani",
        "kasavu",
        "Ryndia",
        "Leheriya",
        "Sambalpuri",
        "six bands",
      ])
        assert(notes.includes(word), word);
      await load({ ...wearing, stage: "konark", sun: 8 });
      await state("story");
      await shot("film");
      assert(
        await p.evaluate(
          () =>
            drawn.has("originalAction") &&
            !drawn.has("odisha-lane") &&
            !drawn.has("odisha"),
        ),
      );
      for (const id of ids) {
        await load({
          ...wearing,
          stage: "pillars",
          wardrobe: { ...wearing.wardrobe, equipped: id + "-lane" },
        });
        await p.waitForSelector("body[data-scene=pillars]");
        await shot("chapter-" + id);
        assert(
          await p.evaluate(
            (id) => drawn.has(id) && !drawn.has(id + "-lane"),
            id,
          ),
        );
      }
      assert.deepEqual(errors, []);
      console.log(
        "All regions, both unlock paths, 14 choices, wardrobe wrap, reload, Keeper notes, film and chapter costumes passed",
      );
      return;
    }
    await click("wear-nalanda");
    const fresh = await read();
    assert.deepEqual(fresh.wardrobe, { equipped: "red", gifts: [] });
    await shot("locked");
    const old = { ...fresh, scroll: true };
    delete old.wardrobe;
    await load(old);
    await mirror();
    await key("d");
    await key("e");
    const one = await read();
    assert.deepEqual(one.wardrobe, {
      equipped: "karnataka",
      gifts: ["karnataka"],
    });
    await load();
    await state("walk");
    assert.equal((await read()).wardrobe.equipped, "karnataka");
    await shot("karnataka");
    const six = {
      ...one,
      rivers: true,
      strength: true,
      roots: true,
      strings: true,
      light: true,
    };
    await load(six);
    await state("walk");
    await p.waitForTimeout(2250);
    await shot("gift");
    await mirror();
    await click("wear-nalanda");
    await shot("mirror");
    const complete = await read();
    assert.deepEqual(complete.wardrobe, {
      equipped: "nalanda",
      gifts: ["karnataka", "nalanda"],
    });
    await load();
    await state("walk");
    await shot("nalanda");
    await key("Tab");
    await click("textiles");
    await state("textiles");
    await shot("notes");
    assert.match(await p.innerText("body"), /Ilkal/);
    assert.deepEqual((await read()).wardrobe, complete.wardrobe);
    await key("Escape");
    await key("g");
    await click("gesture0");
    await shot("wave");
    await p.keyboard.down("d");
    await p.waitForTimeout(300);
    await shot("walk");
    await p.keyboard.up("d");
    assert(await p.evaluate(() => drawn.has("nalanda")));
    console.log(
      "Locks, old save, both scarves, gift, reload, notes, gesture and walk passed",
    );
    await load({ ...complete, stage: "konark", sun: 8 });
    await state("story");
    await shot("film");
    assert(
      await p.evaluate(
        () => drawn.has("originalAction") && !drawn.has("nalanda"),
      ),
    );
    for (const [scene, part, idx] of [
      ["konark", "sun", 14],
      ["kerala", "kerala", 5],
      ["meghalaya", "mountain", 1],
      ["abhaneri", "well", 8],
      ["dholavira", "desert", 1],
      ["pillars", "round", 3],
    ]) {
      await load({ ...complete, stage: scene, [part]: idx });
      await p.waitForSelector('body[data-scene="' + scene + '"]');
      if (scene === "kerala") {
        await state("story");
        await shot("kerala-film");
        assert(!(await p.evaluate(() => drawn.has("nalanda"))));
        await click("skipScene");
      }
      await shot(scene);
      console.log(scene, await p.evaluate(() => [...drawn]));
      assert(await p.evaluate(() => drawn.has("nalanda")));
    }
    await load(complete);
    await mirror();
    await click("wear-red");
    assert.equal((await read()).wardrobe.equipped, "red");
    assert.deepEqual(errors, []);
    console.log(
      "Default film costume, six regional sprites and return to red passed",
    );
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
