const { app, BrowserWindow, protocol, net, shell } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
if (require("electron-squirrel-startup")) app.quit();
protocol.registerSchemesAsPrivileged([
  {
    scheme: "scrolls",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);
app.whenReady().then(() => {
  const root = path.resolve(__dirname, "../dist");
  let recordRead;
  function read(file, asset) {
    const start = recordRead && performance.now();
    const bytes = require("node:fs").readFileSync(file);
    if (recordRead) recordRead(asset, performance.now() - start, bytes.length);
    return bytes;
  }
  protocol.handle("scrolls", (request) => {
    const url = new URL(request.url);
    const file = path.resolve(root, "." + decodeURIComponent(url.pathname));
    if (url.host !== "game" || !file.startsWith(root + path.sep))
      return new Response(null, { status: 404 });
    const ext = path.extname(file);
    const type = {
      ".webp": "image/webp",
      ".png": "image/png",
      ".svg": "image/svg+xml",
      ".html": "text/html; charset=utf-8",
    }[ext];
    if (type) {
      try {
        const data = read(file, url.pathname);
        return new Response(data, {
          headers: {
            "content-type": type,
            "content-length": String(data.length),
          },
        });
      } catch {
        return new Response(null, { status: 404 });
      }
    }
    if (ext === ".ogg" || ext === ".wav" || ext === ".mp3") {
      const bytes = read(file, url.pathname);
      const headers = {
        "content-type": ext === ".mp3" ? "audio/mpeg" : ext === ".ogg" ? "audio/ogg" : "audio/wav",
        "accept-ranges": "bytes",
      };
      const range = /^bytes=(\d+)-(\d*)$/.exec(
        request.headers.get("range") || "",
      );
      if (!range)
        return new Response(bytes, {
          headers: { ...headers, "content-length": String(bytes.length) },
        });
      const start = Number(range[1]),
        end = range[2]
          ? Math.min(Number(range[2]), bytes.length - 1)
          : bytes.length - 1;
      if (start > end)
        return new Response(null, {
          status: 416,
          headers: { "content-range": "bytes */" + bytes.length },
        });
      return new Response(bytes.subarray(start, end + 1), {
        status: 206,
        headers: {
          ...headers,
          "content-length": String(end - start + 1),
          "content-range": "bytes " + start + "-" + end + "/" + bytes.length,
        },
      });
    }
    return net.fetch(pathToFileURL(file).href);
  });
  const { ipcMain, utilityProcess } = require("electron");
  let adapter;
  if (process.env.SCROLLS_LOCAL_HINTS !== "0") {
    try {
      adapter = require("./chotu.cjs").start(
        app.isPackaged
          ? path.join(process.resourcesPath, "chotu")
          : path.resolve(__dirname, "../production/chotu"),
        app.getPath("userData"),
        utilityProcess,
      );
    } catch {}
  }
  app.once("before-quit", () => adapter?.stop());
  ipcMain.handle("chotu:choose", (event, payload) => {
    if (
      event.sender !== win.webContents ||
      event.senderFrame !== win.webContents.mainFrame ||
      !event.senderFrame.url.startsWith("scrolls://game/")
    )
      return null;
    return adapter?.choose(payload) ?? null;
  });
  const diagnostics = process.env.SCROLLS_DIAGNOSTICS;
  const enabled = diagnostics === "overlay" || diagnostics === "log";
  const win = new BrowserWindow({
    fullscreen: process.env.SCROLLS_WINDOWED!=="1",
    width: 1280,
    height: 760,
    autoHideMenuBar: true,
    icon: path.join(root, "assets/hampi/icon.png"),
    webPreferences: {
      ...(enabled
        ? {
            additionalArguments: [
              "--scrolls-diag",
              ...(diagnostics === "log" ? ["--scrolls-diag-log-only"] : []),
            ],
          }
        : {}),
      preload: path.join(__dirname, "preload.cjs"),
      backgroundThrottling: false,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  // Minimized windows can stop presenting without firing a DOM visibility
  // change (notably when foreground emulation is active).
  function suspend() {
    if (!win.webContents.isDestroyed()) win.webContents.send("scrolls:suspend");
  }
  win.webContents.on("before-input-event",(event,input)=>{
    if(input.key!=="F11")return;
    event.preventDefault();
    if(input.type==="keyDown"&&!input.isAutoRepeat)win.setFullScreen(!win.isFullScreen());
  });
  win.on("minimize", suspend);
  win.on("hide", suspend);
  win.on("blur", suspend);
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url ===
        "https://vijayanagara.nic.in/en/tourist-place/stone-chariot-hampi/" ||
      url === "https://whc.unesco.org/en/list/1645/" ||
      url ===
        "https://rc-www.meghalayatourism.in/experiences-4/living-root-bridges/" ||
      url ===
        "https://www.tourism.rajasthan.gov.in/content/rajasthan-tourism/en/tourist-destinations/chand-baori.html" ||
      url === "https://odishatourism.gov.in/en/places/konark-sun-temple" ||
      url === "https://www.keralatourism.org/event/pamba-boatrace/97/"
    )
      shell.openExternal(url);
    return { action: "deny" };
  });
  if (enabled) recordRead = require("./diagnostics.cjs")(win, adapter);
  if(process.env.SCROLLS_PROOF_OFFLINE==="1"){
    let attempts=0;
    win.webContents.session.webRequest.onBeforeRequest({urls:["http://*/*","https://*/*","ws://*/*","wss://*/*"]},(_request,callback)=>{
      console.info("[Offline proof] external request blocked",++attempts);
      callback({cancel:true});
    });
  }
  win.loadURL("scrolls://game/index.html");
});
app.on("window-all-closed", () => app.quit());
