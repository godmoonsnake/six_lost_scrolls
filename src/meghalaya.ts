import {miss, notes} from "./observations";
import type { Hooks } from "./desert";
const films: Record<number, string[][]> = {
  0: [
    [
      "IV  •  Meghalaya",
      "Inside the captain’s prize bag, Meera found a map. A red line ran through the Khasi Hills. It ended at a drawing of a hollow tree.",
    ],
    [
      "Bah Kyn",
      "Careful! That little root is the start of a bridge. My great-great-grandfather started the one behind us.",
    ],
    ["Meera", "You might never get to walk across this one."],
    ["Bah Kyn", "Someone will."],
    [
      "Grandmother",
      "Hear that grinding? The Collector’s men are cutting a road to the hollow tree. Close your eyes, Meera. I’ll show you how a forest crosses a river.",
    ],
  ],
  5: [
    [
      "Chotu",
      "The motor’s stopped! Wait … that’s smoke. The Lieutenant’s on the old bridge!",
    ],
    [
      "The Lieutenant",
      "Tell the Collector I found his scroll. Burn the crossing behind me.",
    ],
    [
      "Bah Kyn",
      "The younger roots are still alive! Follow the buds. I’ll bring help.",
    ],
  ],
  7: [
    [
      "At the cliff",
      "The rock gives way under the Lieutenant. Meera throws him a vine. For a moment neither of them moves.",
    ],
    ["The Lieutenant", "You could have left me there."],
    ["Meera", "And who’d tell your boss he lost?"],
    [
      "The hollow tree",
      "He disappears into the rain. Where Meera tied the rescue vine, the old roots gently part.",
    ],
    [
      "Chotu",
      "Trees that grow bridges. Humans used to be so clever. What happened?",
    ],
    ["Meera", "We forgot."],
  ],
};
const tasks: Record<number, string[]> = {
  1: [
    "10  •  The first strand",
    "Hard • Guide roots across both numbered buds. W angles up, D goes straight, S angles down. A unwinds. Straight costs one sap, diagonals two. Reach the far bank in 18 seconds.",
  ],
  2: [
    "10  •  The monsoon braid",
    "Hard • Touch all four buds in 16 seconds with exactly 18 sap. Red thorns block a knot. Aim a column ahead with W, D or S. A unwinds. The clock starts on your first move.",
  ],
  3: [
    "The cutters’ trail",
    "Run right with D. Jump gaps with W or Space. Slide under hanging thorns with S. Use Kerala’s Strength with F beside the fallen log. Reach the falls.",
  ],
  4: [
    "11  •  Behind the falls",
    "Hard • A, W or D reaches left, straight or right. Blue ice drains grip faster. At a white torrent, press S to brace before moving. Space swings from vines. F frees the bird and stops the motor. Moss restores grip.",
  ],
  6: [
    "12  •  The burning span",
    "Hard • Hold D. Jump with W, slide with S. Press Q beside green buds to weave, F at purple knots to swing. The bridge collapses behind you. Reach the moss arch for a checkpoint.",
  ],
  8: [
    "Patience  •  Root Call",
    "Walk to the glowing bed and press Q to raise a ladder. Climb with W, then use Q again beside the upper bud to span the ravine.",
  ],
};
const directions: Record<string, number> = { up: -1, right: 0, down: 1 };
const buds = [11, 43, 61, 83],
  thorns = [10, 24, 30, 44, 54, 62, 70, 82, 93];
const atKnot = (i: number, lane: number, total: number) => [
  352 + (i * 672) / total,
  367 + (lane - 2) * 77 - 15 * Math.sin((i * Math.PI) / total),
];
const knot = (i: number, lane: number) => 10 * i + lane;
const flooded = [7, 12, 17, 22, 27];
const gaps = [
  [520, 665],
  [1200, 1560],
  [1990, 2130],
  [2920, 3290],
  [3730, 3880],
  [4440, 4830],
  [5270, 5450],
  [5790, 6130],
  [6530, 6730],
  [6920, 7180],
];
const spikes = [945, 1740, 3470, 4120, 5020, 6280, 7330];
const swings = [2920, 5790];
const steps = [
  [3],
  [2, 4],
  [1, 3],
  [2, 4],
  [2, 4],
  [6],
  [5, 6],
  [4, 6],
  [3, 5],
  [2, 4],
  [0],
  [0, 1],
  [1, 2],
  [2, 3],
  [3],
  [5],
  [4, 6],
  [3, 5],
  [2, 4],
  [3],
  [1],
  [2, 1],
  [3, 2],
  [2, 4],
  [3],
  [5],
  [4, 6],
  [3, 5],
  [4],
  [5],
  [6],
];
const vineRows = [4, 9, 14, 19, 24],
  restRows = [0, 5, 10, 15, 20, 25, 30];
const pos = (n: number) => [220 + (n % 9) * 105, 167 + Math.floor(n / 9) * 93];
const near = (a: number, b: number, r = 80) => Math.abs(a - b) <= r;
export class Meghalaya {
  constructor(private h: Hooks) {}
  get p() {
    return this.h.save.mountain;
  }
  get puzzle() {
    return this.p === 1 || this.p === 2;
  }
  castTime = 0;
  hearts = 3;
  brace = false;
  get run() {
    return this.p === 6;
  }
  get end() {
    return this.run ? 7690 : this.p === 8 ? 1090 : 2250;
  }
  get wet() {
    return (
      !restRows.includes(this.row) &&
      !vineRows.includes(this.row) &&
      (this.row + this.col) % 2 === 1
    );
  }
  get capacity() {
    return 5.6 * (this.h.save.strength ? 1.1 : 1);
  }
  path = [2];
  time = 0;
  elapsed = 0;
  page = 0;
  brief = false;
  won = false;
  failed = "";
  note = "";
  until = 0;
  hint = -1;
  x = 100;
  y = 490;
  vy = 0;
  sliding = 0;
  moving = 0;
  casting = 0;
  facing = false;
  burn = -455;
  checkpoint = 0;
  started = false;
  grown = new Set<number>();
  broken = false;
  bird = false;
  ladder = false;
  row = 0;
  col = 3;
  grip = 4;
  leap = 0;
  from = 3;
  lift = 0;
  shake = 0;
  reset(keep = false) {
    if (!keep) this.checkpoint = 0;
    this.x = this.run && this.checkpoint ? 3570 : this.run ? 100 : 215;
    this.burn = this.x - 298;
    this.y = 490;
    this.started = this.broken = this.ladder = this.facing = this.won = false;
    this.grown.clear();
    if (this.x > 2000) this.grown.add(1200);
    if (this.x > 3500) this.grown.add(2920);
    this.time =
      this.elapsed =
      this.page =
      this.vy =
      this.sliding =
      this.moving =
      this.casting =
      this.leap =
      this.lift =
      this.shake =
        0;
    this.row = this.p === 4 ? this.checkpoint : 0;
    this.col = steps[this.row][0];
    this.grip = this.capacity;
    this.bird = this.row >= 10;
    this.brief = !!tasks[this.p] && !keep;
    this.failed = this.note = "";
    this.hearts = 3;
    this.brace = false;
    this.path = [2];
    this.hint = -1;
    document.body.dataset.distance = String(this.x);
    this.h.held.clear();
    this.h.refresh();
  }
  change(n: number) {
    if ((this.won) && this.h.advanceDemo?.()) return;
    this.h.save.mountain = n;
    if (n === 8) this.h.save.roots = true;
    this.h.commit();
    this.reset();
  }
  say(msg: string) {
    if(msg.startsWith("No anchor"))miss("anchor");
    if(msg.startsWith("Sap exhausted"))miss("sap");
    if(msg.startsWith("Missed a bud"))miss("bud");
    if(msg.includes("Brace against"))miss("torrent");
    if(msg.startsWith("No handhold"))miss("hold");
    if(msg.startsWith("Stand beside"))miss("grow");
    this.note = msg;
    this.until = this.time + 2.1;
  }
  lose(msg: string) {
    if(this.puzzle)miss("rain",this.count+" buds reached.");
    else if(this.p===4)miss(this.wet?"ice":"grip","Row "+this.row+".");
    else miss(msg.startsWith("The fire")?"burn":msg.startsWith("Thorns")?"thorn":"branch");
    if (--this.hearts > 0) {
      let lives = this.hearts;
      this.reset(true);
      this.hearts = lives;
      this.say(msg);
      this.h.sound("retry");
      return;
    }
    this.failed = msg;
    this.h.sound("retry");
    this.h.refresh();
  }
  win() {
    this.h.reward?.(this.p);
    this.won = true;
    this.h.sound("door");
    this.h.refresh();
  }
  ui() {
    let b = this.h.btn,
      p = this.p,
      story = films[p];
    document.body.dataset.part = String(p);
    document.body.dataset.state = this.failed
      ? "retry"
      : this.won
        ? "portal"
        : this.brief
          ? "brief"
          : story
            ? "story"
            : p === 9
              ? "journal"
              : "active";
    const dialog = ([title, msg]: string[], buttons: string) =>
      '<section class="dialog"><small>' +
      title +
      "</small><p>" +
      msg +
      '</p><div class="row">' +
      buttons +
      "</div></section>";
    const bottom = (s: string) => '<div class="bottom">' + s + "</div>";
    if (p === 9)
      return (
        '<section class="paper"><small>IV  •  Meghalaya</small><h2>Patience</h2><p>Khasi and Jaintia communities guide the roots of rubber fig trees into living bridges. It takes years of care. Our instant Root Call is magic.</p><p>Next • The puppets of Abhaneri</p><div class="row"><a target="_blank" rel="noopener" href="https://rc-www.meghalayatourism.in/experiences-4/living-root-bridges/">Meghalaya Tourism ↗</a>' +
        b("Replay IV", "replay4") +
        b("Abhaneri ›", "well", true) +
        b("Title", "title") +
        "</div></section>"
      );
    if (story)
      return dialog(
        story[this.page],
        b("Continue  [E]", "use", true) + b("Skip scene", "skip"),
      );
    if (this.failed)
      return dialog(
        [tasks[p][0], this.failed],
        b("Retry  [E]", "use", true) +
          b("Slower pace " + (this.h.save.slow ? "✓" : ""), "slow"),
      );
    if (this.brief) return dialog(tasks[p], b("Begin  [E]", "use", true));
    if (this.won)
      return bottom(
        b(
          [
            "",
            "Weave the bridge",
            "Cross the gorge",
            "Climb",
            "Follow the smoke",
            "",
            "The hollow tree",
            "",
            "Journal",
          ][p] + "  •  Enter gateway [E]",
          "use",
          true,
        ),
      );
    if (!window.matchMedia("(any-pointer: coarse)").matches) return "";
    return bottom(
      b("A ◀", "left") +
        b("W ▲", "up") +
        b("D ▶", "right") +
        (p === 4
          ? b("Swing", "jump") + b("Brace S", "down")
          : b("S ▼", "down")) +
        (this.puzzle
          ? b("Undo R", "undo") + b("Hint H", "hint")
          : this.run || p === 8
            ? b("Grow Q", "grow", true) +
              (this.run ? b("Swing F", "force") : "")
            : b(p === 4 ? "Rescue / Stop F" : "Strength F", "force", true)),
    );
  }
  point(x: number, y: number) {
    if (this.won && x > 850) return this.input("use");
    if (!this.puzzle || this.brief || this.failed || this.won) return;
    for (const [a, d] of Object.entries(directions)) {
      let [u, v] = atKnot(this.path.length, this.path.at(-1)! + d, this.length);
      if (near(x, u, 32) && near(y, v, 34)) return this.input(a);
    }
  }
  input(a: string) {
    if (!a) return;
    if (this.p === 9) {
      if (a === "replay4") this.change(0);
      return;
    }
    if (this.failed || this.won || this.brief || films[this.p]) {
      if (a === "skip" && films[this.p]) return this.change(this.p + 1);
      if (a !== "use") return;
      this.h.sound("ui");
      if (this.failed) return this.reset(true);
      if (this.brief) {
        this.brief = false;
        this.h.held.clear();
        return this.h.refresh();
      }
      if (this.won || ++this.page >= films[this.p].length)
        return this.change(this.p + 1);
      this.time = 0;
      return this.h.refresh();
    }
    if (this.puzzle) return this.weave(a);
    if (this.p === 4) return this.climb(a);
    if (a === "down" && this.p !== 8 && !this.vy) {
      this.sliding = 0.47;
      this.h.sound("slide");
    }
    if ((a === "jump" || a === "up") && !this.vy && this.p !== 8) {
      this.sliding = 0;
      this.vy = -650;
      this.h.sound("jump");
    }
    if (a === "force" && this.p === 3 && near(this.x, 1130, 148)) {
      this.broken = true;
      this.casting = 0.35;
      this.h.sound("break");
    }
    if (a === "force" && this.run) {
      let vine = swings.find((x) => this.x >= x - 180 && this.x <= x);
      if (vine) {
        this.grown.add(vine);
        this.h.sound("swish");
        this.sliding = 0;
      }
      return;
    }
    if (a === "grow" && (this.run || this.p === 8)) {
      if (this.p === 8 && this.y > 290 && near(this.x, 380, 96)) {
        this.ladder = true;
        this.h.sound("echo");
        return this.say("Hold W to climb");
      }
      let gap =
        this.p === 8
          ? this.y <= 300 && near(this.x, 595, 130)
            ? 620
            : 0
          : gaps.find(
              ([l, r]) =>
                !swings.includes(l) &&
                r - l > 200 &&
                this.x >= l - 205 &&
                this.x <= l,
            )?.[0];
      if (!gap) return this.say("Stand beside a green bud");
      this.grown.add(gap);
      this.casting = 0.32;
      this.h.sound("echo");
    }
  }
  get length() {
    return this.p === 1 ? 6 : 10;
  }
  get targets() {
    return this.p === 1 ? [21, 43] : buds;
  }
  get sap() {
    return (
      (this.p === 1 ? 10 : 18) -
      this.path.reduce(
        (s, l, i) => (i ? s + 1 + Math.abs(l - this.path[i - 1]) : 0),
        0,
      )
    );
  }
  get count() {
    return this.path.filter((l, i) => this.targets.includes(knot(i, l))).length;
  }
  get lanes() {
    let i = this.path.length;
    return Array.from({ length: 5 }, (_, n) => n).filter(
      (l) =>
        Math.abs(l - 2) <= Math.min(i, this.length - i) &&
        !(this.p === 2 && thorns.includes(knot(i, l))),
    );
  }
  weave(a: string) {
    if (a === "left" || a === "undo") {
      if (this.path.length > 1) this.path.pop();
      this.hint = -1;
      return;
    }
    if (a === "hint") {
      return this.say("Reach the next marked bud • diagonals cost two");
    }
    if (!(a in directions)) return;
    const i = this.path.length,
      l = this.path.at(-1)! + directions[a];
    if (!this.lanes.includes(l)) return this.say("No anchor there • A unwinds");
    if (this.sap < 1 + Math.abs(directions[a]))
      return this.say("Sap exhausted • unwind with A");
    if (i === this.length && this.count < this.targets.length)
      return this.say("Missed a bud • retrace with A");
    this.path.push(l);
    this.started = true;
    this.castTime = this.time;
    this.hint = -1;
    this.h.sound(this.targets.includes(knot(i, l)) ? "reward" : "ui");
    if (i === this.length) this.win();
  }
  climb(a: string) {
    if (this.leap > 0) return;
    if ((this.row === 5 && !this.bird) || (this.row === 15 && !this.broken)) {
      if (a !== "force")
        return this.say(
          this.row === 5
            ? "F • Untie the trapped myna"
            : "F • Stop the cutters’ motor",
        );
      if (this.row === 5) this.bird = true;
      else this.broken = true;
      this.h.sound(this.row === 5 ? "reward" : "break");
      this.say(this.row === 5 ? "Fly free!" : "The saws fall silent");
      return;
    }
    if (flooded.includes(this.row) && !this.brace) {
      if (a === "down") {
        this.brace = true;
        this.h.sound("stone");
        return this.say("Braced • climb now");
      }
      this.grip -= 0.72;
      return this.say("S • Brace against the torrent");
    }
    let swing = vineRows.includes(this.row);
    if (swing && a !== "jump") return this.say("Space • Swing to the moss");
    if (!swing && !["left", "right", "up"].includes(a)) return;
    let next = swing
      ? steps[this.row + 1][0]
      : this.col + (a === "left" ? -1 : a === "right" ? 1 : 0);
    if (!steps[this.row + 1].includes(next)) {
      this.grip -= 0.42;
      this.shake = 0.16;
      return this.say("No handhold there");
    }
    this.from = this.col;
    this.col = next;
    this.row++;
    this.brace = false;
    this.leap = this.lift = swing ? 0.56 : 0.28;
    this.grip = restRows.includes(this.row)
      ? this.capacity
      : Math.max(0.15, this.grip - 0.34);
    this.h.sound(swing ? "swish" : "jump", 0.36);
  }
  get holes() {
    return this.run
      ? gaps
      : this.p === 8
        ? [[620, 970]]
        : [
            [420, 565],
            [1350, 1510],
            [1870, 2020],
          ];
  }
  get bars() {
    return this.run ? spikes : this.p === 8 ? [] : [835, 1710];
  }
  tick(dt: number) {
    dt *= this.h.save.slow ? 0.76 : 1;
    this.time += dt;
    if (this.brief || this.failed || this.won || !tasks[this.p]) return;
    if (this.started) this.elapsed += dt;
    if (this.puzzle) {
      if (this.elapsed >= (this.p === 1 ? 18 : 16))
        this.lose(
          "Rain washed the knots loose. Plan a short section before starting.",
        );
      return;
    }
    if (this.p === 4) {
      document.body.dataset.hold = String(this.leap > 0 ? -1 : this.row);
      this.shake = Math.max(0, this.shake - dt);
      if (this.leap > 0) {
        this.leap = Math.max(0, this.leap - dt);
        if (!this.leap) {
          if (this.row === 30) {
            document.body.dataset.hold = "30";
            return this.win();
          }
          if (this.row === 10 || this.row === 20) {
            this.checkpoint = this.row;
            this.say("Moss ledge • checkpoint");
          }
        }
      } else if (!restRows.includes(this.row)) {
        this.grip -= dt * (this.wet ? 1.85 : 1);
        if (this.grip <= 0)
          this.lose(
            "You slipped. Plan two holds ahead. Blue stone gives you less time.",
          );
      }
      return;
    }
    const held = this.h.held,
      dir = Number(held.has("right")) - Number(held.has("left"));
    this.moving = dir;
    if (dir) {
      this.facing = dir < 0;
      this.started = true;
    }
    this.sliding = Math.max(0, this.sliding - dt);
    this.casting = Math.max(0, this.casting - dt);
    this.x = Math.max(65, this.x + dir * dt * (this.run ? 364 : 299));
    if (this.p === 8) {
      if (this.y > 290) {
        this.x = Math.min(this.x, 400);
        if (this.ladder && near(this.x, 380, 75) && held.has("up")) {
          this.x = 380;
          this.y = Math.max(290, this.y - 190 * dt);
        } else if (this.y < 490) this.x = 380;
      } else
        this.x = Math.max(
          380,
          Math.min(this.grown.has(620) ? 1100 : 610, this.x),
        );
    } else {
      if (!this.run && !this.broken && this.x > 1050) {
        this.x = 1050;
        this.say("F • Clear the fallen trunk");
      }
      if (this.run && this.started) {
        this.burn += dt * 370;
        if (this.burn >= this.x - 28)
          return this.lose(
            "The fire caught up. Keep running while you weave with Q.",
          );
        if (!this.checkpoint && this.x >= 3570) {
          this.checkpoint = 1;
          this.say("Halfway • checkpoint");
          this.h.sound("reward");
        }
      }
      this.vy += dt * 1750;
      this.y += this.vy * dt;
      const hole = this.holes.find(
        ([l, r]) => !this.grown.has(l) && this.x > l + 8 && this.x < r - 8,
      );
      if (this.y >= 490 && this.y < 505 && !hole && this.vy > 0) {
        this.y = 490;
        this.vy = 0;
      }
      if (this.y > 635)
        return this.lose(
          "The roots gave way. Jump near the edge or use Q at a green bud.",
        );
      if (this.bars.some((n) => near(this.x, n, 33)) && !this.sliding)
        return this.lose(
          "Thorns caught your scarf. Tap S just before you pass beneath them.",
        );
    }
    document.body.dataset.distance = String(Math.round(this.x));
    if (this.x >= this.end) this.win();
  }
  draw(c: CanvasRenderingContext2D) {
    const p = this.p,
      t = this.h.save.quiet ? 0 : this.time,
      { sprite, images } = this.h;
    c.save();
    let bg =
      p === 0
        ? "keeper"
        : p === 5
          ? "blaze"
          : p === 7 || p === 9
            ? "patience"
            : p === 4
              ? "summit"
              : this.puzzle
                ? "ravine"
                : this.run
                  ? "haven"
                  : "gorge";
    let z = films[p] ? Math.min(44, t * 5) : 0;
    c.drawImage(images[bg], -z, -z * 0.56, 1280 + 2 * z, 720 + 1.12 * z);
    const line = (
      x: number,
      y: number,
      u: number,
      v: number,
      color: string,
      w: number,
    ) => {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    };
    const dot = (x: number, y: number, r: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    const text = (
      s: string,
      x: number,
      y: number,
      size = 22,
      col = "#fff3c6",
    ) => {
      c.font = "bold " + size + "px Georgia";
      c.textAlign = "center";
      c.lineWidth = 5;
      c.strokeStyle = "#092125";
      c.strokeText(s, x, y);
      c.fillStyle = col;
      c.fillText(s, x, y);
    };
    const pill = (s: string, x: number, y: number) => {
      c.font = "bold 21px Georgia";
      let w = c.measureText(s).width + 40;
      c.fillStyle = "#072428eb";
      c.beginPath();
      c.roundRect(x - w / 2, y - 27, w, 41, 18);
      c.fill();
      text(s, x, y, 21);
    };
    const leaf = (x: number, y: number, j: number) => {
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(j * 92) * 1.1);
      c.fillStyle = j % 2 ? "#82bc38" : "#368540";
      c.beginPath();
      c.ellipse(0, 0, 13, 5, 0, 0, 7);
      c.fill();
      line(-10, 0, 9, 0, "#cff064", 1);
      c.restore();
    };
    const root = (x: number, y: number, u: number, v: number, width = 1) => {
      const len = Math.hypot(u - x, v - y);
      if (len < 1) return;
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(v - y, u - x));
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        for (let k = 0; k <= len + 5; k += 6) {
          const m = Math.min(k, len),
            wave =
              Math.sin(m * 0.038 + j * 1.8) * width * 8 +
              Math.sin(m * 0.09 + j) * width * 2;
          c.lineTo(m, wave);
        }
        for (const [color, w] of [
          ["#332116", 11],
          [["#895a32", "#976838", "#5a361f", "#608230"][j], 8],
          ["#dcb66a", 1.4],
        ] as const) {
          c.lineWidth = w * width;
          c.strokeStyle = color;
          c.stroke();
        }
      }
      for (let k = 11; k < len; k += 36) {
        leaf(k, -10 + Math.sin(k) * 8, k);
        leaf(k + 9, -15, k + 1);
      }
      c.restore();
    };
    c.lineCap = "round";
    if (p === 4 && this.row < 26) {
      c.globalAlpha = Math.min(1, (26 - this.row + this.leap / 0.28) / 4);
      c.drawImage(images.falls, 0, 0, 1280, 720);
      c.globalAlpha = 1;
    }
    if (p === 6 || p === 4) {
      c.fillStyle = p === 6 ? "#04132729" : "#031c2818";
      c.fillRect(0, 0, 1280, 720);
    }
    for (let i = 1; i <= (p === 4 ? 240 : 75); i++) {
      let x = (i * 387.4 + t * 26) % 1280,
        y = (i * i * 13.3 + t * (p === 4 || p === 5 ? 740 : 19)) % 720;
      if (p === 4 || p === 5) line(x, y, x - 4, y - 23, "#ccf7ff55", 1.5);
      else
        dot(x, y, 1.9 + Math.sin(i + t * 3), p === 6 ? "#ffad48" : "#fbff9188");
    }
    if (!tasks[p]) {
      c.restore();
      return;
    }
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = i < this.hearts ? 1 : 0.27;
      c.drawImage(images.heart, 30 + i * 44, 25, 40, 38);
    }
    c.globalAlpha = 1;
    if (this.puzzle) {
      const n = this.length,
        tip = this.path.length - 1;
      for (let i = 0; i < n; i++) {
        const [x, y] = atKnot(i, 2, n),
          [u, v] = atKnot(i + 1, 2, n);
        for (let j = 0; j < 9; j++)
          dot(x + ((u - x) * j) / 9, y + ((v - y) * j) / 9, 2.3, "#ffeb97be");
      }
      for (let i = 0; i <= n; i++) {
        for (let l = 0; l <= 4; l++) {
          let id = knot(i, l),
            [x, y] = atKnot(i, l, n),
            target = this.targets.indexOf(id),
            visited = this.path[i] === l,
            enabled =
              i === tip + 1 &&
              this.lanes.includes(l) &&
              Math.abs(l - this.path[tip]) <= 1;
          if (i && visited) {
            let [a, b] = atKnot(i - 1, this.path[i - 1], n);
            const f =
              i === tip ? Math.min(1, (this.time - this.castTime) * 6) : 1;
            root(a, b, a + (x - a) * f, b + (y - b) * f, 0.84);
          }
          if (!visited && !enabled && target < 0 && l !== 2) continue;
          if (!visited && p === 2 && thorns.includes(id)) {
            text("✕", x, y + 8, 23, "#ff8476");
            continue;
          }
          const r = enabled || target >= 0 || i === n ? 13 : 7;
          const glow = target >= 0 || enabled || visited || i === n;
          c.save();
          c.shadowBlur = glow ? 17 : 6;
          c.shadowColor = "#ffb712";
          if (glow) c.drawImage(images.glow, x - 48, y - 48, 96, 96);
          dot(x, y, r + 2, visited ? "#cdff67" : "#ffe483");
          dot(
            x,
            y,
            r - 1,
            visited ? "#77ac24" : target >= 0 ? "#744516" : "#b78127",
          );
          if (target >= 0)
            text(visited ? "✓" : String(target + 1), x, y + 6, 17);
          if (id === this.hint) {
            c.beginPath();
            c.arc(x, y, 25, 0, 7);
            c.strokeStyle = "#fff4a0";
            c.lineWidth = 2;
            c.stroke();
          }
          c.restore();
        }
      }
      sprite("idle" + (1 + (Math.floor(t * 5) % 6)), 202, 367, 117);
      if (p === 2 || this.started)
        pill(
          "Sap   " +
            this.sap +
            "    •    " +
            this.count +
            " / " +
            this.targets.length +
            "    •    " +
            Math.ceil((p === 1 ? 18 : 16) - this.elapsed) +
            " s",
          640,
          54,
        );
    } else if (p === 4) {
      const f = this.leap > 0 ? this.leap / this.lift : 0,
        cam = Math.min(26.25, this.row - f),
        X = (n: number) => 280 + n * 120,
        swinging = f > 0 && this.lift > 0.4,
        actorX = X(this.col * (1 - f) + this.from * f),
        actorY =
          515 -
          102 * (this.row - f - cam) +
          Math.sin(f * Math.PI) * (swinging ? 55 : -44);
      for (let i = 0; i < steps.length; i++) {
        let y = 510 - (i - cam) * 102;
        if (y < 45 || y > 705) continue;
        for (let lane of steps[i]) {
          let x = X(lane),
            moss = restRows.includes(i),
            swing = vineRows.includes(i),
            wet = !moss && !swing && (i + lane) % 2 === 1;
          if (
            flooded.includes(i) &&
            i >= this.row &&
            !(this.brace && i === this.row)
          ) {
            for (let j = 0; j < 33; j++) {
              const by = y - ((j * 17 - ((t * 240) % 110) + 110) % 110);
              line(
                x - 39 + j * 2.5,
                by,
                x - 43 + j * 2.5,
                by + 25,
                "#dcfbff88",
                2,
              );
            }
            if (i === this.row && lane === this.col)
              pill("S • Brace", x + 105, y - 45);
          }
          if (swing) {
            let delta = (steps[i + 1][0] - lane) * 60;
            if (swinging && i === this.row - 1 && lane === this.from)
              root(x + delta, y - 325, actorX, actorY - 96, 0.58);
            else root(x + delta, y - 325, x, y - 13, 0.58);
            if (i === this.row && lane === this.col)
              pill("Space", x + 110, y - 40);
          }
          c.save();
          c.shadowColor = moss ? "#88ef52" : wet ? "#36d9ff" : "#ffc24a";
          c.shadowBlur = 16;
          c.fillStyle = moss ? "#395528" : wet ? "#19609b" : "#8b562c";
          c.beginPath();
          c.ellipse(x, y + 6, moss ? 72 : 42, 9, 0, 0, 7);
          c.fill();
          c.beginPath();
          c.ellipse(x, y, 39, 6, 0, 0, 7);
          c.lineWidth = 3;
          c.strokeStyle = moss ? "#c6fc64" : wet ? "#a0efff" : "#ffe085";
          c.stroke();
          for (let j = 0; j < 6; j++)
            dot(
              x - 31 + j * 12,
              y + Math.sin(j + i + t * 3) * 3,
              2.7,
              "#fffbdc",
            );
          if (wet)
            for (let j = 0; j < 4; j++)
              line(
                x - 22 + j * 14,
                y + 5,
                x - 24 + j * 14,
                y + 10 + 8 * Math.sin(j + i) ** 2,
                "#92d6ff",
                2,
              );

          c.restore();
          if (moss)
            for (let j = 0; j < 7; j++) leaf(x - 69 + j * 22, y + 10, j);
          if (i === 5 && !this.bird) {
            sprite("perch", x + 52, y, 48);
            for (let j = 0; j < 4; j++)
              line(x + 26 + 16 * j, y, x + 26 + 16 * j, y - 55, "#f4cb83", 3);
            line(x + 24, y - 55, x + 79, y - 55, "#f4cb83", 4);
          }
          if (i === 15 && !this.broken) {
            c.fillStyle = "#602f28";
            c.fillRect(x + 22, y - 55, 58, 55);
            sprite("hub", x + 51, y - 5, 42, 42, t * 4);
            dot(x + 74, y - 50, 6, "#ff6633");
          }
        }
      }
      if ((this.row === 5 && !this.bird) || (this.row === 15 && !this.broken))
        pill(this.row === 5 ? "F • Untie" : "F • Stop", X(this.col) + 100, 407);
      if (!f && !restRows.includes(this.row)) {
        c.save();
        c.translate(actorX + this.shake * 25 * Math.sin(t * 70), actorY);
        if (this.from > this.col) c.scale(-1, 1);
        c.drawImage(images.ascent, -64, -204 + Math.sin(t * 4) * 2, 144, 207);
        c.restore();
      } else
        sprite(
          swinging ? "grab" : f ? "climb" : "stand",
          actorX,
          actorY,
          123,
          undefined,
          0,
          this.from > this.col,
        );
      pill(
        "Falls   " +
          this.row +
          " / 30    •    " +
          (restRows.includes(this.row)
            ? "Rest"
            : this.wet
              ? "Slippery"
              : "Grip"),
        630,
        54,
      );
      c.fillStyle = "#0c1f28";
      c.fillRect(480, 74, 300, 12);
      c.fillStyle = this.wet ? "#77daff" : "#baff7c";
      c.fillRect(482, 76, 296 * Math.max(0, this.grip / this.capacity), 8);
    } else {
      let cam = Math.min(this.end - 1110, Math.max(0, this.x - 353)),
        Y = p === 8 ? 290 : 490;
      c.save();
      c.translate(-cam, this.run ? -143 : 0);
      let start = this.run ? this.burn : 0;
      const span = (l: number, r: number, y: number) => {
        l = Math.max(l, cam - 50, start);
        r = Math.min(r, cam + 1330);
        if (l >= r) return;
        const w = r - l;
        c.save();
        c.beginPath();
        c.rect(l, y - 70, w, 210);
        c.clip();
        c.drawImage(images.tangle, l - w * 0.27, y - 111, w * 1.54, 205);
        c.restore();
        for (let i = Math.ceil(l / 107) * 107; i < r; i += 107) {
          let drop = 33 + 29 * Math.sin(i);
          c.beginPath();
          c.moveTo(i, y + 18);
          c.quadraticCurveTo(i + 14, y + drop, i - 6, y + drop + 35);
          c.strokeStyle = "#48351d";
          c.lineWidth = 4;
          c.stroke();
          leaf(i - 4, y + drop + 27, i);
        }
      };
      if (p === 8) {
        span(0, 430, 490);
        span(350, 620, 290);
        if (this.ladder) {
          for (let i of [350, 410]) root(i, 290, i, 490, 0.75);
          for (let i = 310; i < 490; i += 34)
            line(350, i, 410, i, "#c9b450", 8);
        } else pill("Q • Ladder", 380, 392);
        start = 620;
      }
      for (let [l, r] of this.holes) {
        span(start, l, Y);
        if (this.grown.has(l)) {
          if (swings.includes(l)) continue;
          const tip =
            this.casting > 0 && this.x < l + 100 && this.x > l - 310
              ? l + (r - l) * (1 - this.casting / 0.32)
              : r;
          span(l, tip, Y);
          for (let j = l; j < tip; j += 23) leaf(j, Y, j);
        } else if (l > this.burn && l > cam - 100 && l < cam + 1350) {
          const wide = r - l > 200;
          if (wide) {
            if (swings.includes(l)) {
              root(l + 175, 18, l - 69, Y - 77, 0.7);
              c.save();
              c.shadowBlur = 32;
              c.shadowColor = "#c470ff";
              dot(l - 69, Y - 77, 22, "#a734fd");
              dot(l - 69, Y - 77, 9, "#fff3ff");
              c.restore();
              continue;
            }
            c.drawImage(images.glow, l - 167, Y - 95, 160, 160);
            for (let i = 0; i < 8; i++) leaf(l - 68 + i * 5, Y - i * 6, i);
            dot(l - 73, Y - 43, 12, "#9aff41");
          } else {
            for (let j = 0; j <= 10; j++)
              dot(
                l + (j * (r - l)) / 10,
                Y - 14 - 85 * Math.sin((Math.PI * j) / 10),
                4,
                "#ffe160",
              );
          }
        }
        start = r;
      }
      span(start, this.end + 280, Y);
      for (let n of this.bars) {
        if (n < cam - 100 || n > cam + 1380) continue;
        root(n - 14, -20, n, 425, 1.65);
        for (let i = -1; i <= 1; i++) {
          let x = n + i * 20;
          c.fillStyle = "#ff7050";
          c.beginPath();
          c.moveTo(x - 10, 411);
          c.lineTo(x + 10, 411);
          c.lineTo(x, 442);
          c.fill();
        }
      }
      if (p === 3 && !this.broken) {
        root(1105, 494, 1130, 380, 2.1);
        pill("F • Strength", 1120, 315);
      }
      if (this.run) {
        root(3500, 490, 3560, 275);
        root(3560, 275, 3650, 490);
        let x = this.burn;
        for (let i = 0; i < 30; i++) {
          let f = (i * 0.231 + t * 0.84) % 1;
          line(
            x - f * 130,
            490 + 210 * f * f,
            x - f * 130 + 28 * Math.sin(i + t * 8),
            492 + 210 * f * f + 17,
            "#563526",
            8,
          );
        }
        let fire = c.createLinearGradient(x - 245, 0, x + 55, 0);
        fire.addColorStop(0, "#411814");
        fire.addColorStop(0.68, "#fd4519cf");
        fire.addColorStop(1, "#ff932800");
        c.fillStyle = fire;
        c.fillRect(x - 245, 0, 300, 880);
        for (let i = 0; i < 120; i++) {
          let f = (i * 0.179 + t * 1.5) % 1;
          dot(
            x - (i % 9) * 15 + Math.sin(i + f * 7) * 16,
            504 - f * (80 + i * 2),
            22 * (1 - f) + 2,
            i % 3 ? "#ff631aaf" : "#ffdc53db",
          );
        }
      }
      c.shadowColor = "#ffeaae";
      c.shadowBlur = 9;
      let swing = gaps.find(
        ([l, r]) =>
          swings.includes(l) &&
          this.grown.has(l) &&
          this.x >= l - 65 &&
          this.x <= r,
      );
      if (swing) {
        const [l, r] = swing,
          dip = Math.sin(((this.x - l + 65) / (r - l + 65)) * Math.PI) * 78;
        root(l + 175, 18, this.x, this.y - 110 + dip, 0.64);
        sprite("grab", this.x, this.y + dip, 119);
      } else
        sprite(
          this.casting
            ? "echo"
            : this.sliding
              ? "slide"
              : this.vy < 0
                ? "jump"
                : this.vy > 0
                  ? "fall"
                  : p === 8 && this.y < 490 && this.y > 290
                    ? "climb"
                    : this.moving
                      ? "run" + (1 + (Math.floor(t * 13) % 8))
                      : "idle" + (1 + (Math.floor(t * 6) % 6)),
          this.x,
          this.y + 4,
          this.sliding ? 47 : 121,
          undefined,
          0,
          this.facing,
        );
      sprite(
        Math.sin(t * 16) > 0 ? "up" : "down",
        this.x - 65,
        this.y - 117 + Math.sin(t * 5) * 9,
        39,
      );
      c.restore();
      pill(
        this.run
          ? "Fire   " +
              Math.max(0, Math.round((this.x - this.burn) / 10)) +
              " m behind    •    " +
              Math.floor((this.x / this.end) * 100) +
              "%"
          : tasks[p][0],
        640,
        53,
      );
    }
    if (this.won && p !== 4 && p !== 6)
      this.h.portal(this.puzzle ? 1080 : 1140, this.puzzle ? 364 : 555, t);
    else if (this.time < this.until) pill(this.note, 640, 603);
    c.restore();
  }
}
