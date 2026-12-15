import {rowing} from "./assistance";
import {miss, notes} from "./observations";
import { boatBeats } from "./rhythm";
import { Combat } from "./combat";
import { fightArt, fightHUD } from "./fightArt";
import type { Hooks } from "./desert";
import {
  finishNames,
  beats,
  rival,
  hazards,
  timing,
  pearls,
} from "./keralaRules";
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const source = "https://www.keralatourism.org/event/pamba-boatrace/97/";
const scenes = [
  {
    art: "prizetheft",
    speaker: "The finish line   ◆   Alappuzha",
    line: "Our crew barely has time to cheer. The rival captain snatches the box of prize money and bolts down the jetty.",
  },
  {
    art: "prizechase",
    speaker: "Meera",
    line: "“Keep the boats together! I can catch him!” Meera leaps from bow to bow as the captain races for open water.",
  },
  {
    art: "deck",
    speaker: "The captain",
    line: "“The Collector promised to pay me if I beat you. Now I’m taking that money myself. Get off my boat.”",
  },
  {
    art: "deck",
    speaker: "Meera",
    line: "“My crew earned every rupee in that box. You’ll have to get past me first.”",
  },
  {
    art: "prizereturn",
    speaker: "Back at the jetty   ◆   Meera",
    line: "“Count it, all of you. We won this together.” The crew lifts the lid. Every rupee of their prize money is there.",
  },
];
export class Kerala {
  sceneIndex = -1;
  sceneTime = 0;
  get story() {
    return scenes[this.sceneIndex];
  }
  advanceStory(skip = false) {
    this.h.held.clear();
    this.sceneTime = 0;
    if (this.sceneIndex === 4) {
      this.sceneIndex = -1;
      this.result(true);
      return;
    }
    this.sceneIndex = skip || this.sceneIndex === 3 ? -1 : this.sceneIndex + 1;
    if (this.sceneIndex === 1) this.h.sound("jump", 0.5);
    if (this.sceneIndex === 2) this.h.sound("stone", 0.32);
    this.h.refresh();
  }
  constructor(private h: Hooks) {}
  get part() {
    return this.h.save.kerala;
  }
  get duel() {
    return this.part >= 5 && this.part <= 7;
  }
  get fight() {
    return this.duel || this.part === 1 || this.part === 2;
  }
  battle!: Combat;
  get pace() {
    return (
      (this.h.save.slow ? 1.42 : 1) * (1 + Math.min(this.retries, 3) * 0.06)
    );
  }
  get target() {
    return rival;
  }
  get deadline() {
    return beats + Math.min(6, this.retries * 2);
  }
  get bow() {
    return 412 - this.lead * (this.h.save.quiet ? 0.48 : 1);
  }
  speed = 0;
  lead = 0;
  pullAge = 2;
  impact = 0;
  intro = true;
  failed = false;
  won = false;
  retries = 0;
  time = 0;
  clock = 0;
  count = 0;

  flash = 0;
  pose = -1;
  message = "";
  lane = 1;
  boat = 1;
  score = 0;
  charge = 0;
  boost = 0;
  last = -1;
  grade = 0;
  strokes:number[]=[];
  collisions=0;
  air = 12;
  x = 70;
  y = 268;
  facing = 1;
  box = 470;
  active = false;

  reset() {
    this.h.held.clear();
    if (this.fight)
      this.battle = new Combat(this.part, this.h.sound, this.h.save.slow);
    this.strokes.length=this.collisions=0;
    this.speed = this.lead = this.impact = 0;
    this.pullAge = 2;
    this.intro = true;
    this.sceneIndex = this.part === 5 ? 0 : -1;
    this.sceneTime = 0;
    this.h.resetBeat?.();
    this.failed = this.won = this.active = false;
    this.time =
      this.clock =
      this.count =
      this.flash =
      this.charge =
      this.boost =
      this.score =
      this.grade =
        0;
    this.last = this.pose = -1;
    this.lane = this.boat = this.facing = 1;

    this.charge = this.part === 4 && this.h.save.shell ? 3 : 0;
    this.air = 12;
    this.x = 70;
    this.y = 268;
    this.box = 470;
    this.message = "";
    this.h.refresh();
  }
  change(n: number) {
    if ((this.won) && this.h.advanceDemo?.()) return;
    this.h.save.kerala = n;
    this.retries = 0;
    if (n >= 8) this.h.save.strength = true;
    this.h.commit();
    this.reset();
    this.h.music();
  }
  result(ok: boolean) {
    if(ok) this.h.reward?.(this.part);
    this.h.held.clear();
    this.won = ok;
    this.failed = !ok;
    if(!ok&&this.part===3)miss("air",this.count+" pearls collected.");
    if(this.part===4){
      if(ok)notes.clear();
      const direction=rowing(this.strokes);
      const ms=Math.round(Math.abs(this.strokes.reduce((a,b)=>a+b,0))/Math.max(1,this.strokes.length)*100);
      if(!ok&&direction!=="race"&&ms>14)miss(direction==="early"?"rowEarly":"rowLate",
        "Last "+this.strokes.length+" strokes averaged "+ms+"% of a beat off.");
      else if(!ok&&!this.collisions)miss("row");
    }
    this.h.sound(ok ? "reward" : "retry", 0.52);
    this.h.refresh();
    this.h.music();
  }
  say(s: string, pose = -1) {
    this.message = s;
    this.flash = 0.5;
    this.pose = pose;
  }
  ui() {
    const p = this.part,
      b = this.h.btn;
    const row = (...a: string[]) =>
      '<div class="bottom">' + a.join("") + "</div>";
    const dialog = (
      name: string,
      s: string,
      buttons = b("Continue · E", "use", true),
    ) =>
      '<section class="dialog"><small>' +
      name +
      "</small><p>" +
      s +
      '</p><div class="row">' +
      buttons +
      "</div></section>";
    const assist = b(
      this.h.save.slow ? "Slower pace ✓" : "Slower pace",
      "slow",
    );
    document.body.dataset.part = String(p);
    document.body.dataset.story = this.story?.art || "";
    if (this.story) {
      document.body.dataset.state = "story";
      return (
        '<section class="dialog" style="bottom:0;width:100%;border-radius:0;border-width:2px 0 0;background:#061a22fa;padding:1.15cqw 3cqw;height:21%;display:flex;gap:2cqw;align-items:center"><div style="flex:1"><small>' +
        this.story.speaker +
        '</small><p style="margin:0.3em 0 0">' +
        this.story.line +
        '</p></div><div class="row">' +
        b(this.sceneIndex === 4 ? "Continue · E" : "Next · E", "use", true) +
        (this.sceneIndex < 3 ? b("Skip", "skipScene") : "") +
        "</div></section>"
      );
    }
    document.body.dataset.state = this.failed
      ? "retry"
      : this.won
        ? "portal"
        : this.intro
          ? "brief"
          : "active";
    if (p === 10)
      return (
        '<section class="paper"><small>Chapter III complete</small><h2>Strength in rhythm</h2><p>In Alappuzha, a single snake boat can carry over a hundred rowers. They sing vanchipattu to keep their strokes together.</p><p>Our drum score and the captain’s challenge are fictional.</p><p>Next • The living bridges of Meghalaya</p><div class="row"><a target="_blank" rel="noopener" href="' +
        source +
        '">Kerala Tourism ↗</a>' +
        b("Replay III", "replay3") +
        b("Meghalaya ›", "hills", true) +
        b("Title", "title") +
        "</div></section>"
      );
    if (this.failed)
      return dialog(
        finishNames[p],
        p === 4
          ? "Your crew covered " +
              Math.floor(this.score * 10) +
              " m of " +
              this.target * 10 +
              " m" +
              ". Row when the rings meet. Save a sprint for a blocked lane."
          : p === 3
            ? "Out of air. Each pearl restores your breath. Watch the current before you dive."
            : "Take space to recover stamina. Guard with L, roll through a rush or jump over a sweep. Retry from this phase.",
        b("Retry · E", "use", true) + assist,
      );
    if (this.won)
      return row(
        b(
          (p === 4 ? "Prize ceremony" : finishNames[p + 1]) +
            "  ·  Enter gateway [E]",
          "use",
          true,
        ),
      );
    if (p === 0)
      return dialog(
        "Chapter III   ◆   Alappuzha, Kerala",
        "“You hide like a buffalo in a pond. Come out!” Gurukkal Amma laughs. “You want the scroll? Win the race. But first, learn to stand.”",
      );
    if (p === 8)
      return dialog(
        "Gurukkal Amma   ◆   Scroll of Strength",
        "“You could have kept the prize, Meera. You brought it back to your crew. That’s strength.” Gurukkal Amma places the third scroll in Meera’s hands.",
      );
    if (this.intro) {
      const brief = [
        "",
        "Move with A and D. Get close and land a palm with J and a kick with K. Roll with Space. Try W to jump, S to crouch or double-tap a direction to dash.",
        "Win a sparring match. Hold L to guard. Chain J, J, K on contact. S + K sweeps low, W then K kicks in the air. Roll past Amma with Space.",
        "Water Walker • Swim with WASD or arrows. Recover the four numbered pearls from the lost oars. Each restores your air. Currents push you sideways. A gold shell is optional and starts your race with a sprint.",
        "Row with Space or E as the two rings meet. A and D switch lanes. Avoid logs, wakes and rival boats before they reach the bow. Three perfect strokes charge F for a four-beat sprint that also protects you. Reach 370 m before the rival crew.",
        "Recover the crew’s stolen prize money. Move freely, guard with L and punish his missed rush. Fill focus for Q to spin. Jump with W and press F to slam. Each third of his health saves.",
        "Crosswind • Jump or crouch through waves. Guard low with S + L. Look for a chance to roll behind the captain.",
        "Last bend • The captain feints and presses forward. Break his guard, use your spin or land a jumping kick.",
        "",
        "Kalari Arts • Move with A and D. Use Q to spin through the cracked screen. Hold D against the heavy chest to push it onto the gold plate. Stand on the plate and press F to slam the lock.",
      ];
      return dialog(
        finishNames[p],
        brief[p],
        b("Begin · E", "use", true) + assist,
      );
    }
    if (this.fight)
      return row(
        ...[
          ["A ◀", "left"],
          ["D ▶", "right"],
          ["W ↑", "up"],
          ["S ↓", "down"],
          ["J Palm", "punch"],
          ["K Kick", "kick"],
          ["L Guard", "guard"],
          ["Space Roll", "roll"],
          ["Q Spin", "echo"],
          ["F Slam", "pour"],
        ].map(([s, a]) => b(s, a)),
      );
    if (p === 4)
      return row(
        b("← A", "left"),
        b("Row · Space", "use", true),
        b("D →", "right"),
        b("Sprint · F", "pour"),
        assist,
      );
    if (p === 3)
      return row(
        b("← A", "left"),
        b("W ↑", "up"),
        b("S ↓", "down"),
        b("D →", "right"),
        assist,
      );
    return row(
      b("← A", "left"),
      b("D →", "right"),
      b("Spin · Q", "echo"),
      b("Slam · F", "pour"),
    );
  }
  input(a: string) {
    if (this.story) {
      if (a === "use" || a === "skipScene")
        this.advanceStory(a === "skipScene");
      return;
    }
    const p = this.part;
    if (p === 10) {
      if (a === "replay3") this.change(0);
      return;
    }
    if (this.failed) {
      if (a === "use") {
        this.retries++;
        this.reset();
        this.sceneIndex = -1;
        this.intro = false;
        this.h.refresh();
        this.h.music();
      }
      return;
    }
    if (this.won || p === 0 || p === 8) {
      if (a === "use") this.change(p + 1);
      return;
    }
    if (this.intro) {
      if (a === "use") {
        this.intro = false;
        this.h.resetBeat?.();
        this.h.held.clear();
        this.h.refresh();
        this.h.music();
      }
      return;
    }
    if (this.fight) {
      this.battle.key(a, this.h.held);
      return;
    }
    if (p === 4) {
      if (a === "left" || a === "right")
        this.lane = clamp(this.lane + (a === "left" ? -1 : 1), 0, 2);
      if (a === "pour" && this.charge >= 3 && !this.boost) {
        this.charge = 0;
        this.boost = 4;
        this.h.sound("door", 0.38);
      }
      if (a === "use") {
        const played = this.h.audioNow
          ? boatBeats(this.h.audioNow() - (this.h.offset?.() ?? 0), this.pace)
          : this.clock;
        const beat = Math.round(played);
        if (beat < 1 || beat > this.deadline || beat <= this.last) return;
        this.last = beat;
        this.strokes.push(played-beat);
        if(this.strokes.length>6)this.strokes.shift();
        this.grade = timing(played - beat);
        this.say(["Off beat", "Good", "Perfect"][this.grade]);
        if (this.grade === 2) this.charge = Math.min(3, this.charge + 1);
        if (this.grade) {
          this.speed +=
            ((this.grade === 2 ? 1.12 : 0.88) + (this.boost ? 0.5 : 0)) / 0.52;
          this.pullAge = 0;
          this.h.sound("ui", 0.18);
        }
      }
    }
    if (p === 9) {
      if (a === "echo") {
        this.say(
          this.x >= 165 && this.count === 0 ? "Screen broken" : "Spin",
          3,
        );
        if (this.x >= 165 && this.count === 0) {
          this.count = 1;
          this.h.sound("break");
        }
      }
      if (a === "pour") {
        if (this.box >= 872 && this.x > 715) {
          this.count = 2;
          this.say("Lock released", 2);
          this.h.sound("door");
        } else {miss("chest");this.say("Push the chest onto the plate");}
      }
    }
  }
  tick(dt: number) {
    this.time += dt;
    this.flash -= dt;

    const data = document.body.dataset;
    data.distance = String(Math.round(this.x));
    data.height = String(Math.round(this.y));

    data.progress = String(this.count);
    data.clock = this.clock.toFixed(3);
    data.lane = String(this.lane);
    data.charge = String(this.charge);
    data.score = String(this.score);
    if (this.part === 4) {
      data.bow = String(this.bow);
      data.speed = String(this.speed);
    }
    if (this.story) {
      this.sceneTime += dt;
      if (this.sceneTime >= 6 && this.sceneIndex < 4) this.advanceStory();
      return;
    }
    if (this.intro || this.won || this.failed) return;
    if (this.fight) {
      const b = this.battle;
      b.assist = this.h.save.slow;
      b.tick(dt, this.h.held);
      data.distance = String(Math.round(b.hero.x));
      data.foe = String(Math.round(b.foe.x));
      data.hp = String(b.hero.hp);
      data.boss = String(b.foe.hp);
      data.move = b.hero.move || "";
      data.focus = String(b.hero.focus);
      data.counter = String(b.counter);
      data.energy = String(b.hero.energy);
      data.opponent = b.foe.move || "";
      data.chain = String(b.chain);
      if (b.part !== this.part) {
        this.h.reward?.(this.part);
        this.h.save.kerala = b.part;
        this.h.commit();
        this.h.refresh();
      }
      if (b.outcome === 1 && this.duel) {
        this.h.reward?.(this.part);
        this.h.held.clear();
        this.sceneIndex = 4;
        this.sceneTime = 0;
        this.h.sound("reward", 0.44);
        this.h.refresh();
      } else if (b.outcome) this.result(b.outcome > 0);
      return;
    }
    const dx =
      Number(this.h.held.has("right")) - Number(this.h.held.has("left"));
    const dy = Number(this.h.held.has("down")) - Number(this.h.held.has("up"));
    if (dx) this.facing = dx;
    if (this.part === 3) {
      if (dx || dy) this.active = true;
      if (!this.active) return;
      this.air -= dt / this.pace;
      this.x = clamp(this.x + dt * (dx * 245 + this.current), 52, 1220);
      this.y = clamp(this.y + dt * dy * 245, 105, 590);
      if (!this.h.save.shell && Math.hypot(this.x - 615, this.y - 560) < 54) {
        this.h.save.shell = true;
        this.h.commit();
        this.say("Sprint stored");
        this.h.sound("reward", 0.35);
      }
      const pt = pearls[this.count];
      if (pt && Math.hypot(this.x - pt[0], this.y - pt[1]) < 55) {
        this.count++;
        this.air = 12;
        this.h.sound("ui");
        if (this.count === pearls.length) this.result(true);
      } else if (this.air <= 0) this.result(false);
      return;
    }
    if (this.part === 4) {
      const prev = this.clock;
      this.clock = this.h.audioNow ? boatBeats(this.h.audioNow(),this.pace)
        : prev + dt / (this.pace * (this.count < 32 ? 0.59 : 0.49));
      this.boat += clamp(this.lane - this.boat, -dt * 6, dt * 6);
      if (Math.floor(prev) !== Math.floor(this.clock))
        this.h.sound("pulse" + (Math.floor(this.clock) % 4), 0.52);
      // Integrate drag in beat units so assist changes the tempo, not the distance per pull.
      const step = this.clock - prev,
        old = this.score,
        decay = Math.exp(-step / 0.52);
      this.pullAge += step;
      this.impact = Math.max(0, this.impact - step);
      this.score += this.speed * 0.52 * (1 - decay);
      this.speed *= decay;
      const desired = Math.min(
        114,
        this.score * 6 + this.speed * 28 + (this.boost ? 13 : 0),
      );
      this.lead +=
        (desired - this.lead) *
        (1 - Math.exp(-step * (desired > this.lead ? 6 : 1.7)));
      for (const [at, lanes, kind] of hazards) {
        if (
          old < at &&
          this.score >= at &&
          lanes.includes(Math.round(this.boat)) &&
          !this.boost
        ) {
          this.collisions++;miss("collision",kind+" · "+this.collisions+" this race.");
          this.speed *= 0.12;
          this.impact = 0.55;
          this.say(kind + " • slowed");
          this.h.sound("break", 0.32);
        }
      }
      if (this.clock >= this.count + 1.32) {
        this.count++;
        this.grade = 0;
        this.boost = Math.max(0, this.boost - 1);
      }
      if (this.score >= this.target) {
        this.score = this.target;
        this.result(true);
      } else if (this.count >= this.deadline) this.result(false);
      return;
    }
    if (this.part === 9) {
      this.x = clamp(
        this.x + dx * dt * 305,
        56,
        this.count === 0 ? 235 : this.count === 1 ? this.box - 74 : 1220,
      );
      if (this.count === 1 && dx > 0 && this.x >= this.box - 75)
        this.box = Math.min(890, this.box + dt * 125);
      if (this.x > 1100) this.result(true);
    }
  }
  get current() {
    return this.y > 310 && this.y < 400 ? -100 : 0;
  }
  draw(c: CanvasRenderingContext2D) {
    const { images, sprite, save, portal } = this.h;
    const p = this.part,
      t = save.quiet ? 0 : this.time;
    const gold = "#ffcf65",
      aqua = "#76fff4",
      ink = "#06262ef0",
      red = "#f86546";
    const card = (
      x: number,
      y: number,
      w: number,
      h: number,
      color = ink,
      edge = gold,
    ) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, 10);
      c.fill();
      if (edge) {
        c.lineWidth = 2;
        c.strokeStyle = edge;
        c.stroke();
      }
    };
    const text = (
      s: string,
      x: number,
      y: number,
      size = 24,
      color = "#fff4d7",
    ) => {
      c.fillStyle = color;
      c.font = "bold " + size + "px Georgia";
      c.textAlign = "center";
      c.fillText(s, x, y);
    };
    const ring = (x: number, y: number, r: number, col: string, w = 4) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    };
    const halo = (x: number, y: number, w: number) =>
      c.drawImage(images.glow, x - w / 2, y - w / 2, w, w);
    const frame = (
      name: string,
      k: number,
      x: number,
      y: number,
      h: number,
      w = h,
    ) => {
      const img = images[name],
        a = img.width / 2,
        b = img.height / 2;
      c.drawImage(
        img,
        (k % 2) * a,
        Math.floor(k / 2) * b,
        a,
        b,
        x - w / 2,
        y - h,
        w,
        h,
      );
    };
    if ((this.story && this.story.art !== "deck") || (this.won && p === 7)) {
      const art = images[this.story?.art || "prizereturn"];
      c.save();
      const age = save.quiet ? 0 : this.sceneTime;
      const scale = 1 + Math.min(1, age / 6) * 0.038;
      c.drawImage(
        art,
        640 - 640 * scale,
        320 - 360 * scale,
        1280 * scale,
        720 * scale,
      );
      if (!save.quiet && this.story) {
        c.fillStyle = "rgba(4,13,25," + Math.max(0, 1 - age * 4) + ")";
        c.fillRect(0, 0, 1280, 720);
      }
      c.restore();
      if (this.won) {
        card(0, 565, 1280, 155);
        text(
          "Prize money returned   ◆   The crew is waiting",
          640,
          612,
          25,
          gold,
        );
      }
      return;
    }
    const bob = this.duel ? Math.sin(t * 2.6) * 8 : 0;
    const bg =
      p === 10
        ? "journal"
        : p === 8
          ? "strength"
          : p === 3
            ? "river"
            : p === 4
              ? "regatta"
              : this.duel || p === 9
                ? "deck"
                : "kalari";
    c.save();
    c.save();
    if (this.fight && !save.quiet && !this.intro && !this.won) {
      const { hero, foe, stop } = this.battle;
      const zoom =
        1 +
        clamp((550 - Math.abs(hero.x - foe.x)) / 1900, 0, 0.19) +
        Math.max(0, stop) * 0.35;
      const offset = clamp(
        (hero.x + foe.x) * 0.5 * zoom - 640,
        0,
        1280 * (zoom - 1),
      );
      c.translate(-offset, -500 * (zoom - 1));
      c.scale(zoom, zoom);
    }
    c.drawImage(images[bg], 0, bob - 10, 1280, 740);
    if (p === 0) {
      frame("stance", 0, 405, 562, 285);
      frame("opponents", 0, 840, 562, 283);
    }
    if (this.duel) {
      const cy = 495 + bob;
      c.save();
      c.translate(1040, cy - 17);
      c.beginPath();
      c.moveTo(4, 5);
      c.lineTo(93, 8);
      c.lineTo(113, 0);
      c.lineTo(106, 48);
      c.lineTo(88, 59);
      c.lineTo(0, 53);
      c.closePath();
      c.clip();
      c.drawImage(images.prizereturn, 770, 582, 360, 186, 0, 0, 115, 60);
      c.restore();
    }
    if (this.fight) fightArt(c, this.battle, save.quiet, images);
    c.restore();
    if (this.fight && !this.story) fightHUD(c, this.battle);
    if (p === 3) {
      card(347, 21, 580, 67);
      text(
        "Pearls " +
          this.count +
          " / 4     ◆     Air " +
          Math.ceil(this.air) +
          " s",
        637,
        64,
      );
      for (let i = 0; i < 16; i++)
        text(
          "‹‹",
          1280 - ((i * 79 + t * 95) % 1280),
          333 + (i % 3) * 24,
          27,
          "#86ecf8bd",
        );
      pearls.forEach(([x, y], i) => {
        if (i < this.count) return;
        if (i === this.count) halo(x, y, 138);
        ring(x, y, 25, i === this.count ? gold : aqua);
        text(String(i + 1), x, y + 8);
      });
      if (!save.shell) {
        halo(615, 560, 120);
        sprite("amber", 615, 584, 52);
        text("Sprint", 615, 519, 22);
      }
      c.save();
      c.translate(this.x, this.y);
      c.scale(this.facing, 1);
      frame("swimmer", Math.floor(t * 5) % 4, 0, 35, 70, 149);
      c.restore();
      if (this.flash > 0) text(this.message, 640, 145, 26, gold);
    }

    if (p === 4) {
      const cx = (lane: number, u: number) =>
        640 + (lane - 1) * (168 + 194 * u);
      const bow = this.bow;
      const water = (u: number) => 218 + (bow - 218) * u;
      const travel = this.score;
      for (let j = 0; j < 10; j++) {
        const v = ((j + travel * 0.72) % 10) / 10;
        const depth = v * v;
        for (const side of [-1, 1]) {
          const xx = 640 + side * (225 + 535 * depth),
            yy = 248 + 397 * depth;
          const radius = 4 + 14 * depth;
          card(
            xx - radius,
            yy - radius,
            radius * 2,
            radius * 1.65,
            j % 2 ? red : gold,
            "#fff1c2",
          );
        }
      }
      for (let i = 0; i < 94; i++) {
        const u = ((i * 67 + travel * 24) % 100) * 0.01;
        card(
          640 + (((i * 113) % 1320) - 660) * (0.45 + u),
          243 + u * 417,
          3 + 19 * u,
          1 + u,
          "#dffaff83",
          "",
        );
      }
      c.strokeStyle = "#fff1bbba";
      c.setLineDash([14, 17]);
      c.lineDashOffset = -travel * 90;
      c.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.moveTo(cx(i + 0.5, 0), 239);
        c.lineTo(cx(i + 0.5, 1.9), 645);
        c.stroke();
      }
      c.setLineDash([]);
      c.lineDashOffset = 0;
      const x = cx(this.boat, 1);
      if (this.target - travel < 5) {
        const yy = water(1 - (this.target - travel) / 5);
        for (let j = 0; j < 44; j++)
          for (let k = 0; k < 2; k++)
            card(
              90 + j * 25,
              yy + k * 12,
              25,
              12,
              (j + k) % 2 ? "#171d24" : "#fff",
              "",
            );
      }
      c.save();
      c.translate(x, bow + 106);
      c.rotate(save.quiet ? 0 : (this.lane - this.boat) * 0.085);
      c.translate(-x, -504);
      // Oar blades swing back on each stroke and lift for recovery.
      const pull = save.quiet
        ? 0
        : Math.sin(Math.min(1, this.pullAge * 1.4) * 2 * Math.PI);
      for (let j = 0; j < 10; j++)
        for (const side of [-1, 1]) {
          const cy = 426 + j * 12;
          c.save();
          c.translate(x + side * (13 + j * 3.6), cy);
          c.scale(side, 1);
          c.rotate(0.25 + pull * 0.4);
          const l = 23 + j * 3;
          card(0, -1.6, l, 3.2, "#713914", "");
          card(l - 1, -4, 14, 8, "#e4a341", "#623715");
          if (pull > 0.55) ring(l + 10, 3, 7, "#e3fcff9c", 2);
          c.restore();
        }
      c.drawImage(images.crew, x - 81, 398 + 2 * Math.sin(t * 4), 162, 232);
      for (let j = 0; j < Math.min(19, this.speed * 13); j++) {
        const u = (travel * 0.92 + j / 13) % 1;
        for (const s of [-1, 1])
          ring(
            x + s * (57 + 56 * u),
            506 + 95 * u,
            2 + 7 * u,
            this.boost ? gold : "#deffffad",
            2,
          );
      }
      c.restore();
      if (this.impact > 0) ring(x, bow, 25 + 90 * (0.55 - this.impact), red, 5);
      for (const [at, lanes, kind] of hazards) {
        const left = at - travel;
        if (left > 5 || left <= 0) continue;
        const u = 1 - left / 5,
          y = water(u),
          size = 0.55 + 0.48 * u;
        for (const l of lanes) {
          const xx = cx(l, u);
          if (kind === "Wake") {
            for (let j = 0; j < 3; j++) {
              c.beginPath();
              c.moveTo(xx - 68 * size, y - 15 + j * 8);
              c.lineTo(xx, y + j * 8);
              c.lineTo(xx + 68 * size, y - 15 + j * 8);
              c.strokeStyle = aqua;
              c.lineWidth = 5;
              c.stroke();
            }
          } else if (kind === "Rival")
            c.drawImage(
              images.crew,
              xx - 40 * size,
              y - 72 * size,
              80 * size,
              82 * size,
            );
          else sprite("beam", xx, y + 10, 30 * size, 155 * size);
          card(xx - 47, y - 64, 94, 34, "#641c13ed", red);
          text(kind, xx, y - 40, 20);
        }
      }
      card(22, 20, 274, 86);
      text(Math.floor(this.score * 10) + " / 370 m", 159, 54, 23);
      text("Stroke " + this.count + " / " + this.deadline, 159, 86, 21, gold);
      card(333, 20, 590, 87);
      for (let i = 0; i < 2; i++) {
        const by = 44 + i * 36;
        text(i ? "Rival" : "Crew", 388, by + 7, 19);
        card(434, by - 6, 464, 13, "#335153", "");
        card(
          434,
          by - 6,
          Math.min(
            464,
            464 *
              (i
                ? this.clock / (this.deadline + 0.32)
                : this.score / this.target),
          ),
          13,
          i ? red : aqua,
          "",
        );
      }
      card(38, 553, 205, 65);
      text(
        this.boost
          ? "Sprint • " + this.boost
          : "Charge " + this.charge + " / 3",
        140,
        593,
        22,
        gold,
      );
      card(306, 542, 664, 91);
      const phase = this.clock % 1;
      for (let i = -1; i <= 3; i++) {
        const xx = 493 + (i - phase) * 139;
        if (xx > 322 && xx < 697) ring(xx, 586, 11, gold, 7);
      }
      ring(493, 586, 23, aqua, 5);
      ring(493, 586, 23 + (1 - phase) * 21, gold, 3);
      card(706, 553, 251, 68, "#123c3f", this.grade === 2 ? gold : aqua);
      text(
        this.flash > 0 ? this.message : "Row on the ring",
        832,
        594,
        22,
        this.grade === 2 ? gold : aqua,
      );
      if (this.won) {
        card(348, 195, 584, 99);
        text(
          "Finish   ◆   370 m in " + Math.round(this.clock) + " strokes",
          640,
          255,
          33,
          gold,
        );
      }
    }
    if (p === 9) {
      card(303, 21, 650, 65);
      text(
        [
          "Break the screen with Q",
          "Push the chest to the plate · F to slam",
          "Run to the arch",
        ][this.count],
        628,
        63,
      );
      if (!this.count) sprite("cracked", 292, 538, 185, 94);
      ring(892, 536, 40, gold);
      if (this.count < 2) {
        sprite("floor", this.box, 539, 95, 111);
        sprite("bull", this.box, 525, 66);
      }
      sprite("door", 1140, 547, 206);
      const pose =
        this.flash > 0
          ? "echo"
          : this.h.held.size
            ? "run" + (1 + (Math.floor(t * 12) % 8))
            : "idle1";
      sprite(
        pose,
        this.x,
        540,
        135,
        undefined,
        this.flash > 0 && this.pose === 3 && !save.quiet
          ? this.flash * 4 * Math.PI
          : 0,
        this.facing < 0,
      );
      if (this.flash > 0) {
        halo(this.x, 464, 176);
        card(432, 160, 416, 60);
        text(this.message, 640, 199);
      }
    }
    if (p === 10) {
      c.drawImage(images.strength, 164, 193, 410, 236);
      text("Alappuzha", 366, 490, 35, "#672f1b");
      text("Scroll III   ◆   Kalari Arts", 366, 536, 24, "#66390e");
    }
    if (this.won) portal(1140, 561, t);
    c.restore();
  }
}
