const { chromium, _electron } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict"),
  path = require("node:path");
async function pilot() {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    await p.goto(require("node:url").pathToFileURL("Impact-Pilot.html").href);
    await p.check("input[type=checkbox]");
    await p.click("#next");
    for (const value of [1, 0]) {
      for (let i = 0; i < 8; i++)
        await p.check("input[name=q" + i + '][value="' + value + '"]');
      await p.click("#next");
      if (value === 1) await p.click("#next");
    }
    assert.match(await p.innerText("#message"), /change 8 points/);
    assert.equal(await p.evaluate(() => localStorage.length), 0);
    await p.click("#reset");
    assert.equal(await p.innerText("#message"), "");
    console.log("Synthetic pilot scoring and discard passed");
  } finally {
    await b.close();
  }
}
async function test() {
  const app = await _electron.launch({
    executablePath: path.resolve(
      "out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe",
    ),
    env: { ...process.env, SCROLLS_PROOF_OFFLINE: "1" },
    args: [
      "--user-data-dir=" +
        path.resolve("test-results", "interaction-" + Date.now()),
    ],
  });
  try {
    const p = await app.firstWindow(),
      key = "scrolls.hampi.preview.1",
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(18000);
    const click = (a) =>
      p
        .locator("[data-do=" + a + "]")
        .first()
        .click();
    const wait = () =>
      p.waitForSelector("#coaching[data-source]:not([data-busy]) p");
    await require("./skip-opening.cjs")(p);
    await p.evaluate(
      (k) =>
        localStorage.setItem(
          k,
          JSON.stringify({
            version: 1,
            stage: "escape",
            round: 5,
            scroll: true,
            mute: true,
            quiet: false,
            slow: false,
          }),
        ),
      key,
    );
    await p.reload();
    await click("demo");
    await click("demoDebug");
    await click("back");
    await click("continue");
    await click("pause");
    await click("coach");
    await wait();
    const box = p.locator("#coaching");
    assert.match(await box.innerText(), /OpenVINO/i);
    await box.getByText("Heritage Card", { exact: false }).first().click();
    assert.match(await box.innerText(), /vijayanagara.nic.in/);
    await p.screenshot({ path: "test-results/coach-card.png" });
    for (const name of [
      "Observe",
      "Act",
      "Recall",
      "Run fixed",
      "Try OpenVINO",
    ]) {
      await box.getByRole("button", { name }).click();
      await wait();
      const source = await box.getAttribute("data-source");
      assert.match(source, name === "Run fixed" ? /^Fixed$/ : /OpenVINO/);
      console.log(name, source, await box.locator("p").textContent());
    }
    await p.screenshot({ path: "test-results/coach-comparison.png" });
    await click("resume");
    await click("pause");
    await p.evaluate(() => {
      document.querySelector("[data-do=coach]").click();
      document.querySelector("[data-do=resume]").click();
    });
    await p.waitForTimeout(200);
    assert.equal(await box.count(), 0);
    await click("pause");
    await click("settings");
    await click("capture");
    await click("back");
    assert.equal(await p.locator("[data-do=coach]").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "Unlocked source, local/fixed comparison, cancellation and Capture passed",
    );
  } finally {
    await app.close();
  }
}
pilot()
  .then(test)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
