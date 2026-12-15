const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on("pageerror", (e) => console.log(e.message));
    p.on("console", (e) => {
      if (e.type() === "error") console.log(e.text());
    });
    await p.route("http://localhost/**", (rt) => {
      const file = path.resolve("dist/" + new URL(rt.request().url()).pathname);
      if (
        !file.startsWith(path.resolve("dist") + path.sep) ||
        !fs.existsSync(file)
      )
        return rt.abort();
      return rt.fulfill({ path: file });
    });
    await p.addInitScript(() => {
      const ac = new AudioContext(),
        dest = ac.createMediaStreamDestination(),
        orig = window.Audio;
      const meter = ac.createAnalyser();
      meter.connect(dest);
      window.Audio = class extends orig {
        constructor(src) {
          super(src);
          ac.createMediaElementSource(this).connect(meter);
        }
      };
      const ctx = window.AudioContext;
      window.AudioContext = class extends ctx {
        createGain() {
          const g = super.createGain(),
            out = this.createMediaStreamDestination();
          g.connect(out);
          ac.createMediaStreamSource(out.stream).connect(meter);
          return g;
        }
      };
      let canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const c = canvas.getContext("2d");
      const stream = canvas.captureStream(60);
      stream.addTrack(dest.stream.getAudioTracks()[0]);
      const recorder = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp9,opus",
        videoBitsPerSecond: 5600000,
      });
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      let count = 0,
        peak = 0,
        last = 0;
      const data = new Float32Array(2048);
      function draw(t) {
        const src = document.querySelector("#stage canvas");
        if (src && document.body.dataset.scene) {
          if (!count) recorder.start(1000);
          if (t - last > 15) {
            count++;
            last = t;
            c.drawImage(src, 0, 0, 1280, 720);
            meter.getFloatTimeDomainData(data);
            peak = Math.max(peak, ...data);
            const cap = document.querySelector(".opening-cap");
            c.textAlign = "center";
            if (cap) {
              const line = cap.lastChild.textContent;
              c.font = "23px Georgia";
              const w = Math.max(420, c.measureText(line).width + 68);
              c.fillStyle = "#03141be6";
              c.beginPath();
              c.roundRect(640 - w / 2, 598, w, 90, 9);
              c.fill();
              c.fillStyle = "#fff3dd";
              c.fillText(line, 640, 665, 1200);
              c.font = "bold 16px Segoe UI";
              c.fillStyle = "#ffd388";
              c.fillText(cap.firstChild.innerText.toUpperCase(), 640, 629);
            }
            if (document.body.dataset.scene === "boot") {
              c.fillStyle = "#f5d894";
              c.font = "21px Georgia";
              c.fillText("Best with sound · Captions available", 640, 479);
            }
          }
        }
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
      window.finish = () =>
        new Promise((resolve) => {
          recorder.onstop = () => {
            const r = new FileReader();
            r.onload = () =>
              resolve({ data: r.result.split(",")[1], peak, count });
            r.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
          };
          recorder.stop();
        });
    });
    await p.goto("http://localhost/index.html");
    await p.waitForSelector("body[data-scene=cold]");
    await p.waitForSelector("body[data-scene=ink]", { timeout: 105000 });
    await p.waitForTimeout(4750);
    const { data, peak, count } = await p.evaluate(() => window.finish());
    console.log("Peak audio", peak, "frames", count);
    if (!peak) throw Error("No audio");
    fs.writeFileSync("out/Leathmind-Opening.webm", Buffer.from(data, "base64"));
  } finally {
    await b.close();
  }
})();
