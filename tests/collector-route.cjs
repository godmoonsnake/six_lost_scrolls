const assert = require("node:assert/strict");
module.exports = async function duel(p, shot, film = false, demo = false) {
  const key = (k) => p.keyboard.press(k),
    delay = (n) => p.waitForTimeout(n);
  for (let stage = 0; stage < 3; stage++) {
    await p.waitForSelector(
      "body[data-part='" + (19 + stage) + "'][data-state=brief]",
    );
    await key("e");
    await delay(280);
    await shot("collector" + stage);
    let dir = "",
      last = "",
      attacks = 0,
      seen = new Set(),
      start = Date.now(),
      retry = 0;
    while (Date.now() - start < 95000) {
      let ds = await p.evaluate(() => ({ ...document.body.dataset }));
      if (ds.state === "portal") {
        console.log("phase", stage + 1, "won", ds.health, ds.used);
        break;
      }
      if (ds.state === "retry") {
        if (retry++ > 1) throw Error("lost phase " + stage);
        if (dir) await p.keyboard.up(dir);
        dir = "";
        await key("e");
        await delay(200);
        continue;
      }
      let d = +ds.collector - +ds.distance,
        r = Math.abs(d),
        ward = ds.ward;
      let counter = +ds.counter > 0;
      let goal = +ds.haven - +ds.distance;
      let move = ds.melee
        ? ""
        : counter
          ? Math.abs(goal) > 38
            ? goal > 0
              ? "d"
              : "a"
            : ""
          : r > 114
            ? d > 0
              ? "d"
              : "a"
            : "";
      if (move !== dir) {
        if (dir) await p.keyboard.up(dir);
        if (move) await p.keyboard.down(move);
        dir = move;
      }
      if (counter) {
        if (!seen.has("counter")) {
          seen.add("counter");
          await shot("eclipse" + stage);
        }
        if (Math.abs(goal) > 300 && ds.free === "true") await key("Space");
        await delay(48);
        continue;
      }
      if (ds.melee) {
        const t = +ds.contact;
        if (
          t > 0 &&
          t < 0.19 &&
          (+ds.segment > 0 || +ds.combo >= stage + 1 || +ds.health < 65)
        )
          await key("l");
        else if (t < 0.065 && !seen.has(ds.melee)) {
          seen.add(ds.melee);
          await shot("contact" + stage + ds.melee);
        }
        last = ds;
        await delay(30);
        continue;
      }
      if (ds.castReady === "true") await key("e");
      if (ward === "none" && ds.free === "true" && r < 132) {
        let k = attacks++ % 2 ? "j" : "k";
        await key(k);
      }
      if (ds.enemy === "rush" && +ds.clock < 0.2) await key("w");
      if (ds.enemy === "wave" && +ds.clock < 0.19) await key("l");
      if (!seen.has(ward) && ["armour", "tether", "none"].includes(ward)) {
        seen.add(ward);
        await shot("phase" + stage + ward);
      }
      last = ds;
      await delay(46);
    }
    if (dir) await p.keyboard.up(dir);
    assert.equal(
      await p.getAttribute("body", "data-state"),
      "portal",
      JSON.stringify(last),
    );
    await delay(450);
    await shot("victory" + stage);
    if (stage === 2)
      assert.equal(+(await p.getAttribute("body", "data-used")), 63);
    await key("e");
    if (stage === 2) {
      await p.waitForSelector("body[data-state=binding]");
      await delay(360);
      await shot("binding");
      await p.waitForSelector(demo ? "body[data-state=demoDone]" : "body[data-part='22']");
    }
  }
};
