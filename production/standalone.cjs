const fs = require("fs");
fs.cpSync("assets/hampi", "dist/assets/hampi", { recursive: true });
fs.cpSync("assets/dholavira", "dist/assets/dholavira", { recursive: true });
const file = "dist/index.html";
const read = (path) => fs.readFileSync("dist/" + path, "utf8");
const html = read("index.html").replace(
  /<script type="module".*?src="([^"]+)"><\/script>/,
  (_, path) =>
    '<script type="module">' +
    read(path).replace(/<\/script/gi, "<\\/script") +
    "</script>",
);
fs.writeFileSync(file, html);
fs.cpSync("assets/kerala", "dist/assets/kerala", { recursive: true });
fs.cpSync("assets/meghalaya", "dist/assets/meghalaya", { recursive: true });
fs.cpSync("assets/abhaneri", "dist/assets/abhaneri", { recursive: true });
fs.cpSync("assets/konark", "dist/assets/konark", { recursive: true });
fs.cpSync("assets/hub", "dist/assets/hub", { recursive: true });
fs.writeFileSync("dist/preview.html", html);

fs.cpSync("assets/music", "dist/assets/music", { recursive: true });
const audioBank = {};
for (const region of fs.readdirSync("assets")) {
  const dir = "assets/" + region + (region === "hampi" ? "/audio" : "");
  for (const file of fs.readdirSync(dir)) {
    if (file.endsWith(".wav") || file === "wind.ogg")
      audioBank[dir.slice(7) + "/" + file] = fs.readFileSync(
        dir + "/" + file,
        "base64",
      );
  }
}
fs.writeFileSync(
  "dist/assets/audio-bank.js",
  "window.scrollsAudio=" + JSON.stringify(audioBank) + ";",
);
