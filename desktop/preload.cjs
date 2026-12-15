const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("chotu", {
  choose: (payload) => ipcRenderer.invoke("chotu:choose", payload),
});
if (process.argv.includes("--scrolls-diag")) {
  contextBridge.exposeInMainWorld("canvasDiagnostics", {
    status: () => ipcRenderer.invoke("diag:status"),
    log: (msg) => ipcRenderer.send("diag:log", msg),
    overlay: !process.argv.includes("--scrolls-diag-log-only"),
  });
}
ipcRenderer.on("scrolls:suspend", () =>
  window.dispatchEvent(new Event("scrolls-suspend")),
);
