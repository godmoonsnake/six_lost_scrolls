const { _electron } = require("playwright");
const path = require("node:path"),
  fs = require("node:fs");
const dir = path.resolve("test-results", "canvas-" + Date.now());
fs.mkdirSync(dir, { recursive: true });
console.log("Diagnostics folder", dir);
const trace = process.env.SCROLLS_TRACE !== "0";
async function launch() {
  const app = await _electron.launch({
    executablePath: process.env.SCROLLS_TEST_EXE || require("electron"),
    args: [
      path.resolve(process.env.SCROLLS_BASELINE==="1"?"work/stepB/baseline.cjs":"."),
      "--user-data-dir=" + dir,
      ...(process.env.SCROLLS_FOREGROUND === "1"
        ? [
            "--disable-backgrounding-occluded-windows",
            "--disable-features=CalculateNativeWinOcclusion",
          ]
        : []),
    ],
    env: {
      ...process.env,
      SCROLLS_DIAGNOSTICS: process.env.SCROLLS_DIAGNOSTICS || "log",
    },
  });
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    w.show();
    w.focus();
    w.setAlwaysOnTop(true);
    if (process.env.SCROLLS_UNINTERRUPTED === "1") w.setMinimizable(false);
  });
  if (process.env.SCROLLS_AWAKE === "1")
    await app.evaluate(({ powerSaveBlocker }) =>
      powerSaveBlocker.start("prevent-display-sleep"),
    );
  if (process.env.SCROLLS_PRESENTMON === "1") {
    const pid = await app.evaluate(async ({ app }) => {
      await app.getGPUInfo("complete");
      return app.getAppMetrics().find((p) => /gpu/i.test(p.type))?.pid;
    });
    if (!pid) throw Error("No GPU process");
    const file = path.join(dir, "present.csv");
    const pm = path.resolve("work/PresentMon-2.6.1-x64.exe");
    if (
      require("crypto")
        .createHash("sha256")
        .update(fs.readFileSync(pm))
        .digest("hex") !==
      "809c339627136cb618b1c702a330045614d90bed42a9a4c74f0d817d8142845a"
    )
      throw Error("PresentMon checksum");
    const proc = require("child_process").spawn(
      pm,
      [
        "--process_id",
        String(pid),
        "--date_time",
        "--output_file",
        file,
        "--session_name",
        "Chotu" + pid,
        "--terminate_on_proc_exit",
        "--timed",
        "165",
        "--terminate_after_timed",
        "--restart_as_admin",
      ],
      { windowsHide: true, stdio: "inherit" },
    );
    proc.unref();
    proc.on("exit", (code) => console.log("PresentMon exit", code));
    for (let i = 0; i < 100 && !fs.existsSync(file); i++)
      await new Promise((r) => setTimeout(r, 200));
    console.log("PresentMon", pid, fs.existsSync(file));
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].focus(),
    );
  }
  if (trace)
    await app.evaluate(async ({ contentTracing }) => {
      await contentTracing.startRecording({
        categoryFilter:
          "devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline,v8",
        traceOptions: "record-continuously",
      });
    });
  const p = await app.firstWindow();
  await p.bringToFront();
  // The UAC desktop can pause the opening while PresentMon is starting.
  if (process.env.SCROLLS_PRESENTMON === "1" && await p.locator("[data-do=resume]").count())
    await p.click("[data-do=resume]");
  console.log(
    "Hardware",
    await p.evaluate(async () => {
      const s = await window.canvasDiagnostics.status();
      return [s.active?.deviceString, s.canvas, s.battery];
    }),
  );
  await p.evaluate(() =>
    performance.mark(
      "scrolls-sync-" + (performance.timeOrigin + performance.now()),
    ),
  );
  return app;
}
async function finish(app) {
  try {
    const p = await app.firstWindow();
    await p.waitForTimeout(1100);
    if (trace)
      await app.evaluate(
        async ({ contentTracing }, file) => contentTracing.stopRecording(file),
        path.join(dir, "trace.json"),
      );
  } finally {
    await app.close();
  }
}
async function chase() {
  const app = await launch();
  try {
    const p = await app.firstWindow();
    await require("./skip-opening.cjs")(p);
    const click = (a) =>
      p
        .locator('[data-do="' + a + '"]')
        .first()
        .click();
    await p.evaluate(() =>
      localStorage.setItem(
        "scrolls.hampi.preview.1",
        JSON.stringify({
          version: 1,
          stage: "escape",
          round: 5,
          slow: false,
          quiet: false,
          mute: false,
          scroll: false,
        }),
      ),
    );
    await p.reload();
    await click("continue");
    const at = (x) =>
      p.waitForFunction((x) => +document.body.dataset.distance >= x, x, {
        timeout: 9000,
      });
    const key = (k) => p.keyboard.press(k);
    const log = () =>
      fs
        .readFileSync(path.join(dir, "canvas-session.jsonl"), "utf8")
        .trim()
        .split("\n")
        .map((s) => JSON.parse(s));
    for (let n = 0; n < 8; n++) {
      await click("run");
      for (const [x, k] of [
        [832, "w"],
        [1472, "s"],
        [1970, "f"],
        [2360, "s"],
        [2680, "e"],
      ]) {
        await at(x - 58);
        await key(k);
      }
      await at(3000);
      const ms = log()
        .filter((e) => e.type === "frames")
        .flatMap((e) => e.frames)
        .filter((r) => r[2] === "escape" && r[3] === "running")
        .reduce((a, r) => a + r[1], 0);
      console.log("Active chase ms", Math.round(ms));
      if (ms >= 60000 && n >= 5) break;
      await click("retry");
      await p.waitForFunction(
        () =>
          +document.body.dataset.distance < 500 ||
          document.querySelector('[data-do="run"]'),
      );
    }
  } finally {
    await finish(app);
  }
}
module.exports = { launch, finish, dir };
if (require.main === module) {
  if (process.argv.includes("--chase"))
    chase().catch((e) => {
      console.error(e);
      process.exitCode = 1;
    });
  else
    (async () => {
      const app = await launch();
      try {
        const p = await app.firstWindow();
        await require("./skip-opening.cjs")(p);
        await p.waitForTimeout(1700);
        await p.screenshot({ path: path.join(dir, "overlay.jpg") });
        console.log(await p.evaluate(() => window.canvasDiagnostics.status()));
      } finally {
        await finish(app);
      }
    })();
}
