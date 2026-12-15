import {miss, notes} from "./observations";
import { Exchange, paintExchange } from "./collectorMelee";
import type { Hooks } from "./desert";
import { Fighter, clamp, pose as joints, type Move } from "./combat";
import { paint } from "./paintedRig";
const glyphs = ["♫", "≈", "✦", "❧", "❖", "☀"];
const effects = [
  "Shatter the violet ward and clear nearby waves.",
  "Shield low waves and falling wheels. Restore stamina.",
  "Spin through armour at close range.",
  "Bind his feet and interrupt a rush.",
  "Pull him into striking range.",
  "Reflect incoming orbs and waves.",
];
const names = ["Echo", "Water", "Kalari", "Roots", "Strings", "Sunbeam"];
const colors = [
  "#db99ff",
  "#59dfff",
  "#ff915e",
  "#94ec76",
  "#ffc475",
  "#fff293",
];
const titles = ["The stolen voice", "Flooded stacks", "The last eclipse"];
const brief = [
  "Move close. Tap E for Echo, then E again at arm’s reach for Kalari. Break his guard and alternate J and K. Roll into the gold circle. Parry his next hit with L to stop the combo.",
  "Tap E to gather Water. Move closer and press E for Roots, then E for Strings before he breaks free. Watch for falling seals.",
  "Wait until the violet orb is near. Tap E to reflect it. Read the next ward and break it the same way as before. Jump low waves and duck high ones.",
];
const taunts = [
  "Every story has a price. Name yours.",
  "Even a library can drown, Miss Rao.",
  "Then I’ll take the light itself.",
];
const floor = 552;
type Action =
  "stalk" | "rush" | "wave" | "orb" | "slam" | "recover" | "exposed";
type Ward = "voice" | "armour" | "flood" | "tether" | "prism" | "none";
type Bolt = {
  x: number;
  y: number;
  vx: number;
  returned: boolean;
  orb: boolean;
};
type Burst = { x: number; y: number; color: string; age: number };
const attacks: Action[][] = [
  ["wave", "rush", "orb", "slam"],
  ["rush", "wave", "slam", "orb", "rush"],
  ["orb", "rush", "slam", "wave", "orb", "wave"],
];
export class CollectorDuel {
  constructor(
    private h: Hooks,
    private next: () => void,
  ) {}
  get stage() {
    return this.h.save.sun - 19;
  }
  get held() {
    return this.h.held;
  }
  get dir() {
    return +this.held.has("right") - +this.held.has("left");
  }
  get chunks() {
    return this.stage === 2 ? 3 : 2;
  }
  get chunk() {
    return [68, 81, 88][this.stage];
  }
  get maximum() {
    return this.chunk * this.chunks;
  }
  get distance() {
    return Math.abs(this.hero.x - this.x);
  }
  get flooded() {
    return this.stage === 1 || (this.stage === 2 && this.segment === 1);
  }
  get active() {
    return this.mode === "active";
  }
  get warning() {
    return (
      this.action !== "recover" &&
      this.action !== "stalk" &&
      this.action !== "exposed"
    );
  }
  counter = 0;
  haven = 0;
  origin = 0;
  returned = false;
  reversal = false;
  lastMove = "";
  surge = 0;
  surgeHigh = false;
  hero = new Fighter();
  mode: "brief" | "active" | "retry" | "portal" | "help" | "wheel" | "binding" =
    "brief";
  time = 0;
  x = 940;
  hp = 0;
  segment = 0;
  ward: Ward = "voice";
  action: Action = "stalk";
  timer = 1;
  duration = 1;
  sequence = 0;
  direction = -1;
  charge = 0;
  dash = 0;
  dashHit = false;
  cool = [0, 0, 0, 0, 0, 0];
  water = 0;
  root = 0;
  shine = 0;
  thread = 0;
  echo = 0;
  watered = false;
  streak = 0;
  chain = 0;
  flash = 0;
  recoil = 0;
  lock = 0;
  note = "";
  until = 0;
  slamX = 0;
  strikeTime = 0;
  storm = 0;
  stormX = 0;
  stormHit = 0;
  waveHigh = false;
  used = 0;
  freeze = 0;
  bolts: Bolt[] = [];
  sparks: Burst[] = [];
  buffered = "";
  selected = 0;
  cast = -1;
  castTime = 0;
  pullFrom = 0;
  pullTo = 0;
  binding = 0;
  retreat = 0;
  retreatFrom = 0;
  retreatTo = 0;
  get recommended() {
    if (this.counter) return -1;
    switch (this.ward) {
      case "voice":
        return 0;
      case "armour":
        return 2;
      case "flood":
        return this.watered ? 3 : 1;
      case "tether":
        return 4;
      case "prism":
        return 5;
      default:
        return -1;
    }
  }
  reason(i: number, smart = false) {
    if (i < 0)
      return this.counter ? "Reach the gold circle" : "Alternate palm and kick";
    if (this.counter && i !== 1 && i !== 5) return "Escape the eclipse first";
    if (this.retreat) return "He’s moving";
    if (this.hero.stun || this.hero.rolling) return "Regain your footing";
    if (this.cool[i] > 0)
      return "Recharging  " + this.cool[i].toFixed(1) + " s";
    if (this.castTime > 0.18 || this.thread)
      return "Casting " + names[this.cast] + "…";
    if (i === 2 && !this.hero.free) return "Finish your move";
    if (i === 3 && this.ward === "flood" && !this.watered)
      return "Draw Water first";
    if (i === 5 && smart) {
      const ready = this.bolts.some(
        (b) =>
          b.orb &&
          !b.returned &&
          Math.abs(b.x - this.hero.x) < 365 &&
          b.vx * (this.hero.x - b.x) > 0,
      );
      if (!ready)
        return this.bolts.some((b) => b.returned && b.orb)
          ? "Orb reflected"
          : "Wait for the violet orb";
    }
    if (
      (i === 0 && smart && this.distance >= 390) ||
      (i === 2 && this.distance >= 195) ||
      (i === 3 && this.distance > 470) ||
      (i === 4 && this.distance > 635)
    )
      return this.hero.x < this.x ? "Move closer  ▶" : "◀  Move closer";
    return "";
  }
  wheel(a: string) {
    if (a === "wheel" || a === "cancel") {
      this.mode = "active";
      this.held.clear();
      this.h.refresh();
      return;
    }
    if (["left", "up", "right", "down"].includes(a)) {
      this.selected =
        (this.selected + (a === "left" || a === "up" ? 5 : 1)) % 6;
      this.h.refresh();
      return;
    }
    if (/^pick[0-5]$/.test(a)) this.selected = Number(a.slice(-1));
    else if (a !== "use") return;
    if (this.reason(this.selected)) {
      this.h.refresh();
      return;
    }
    this.mode = "active";
    this.held.clear();
    this.spell(this.selected);
    this.h.refresh();
  }
  wheelUI() {
    const b = this.h.btn,
      i = this.selected;
    return (
      '<div class="scroll-wheel" role="group" aria-label="Choose a scroll">' +
      names
        .map((name, j) => {
          const angle = (j * Math.PI) / 3;
          return (
            '<div style="left:' +
            (50 + 25 * Math.sin(angle)) +
            "%;top:" +
            (50 - 32 * Math.cos(angle)) +
            "%;--power:" +
            colors[j] +
            '">' +
            b(
              glyphs[j] +
                "  " +
                name +
                (this.cool[j] ? "  " + this.cool[j].toFixed(1) + "s" : ""),
              "pick" + j,
              i === j,
            ) +
            "</div>"
          );
        })
        .join("") +
      '<section><small>PAUSED　·　A / D to choose</small><h2 style="color:' +
      colors[i] +
      '">' +
      names[i] +
      "</h2><p>" +
      effects[i] +
      "</p><p>" +
      (this.reason(i) || "E to cast") +
      "</p>" +
      b("Back  Q", "cancel") +
      "</section></div>"
    );
  }
  melee: Exchange | null = null;
  exchanges = 0;
  rest = 0;
  reset() {
    this.melee = null;
    this.exchanges = this.rest = 0;
    this.buffered = "";
    this.cast = -1;
    this.castTime = this.retreat = this.binding = this.selected = 0;
    this.hero = new Fighter();
    this.hero.x = 246;
    this.x = 1004;
    this.hp = this.maximum;
    this.time =
      this.sequence =
      this.segment =
      this.charge =
      this.dash =
      this.water =
      this.root =
      this.shine =
      this.thread =
      this.echo =
      this.streak =
      this.chain =
      this.flash =
      this.recoil =
      this.lock =
      this.until =
      this.strikeTime =
      this.stormHit =
      this.used =
      this.freeze =
        0;
    this.reversal = this.returned = false;
    this.counter = 0;
    this.lastMove = "";
    this.surge = 3.7;
    this.surgeHigh = false;
    this.storm = 4.3;
    this.stormX = -500;
    this.waveHigh = this.watered = false;
    this.cool.fill(0);
    this.bolts = [];
    this.sparks = [];
    this.mode = "brief";
    this.newWard();
    this.h.held.clear();
    this.h.refresh();
  }
  set(action: Action, t: number) {
    this.action = action;
    this.timer = this.duration = t;
  }
  newWard() {
    this.melee = null;
    this.ward = (["voice", "flood", "prism"] as Ward[])[this.stage];
    this.set("stalk", this.stage === 2 ? 0.64 : 1.15);
    this.dash = this.root = 0;
    this.watered = false;
    if (this.stage === 2) this.sequence = 0;
  }
  ui() {
    const b = this.h.btn,
      ds = document.body.dataset;
    ds.part = String(this.h.save.sun);
    ds.state = this.mode;
    const row = (s: string) => '<div class="bottom">' + s + "</div>";
    if (this.mode === "wheel") return this.wheelUI();
    if (this.mode === "binding") return "";
    if (this.mode === "portal")
      return row(
        b(
          this.stage === 2 ? "Bind the Collector  [E]" : "Next phase  [E]",
          "use",
          true,
        ),
      );
    if (!this.active) {
      const failed = this.mode === "retry",
        help = this.mode === "help";
      return (
        '<section class="dialog"><small>Nalanda   /   ' +
        (this.stage + 1) +
        " of 3   •   " +
        titles[this.stage] +
        "</small><p>" +
        (failed
          ? "The Collector overwhelmed you. " + this.note
          : help
            ? "E casts the scroll shown below. If you’re too far away, move closer. Q pauses combat to choose any scroll. Press Q again to cancel."
            : taunts[this.stage]) +
        "</p><p>" +
        brief[this.stage] +
        '</p><p>A / D move · W jump · S duck · Space roll · J palm · K kick · L parry · E scroll · Q choose · H help</p><div class="row">' +
        b(
          failed ? "Retry phase [E]" : help ? "Resume [E]" : "Fight  [E]",
          "use",
          true,
        ) +
        b("Slower pace " + (this.h.save.slow ? "✓" : ""), "slow") +
        "</div></section>"
      );
    }
    const touch = window.matchMedia("(any-pointer: coarse)").matches;
    if (!touch) return "";
    return row(
      [
        ["◀", "left"],
        ["▲", "up"],
        ["▼", "down"],
        ["▶", "right"],
        ["Roll", "space"],
        ["J", "strike"],
        ["K", "kick"],
        ["L", "guard"],
        ["?", "hint"],
      ]
        .map(([l, k]) => b(l, k))
        .join(""),
    );
  }
  point(x: number, y: number) {
    if (!this.active || y < 578 || y > 646) return;
    if (x >= 304 && x <= 769) this.input("use");
    else if (x >= 781 && x <= 976) this.input("wheel");
  }
  say(s: string) {
    if(/close the gap|cannot reach|Move closer/.test(s))miss("reach");
    this.note = s;
    this.until = this.time + 1.35;
  }
  burst(x: number, y: number, color: string) {
    this.sparks.push({ x, y, color, age: 0 });
  }
  input(a: string) {
    if (!a) return;
    if (this.mode === "wheel") return this.wheel(a);
    if (this.mode === "binding") return;
    if (!this.active) {
      if (this.mode === "portal" && this.stage === 2) {
        if (a === "use") {
          this.mode = "binding";
          this.binding = 1.05;
          this.cast = 4;
          this.castTime = 0.46;
          this.h.sound("swish");
          this.h.refresh();
        }
        return;
      }
      if (a !== "use" && !(this.mode === "help" && a === "hint")) return;
      if (this.mode === "portal") return this.next();
      if (this.mode === "retry") this.reset();
      this.mode = "active";
      this.h.held.clear();
      this.h.refresh();
      return;
    }
    if (a === "wheel") {
      this.mode = "wheel";
      this.selected = Math.max(0, this.recommended);
      this.held.clear();
      this.h.refresh();
      return;
    }
    if (a === "hint") {
      this.mode = "help";
      this.h.held.clear();
      this.h.refresh();
      return;
    }
    const f = this.hero;
    if (f.stun > 0 || f.rolling > 0) return;
    if (a === "use") {
      const i = this.recommended,
        reason = this.reason(i, true);
      if (reason) {
        if(reason.includes("Move closer"))miss("reach");
        if(reason.startsWith("Recharging"))miss("cooldown");
        if(reason.startsWith("Wait for the violet"))miss("orbWait");
        if (i < 0) this.say(reason);
        return;
      }
      return this.spell(i);
    }
    if (a === "guard" && !this.lock && f.free) {
      this.lock = 0.65;
      f.blocking = true;
      f.recoil = 0.26;
      return;
    }
    if (a === "space" && !this.lock && f.energy >= 17 && !f.airborne) {
      f.move = null;
      f.blocking = false;
      this.buffered = "";
      f.rolling = 0.4;
      f.travel = this.dir || f.dir;
      f.energy -= 17;
      this.lock = 0.72;
      this.h.sound("swish");
      return;
    }
    if (!f.free) {
      if (
        (a === "strike" || a === "kick") &&
        f.move &&
        f.attack &&
        f.attack.end + f.attack.start + f.attack.active - f.age <= 0.15
      )
        this.buffered = a;
      return;
    }
    if (a === "up" && !f.airborne) {
      f.vy = -772;
      f.y = -1;
      this.h.sound("jump");
      return;
    }
    if (a === "kick" || a === "strike") {
      let move: Move = f.airborne
        ? "flying"
        : a === "kick"
          ? this.held.has("down")
            ? "sweep"
            : "kick"
          : this.chain > 0
            ? "cross"
            : "palm";
      if (f.energy < 16) return this.say("Back away to recover stamina");
      f.start(move);
      this.h.sound("swish", 0.42);
    }
  }
  spell(i: number) {
    if (this.counter && i !== 1 && i !== 5) return;
    if (this.cool[i] > 0) return;
    let f = this.hero;
    if (i === 0) {
      this.echo = 0.51;
      this.bolts = this.bolts.filter(
        (b) => b.returned || Math.abs(b.x - f.x) > 390,
      );
      if (this.distance < 390) {
        this.melee = null;
        this.rest = 1;
        if (this.ward === "voice") this.ward = "armour";
        this.dash = 0;
        this.recoil = 0.27;
        if (this.action !== "exposed") this.set("recover", 0.84);
      } else this.say("Echo reaches 390 • close the gap");
    }
    if (i === 1) {
      this.water = 3.6;
      this.watered = this.flooded;
      f.energy = Math.min(100, f.energy + 25);
    }
    if (i === 2) {
      if (!f.free) return;
      f.start("spin");
      this.h.sound("swish");
    }
    if (i === 3) {
      if (this.distance > 470) return this.say("Move closer to bind him");
      if (this.ward === "flood" && !this.watered)
        return this.say("Feed the roots with Water first");
      this.melee = null;
      this.root = 2.55;
      this.dash = 0;
      if (this.ward === "flood") {
        this.ward = "tether";
        this.watered = false;
      }
      if (this.action !== "exposed") this.set("recover", 0.55);
    }
    if (i === 4) {
      if (this.distance > 635) return this.say("Strings cannot reach him yet");
      this.melee = null;
      this.thread = 0.4;
      this.dash = 0;
      this.pullFrom = this.x;
      this.pullTo = clamp(f.x + (this.x >= f.x ? 1 : -1) * 102, 75, 1205);
      if (this.ward === "tether") this.root = Math.max(0.45, this.root);
    }
    if (i === 5) {
      this.shine = 1.08;
    }
    this.cast = i;
    this.castTime = 0.46;
    this.cool[i] = [3.1, 5.4, 3.7, 5.5, 4.2, 3.3][i];
    this.used |= 1 << i;
    this.h.sound(i === 4 ? "swish" : "echo", 0.48);
  }
  expose() {
    this.melee = null;
    this.rest = 0.88;
    this.lastMove = "";
    this.ward = "none";
    this.set("exposed", 3.8 - this.stage * 0.28);
    this.dash = 0;
    this.burst(this.x, floor - 109, "#ffdb76");
    this.h.sound("break");
    this.say("Ward broken • close in and strike");
  }
  hurt(n: number, why: string, parry = true) {
    const f = this.hero;
    if (f.immune || f.rolling || !this.active) return;
    if (f.blocking && parry && !this.counter) {
      this.h.sound("parry");
      this.burst(f.x, floor - 85, "#ffea91");
      this.dash = 0;
      this.recoil = 0.26;
      this.set(this.ward === "none" ? "exposed" : "recover", 1.25);
      f.immune = 0.44;
      return;
    }
    miss(why.includes("dash")||why.includes("rush")?"rush":why.includes("eclipse")?"eclipse":
      why.includes("seal")?"stack":why.includes("orb")?"orb":why.includes("wave")?"wave":"hit");
    f.hp = Math.max(0, f.hp - n);
    f.immune = 0.94;
    this.buffered = "";
    f.stun = 0.28;
    f.move = null;
    f.vx = this.x < f.x ? 260 : -260;
    this.flash = 0.21;
    this.streak = this.chain = 0;
    this.h.sound("impact");
    this.say(why);
    if (f.hp <= 0) {
      this.mode = "retry";
      this.h.sound("retry");
      this.h.refresh();
    }
  }
  hit() {
    let f = this.hero,
      m = f.move!,
      power = m === "spin";
    if (this.counter) return;
    if (this.melee && !power) {
      this.burst(this.x, floor - 110, "#ffd898");
      this.h.sound("parry", 0.35);
      this.say("He’s pressing forward • parry or evade");
      return;
    }
    if (power) {
      this.melee = null;
      this.rest = 0.85;
    }
    if (this.ward === "armour" && power) this.expose();
    if (this.ward !== "none") {
      this.burst(this.x, floor - 96, "#b581ff");
      this.h.sound("parry", 0.42);
      miss("ward");this.say("His ward is still intact");
      return;
    }
    if (this.lastMove === m && this.chain > 0) {
      this.h.sound("parry");
      miss("predict");this.say("He read that move • switch attacks");
      this.burst(this.x, floor - 98, colors[2]);
      return;
    }
    this.lastMove = m;
    let damage = power
      ? 25
      : m === "kick" || m === "flying"
        ? 19
        : m === "cross"
          ? 14
          : 11;
    this.streak = this.chain ? this.streak + 1 : 1;
    this.chain = 0.96;
    this.recoil = 0.26;
    this.freeze = 0.055;
    this.burst(this.x, floor - 102, "#7afbe5");
    this.h.sound("impact");
    let threshold = this.maximum - (this.segment + 1) * this.chunk;
    this.hp = Math.max(
      threshold,
      this.hp - damage - Math.min(6, this.streak * 2),
    );
    if (!this.reversal && this.hp <= threshold + this.chunk / 2) {
      this.reversal = true;
      this.bolts = [];
      this.counter = 2.62 - this.stage * 0.19;
      this.haven = f.x < 640 ? 1050 : 230;
      this.origin = this.x;
      this.returned = false;
      this.root = this.thread = this.recoil = 0;
      this.set("rush", this.counter);
      this.direction = Math.sign(f.x - this.x) || 1;
      this.storm = Math.max(this.storm, this.counter + 1.5);
      this.stormX = -500;
      this.h.sound("stone");
      this.say("Run to the gold circle • roll through him");
      return;
    }
    if (this.hp > threshold) return;
    this.reversal = false;
    this.segment++;
    if (this.hp === 0) {
      this.h.reward?.(19 + this.stage);
      this.mode = "portal";
      this.root =
        this.echo =
        this.thread =
        this.shine =
        this.water =
        this.strikeTime =
          0;
      this.stormX = -500;
      f.move = null;
      f.x = clamp(this.x + (this.x > 640 ? -285 : 285), 80, 1200);
      f.dir = f.x < this.x ? 1 : -1;
      f.y = f.rolling = f.pace = 0;
      f.duck = false;
      this.set("recover", 1);
      this.bolts = [];
      document.body.dataset.bossHp = "0";
      this.h.sound("reward");
      this.h.refresh();
      return;
    }
    this.retreatFrom = this.x;
    this.retreatTo = f.x < 640 ? 1080 : 200;
    this.retreat = 0.55;
    this.newWard();
    this.bolts = [];
    this.cool = this.cool.map((c) => Math.min(c, 1.1));
    this.say("He’s raised a new ward");
  }
  engage() {
    this.melee = new Exchange(
      this.stage,
      this.exchanges++,
      Math.sign(this.hero.x - this.x) || 1,
    );
    this.until = 0;
    this.recoil = 0;
    this.buffered = "";
    this.h.sound("swish", 0.3);
  }
  exchangeStep(m: Exchange, dt: number) {
    const f = this.hero,
      a = m.spec;
    m.clock -= dt;
    const gap = (f.x - this.x) * m.face;
    // Make room for the entire striking limb before committing.
    const spacing = a.reach - 19;
    if (m.clock > 0.16 && gap > 0 && gap < spacing)
      this.x = clamp(
        this.x - m.face * Math.min(spacing - gap, dt * 236),
        80,
        1200,
      );
    if (m.clock > 0.08 && gap > spacing)
      this.x = clamp(
        this.x +
          m.face * Math.min(gap - spacing, dt * (m.clock < 0.24 ? 425 : 250)),
        80,
        1200,
      );
    if (m.clock <= 0 && !m.checked) {
      m.checked = true;
      this.h.sound("swish");
      if (
        gap > 0 &&
        gap <= a.reach &&
        f.y >= -a.height &&
        !(m.move === "jab" && f.duck) &&
        !f.rolling &&
        !f.immune
      ) {
        const parried = f.blocking;
        this.hurt(a.damage, a.label + " • " + m.hint + " or parry with L");
        this.freeze = parried ? 0.085 : 0.044;
        this.burst(f.x, floor - a.height, parried ? "#ffe495" : "#ff6536");
        if (parried) {
          this.melee = null;
          this.rest = 2;
          this.lock = 0;
          this.set(this.ward === "none" ? "exposed" : "recover", 2);
          this.say(
            this.ward === "none"
              ? "Parried • strike now"
              : "Parried • break his ward",
          );
          return;
        }
        f.stun = 0.13;
        f.immune = 0.32;
        f.vx = 125 * m.face;
        if (!this.active) {
          this.melee = null;
          return;
        }
      }
    }
    if (m.clock <= -0.235) {
      if (m.index + 1 < m.steps.length && gap > 0 && gap < 340) {
        this.until = 0;
        m.index++;
        m.prepare();
      } else {
        this.melee = null;
        this.rest = 2.35;
        this.set(
          this.ward === "none" ? "exposed" : "recover",
          this.ward === "none" ? 1.85 : 0.6,
        );
        this.say(
          this.ward === "none"
            ? "Opening • alternate J and K"
            : "Opening • use your scroll",
        );
      }
    }
  }
  enemyStep(dt: number) {
    if (this.melee) return this.exchangeStep(this.melee, dt);
    this.rest = Math.max(0, this.rest - dt);
    const f = this.hero,
      s = this.stage;
    if (this.counter > 0) {
      this.counter = Math.max(0, this.counter - dt);
      this.timer = this.counter;
      const progress = clamp(
        (this.duration - this.counter - 0.48) / 0.62,
        0,
        1,
      );
      this.x =
        this.origin +
        (this.haven + (this.haven > 640 ? -158 : 158) - this.origin) * progress;
      if (
        progress > 0 &&
        progress < 1 &&
        this.distance < 96 &&
        f.y > -96 &&
        !this.returned
      ) {
        this.returned = true;
        this.hurt(17, "Roll through his dash or jump over him", false);
      }
      if (!this.counter) {
        if (Math.abs(f.x - this.haven) > 111)
          this.hurt(29, "The golden circle is safe from the eclipse", false);
        this.expose();
        if (this.active && this.distance < 330) this.engage();
      }
      return;
    }
    if (this.root && this.ward !== "none") return;
    if (this.dash > 0) {
      this.x = clamp(this.x + this.direction * dt * 1220, 80, 1200);
      this.dash = Math.max(0, this.dash - dt);
      if (!this.dashHit && this.distance < 98 && f.y > -104) {
        this.dashHit = true;
        this.hurt(21, "Roll through the rush or jump over it");
      }
      return;
    }
    if (
      !this.rest &&
      !this.root &&
      !this.recoil &&
      this.distance < 235 &&
      (this.action === "exposed" ||
        (this.action === "stalk" && this.ward !== "prism")) &&
      !this.bolts.length &&
      (s === 0 || this.storm > 1.25)
    )
      return this.engage();
    if (this.action === "stalk" && this.distance > 185)
      this.x += Math.sign(f.x - this.x) * (154 + s * 39) * dt;
    this.timer -= dt;
    if (this.timer > 0) return;
    switch (this.action) {
      case "exposed":
        this.newWard();
        this.say("The ward reformed. Damage stays.");
        return;
      case "recover":
        this.set("stalk", 0.61 - s * 0.13);
        return;
      case "stalk": {
        let pattern = attacks[s],
          a = pattern[this.sequence++ % pattern.length];
        this.direction = Math.sign(f.x - this.x) || 1;
        if (a === "wave") this.waveHigh = !this.waveHigh;
        if (a === "slam") this.slamX = f.x;
        this.set(
          a,
          (a === "rush" ? 0.84 : a === "orb" ? 1.03 : 0.96) - s * 0.086,
        );
        this.h.sound("stone", 0.38);
        return;
      }
      case "rush":
        this.dash = 0.46;
        this.dashHit = false;
        this.h.sound("swish");
        break;
      case "slam":
        this.strikeTime = 0.4;
        this.h.sound("break");
        if (Math.abs(f.x - this.slamX) < 134)
          this.hurt(24, "Leave the red seal before it falls", false);
        break;
      default: {
        let orb = this.action === "orb";
        this.bolts.push({
          x: this.x,
          y: orb ? 452 : this.waveHigh ? 394 : 524,
          orb,
          vx: (Math.sign(f.x - this.x) || 1) * (orb ? 415 : 540 + s * 52),
          returned: false,
        });
        this.h.sound("echo", 0.45);
      }
    }
    this.set("recover", 0.62 - s * 0.1);
  }
  tick(dt: number) {
    if (this.mode === "binding") {
      this.castTime = Math.max(0, this.castTime - dt);
      const before = this.binding;
      this.binding = Math.max(0, this.binding - dt);
      if (before > 0.54 && this.binding <= 0.54) this.h.sound("reward");
      if (!this.binding) {
        this.mode = "portal";
        this.next();
      }
      return;
    }
    if (!this.active) return;
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    dt *= this.h.save.slow ? 0.76 : 1;
    this.time += dt;
    const f = this.hero;
    for (const k of [
      "water",
      "shine",
      "echo",
      "root",
      "castTime",
      "flash",
      "chain",
      "lock",
      "recoil",
      "strikeTime",
      "stormHit",
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    for (const k of ["rolling", "stun", "recoil", "immune", "recover"] as const)
      f[k] = Math.max(0, f[k] - dt);
    this.cool = this.cool.map((x) => Math.max(0, x - dt));
    this.sparks = this.sparks.filter((x) => (x.age += dt) < 0.46);
    if (!this.water) this.watered = false;
    if (!this.root && this.ward === "tether") this.ward = "flood";
    f.blocking = f.recoil > 0;
    f.duck = this.held.has("down") && !f.airborne && f.free;
    if (!f.recover) f.energy = Math.min(100, f.energy + dt * 27);
    if (!f.rolling) f.dir = this.x >= f.x ? 1 : -1;
    let speed = f.rolling
      ? f.travel * 600
      : f.stun
        ? f.vx
        : this.dir * (f.duck ? 150 : f.move ? 139 : 386);
    f.x = clamp(f.x + speed * dt, 74, 1206);
    f.pace = Math.abs(speed) / 390;
    f.stride += speed * dt * 0.033 * f.dir;
    if (f.airborne) {
      f.vy += dt * 1850;
      f.y = Math.min(0, f.y + f.vy * dt);
      if (!f.y) f.vy = 0;
    }
    if (
      this.distance < 75 &&
      !this.dash &&
      !f.rolling &&
      !f.airborne &&
      this.action !== "rush"
    ) {
      if (f.x < 130) this.x = f.x + 76;
      else if (f.x > 1150) this.x = f.x - 76;
      else f.x = this.x - f.dir * 76;
    }
    if (f.move && f.attack) {
      f.age += dt;
      const a = f.attack;
      if (
        f.age >= a.start &&
        f.age <= a.start + a.active &&
        this.distance < a.reach + 23 &&
        !f.hit &&
        f.y > -132
      ) {
        f.hit = true;
        this.hit();
        if (!this.active) return;
      }
      if (f.progress >= 1) {
        f.move = null;
        const queued = this.buffered;
        this.buffered = "";
        if (queued && !this.counter && this.ward === "none") this.input(queued);
      }
    }
    if (!this.active) return;
    if (this.retreat) {
      this.retreat = Math.max(0, this.retreat - dt);
      const u = 1 - this.retreat / 0.55;
      this.x =
        this.retreatFrom +
        (this.retreatTo - this.retreatFrom) * u * u * (3 - 2 * u);
    } else if (this.thread) {
      this.thread = Math.max(0, this.thread - dt);
      const u = 1 - this.thread / 0.4;
      this.x =
        this.pullFrom + (this.pullTo - this.pullFrom) * u * u * (3 - 2 * u);
      if (!this.thread) {
        if (this.ward === "tether" && this.root) this.expose();
        else if (this.action !== "exposed") this.set("recover", 0.45);
      }
    } else this.enemyStep(dt);
    if (this.stage === 2 && !this.counter && !this.melee) {
      this.surge -= dt;
      if (this.surge <= 0) {
        this.bolts.push({
          x: this.surgeHigh ? 1270 : 10,
          y: this.surgeHigh ? 394 : 524,
          vx: this.surgeHigh ? -505 : 505,
          orb: false,
          returned: false,
        });
        this.surgeHigh = !this.surgeHigh;
        this.surge = 3.65;
        this.h.sound("swish");
      }
    }
    if (this.stage > 0 && !this.melee) {
      this.storm -= dt;
      if (this.storm < 1.24 && this.stormX < 0) {
        this.stormX = f.x;
        this.h.sound("stone", 0.33);
      }
      if (this.storm <= 0) {
        if (Math.abs(f.x - this.stormX) < 99 && !this.water)
          this.hurt(16, "Roll out of the seal or use Water", false);
        this.burst(this.stormX, 522, "#ff9564");
        this.stormX = -500;
        this.storm = 4.65 - this.stage * 0.57;
      }
    }
    this.bolts = this.bolts.filter((b) => {
      b.x += dt * b.vx;
      if (b.returned) {
        b.vx = Math.sign(this.x - b.x) * 821;
        if (Math.abs(b.x - this.x) < 53) {
          this.burst(this.x, 452, "#ffdc7c");
          if (this.ward === "prism" && b.orb) {
            if (this.segment === 0) this.expose();
            else {
              this.ward = this.segment === 1 ? "flood" : "voice";
              this.set("recover", 1);
              this.say("Prism shattered • break the inner ward");
            }
          } else if (this.ward !== "none") {
            this.set("recover", 1.1);
            this.dash = 0;
          }
          return false;
        }
      } else if (Math.abs(b.x - f.x) < 60) {
        if (this.shine) {
          b.returned = true;
          b.vx = Math.sign(this.x - b.x) * 821;
          this.h.sound("parry");
          return true;
        }
        if (
          (b.y > 500 && (this.water || f.y < -52)) ||
          (b.y < 400 && f.duck) ||
          (b.orb && f.y < -126)
        )
          return false;
        this.hurt(
          b.orb ? 19 : 14,
          b.orb
            ? "Sunbeam turns his orb back"
            : "Duck the high wave and jump the low wave",
        );
        return false;
      }
      return b.x > -35 && b.x < 1315;
    });
    Object.assign(document.body.dataset, {
      distance: String(Math.round(f.x)),
      collector: String(Math.round(this.x)),
      suggested: names[this.recommended] || "",
      castReady: String(!this.reason(this.recommended, true)),
      health: String(f.hp),
      bossHp: String(this.hp),
      move: f.move || "",
      free: String(f.free),
      orb: String(
        this.bolts.some(
          (b) => b.orb && !b.returned && Math.abs(f.x - b.x) < 360,
        ),
      ),
      energy: String(Math.round(f.energy)),
      surge: String(this.surge),
      ward: this.ward,
      melee: this.melee?.move || "",
      contact: String(this.melee?.clock ?? 0),
      combo: String(this.melee?.index ?? -1),
      enemy: this.action,
      used: String(this.used),
      wave: String(this.waveHigh),
      clock: this.timer.toFixed(2),
      storm: String(this.storm),
      segment: String(this.segment),
      counter: String(this.counter),
      haven: String(this.haven),
    });
  }
  get cue() {
    if (this.melee)
      return (
        "Combo   " +
        (this.melee.index + 1) +
        " / " +
        this.melee.steps.length +
        "    •    " +
        this.melee.spec.label
      );
    if (this.counter) return "Eclipse   •   " + this.counter.toFixed(1) + " s";
    if (this.action === "exposed")
      return "Open   •   " + this.timer.toFixed(1) + " s";
    if (this.action === "rush" || this.dash) return "Rush   •   Roll or leap";
    if (this.action === "wave")
      return this.waveHigh ? "High wave   •   Duck" : "Low wave   •   Jump";
    if (this.action === "orb") return "Violet orb   •   Reflect";
    if (this.action === "slam") return "Seal fall   •   Move";
    return ["The stolen voice", "Flooded stacks", "The last eclipse"][
      this.stage
    ];
  }
  get objective() {
    if (this.melee) return this.melee.hint + "    •    L parry";
    if (this.counter)
      return this.haven > 640
        ? "Reach the gold circle  ▶"
        : "◀  Reach the gold circle";
    switch (this.ward) {
      case "voice":
        return "Echo   •   Break the violet ward";
      case "armour":
        return "Kalari   •   Spin at close range";
      case "flood":
        return this.watered
          ? "Roots   •   Bind his feet"
          : "Water   •   Draw from the flood";
      case "tether":
        return "Strings   •   Pull before the roots snap";
      case "prism":
        return "Sunbeam   •   Reflect an orb";
      default:
        return "Strike   •   Chain palms and kicks";
    }
  }

  draw(c: CanvasRenderingContext2D) {
    const { images: im, save } = this.h,
      f = this.hero,
      t = save.quiet ? 0 : this.time,
      x = this.x,
      y = floor;
    const gold = "#ffc865",
      white = "#fff0cc",
      danger = "#ff7566";
    function line(
      a: number,
      b: number,
      u: number,
      v: number,
      col: string,
      w = 3,
    ) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(u, v);
      c.stroke();
    }
    function orb(a: number, b: number, r: number, color: string) {
      c.save();
      c.shadowColor = color;
      c.shadowBlur = 19;
      c.fillStyle = color;
      c.beginPath();
      c.arc(a, b, r, 0, 7);
      c.fill();
      c.restore();
    }
    function ring(
      a: number,
      b: number,
      r: number,
      color: string,
      w = 3,
      k = 1,
    ) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.arc(a, b, r, -1.57, -1.57 + 6.283 * k);
      c.stroke();
    }
    function text(s: string, a: number, b: number, size = 19, col = white) {
      c.font = "bold " + size + "px Georgia";
      c.textAlign = "center";
      c.lineWidth = 4;
      c.strokeStyle = "#190f22";
      c.strokeText(s, a, b);
      c.fillStyle = col;
      c.fillText(s, a, b);
    }
    function panel(
      a: number,
      b: number,
      w: number,
      h: number,
      color = "#8e6745",
      fill = "#130f20ed",
    ) {
      c.beginPath();
      c.roundRect(a, b, w, h, 11);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = color;
      c.lineWidth = 1.5;
      c.stroke();
    }
    function bar(
      a: number,
      b: number,
      w: number,
      h: number,
      ratio: number,
      color: string,
    ) {
      panel(a, b, w, h, "#64422f", "#261524");
      c.fillStyle = color;
      c.fillRect(a + 2, b + 2, (w - 4) * clamp(ratio, 0, 1), h - 4);
    }
    function shadow(a: number, w: number) {
      c.fillStyle = "#170e20ad";
      c.beginPath();
      c.ellipse(a, y, w, 11, 0, 0, 7);
      c.fill();
    }
    function bolt(a: number, b: number, u: number, v: number, col: string) {
      c.save();
      c.shadowBlur = 16;
      c.shadowColor = col;
      line(a, b, u, v, col, 8);
      line(a, b, u, v, "#fff5be", 2);
      c.restore();
    }
    c.save();
    c.drawImage(im.vault, 0, 0, 1280, 720);
    c.fillStyle = ["#1607212b", "#070f3670", "#2e073769"][this.stage];
    c.fillRect(0, 0, 1280, 720);
    for (let j = 0; j < 54; j++) {
      let xx = (101 * j + 11 * t) % 1280,
        yy = (31 * j * j + 720 - ((t * 24) % 720)) % 720;
      c.fillStyle = "#ffd080ac";
      c.fillRect(xx, yy, 2.5, 2.5);
    }
    if (this.flooded) {
      let ocean = c.createLinearGradient(0, y - 12, 0, 720);
      ocean.addColorStop(0, "#32ddff5c");
      ocean.addColorStop(1, "#001735");
      c.fillStyle = ocean;
      c.fillRect(0, y - 9, 1280, 200);
      for (let j = 0; j < 65; j++) {
        let xx = (j * 227 + 43 * t) % 1280,
          yy = y - 7 + (j % 10) * 5 + Math.sin(j + t * 4) * 4;
        line(xx, yy, xx + 33, yy - 1, "#c6ffff81", 2);
      }
    }
    if (!save.quiet && this.flash) c.translate(Math.sin(t * 107) * 6, 0);
    if (this.action === "slam" || this.strikeTime) {
      line(this.slamX - 134, y, this.slamX + 134, y, danger, 12);
      this.h.sprite(
        "hub",
        this.slamX,
        this.strikeTime ? y : 124 + 320 * (1 - this.timer / this.duration) ** 4,
        144,
        144,
        t * 5,
      );
    }
    if (this.stormX > 0) {
      line(this.stormX - 99, y - 5, this.stormX + 99, y - 5, "#ff3b39", 10);
      this.h.sprite(
        "wheelB",
        this.stormX,
        112 + 425 * (1 - this.storm / 1.24) ** 3,
        102,
        102,
        t * 6,
      );
      text("!", this.stormX, 287, 39, danger);
    }
    if (this.action === "rush") {
      line(x, y - 6, x + this.direction * 560, y - 6, "#ff4e56a8", 9);
    }
    if (this.action === "wave") {
      let h = this.waveHigh ? 394 : 524;
      line(x, h, x + this.direction * 1100, h, "#ffad6b70", 4);
    }
    if (this.counter) {
      let px = this.haven;
      c.fillStyle = "#37132eac";
      c.fillRect(0, 0, 1280, 570);
      let grad = c.createLinearGradient(0, 220, 0, y);
      grad.addColorStop(0, "#ffcb5300");
      grad.addColorStop(1, "#ffcb536c");
      c.fillStyle = grad;
      c.fillRect(px - 111, 220, 222, y - 220);
      c.beginPath();
      c.ellipse(px, y, 111, 18, 0, 0, 7);
      c.strokeStyle = gold;
      c.lineWidth = 6;
      c.stroke();
      text("☀", px, 273, 37, gold);
      const width = 1280 * (1 - this.counter / this.duration);
      line(0, y, width, y, danger, 6);
    }
    shadow(x, 110);
    shadow(f.x, 66);
    const finish = this.mode === "portal" || this.mode === "binding";
    const pose = finish
      ? "kneel"
      : this.recoil
        ? "recoil"
        : this.dash ||
            (this.counter &&
              this.duration - this.counter > 0.48 &&
              this.duration - this.counter < 1.1)
          ? "rush"
          : this.warning
            ? "cast"
            : "guard";
    let art = im["collector" + pose],
      h =
        pose === "kneel"
          ? 169
          : pose === "rush"
            ? 176
            : pose === "cast"
              ? 294
              : 253,
      w = (h * art.width) / art.height;
    c.save();
    c.translate(x, y);
    if (!save.quiet) {
      if (this.retreat)
        c.translate(0, -90 * Math.sin((Math.PI * this.retreat) / 0.55));
      if (this.thread)
        c.rotate(
          -0.22 * Math.sin((Math.PI * this.thread) / 0.4) * Math.sign(f.x - x),
        );
      if (this.recoil)
        c.rotate(
          0.15 * Math.sin((Math.PI * this.recoil) / 0.27) * Math.sign(f.x - x),
        );
      if (this.warning && !this.counter) {
        let u = 1 - this.timer / this.duration;
        c.translate(0, 13 * Math.sin(Math.PI * u));
        c.rotate(0.11 * this.direction * Math.sin(Math.PI * u * 1.5));
      }
    }
    if (
      pose === "guard" &&
      this.action === "stalk" &&
      this.distance > 185 &&
      !this.root
    ) {
      c.translate(0, -6 * Math.abs(Math.sin(t * 8)));
      c.rotate(0.08 * Math.sign(f.x - x));
    }
    if (this.melee ? this.melee.face > 0 : f.x > x) c.scale(-1, 1);
    const pivot =
      pose === "rush"
        ? 0.4
        : pose === "cast"
          ? 0.49
          : pose === "kneel"
            ? 0.35
            : 0.44;
    if (this.melee)
      paintExchange(c, im.collectorrush, this.melee, !!save.quiet);
    else c.drawImage(art, -w * pivot, -h + Math.sin(t * 3) * 2, w, h);
    c.restore();
    if (this.binding) {
      for (let i = 0; i < 3; i++) {
        let u = x + (f.x - x) * 0.31;
        const k = 1 - this.binding / 1.05;
        ring(
          x,
          y - 88,
          147 - 83 * Math.min(1, k * 2),
          colors[i * 2],
          4,
          Math.min(1, k * 3),
        );
        bolt(f.x + f.dir * 43, y - 131 + i * 9, u, y - 88 + 6 * i, gold);
        bolt(u, y - 88 + 6 * i, x, y - 86 + i * 12, gold);
      }
    }
    if (this.ward !== "none" && !finish) {
      let color = colors[this.recommended];
      ring(x, y - 118, 132, color + "c7", 2);
      for (let j = 0; j < 6; j++) {
        let a = t * 0.95 + (j * Math.PI) / 3;
        orb(x + Math.cos(a) * 132, y - 118 + Math.sin(a) * 132, 5, color);
      }
      panel(x - 24, y - 309, 48, 47, color);
      text(glyphs[this.recommended], x, y - 275, 29, color);
      if (this.ward === "tether")
        bar(x - 63, y - 252, 126, 8, this.root / 2.55, colors[4]);
    }
    if (this.root)
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.moveTo(x - 81 + j * 40, y + 4);
        c.quadraticCurveTo(
          x + 128 * Math.sin(t + j),
          y - 80,
          x + 54 * Math.cos(j),
          y - 132 * Math.min(1, (2.55 - this.root) * 4),
        );
        c.strokeStyle = ["#47602b", "#b7e748"][j % 2];
        c.lineWidth = 8;
        c.stroke();
      }
    if (this.thread)
      for (let j = 0; j < 3; j++)
        bolt(f.x, y - 110 + f.y, x, y - 83 - 31 * j, gold);
    if (this.echo) {
      ring(f.x, y - 92, 390 * (1 - this.echo / 0.51), colors[0], 6);
    }
    if (this.water) ring(f.x, y + f.y - 95, 105, "#65eaffab", 5);
    if (this.shine) {
      ring(f.x, y + f.y - 106, 120, gold, 7);
      this.h.sprite("scroll", f.x, y + f.y - 215, 59);
    }
    c.save();
    c.translate(0, y);
    if (f.immune && Math.floor(t * 14) % 2) c.globalAlpha = 0.6;
    const p = joints(f, t);
    if (this.castTime && this.cast >= 0 && !f.move && !f.rolling && !f.stun) {
      const k = save.quiet ? 0.5 : Math.sin((Math.PI * this.castTime) / 0.46);
      const [hx, hy, rx, ry, lean, bend] = [
        [89, -183, 53, -163, 20, 5],
        [28, -235, -49, -222, -9, 8],
        [62, -131, -28, -117, 0, 0],
        [54, -68, 12, -90, 29, 44],
        [-22, -134, 15, -144, -20, 15],
        [55, -231, 62, -185, -8, 6],
      ][this.cast];
      p.neck[0] += lean * k;
      p.neck[1] += bend * k;
      p.hip[1] += bend * 0.7 * k;
      p.head[0] += lean * k;
      p.head[1] += bend * k;
      p.hand = [
        p.hand[0] + (hx - p.hand[0]) * k,
        p.hand[1] + (hy - p.hand[1]) * k,
      ];
      p.rear = [
        p.rear[0] + (rx - p.rear[0]) * k,
        p.rear[1] + (ry - p.rear[1]) * k,
      ];
      orb(
        f.x + f.dir * p.hand[0],
        f.y + p.hand[1],
        13 * Math.max(0, k),
        colors[this.cast],
      );
    }
    paint(c, f, t, im, p);
    c.restore();
    if (f.blocking) ring(f.x + f.dir * 67, y - 130, 59, white, 5);
    if (f.move && f.extension > 0.1) {
      c.save();
      c.translate(f.x, y + f.y - 110);
      c.scale(f.dir, 1);
      c.lineWidth = f.move === "spin" ? 12 : 6;
      c.strokeStyle = f.move === "spin" ? colors[2] : colors[1];
      c.beginPath();
      c.arc(0, 0, 147, -1.03, f.extension * 1.32);
      c.stroke();
      c.restore();
    }
    if (this.stage === 2 && !this.counter && !this.melee && this.surge < 1.16) {
      let high = this.surgeHigh;
      line(0, high ? 394 : 524, 1280, high ? 394 : 524, "#ff785467", 4);
      text(
        high ? "◀  High wave" : "Low wave  ▶",
        high ? 1150 : 130,
        high ? 355 : 489,
        21,
        danger,
      );
    }
    for (let b of this.bolts) {
      let col = b.returned ? gold : b.orb ? colors[0] : danger;
      line(b.x - Math.sign(b.vx) * 94, b.y, b.x, b.y, col + "87", 13);
      orb(b.x, b.y, 24, col);
      orb(b.x, b.y, 11, white);
    }
    for (let spark of this.sparks)
      for (let j = 0; j < 17; j++) {
        let a = j * 2.4,
          d = spark.age * (228 + j * 6);
        line(
          spark.x + Math.cos(a) * d,
          spark.y + Math.sin(a) * d,
          spark.x + Math.cos(a) * (d + 14),
          spark.y + Math.sin(a) * (d + 14),
          spark.color,
          3,
        );
      }
    if (this.flash) {
      c.fillStyle = "#ee363528";
      c.fillRect(0, 0, 1280, 720);
    }
    c.restore();
    c.save();
    panel(22, 19, 947, 91);
    text("MEERA", 100, 49, 20);
    text(
      "THE COLLECTOR   /   " + ["I", "II", "III"][this.stage],
      703,
      49,
      20,
      gold,
    );
    bar(47, 61, 335, 19, f.hp / 100, "#52cbb5");
    bar(47, 88, 335, 9, f.energy / 100, gold);
    bar(424, 61, 520, 19, this.hp / this.maximum, "#de545d");
    for (let i = 1; i < this.chunks; i++)
      line(
        424 + (i * 520) / this.chunks,
        60,
        424 + (i * 520) / this.chunks,
        81,
        "#211826",
        5,
      );
    if (finish) text("Seal broken", 684, 100, 16, gold);
    else text(this.cue, 684, 100, 16, this.warning ? danger : white);
    if (this.melee || this.warning || this.action === "exposed")
      bar(
        436,
        111,
        496,
        9,
        this.melee
          ? Math.max(0, this.melee.clock / this.melee.wind)
          : this.timer / this.duration,
        this.melee || this.warning ? danger : gold,
      );
    if (this.binding) text("Bound by the six scrolls", 640, 611, 27, gold);
    if (this.active) {
      panel(414, 135, 452, 40);
      text(this.objective, 640, 162, 21, gold);
      if (!this.melee && this.time < this.until) text(this.note, 640, 202, 21);
      if (this.streak >= 2 && this.chain)
        text(this.streak + " hit chain", f.x, 276, 24, colors[1]);
      const skill = this.recommended;
      const why = this.reason(skill, true);
      const accent = skill < 0 ? gold : colors[skill];
      const ready = !why;
      panel(304, 578, 465, 68, ready ? accent : "#987855");
      panel(781, 578, 195, 68);
      text(
        this.melee
          ? "L    •    Parry"
          : skill < 0
            ? this.counter
              ? "Space   •   Roll"
              : "J  /  K    •    Strike"
            : "E     " + glyphs[skill] + "   " + names[skill],
        537,
        607,
        24,
        accent,
      );
      text(
        this.melee
          ? "Parry at contact to break his chain"
          : why || "Ready  ·  Press E",
        537,
        632,
        17,
        ready ? white : "#e9c99d",
      );
      text("Q    Scrolls", 878, 607, 21, gold);
      text("Pause & choose", 878, 630, 16);
      if (skill >= 0) {
        ring(
          343,
          612,
          17,
          accent,
          2,
          ready
            ? 1
            : this.cool[skill]
              ? 1 - this.cool[skill] / [3.1, 5.4, 3.7, 5.5, 4.2, 3.3][skill]
              : 0.25,
        );
        if (ready) orb(343, 612, 6, accent);
      }
      if (!window.matchMedia("(any-pointer: coarse)").matches)
        text(
          "A / D  move     W  jump     S  duck     Space  roll     J / K  combo     L  parry     H  help",
          640,
          686,
          19,
        );
    }
    c.restore();
  }
}
