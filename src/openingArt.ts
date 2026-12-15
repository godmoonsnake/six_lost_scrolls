import { closeUp, bird, reach, speech } from "./screenActing";
import story from "../assets/hampi/story.json";
import hub from "../content/hub.json";
import frames from "../assets/hampi/frames.json";
type C = CanvasRenderingContext2D;
const colors = [
  "#a64820",
  "#14767a",
  "#256038",
  "#2d5966",
  "#a62849",
  "#bc6a12",
];
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const { sin, cos, PI } = Math;
function fill(c: C, col: string, alpha = 1) {
  c.save();
  c.globalAlpha *= clamp(alpha);
  c.fillStyle = col;
  c.fillRect(0, 0, 1280, 720);
  c.restore();
}
function text(
  c: C,
  s: string,
  x: number,
  y: number,
  size: number,
  color = "#ffe6a6",
) {
  c.font = "bold " + size + "px Georgia";
  c.textAlign = "center";
  c.fillStyle = color;
  c.fillText(s, x, y);
}
function light(c: C, x: number, y: number, r: number, color = "#ffb426") {
  c.save();
  c.globalCompositeOperation = "lighter";
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function rain(c: C, t: number, amount = 160) {
  c.beginPath();
  for (let j = 0; j < amount; j++) {
    const x = (j * 263 + 1350 - ((t * 85) % 1350)) % 1350,
      y = ((j * 49 + t * (370 + (j % 7) * 57)) % 770) - 25;
    c.moveTo(x, y);
    c.lineTo(x - 3, y + 13 + (j % 11));
  }
  c.strokeStyle = "#c9f1ff55";
  c.lineWidth = 1.6;
  c.stroke();
}
function tear(x: number, t: number) {
  const path = new Path2D();
  for (let j = 0; j <= 90; j++) {
    const y = j * 8,
      dx = sin(j * 0.11 + t) * 18 + sin(j * 0.69 + t) * 5 + sin(j * 47) * 5;
    if (j) path.lineTo(x + dx, y);
    else path.moveTo(x + dx, y);
  }
  return path;
}
function seam(c: C, path: Path2D, red = false) {
  c.save();
  c.shadowColor = red ? "#ff180a" : "#ffad17";
  c.shadowBlur = 20;
  c.lineWidth = 8;
  c.strokeStyle = red ? "#e63412" : "#de9227";
  c.stroke(path);
  c.lineWidth = 2.7;
  c.strokeStyle = "#fff8cc";
  c.stroke(path);
  c.restore();
}
export class OpeningArt {
  constructor(public im: Record<string, HTMLImageElement>) {}
  missing = false;
  image(c: C, k: string, x = 0, y = 0, w = 1280, h = 720) {
    const img = this.im[k];
    if (img?.naturalWidth) c.drawImage(img, x, y, w, h);
    else this.missing = true;
  }
  sprite(
    c: C,
    k: keyof typeof frames,
    x: number,
    y: number,
    h: number,
    flip = false,
  ) {
    const { file, frame: f } = frames[k],
      im = this.im[file];
    if (!im?.naturalWidth) {
      this.missing = true;
      return;
    }
    const w = (f.w * h) / f.h;
    c.save();
    c.translate(x, y);
    if (flip) c.scale(-1, 1);
    c.drawImage(im, f.x, f.y, f.w, f.h, -w / 2, -h, w, h);
    c.restore();
  }
  panel(c: C, i: number) {
    const [x, y, w, h] = story.panels[i].crop;
    if (this.im.story?.naturalWidth)
      c.drawImage(this.im.story, x, y, w, h, 0, 0, 1280, 720);
    else {
      this.missing = true;
      this.still(c, "cold", i ? 4 : 56);
    }
  }
  still(c: C, m: string, t: number) {
    fill(c, "#10232a");
    this.image(c, "journal");
    text(
      c,
      m === "cold"
        ? t < 54.5
          ? "Pune · The journal opens"
          : "The Fire and the Promise"
        : "The Six Lost Scrolls",
      927,
      356,
      29,
      "#45231b",
    );
    this.sprite(c, "icon", 922, 316, 130);
  }
  boot(c: C, t: number) {
    fill(c, "#030708");
    c.globalAlpha = ease((3.3 - t) * 2);
    this.sprite(c, "icon", 640, 288, 139);
    text(c, "L E A T H M I N D", 640, 367, 48);
    c.globalAlpha = ease((t - 3) * 2);
    text(c, "SIX LOST SCROLLS", 640, 349, 60);
    c.globalAlpha = 1;
    c.fillStyle = "#ab8747";
    c.fillRect(547, 405, 186, 1);
  }
  study(c: C, t: number, quiet: boolean) {
    this.panel(c, 1);
    fill(c, "#041328", 0.39);
    c.save();
    c.beginPath();
    c.rect(802, 0, 478, 285);
    c.clip();
    if (!quiet) rain(c, t, 360);
    c.restore();
    light(c, 1184, 267, 155 + sin(t * 14) * 7, "#ff941f");

    light(c, 868, 424, 9 + sin(5 * t) * 2, "#fe2504");
    if (t > 7) light(c, 478, 600, 240 * ease((t - 7) / 16) + 2, "#d99230");
  }
  region(c: C, i: number, k: number, t: number) {
    c.save();
    const bg = ["hall", "tanks", "regatta", "ravine", "baori", "solar"][i];
    fill(c, "#142328");
    this.image(c, bg);
    if (i === 0) {
      for (let j = 0; j < 4; j++) {
        let x = 330 + 206 * j;
        this.sprite(
          c,
          (["amber", "violet", "sapphire", "emerald"] as const)[j],
          x,
          610,
          340,
        );
        light(c, x, 427, 73 + 42 * sin(t * 7 - j * 1.8));
      }
      fill(c, "#d39753", 0.15);
    } else if (i === 1) {
      const img = this.im.tanks;
      if (img?.naturalWidth) {
        // Magnify the real stepped reservoir and reveal the moving water from its floor.
        for (let a = 0; a < 2; a++) {
          c.save();
          c.translate(640, 0);
          if (!a) c.scale(-1, 1);
          const w = img.width * 0.31;
          c.drawImage(img, 0, 0, w, img.height, 0, 0, 640, 720);
          const y = 601 - ease(k * 1.24) * 458;
          c.fillStyle = "#b78046";
          c.fillRect(0, 137, 346, y - 137);
          for (let j = 0; j < 9; j++) {
            c.fillStyle = "#75432388";
            c.fillRect(
              0,
              142 + j * 51,
              346,
              Math.min(6, Math.max(0, y - 142 - j * 51)),
            );
          }
          for (let j = 0; j < 14; j++) {
            c.fillStyle = "#fff9c6bb";
            c.fillRect(12 + j * 23, y + 4 * sin(j * 12 + t * 5), 24, 3);
          }
          c.restore();
        }
      }
      fill(c, "#d9fff3", 0.12);
    } else if (i === 2) {
      for (let side of [-1, 1]) {
        c.fillStyle = "#e0fffd99";
        for (let j = 0; j < 104; j++) {
          const u = (j * 0.013 + t * 0.63) % 1;
          c.fillRect(
            640 + side * (102 + u * 222 + sin(j * 26) * 23),
            298 + u * 462 + sin(j) * 35,
            8,
            3,
          );
        }
      }
      this.image(c, "crew", 377, 226 - 125 * k, 526, 650);
      rain(c, t);
      fill(c, "#0b633b", 0.21);
    } else if (i === 3) {
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        for (let x = 280; x < 282 + 790 * ease(k * 1.32 - j * 0.075); x += 3)
          c.lineTo(
            x,
            392 + 47 * sin((x - 280) * 0.004) + 14 * sin(x * 0.028 + j * 1.3),
          );
        c.strokeStyle = ["#613f18", "#855b23", "#bb8c32", "#81ab36", "#ede95f"][
          j
        ];
        c.lineWidth = 12 - j;
        c.stroke();
      }
      light(c, 280 + 790 * ease(k * 1.32), 413, 72, "#c4dd45");
    } else if (i === 4) {
      fill(c, "#221434", 0.47);
      c.shadowColor = "#1c0c24";
      c.shadowOffsetX = 47;
      c.shadowOffsetY = 27;
      c.shadowBlur = 12;
      c.translate(646, 310);
      c.rotate(sin(t * 4) * 0.055);
      for (const x of [-239, -65, 70, 236]) {
        c.fillStyle = "#ffdf9a";
        c.fillRect(x, -400, 2, 318);
      }
      this.image(c, "dolls", -340, -229, 680, 462);
    } else {
      light(c, 1024, 328, 67 + 195 * k);
      for (let j = 0; j < 12; j++) {
        c.save();
        c.translate(1024, 328);
        c.rotate((j * PI) / 6 + t * 0.22);
        c.fillStyle = "#ffe9a8ab";
        c.fillRect(24, 0, 167 * k, 2);
        c.restore();
      }
    }
    c.restore();
  }
  private mix?: HTMLCanvasElement;
  cold(c: C, t: number, quiet: boolean, still: boolean) {
    if (still) return this.original(c, t, true, true);
    // Both sides of a dissolve keep moving, including when the clock jumps on resume.
    const cuts = [
      0, 3.42, 7.64, 10.65, 13.65, 18.15, 21.3, 24.28, 26.86, 30.99, 33.82, 38,
      40.75, 43.5, 46.25, 49, 51.75, 54.5, 60.10, 64, 67.92, 75.32, 77.6,
    ];
    let i = 0;
    while (i < cuts.length - 2 && t >= cuts[i + 1]) i++;
    const length = quiet ? 0.9 : i >= 11 && i < 17 ? 0.58 : 0.74;
    const render = (ctx: C, j: number) => {
      const start = cuts[j],
        end = cuts[j + 1];
      const k = ease((t - start) / (end - start + length));
      ctx.save();
      const zoom = (z: number, x: number, y: number) => {
        if (quiet) return;
        ctx.translate(x, y);
        ctx.scale(z, z);
        ctx.translate(-x, -y);
      };
      const portrait = [1, 4, 7, 8, 9, 20].includes(j);
      if (portrait) {
        const split = j === 9;
        const chotu = j === 8;
        const clock = quiet ? (start + end) * 0.5 : t;
        fill(ctx, "#121826");
        const img = this.im.story;
        if (img?.naturalWidth) {
          ctx.save();
          if (chotu) {
            ctx.translate(1280, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(img, 1350, 0, 319, 334, 560 - 25 * k, 0, 750, 784);
          ctx.drawImage(img, 838, 0, 132, 331, 0, 0, 292, 732);
          ctx.restore();
        }
        const edge = ctx.createLinearGradient(0, 0, 1280, 0);
        edge.addColorStop(0, "#081421c0");
        edge.addColorStop(0.23, "#0e1421");
        edge.addColorStop(0.45, "#161322");
        edge.addColorStop(0.8, "#07122685");
        edge.addColorStop(1, "#1e0c1699");
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, 1280, 720);
        if (!quiet) rain(ctx, t, 80);
        if (chotu) {
          // Reverse angle on the shelf. The lamp side is now camera left.
          fill(ctx, "#081522", 0.66);
          light(ctx, 272, 305, 280, "#8b4618");
          zoom(1 + 0.065 * k, 800, 280);
          bird(ctx, this.im, clock);
        } else {
          const x = split ? 327 : j === 7 ? 550 : 448;
          const scale = split ? 1.22 : j === 7 ? 1.82 : j === 4 ? 1.47 : 1.32;
          light(ctx, 791, 379, 392, "#70381e");
          closeUp(ctx, this.im, clock, x, 297, scale + (quiet ? 0 : k * 0.13));
          if (split) {
            const p = tear(640, clock);
            ctx.save();
            const mask = new Path2D(p);
            mask.lineTo(1280, 720);
            mask.lineTo(1280, 0);
            mask.closePath();
            ctx.clip(mask);
            this.image(ctx, "vista", -38 * k, 0, 1340, 754);
            closeUp(
              ctx,
              this.im,
              clock,
              1280 - x,
              297,
              scale + (quiet ? 0 : k * 0.13),
              true,
            );
            fill(ctx, "#e29028", 0.12);
            ctx.restore();
            if (!quiet) seam(ctx, p);
          }
          light(ctx, split ? 641 : 850, 548, 248, "#944e17");
        }
      } else if (j >= 11 && j <= 16) {
        const n = j - 11;
        const focus = [
          [600, 390],
          [630, 412],
          [667, 273],
          [672, 419],
          [625, 338],
          [1055, 327],
        ][n];
        zoom(1.02 + 0.1 * (n % 2 ? 1 - k : k), focus[0], focus[1]);
        this.region(ctx, n, quiet ? 0.7 : k, quiet ? 0 : t);
      } else {
        if (j === 0) zoom(1.16 - 0.16 * k, 1012, 258);
        if (j === 2) zoom(1.78 + 0.24 * k, 816, 408);
        if (j === 3) zoom(1.17 - 0.16 * k, 375, 254);
        if (j === 5) zoom(1.36 + 0.2 * k, 1086, 232);
        if (j === 6) zoom(1.6 + 0.38 * k, 431, 608);
        if (j === 10) zoom(1.18 - 0.15 * k, 640, 335);
        if (j === 17) zoom(1.19 - 0.19 * k, 473, 240);
        if (j === 18) zoom(1.82 + 0.37 * k, 653, 197);
        if (j === 19) zoom(1.1 + 0.28 * k, 644, 168);
        if (j === 21) zoom(1.07 + 0.07 * k, 460, 314);
        this.original(ctx, Math.min(end - 0.002, t), quiet, false);
      }
      ctx.restore();
    };
    if (i && t < cuts[i] + length) {
      render(c, i - 1);
      if (!this.mix) {
        this.mix = document.createElement("canvas");
        this.mix.width = 1280;
        this.mix.height = 720;
      }
      const b = this.mix.getContext("2d")!;
      b.clearRect(0, 0, 1280, 720);
      render(b, i);
      c.save();
      c.globalAlpha = ease((t - cuts[i]) / length);
      c.drawImage(this.mix, 0, 0);
      c.restore();
    } else render(c, i);
    const vignette = c.createRadialGradient(640, 337, 287, 640, 337, 740);
    vignette.addColorStop(0, "#100c1b00");
    vignette.addColorStop(1, "#03081490");
    c.fillStyle = vignette;
    c.fillRect(0, 0, 1280, 720);
    if (t > 76.6) fill(c, "#000", ease((t - 76.6) / 0.88));
  }
  private original(c: C, t: number, quiet: boolean, still: boolean) {
    if (still) {
      t =
        [3, 10, 22, 32, 39, 42, 45, 47, 50, 53, 59, 66, 70, 73]
          .filter((v) => v <= t)
          .at(-1) ?? 3;
      quiet = true;
    }
    const clock = quiet ? 0 : t;
    const time = still ? Math.floor(t / 3) * 3 : t;
    fill(c, "#071016");
    if (t < 38 || t >= 68) {
      this.study(c, clock, quiet);
      if (t >= 28 && t < 38) {
        const progress = ease((t - 28) / 2);
        // Pan to the lamp and recorder side of cue 01 before the two live figures meet.
        c.save();
        c.globalAlpha = progress;
        const img = this.im.story;
        if (img?.naturalWidth)
          c.drawImage(img, 1355, 28, 316, 328, 0, 0, 693, 720);
        fill(c, "#001923", 0.27);
        c.restore();
        const path = tear(
          1288 - 648 * progress + sin(clock * 2) * 17 - 44 * ease((t - 36) / 2),
          clock,
        );
        c.save();
        if (!quiet) {
          const half = new Path2D(path);
          half.lineTo(1320, 720);
          half.lineTo(1320, 0);
          half.closePath();
          c.clip(half);
        } else c.globalAlpha = progress * 0.65;
        this.image(c, "vista");
        this.image(c, "karnataka-wash", 695, 60, 570, 460);
        c.restore();
        if (!quiet) seam(c, path);
        fill(c, "#06132a", progress * 0.46);
        c.save();
        c.globalAlpha = progress * (1 - ease((t - 37.8) / 0.9));
        if (!quiet) {
          reach(c, this.im, t, false);
          reach(c, this.im, t, true);
        } else {
          this.sprite(c, "interact", 459, 642, 419);
          this.sprite(c, "interact", 821, 642, 419, true);
        }
        light(c, 642, 277, 52 + 122 * ease((t - 35) / 1.4));
        c.restore();
      }
      if (t >= 68) {
        const k = quiet ? 0.55 : ease((time - 69) / 2);
        const lift = ease((t - 69.45) / 0.8);
        c.save();
        c.translate(466 + 70 * k, 626 - 176 * k);
        c.rotate(-k * 0.13);
        c.globalAlpha = 1 - lift;
        this.image(c, "journal", -225, -117, 450, 226);
        this.sprite(c, "icon", 98, 44, 90);
        c.restore();
        if (lift) {
          // Reuse the painted journal-holding pose for the cut back from the desk.
          c.save();
          c.globalAlpha = lift;
          const img = this.im.story;
          if (img?.naturalWidth) {
            // Keep the window, shelf and Chotu at their original proportions.
            c.fillStyle = "#131722";
            c.fillRect(0, 0, 1280, 720);
            c.drawImage(img, 838, 0, 137, 300, 0, 0, 329, 720);
            c.drawImage(img, 1340, 19, 331, 327, 551, 0, 729, 720);
            const edge = c.createLinearGradient(185, 0, 727, 0);
            edge.addColorStop(0, "#13172200");
            edge.addColorStop(0.26, "#131722");
            edge.addColorStop(0.68, "#131722");
            edge.addColorStop(1, "#13172200");
            c.fillStyle = edge;
            c.fillRect(185, 0, 542, 720);
          }
          fill(c, "#101426", 0.59);
          light(c, 495, 297, 274, "#bd6728");
          const pose = this.im.meeramotes;
          if (pose?.naturalWidth) {
            const w = pose.width / 4,
              h = pose.height / 4;
            c.drawImage(pose, 0, h * 2, w, h, 138, 45 + 32 * (1 - k), 666, 668);
          }
          light(c, 520, 306, 93, "#d69937");
          c.restore();
        }
        if (still) fill(c, "#000", ease(t - 75.6));
      }
    } else if (t < 54.5) {
      const i = Math.floor((t - 38) / 2.75),
        k = ((t - 38) % 2.75) / 2.75;
      if (quiet) {
        if (i) this.region(c, i - 1, 0.65, 0);
        else this.study(c, 0, true);
        c.save();
        c.globalAlpha = ease(k * 3);
        this.region(c, i, 0.68, 0);
        c.restore();
      } else {
        this.region(c, i, k, clock);
        const x = 1270 - 1320 * ease(k * 2.4);
        if (x > 0) {
          const path = tear(x, clock);
          c.save();
          const mask = new Path2D(path);
          mask.lineTo(-80, 720);
          mask.lineTo(-80, 0);
          mask.closePath();
          c.clip(mask);
          this.image(c, hub.houses[i].facade.sketched, 0, 0, 1280, 740);
          fill(c, "#e1bb7c", 0.14);
          c.restore();
          seam(c, path);
        }
      }
    } else if (t < 64) {
      c.save();
      c.filter = "sepia(.75) contrast(1.3)";
      this.panel(c, 0);
      c.restore();
      if (!quiet && t >= 59.5) {
        const a = speech(t);
        c.save();
        c.translate(690, 225);
        c.rotate(0.25);
        c.beginPath();
        c.ellipse(0, 1, 14, 2 + 6 * a, 0, 0, 2 * PI);
        c.fillStyle = "#260f06";
        c.fill();
        c.clip();
        c.fillStyle = "#f9d8a9";
        c.fillRect(-5, -5, 16, 4);
        c.restore();
      }
      const shade = c.createLinearGradient(0, 350, 0, 635);
      shade.addColorStop(0, "#210e0400");
      shade.addColorStop(1, "#250f08");
      c.fillStyle = shade;
      c.fillRect(0, 320, 1280, 400);
      for (let j = 0; j < 52; j++)
        light(
          c,
          (j * 113 + sin(clock + j) * 18) % 1280,
          712 - ((clock * 44 + j * 47) % 620),
          4 + (j % 5),
          "#e47521",
        );
      c.save();
      c.shadowColor = "#130a07";
      c.shadowBlur = 9;
      c.globalAlpha = quiet ? 1 : 1 - ease((t - 59.65) / 0.72);
      text(c, "N A L A N D A     /     1 1 9 3", 640, 101, 29);
      c.restore();
      for (let j = 0; j < 6; j++) {
        const k = quiet ? 0.6 : ease((t - 55 - j * 0.4) / 5);
        const x = 638 + (j - 2.5) * (22 + k * 191),
          y = 571 - 55 * k + 37 * (j % 2);
        c.save();
        c.globalAlpha = quiet
          ? 1
          : ease((t - 55 - j * 0.4) * 2) * (1 - ease((t - 59.65) / 0.72));
        c.save();
        c.filter = "brightness(.11) sepia(1)";
        this.sprite(c, j % 2 ? "guideIdle" : "guideShow", x, y, 123, j < 3);
        c.restore();
        this.sprite(c, "scroll", x, y - 36, 35);
        c.restore();
      }
    } else {
      this.panel(c, 1);
      fill(c, "#100b18", 0.84);
      light(c, 680, 254, 370, "#b41f08");
      c.save();
      c.filter = "brightness(0)";
      this.image(c, "collectorcast", 366, 35, 579, 886);
      c.restore();
      if (!quiet)
        seam(
          c,
          tear(823 + sin(t * 15) * 14 - 955 * ease((t - 67.4) / 0.6), clock),
          true,
        );
    }
    if (still)
      for (const cut of [38, 54.5, 64, 68])
        fill(c, "#172128", 1 - Math.abs(t - cut) * 2);
    if (t < 1) fill(c, "#000", 1 - ease(t));
  }

  book(c: C, t: number, quiet: boolean) {
    fill(c, "#e8c78d");
    const dx = quiet ? 0 : sin(t * 0.34) * 3;
    this.image(c, "journal", -5 + dx, -3, 1290, 726);
    if (!quiet) {
      c.save();
      c.beginPath();
      c.rect(72, 86, 562, 540);
      c.clip();
      c.globalAlpha = 0.63;
      rain(c, t);
      c.restore();
      c.save();
      c.globalAlpha = 0.46;
      seam(c, tear(638, t * 0.4));
      c.restore();
    }
  }
  right(c: C) {
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j <= 54; j++) {
        const a = j * 9.5,
          b = 4 * sin(j * 458 + i * 4) + 2 * cos(j * 0.812);
        const x = [672 + a, 1185 + b, 1185 - a, 672 + b][i],
          y = [107 + b, 107 + a, 620 + b, 620 - a][i];
        c.lineTo(x, y);
      }
    }
    c.closePath();
    c.clip();
  }
  title(c: C, t: number, quiet: boolean) {
    const clock = quiet ? 0 : t,
      dy = sin(clock * 0.55) * 6;
    this.book(c, clock, quiet);
    c.save();
    this.right(c);
    this.image(c, "vista", 344 + dy, 79, 1050, 583);
    this.image(c, "karnataka", 843 - dy, 185, 401, 351);
    this.sprite(c, "floor", 911, 636, 152);
    this.sprite(c, "floor", 1122, 636, 152);
    this.sprite(c, "floor", 705, 636, 152);
    this.sprite(c, "bush", 882, 672, 102);
    this.sprite(c, "bush", 1183, 654, 152);
    this.sprite(
      c,
      ("idle" + ((Math.floor(clock * 5) % 6) + 1)) as keyof typeof frames,
      824 + dy,
      535,
      268,
    );
    this.sprite(
      c,
      sin(clock * 8) > 0 ? "up" : "down",
      967,
      276 + dy * 2,
      77,
      true,
    );
    light(c, 725, 264, 89);
    c.restore();
    const k = quiet ? 1 : clamp(t / 3.4);
    const g = c.createLinearGradient(133, 0, 579, 0);
    colors.forEach((v, i) => g.addColorStop(i / 5, v));
    c.save();
    c.globalAlpha = quiet ? ease(t / 2) : 1;
    text(c, "✦     T H E     ✦", 354, 169, 23, "#82451f");
    for (const [i, word] of ["Six Lost", "Scrolls"].entries()) {
      const y = 268 + i * 99;
      c.font = "bold " + (i ? 114 : 104) + "px Georgia";
      c.textAlign = "center";
      const w = c.measureText(word).width;
      c.save();
      c.beginPath();
      for (let j = 0; j < word.length; j++) {
        const p = clamp(k * 16 - i * 7 - j);
        const left = 354 - w / 2 + c.measureText(word.slice(0, j)).width;
        const width = c.measureText(word[j]).width;
        for (let n = 0; n < 8; n++)
          c.rect(
            left + (n * width) / 8,
            y - 92,
            width / 8 + 1,
            110 * clamp(p * 1.5 - n * 0.065),
          );
      }
      c.clip();
      c.fillStyle = "#382019";
      c.fillText(word, 354, y);
      c.globalAlpha *= ease((t - 2.7) / 1.45);
      c.fillStyle = g;
      c.fillText(word, 354, y);
      c.restore();
    }
    c.fillStyle = "#9b5c32";
    c.fillRect(198, 402, 312, 1);
    this.sprite(c, "icon", 354, 428, 50);
    c.restore();
  }
  primer(c: C, t: number, quiet: boolean) {
    const i = Math.min(5, Math.floor(t / 10)),
      clock = quiet ? 0 : t;
    this.book(c, clock, quiet);
    const rise = sin(clock * 2) * 6;
    if (i === 0) {
      c.save();
      this.right(c);
      this.image(c, "mapsky", 668, 107, 765, 514);
      light(c, 1050, 232, 90 + rise);
      c.restore();
    } else if (i === 1) {
      for (let j = 0; j < 6; j++) {
        let x = 767 + (j % 3) * 166,
          y = 292 + Math.floor(j / 3) * 229 + sin(clock * 2 + j) * 5;
        if (!j) this.sprite(c, "guideIdle", x, y, 147);
        else {
          const img = this.im[j === 2 ? "opponents" : "lanekeepers"],
            n = [0, 0, 0, 1, 2, 3][j];
          if (img?.naturalWidth)
            c.drawImage(
              img,
              ((n % 2) * img.width) / 2,
              (Math.floor(n / 2) * img.height) / 2,
              img.width / 2,
              img.height / 2,
              x - 79,
              y - 158,
              158,
              158,
            );
        }
        text(c, hub.houses[j].state, x, y + 29, 19, colors[j]);
      }
    } else if (i === 2) {
      hub.houses.forEach((h, j) => {
        let x = 762 + (j % 3) * 165,
          y = 241 + Math.floor(j / 3) * 206;
        c.beginPath();
        c.arc(x, y, 53 + sin(clock * 2 + j) * 3, 0, PI * 2);
        c.strokeStyle = colors[j];
        c.lineWidth = 2;
        c.stroke();
        text(c, h.icon, x, y + 17, 55, colors[j]);
        text(c, h.power, x, y + 95, 19, colors[j]);
      });
    } else if (i === 3) {
      this.sprite(
        c,
        quiet ? "perch" : sin(clock * 9) > 0 ? "up" : "down",
        910,
        423 + rise,
        233,
        true,
      );
      text(c, "[ H ]    Call Chotu", 929, 514, 28, "#704221");
    } else if (i === 4) {
      this.image(c, "treehub", 754, 134, 374, 324);
      this.sprite(c, "idle1", 952, 503, 118);
      this.sprite(c, "perch", 1001, 298 + rise, 57);
      text(c, "Journal Lane", 928, 552, 27, "#744522");
    } else {
      this.image(c, "studyhouse", 707, 173 + rise, 445, 328);
      light(c, 928, 414, 85 + rise);
      text(c, "Dadu’s study", 928, 554, 27, "#744522");
    }
    if (!quiet && i > 0 && t % 10 < 0.65) {
      const k = ease((t % 10) / 0.65);
      c.fillStyle = "#f9dfa8";
      c.shadowColor = "#45220c";
      c.shadowBlur = 28;
      c.beginPath();
      c.moveTo(640, 71);
      c.lineTo(1190 - k * 1120, 83 + sin(k * PI) * 39);
      c.lineTo(1190 - k * 1120, 630);
      c.lineTo(640, 653);
      c.fill();
    }
  }
}
