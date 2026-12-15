type Status = {
  gpu: string;
  canvas: string;
  battery: boolean;
  rendererMB: number;
  totalMB: number;
  hint: string;
};
type Bridge = {
  log: (json: string) => void;
  status: () => Promise<Status>;
  overlay: boolean;
};
const bridge = (window as Window & { canvasDiagnostics?: Bridge })
  .canvasDiagnostics;
export function startDiagnostics() {
  if (!bridge) return;
  const api = bridge,
    origin = performance.timeOrigin;
  const now = () => performance.now();
  const log = (data: object) =>
    api.log(JSON.stringify({ at: origin + now(), ...data }));
  let room = "loading",
    requested = "",
    since = 0,
    load = 0,
    previous = 0,
    previousMode = "",
    lastRoom = "";
  let status: Status | undefined;
  let calls = 0,
    layers = 0,
    coverage = 0,
    drawStart = 0,
    lastImage = "",
    imageMs = 0;
  const overlay = document.createElement("pre");
  overlay.className = "diagnostic-overlay";
  if (api.overlay) {
    overlay.style.cssText =
      "pointer-events:none;position:fixed;bottom:2px;left:3px;z-index:9999;color:#fff;background:#111d;padding:6px;margin:0;font:11px/1.3 monospace;max-width:80vw;white-space:pre-wrap";
    document.body.appendChild(overlay);
  }
  const samples: { at: number; dt: number }[] = [];
  let frames: (string | number)[][] = [];
  function flush() {
    if (frames.length) {
      log({ type: "frames", frames });
      frames = [];
    }
  }
  const memory = () =>
    ((performance as Performance & { memory?: { usedJSHeapSize: number } })
      .memory?.usedJSHeapSize ?? 0) / 1048576;
  const timed = new PerformanceObserver((list) => {
    for (const r of list.getEntries() as PerformanceResourceTiming[]) {
      if (!/\.(webp|png|jpg|wav|ogg|mp3|svg|mp4)(\?|$)/i.test(r.name)) continue;
      const asset = new URL(r.name).pathname;
      if (/\.(webp|png|jpg)/i.test(asset)) {
        lastImage = asset.split("/").pop()!;
        imageMs = r.duration;
      }
      log({
        type: "resource",
        asset,
        room,
        start: origin + r.startTime,
        ms: r.duration,
      });
    }
  });
  timed.observe({ type: "resource", buffered: true });
  for (const event of ["loadstart", "loadeddata", "error"]) {
    document.addEventListener(
      event,
      (e) => {
        if (e.target instanceof HTMLMediaElement)
          log({
            type: event,
            room,
            asset: e.target.currentSrc || e.target.src,
          });
      },
      true,
    );
  }
  const refresh = () =>
    api
      .status()
      .then((s) => {
        status = s;
        log({ type: "memory", room, heapMB: memory(), ...s });
      })
      .catch(() => {});
  void refresh();
  setInterval(refresh, 2000);
  setInterval(() => {
    flush();
    const t = now();
    while (samples.length && samples[0].at < t - 5000) samples.shift();
    if (!samples.length) return;
    const sorted = samples.map((s) => s.dt).sort((a, b) => a - b);
    const p99 = sorted[Math.ceil(sorted.length * 0.99) - 1],
      worst = sorted.at(-1)!;
    const ms = samples.at(-1)!.dt;
    log({ type: "window", room, ms, worst, p99 });
    if (api.overlay && status)
      overlay.textContent = [
        room +
          "  ·  " +
          ms.toFixed(2) +
          " ms   5s worst " +
          worst.toFixed(1) +
          "   p99 " +
          p99.toFixed(1),
        "Canvas " + status.canvas + " · " + status.gpu,
        "Working set " +
          status.rendererMB.toFixed(0) +
          " MiB renderer / " +
          status.totalMB.toFixed(0) +
          " MiB app · heap " +
          memory().toFixed(1) +
          " MiB",
        "Room " +
          load.toFixed(1) +
          " ms · last image load " +
          lastImage +
          " " +
          imageMs.toFixed(1) +
          " ms · decode in trace",
        "Hints " +
          status.hint +
          " · " +
          (status.battery ? "battery" : "AC") +
          " · " +
          calls +
          " draws / " +
          coverage.toFixed(1) +
          " screen areas",
      ].join("\n");
  }, 1000);
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    log({ type: "visibility", hidden: document.hidden });
    previous = 0;
  });
  for (const event of ["focus", "blur"])
    window.addEventListener(event, () => log({ type: "focus", event, room }));
  performance.mark("scrolls-sync-" + (origin + now()));
  log({ type: "navigation", origin });
  return {
    image(asset: string, start: number) {
      imageMs = now() - start;
      lastImage = asset.split("/").pop()!;
      log({ type: "image-load", room, asset, ms: imageMs });
    },
    attach(ctx: CanvasRenderingContext2D) {
      // Destination rectangles approximate overdraw, excluding transforms and clipping.
      const original = ctx.drawImage;
      ctx.drawImage = function (
        this: CanvasRenderingContext2D,
        image: CanvasImageSource,
        ...args: number[]
      ) {
        const n = args.length;
        const w =
          n === 2 ? Number((image as HTMLImageElement).width) : args[n - 2];
        const h =
          n === 2 ? Number((image as HTMLImageElement).height) : args[n - 1];
        const fraction = Math.abs(w * h) / (1280 * 720);
        if (Number.isFinite(fraction)) {
          coverage += fraction;
          if (w >= 1280 && h >= 720) layers++;
        }
        calls++;
        Reflect.apply(original, this, arguments);
      } as typeof ctx.drawImage;
    },
    enter(next: string) {
      if (requested === next) return;
      requested = next;
      since = now();
    },
    begin() {
      calls = layers = coverage = 0;
      drawStart = now();
    },
    end(next: string, mode: string, x: number) {
      const at = now();
      if (next !== room || requested === next) {
        room = next;
        load = at - (requested === next ? since : drawStart);
        log({
          type: "room",
          room,
          ms: load,
          request: requested === next ? origin + since : null,
        });
        if (next !== "transition") requested = "";
      }
      if (previous && !document.hidden) {
        const dt = at - previous;
        samples.push({ at, dt });
        frames.push([
          origin + previous,
          dt,
          lastRoom,
          previousMode,
          at - drawStart,
          calls,
          layers,
          coverage,
          Math.round(x),
          next,
        ]);
      }
      previous = at;
      previousMode = mode;
      lastRoom = room;
    },
  };
}
