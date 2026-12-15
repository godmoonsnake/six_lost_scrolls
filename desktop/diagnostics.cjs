// Opt-in only. Never request a different adapter or touch the game clock.
const { app, ipcMain, powerMonitor } = require("electron");
const { join } = require("node:path");
const fs = require("node:fs");
module.exports = (win, adapter) => {
  const target = join(app.getPath("userData"), "canvas-session.jsonl");
  const stream = fs.createWriteStream(target, { flags: "a" });
  stream.on("error", () => {});
  const log = (data) => {
    if (!stream.destroyed) stream.write(JSON.stringify(data) + "\n");
  };
  for (const event of [
    "blur",
    "focus",
    "show",
    "hide",
    "minimize",
    "restore",
  ]) {
    win.on(event, () => log({ type: "window-event", event, at: Date.now() }));
  }
  const gpu = app
    .getGPUInfo("complete")
    .then((info) => {
      const active = info.gpuDevice?.find((g) => g.active);
      const result = {
        gpu:
          info.auxAttributes?.glRenderer || active?.deviceString || "Unknown",
        active,
        devices: info.gpuDevice,
        canvas: app.getGPUFeatureStatus()["2d_canvas"],
        battery: powerMonitor.isOnBatteryPower(),
      };
      log({ type: "hardware", at: Date.now(), ...result });
      return result;
    })
    .catch(() => ({ gpu: "Unknown", canvas: "unknown" }));
  const allowed = (e) =>
    e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame;
  ipcMain.handle("diag:status", async (e) => {
    if (!allowed(e)) return;
    const metrics = app.getAppMetrics();
    return {
      ...(await gpu),
      battery: powerMonitor.isOnBatteryPower(),
      focused: win.isFocused(),
      shown: win.isVisible(),
      minimized: win.isMinimized(),
      idleSeconds: powerMonitor.getSystemIdleTime(),
      hint: adapter?.stats().device || "offline",
      rendererMB:
        (metrics.find((m) => m.pid === e.sender.getOSProcessId())?.memory
          .workingSetSize || 0) / 1024,
      totalMB: metrics.reduce((n, m) => n + m.memory.workingSetSize, 0) / 1024,
    };
  });
  ipcMain.on("diag:log", (e, data) => {
    if (allowed(e) && typeof data === "string" && data.length <= 262144) {
      try {
        log(JSON.parse(data));
      } catch {}
    }
  });
  win.once("closed", () => stream.end());
  return (asset, ms, bytes) =>
    log({ type: "read", asset, ms, bytes, at: Date.now() });
};
