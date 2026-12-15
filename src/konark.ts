import {miss, notes} from "./observations";
import { ending, endAt, team } from "./ending";
import { CollectorDuel } from "./collector";
import type { Hooks } from "./desert";
import {
  wrap,
  gears,
  starts,
  goals,
  turn,
  mirrors,
  beam,
  wheel,
  target,
  phrase,
  pads,
  rounds,
  routes,
  widths,
  sealStart,
  unlock,
} from "./konarkRules";
const films: Record<number, string[][]> = {
  0: [
    [
      "VI   •   Konark, Odisha",
      "The thread from Abhaneri goes slack at sunrise. On the last page of Dadu’s journal, a wheel casts a long, ink-black shadow.",
    ],
    [
      "Dadu’s journal",
      "At the right hour the sun itself will point the way. Watch what the shadow touches.",
    ],
    [
      "Guru Sanjukta",
      "Your grandfather came here with the very same frown. I told him the answer was right under his feet.",
    ],
    ["Meera", "The wheel’s shadow! It’s pointing at those mirrors."],
    [
      "Chotu",
      "And that noise over the sea? Please tell me it’s a very large bee.",
    ],
  ],
  4: [
    [
      "The dancing walls",
      "A seam of light travels across the wall. For a moment the carved dancers seem to breathe.",
    ],
    [
      "Guru Sanjukta",
      "These walls are a dance book. Each stone is a step. Watch my hands first. Then watch the way I turn.",
    ],
    ["Meera", "Dadu drew these poses backwards."],
    [
      "Guru Sanjukta",
      "He was standing where you are, looking at me. Try it from my side.",
    ],
  ],
  8: [
    [
      "The Collector   •   Over the loudspeaker",
      "Leave the scroll on the roof, Miss Rao. Unless you’d like to ask your grandfather what I do with broken promises.",
    ],
    [
      "Meera",
      "Chotu, take this page to the Keepers. Tell them where to meet us.",
    ],
    ["Chotu", "And leave you up here with that thing?"],
    ["Meera", "I’ve got the sun. He’s got a searchlight. Go!"],
  ],
  13: [
    [
      "The Scroll of Light",
      "Meera slides off the stone horse onto wet sand. The six scrolls break loose from her satchel, one by one.",
    ],
    ["Chotu", "Uh … Meera? They’re doing a thing. A glowy thing."],
    [
      "Meera",
      "The lines meet at Nalanda. And there’s the Collector, following them straight to Dadu.",
    ],
    ["Chotu", "The Keepers got your message. We won’t be going in alone."],
  ],
  15: [
    [
      "The Last Library",
      "The floor slides open. Far below the university, a thousand shelves glow in the dust.",
    ],
    ["Meera", "They saved it. They saved all of it."],
    [
      "The Collector",
      "Thank you, Miss Rao. One person’s heritage is another person’s fortune.",
    ],
    ["Meera", "It was never yours to sell. It belongs to everyone."],
    [
      "The Collector",
      "Everything belongs to someone. Usually the person who can pay.",
    ],
    [
      "The Collector",
      "These shelves have kept their secrets for centuries. This seal will keep yours.",
    ],
    [
      "Meera",
      "You took the key. You forgot what the six scrolls can do together.",
    ],
  ],
  22: [
    ["Gurukkal Amma", "You said it belongs to everyone. So, everyone came."],
    [
      "Six voices",
      "Venkanna, Rukhsana, Amma, Bah Kyn, Bhanwar Lal ji and Guru Sanjukta step into the light. Behind them, the stair is full of people.",
    ],
    [
      "The Lieutenant",
      "I owe you a life, Meera. The way to your grandfather is clear.",
    ],
    ["Chotu", "Keys! Why does nobody ever watch the bird?"],
    [
      "The final knot",
      "Chotu snatches the keys. Bhanwar Lal ji knots the glowing strings Meera left around the Collector’s wrists. The police take him away as Meera runs to Dadu.",
    ],
  ],
  16: [
    [
      "Dadu",
      "You found the scrolls. But look behind you, Meera. You found the people who keep them alive.",
    ],
    ["Meera", "I followed your journal to the very last page."],
    ["Dadu", "Good. We’ll have to get you another one."],
  ],
  17: [
    [
      "Weeks later   •   Nalanda",
      "The library doors open to everyone. Bah Kyn turns a page with both hands. Rukhsana traces an old sign. At the puppet show, every seat is taken.",
    ],
    [
      "Meera’s journal",
      "Culture isn’t something you dig up. It’s something you carry.",
    ],
    ["Chotu", "So … sequel? Please say sequel."],
    [
      "The last page",
      "A seventh symbol flickers on the paper. Meera closes the book, smiling.",
    ],
  ],
};
const guide: Record<number, string[]> = {
  1: [
    "16 • Catch the Sun   /   Dawn",
    "A / D select a mirror. W / S turn it forward or back. Each dial wraps from 8 to 1. Match all three targets to hit the marked spoke. The signed numbers show how W turns each dial. E locks the beam. R resets.",
  ],
  2: [
    "Midday   •   Counterweights",
    "The second mirror turns its neighbour with it. Seven turns, no spare moves. Work backwards from the gold numbers. A / D select, W / S turn, E locks.",
  ],
  3: [
    "Last light   •   The triple gear",
    "Every mirror now moves all three dials. Some move two notches. Solve the whole chain in nine turns. E seals the wheel. R rewinds.",
  ],
  5: [
    "17   •   The dancing walls",
    "Watch five poses and their facing marks. Repeat them in order. A / W / D choose the pictured stance. Space flips the facing mark. E commits each step. R replays from the start.",
  ],
  6: [
    "The reflection   •   Seven steps",
    "Remember seven poses. Perform them in REVERSE order with each facing mark flipped. A / W / D select, Space flips, E commits. The timer starts after the demonstration.",
  ],
  7: [
    "The five gifts",
    "Hold D. W jumps, S slides. Q breaks a violet seal with Echo or grows a green bridge. Hold S to swim through blue water. J strikes a guard. F catches a golden string. Reach the scroll and take it with E.",
  ],
  9: [
    "18   •   The Collector’s final grab",
    "A / D move. At the lit wheel, use F within reach to pull away the guard’s shield, then J to strike. Stand on the wheel to charge Light. E reflects it at the searchlight. W jumps and Space rolls through falling rubble. Break three lenses.",
  ],
  10: [
    "Eye of the storm   •   Four lenses",
    "Read each guard’s crest. Violet needs F then J. Green needs Q then K. Charge at each cleared wheel and press E. Twin falling stones now bracket your old position. Space rolls through impact. S ducks the sweeping light.",
  ],
  11: [
    "The breaking roof",
    "Hold D. W jumps gaps, S slides beneath wheels, E deflects red light. Q grows green roots, J strikes and F swings. The roof falls behind you. Act just before each mark.",
  ],
  12: [
    "The stone horse",
    "Keep running. Q echoes at violet seals or grows roots at green buds. Hold S across water. E redirects light. F swings, J strikes. Jump the final gap to the stone horse.",
  ],
  14: [
    "Nalanda   •   The six seals",
    "A / D select a scroll. W / S turn its arrow and spin the next one the opposite way. The last links to the first. Point all six arrows up in five turns. E channels Sunbeam. R resets.",
  ],
};
const clamp = (x: number, l: number, r: number) => Math.max(l, Math.min(r, x));
const close = (a: number, b: number, n: number) => Math.abs(a - b) < n;
const commands: Record<string, string> = {
  echo: "grow",
  roots: "grow",
  guard: "strike",
  string: "force",
  sun: "use",
};
const keys: Record<string, string> = {
  jump: "W",
  roll: "S",
  water: "Hold S",
  roots: "Q",
  echo: "Q",
  guard: "J",
  sun: "E",
  string: "F",
};
const gold = "#ffdc70",
  red = "#ff856b",
  blue = "#77eaff",
  green = "#bfff71";
export class Konark {
  private closing: "page" | "film" | "credits" | "returned" = "page";
  private showClosing(state: typeof this.closing){
    this.closing=state;
    this.t=state==="credits"?endAt:0;
    this.h.held.clear();
    this.h.refresh();
  }
  fightEnd: CollectorDuel;
  constructor(private h: Hooks, private revealVault?: () => void) {
    this.fightEnd = new CollectorDuel(h, () => this.change(this.p + 1));
  }
  get duel() {
    return this.p >= 19 && this.p <= 21;
  }
  get p() {
    return this.h.save.sun;
  }
  get optics() {
    return this.p >= 1 && this.p <= 3;
  }
  get dance() {
    return this.p === 5 || this.p === 6;
  }
  get boss() {
    return this.p === 9 || this.p === 10;
  }
  get run() {
    return routes[this.p];
  }
  get limit() {
    return this.p === 14 ? 5 : [6, 7, 9][this.p - 1];
  }
  get order() {
    return rounds[this.p - 9];
  }
  get pad() {
    return pads[this.order[Math.min(this.hits, this.order.length - 1)]];
  }
  get heavy() {
    return this.p === 10 && this.hits % 2 === 0;
  }
  get open() {
    return this.guard === 0;
  }
  get aim() {
    return this.p === 10 ? 1.87 : 2.36;
  }
  get elapsed() {
    return this.t - this.demo;
  }
  get phrase() {
    return phrase(this.p, this.variant);
  }
  get demo() {
    return this.phrase.seen.length * 0.99;
  }
  get deadline() {
    return this.p === 6 ? 21 : 20;
  }
  t = 0;
  page = 0;
  life = 3;
  won = false;
  intro = false;
  help = false;
  failed = "";
  note = "";
  until = 0;
  selected = 0;
  values: number[] = [];
  moves = 0;
  variant = 0;
  flip = false;
  beat = -1;
  flash = 0;
  x = 110;
  y = 505;
  vy = 0;
  slide = 0;
  cast = 0;
  dir = 0;
  back = false;
  start = false;
  edge = -214;
  cleared = new Set<number>();
  hits = 0;
  guard = 2;
  charge = 0;
  stun = 0;
  attack = 0;
  roll = 0;
  cool = 0;
  hurt = 0;
  mark = 0;
  rock = 0;
  blast = 0;
  lastX = 0;
  shock = 0;
  impactX = 0;
  bossTime = 0;
  reset(retry = false) {
    this.closing="page";
    if (this.duel) return this.fightEnd.reset();
    if (!retry) {
      this.life = 3;
      this.variant = Math.floor(Math.random() * 6);
    }
    this.t =
      this.page =
      this.selected =
      this.moves =
      this.flash =
      this.vy =
      this.slide =
      this.cast =
      this.dir =
      this.hits =
      this.charge =
      this.stun =
      this.attack =
      this.roll =
      this.cool =
      this.hurt =
      this.blast =
      this.shock =
      this.bossTime =
        0;
    this.x = 110;
    this.y = 505;
    this.edge = -214;
    this.rock = this.aim;
    this.mark = -500;
    this.guard = 2;
    this.beat = -1;
    this.won = this.help = this.flip = this.start = this.back = false;
    this.failed = this.note = "";
    this.cleared.clear();
    this.intro = !!guide[this.p] && !retry;
    this.values = this.optics
      ? [...starts[this.p - 1]]
      : this.p === 14
        ? [...sealStart]
        : [];
    this.h.held.clear();
    Object.assign(document.body.dataset, {
      distance: "110",
      hits: "0",
      charge: "0",
      guard: "2",
      beat: "-1",
      pulse: "-1",
    });
    this.h.refresh();
  }
  change(n: number) {
    const opening = this.p === 14 && this.won && n === 15;
    if ((n === 22 || (!this.duel && this.won)) && this.h.advanceDemo?.()) return;
    let save = this.h.save;
    if (n === 14 && this.h.finishRegion) {
      this.h.finishRegion(5);
      return;
    }
    save.sun = n;
    if (n === 8) save.light = true;
    if (n === 18) save.finished = true;
    this.h.commit();
    this.reset();
    this.h.music();
    if (opening) this.revealVault?.();
  }
  say(s: string) {
    if(s.startsWith("No turns"))miss("turns");
    if(s.startsWith("Read the crest"))miss("crest");
    if(s.startsWith("Get closer"))miss("distance");
    this.note = s;
    this.until = this.t + 1.8;
  }
  win() {
    this.h.reward?.(this.p);
    this.won = true;
    this.dir = 0;
    this.h.held.clear();
    this.h.sound("reward");
    this.h.refresh();
  }
  lose(msg: string) {
    if(this.optics){
      const aligned=beam(this.p,this.values).path.length-3;
      miss("mirror",["The first reflection went astray.","The first reflection lined up.","The first two reflections lined up."][aligned]);
    }
    else if(this.p===14)miss("seal",this.values.filter(Boolean).length+" arrows still out.");
    else if(this.dance){
      const expected=this.phrase.answer[this.moves];
      miss(msg.startsWith("Time")?"danceTime":expected%3===this.selected?"facing":(expected>=3)!==this.flip?"facingBoth":"pose","Step "+(this.moves+1)+".");
    }else if(this.run){
      miss(msg.startsWith("The roof")?"roof":msg.startsWith("Hold S")?"water":msg.startsWith("Tap S")?"beam":
        msg.startsWith("Missed")?"mark":"fall");
    }else if(this.boss)miss(msg.startsWith("Guard")?"hit":msg.startsWith("Duck")?"sweep":"rocks");
    this.h.sound("retry");
    if (--this.life <= 0) {
      this.failed = msg;
      this.h.refresh();
      return;
    }
    if (this.boss) {
      this.hurt = 1.45;
      this.charge = 0;
      this.rock = this.aim;
      this.attack = 0;
      this.mark = -500;
    } else this.reset(true);
    this.say(msg);
  }
  ui() {
    if (this.duel) return this.fightEnd.ui();
    const b = this.h.btn,
      p = this.p,
      film = films[p],
      ds = document.body.dataset;
    ds.part = String(p);
    ds.state = this.failed
      ? "retry"
      : this.won
        ? "portal"
        : film
          ? "story"
          : p === 18
            ? "journal"
            : this.intro || this.help
              ? "brief"
              : "active";
    const dialog = ([title, body]: string[], buttons: string) =>
      '<section class="dialog"><small>' +
      title +
      "</small><p>" +
      body +
      '</p><div class="row">' +
      buttons +
      "</div></section>";
    const bottom = (buttons: string) =>
      '<div class="bottom">' + buttons + "</div>";
    if(p===18 && this.closing==="film"){
      ds.state="ending";
      return bottom(b("Skip to credits  [E]","skip"));
    }
    if(p===18 && this.closing==="credits"){
      ds.state="endcredits";
      return '<span style="position:absolute;clip-path:inset(100%)">Leathmind. '+team.map(row=>row.join(", ")).join(". ")+
        '</span>'+bottom(b("Last page  [E]","lastPage")+b("Replay ending","ending")+b("Journal Lane","lane",true)+b("Title","title"));
    }
    if (p === 18)
      return (
        '<section class="paper"><small>VI   •   Konark   /   The end</small><h2>The Scroll of Light</h2><p>The Sun Temple’s 24 carved wheels form a monumental chariot. Its wheels can also serve as sundials.</p><p>Six stories, six places. Keep them alive.</p><div class="row"><a target="_blank" rel="noopener" href="https://odishatourism.gov.in/en/places/konark-sun-temple">Odisha Tourism ↗</a>' +
        b(this.closing==="page"?"Watch ending  [E]":"Replay ending  [E]", "ending",true) +
        b("Replay VI", "replay6") +
        b("Fight again", "duel6", true) +
        b("Journal Lane", "lane") +
        b("Credits", "credits") +
        b("Title", "title") +
        "</div></section>"
      );
    if (film)
      return dialog(
        film[this.page],
        b("Continue  [E]", "use", true) + b("Skip scene", "skip"),
      );
    if (this.failed)
      return dialog(
        [guide[p][0], this.failed],
        b("Retry  [E]", "use", true) +
          b("Slower pace " + (this.h.save.slow ? "✓" : ""), "slow"),
      );
    if (this.intro || this.help)
      return dialog(
        guide[p],
        b(this.help ? "Resume [E]" : "Begin [E]", "use", true),
      );
    if (this.won)
      return bottom(
        b(
          (p === 7
            ? "Take the sixth scroll"
            : p === 12
              ? "Ride to the shore"
              : p === 14
                ? "Enter the Last Library"
                : "Enter gateway") + "  [E]",
          "use",
          true,
        ),
      );
    if (!window.matchMedia("(any-pointer: coarse)").matches)
      return bottom(b("Help  H", "hint"));
    return bottom(
      [
        ["◀", "left"],
        ["▲", "up"],
        ["▼", "down"],
        ["▶", "right"],
        ["E", "use"],
        ["Q", "grow"],
        ["F", "force"],
        ["Space", "space"],
        ["J", "strike"],
        ["K", "kick"],
        ["R", "undo"],
        ["?", "hint"],
      ]
        .map(([l, a]) => b(l, a))
        .join(""),
    );
  }
  point(x: number, y: number) {
    if (this.duel) return this.fightEnd.point(x,y);
    if (this.won && x > 915) return this.input("use");
    if (this.intro || this.help || this.failed || this.won) return;
    if (this.optics) {
      let i = mirrors.findIndex(([a, b]) => close(x, a, 76) && close(y, b, 94));
      if (i >= 0) {
        this.selected = i;
        this.input(y < mirrors[i][1] ? "up" : "down");
      }
    }
    if (this.dance && y > 515 && y < 650)
      this.selected = clamp(Math.round((x - 640) / 210) + 1, 0, 2);
  }

  input(a: string) {
    if (this.duel) return this.fightEnd.input(a);
    if (!a) return;
    let p = this.p;
    if (p === 18) {
      if(a==="ending")return this.showClosing("film");
      if(a==="lastPage")return this.showClosing("returned");
      if(a==="use" || a==="space" || a==="skip")
        return this.showClosing(this.closing==="film"?"credits":this.closing==="credits"?"returned":"film");
      if (a === "duel6") this.change(19);
      if (a === "replay6") this.change(0);
      return;
    }
    if (films[p]) {
      if (a === "skip" || (a === "use" && ++this.page >= films[p].length))
        return this.change(p === 15 ? 19 : p === 22 ? 16 : p + 1);
      if (a === "use") {
        this.t = 0;
        this.h.sound("ui", 0.28);
        this.h.refresh();
      }
      return;
    }
    if (this.failed || this.won || this.intro || this.help) {
      if (a !== "use" && !(this.help && a === "hint")) return;
      if (this.failed) return this.reset();
      if (this.won) return this.change(p === 15 ? 19 : p === 22 ? 16 : p + 1);
      this.intro = this.help = false;
      this.h.held.clear();
      this.h.refresh();
      return;
    }
    if (a === "hint") {
      this.help = true;
      this.h.refresh();
      return;
    }
    if (a === "undo" && !this.run && !this.boss) return this.reset(true);
    if (this.optics || p === 14) {
      let n = this.values.length;
      if (a === "left" || a === "right")
        this.selected = wrap(this.selected + (a === "left" ? -1 : 1), n);
      if (a === "up" || a === "down") {
        if (this.moves >= this.limit)
          return this.say("No turns left • R resets");
        let d = a === "up" ? 1 : -1;
        this.values = this.optics
          ? turn(p, this.values, this.selected, d)
          : unlock(this.values, this.selected, d);
        this.moves++;
        this.h.sound("stone", 0.47);
      }
      if (a === "use") {
        if (
          this.optics
            ? beam(p, this.values).aligned
            : this.values.every((x) => !x)
        )
          return this.win();
        return this.lose(
          this.optics
            ? "The beam missed. Trace the first broken link."
            : "The seals must all point up.",
        );
      }
      return;
    }
    if (this.dance) {
      if (this.t < this.demo) return;
      if (a === "space") this.flip = !this.flip;
      if (["left", "up", "right"].includes(a))
        this.selected = ["left", "up", "right"].indexOf(a);
      if (a === "use") {
        const { answer } = this.phrase;
        if (this.selected + (this.flip ? 3 : 0) !== answer[this.moves])
          return this.lose(
            "The carving faded at step " +
              (this.moves + 1) +
              ". Watch the facing arrow too.",
          );
        this.h.sound("peacock", 0.35);
        this.flash = 0.24;
        if (++this.moves === answer.length) this.win();
      }
      return;
    }
    if (this.boss) return this.fight(a);
    if (!this.run) return;
    if (a === "up" && this.y === 505 && !this.vy) {
      this.vy = -695;
      this.slide = 0;
      this.h.sound("jump");
    }
    if (a === "down" && !this.vy) {
      this.slide = 0.53;
      this.h.sound("slide");
    }
    for (let [at, kind] of this.run.obstacles) {
      if (
        a === commands[kind] &&
        this.x >= at - (kind === "guard" ? 156 : 205) &&
        this.x <= at + 8 &&
        !this.cleared.has(at)
      ) {
        this.cleared.add(at);
        this.cast = 0.34;
        this.h.sound(
          kind === "guard" ? "impact" : kind === "string" ? "swish" : "echo",
        );
        return;
      }
    }
  }
  get sweep() {
    return this.p === 10 && this.bossTime % 5.6 >= 5.2;
  }
  get dim() {
    return this.p === 10 && this.bossTime % 5.6 >= 4.15;
  }
  get low() {
    return this.h.held.has("down");
  }
  get rocks() {
    return this.p === 9
      ? [this.mark]
      : [this.mark, this.mark + (this.mark > 640 ? -188 : 188)];
  }
  fight(a: string) {
    this.start = true;
    if (a === "space" && !this.cool) {
      this.cool = 0.94;
      this.roll = 0.43;
      this.h.sound("swish");
      return;
    }
    if (a === "up" && this.y === 505 && !this.vy) {
      this.vy = -615;
      this.h.sound("jump");
      return;
    }
    if (a === "use") {
      if (this.charge < 1)
        return this.say("Clear the marked wheel and stand in its light");
      this.hits++;
      this.lastX = this.x;
      this.blast = 0.48;
      this.h.sound("echo");
      this.charge = this.attack = this.stun = 0;
      this.guard = 2;
      if (this.hits === this.order.length) return this.win();
      this.rock = this.aim;
      this.mark = -500;
      return;
    }
    if (this.roll || this.open) return;
    if (
      this.guard === 2 &&
      a === (this.heavy ? "grow" : "force") &&
      close(this.x, this.pad, 192)
    ) {
      this.guard = 1;
      this.stun = 1.24;
      this.attack = 0;
      this.cast = 0.24;
      this.h.sound("swish");
    } else if (
      this.guard === 1 &&
      a === (this.heavy ? "kick" : "strike") &&
      close(this.x, this.pad, 112)
    ) {
      this.guard = 0;
      this.cast = 0.31;
      this.attack = 0;
      this.h.sound("impact");
    } else if (["strike", "kick", "grow", "force"].includes(a))
      this.say(
        close(this.x, this.pad, 192)
          ? "Read the crest • close in before striking"
          : "Get closer to the marked wheel",
      );
  }
  tick(dt: number) {
    if (this.duel) return this.fightEnd.tick(dt);
    if(this.p===18){
      this.t+=dt;
      if(this.closing==="page" && this.t>=9)return this.showClosing("film");
      if(this.closing==="film" && this.t>=endAt)return this.showClosing("credits");
      return;
    }
    if (this.intro || this.failed || this.won || this.help) return;
    dt *= this.h.save.slow ? 0.75 : 1;
    this.t += dt;
    for (let k of [
      "flash",
      "slide",
      "cast",
      "roll",
      "cool",
      "hurt",
      "blast",
      "shock",
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    const ds = document.body.dataset;
    if (this.dance) {
      const i = Math.floor(this.t / 0.99);
      if (this.beat !== i && this.t < this.demo) {
        this.beat = i;
        this.h.sound(
          ["elephant", "peacock", "lion"][this.phrase.seen[i] % 3],
          0.3,
        );
      }
      ds.pulse = String(i);
      ds.beat = String(this.t < this.demo ? this.phrase.seen[i] : -1);
      if (this.elapsed >= this.deadline)
        return this.lose(
          "Time ran out. Memorise the sequence before repeating it.",
        );
      return;
    }
    if (!this.run && !this.boss) return;
    this.dir =
      Number(this.h.held.has("right")) - Number(this.h.held.has("left"));
    if (this.dir) {
      this.start = true;
      this.back = this.dir < 0;
    }
    if (!this.start) return;
    this.x = clamp(
      this.x +
        dt *
          this.dir *
          (this.boss ? (this.roll ? 545 : this.low ? 147 : 362) : 376),
      72,
      this.boss ? 1208 : this.run.end,
    );
    this.vy += dt * 1740;
    this.y += this.vy * dt;
    if (this.y >= 505) {
      this.y = 505;
      this.vy = 0;
    }
    ds.distance = String(Math.round(this.x));
    if (this.run) {
      if (this.p !== 7) {
        this.edge += dt * (this.p === 11 ? 366 : 381);
        if (this.x < this.edge + 24)
          return this.lose(
            "The roof gave way. Keep moving even while using your powers.",
          );
      }
      for (let [at, kind] of this.run.obstacles) {
        if (this.cleared.has(at)) continue;
        let dx = this.x - at;
        if (kind === "jump" && dx > 7 && dx < widths.jump - 7 && this.y >= 505)
          return this.lose("Jump closer to the edge.");
        if (kind === "water" && dx > 6 && dx < widths.water - 6 && !this.low)
          return this.lose("Hold S through the entire channel.");
        if (kind === "roll" && Math.abs(dx) < 43 && !this.slide)
          return this.lose("Tap S just before the wheel.");
        if (commands[kind] && dx >= (widths[kind] ? 0 : -36))
          return this.lose(
            "Missed the " + kind + " mark. Use " + keys[kind] + " on approach.",
          );
      }
      if (this.p === 12 && this.x >= this.run.end - 60 && this.vy >= 0) {
        if (this.y > 432)
          return this.lose(
            "Take off closer to the last edge to reach the saddle.",
          );
        if (this.y >= 396) {
          this.y = 396;
          this.vy = 0;
          this.win();
        }
      } else if (this.p !== 12 && this.x >= this.run.end) this.win();
      return;
    }
    this.bossTime += dt;
    if (this.guard === 1) {
      this.stun -= dt;
      if (this.stun <= 0) this.guard = 2;
    }
    if (this.guard === 2 && close(this.x, this.pad, 143)) {
      this.attack += dt;
      if (this.attack > 0.88) {
        this.attack = 0;
        if (!this.roll && !this.hurt && this.y > 444)
          return this.lose("Guard strike! Break the shield or roll away.");
      }
    } else this.attack = 0;
    if (
      this.open &&
      close(this.x, this.pad, 85) &&
      !this.roll &&
      this.y === 505
    )
      this.charge = Math.min(
        1,
        this.charge + dt / (this.p === 9 ? 0.64 : 0.86),
      );
    this.rock -= dt;
    if (this.rock <= 1.05 && this.mark < 0) {
      this.mark = this.x;
      this.h.sound("stone", 0.38);
    }
    if (this.rock <= 0) {
      this.shock = 0.32;
      this.rock = this.aim;
      const struck = this.rocks.some((x) => close(this.x, x, 74));
      this.impactX = this.mark;
      this.mark = -500;
      this.h.sound("break", 0.45);
      if (struck && !this.hurt && !this.roll && this.y > 420)
        return this.lose(
          "Move away from the red marks or roll through impact.",
        );
    }
    if (this.sweep && !this.low && !this.roll && !this.hurt)
      return this.lose("Duck under the amber sweep with S.");
    Object.assign(ds, {
      hits: String(this.hits),
      guard: String(this.guard),
      charge: String(this.charge),
      rock: String(this.rock),
      sweep: String(this.dim),
      health: String(this.life),
    });
  }

  draw(c: CanvasRenderingContext2D) {
    if(this.p===18 && (this.closing==="film" || this.closing==="credits"))
      return ending(c,this.h.images,this.t,this.h.save.quiet);
    if (this.duel) return this.fightEnd.draw(c);
    const { images: im, sprite } = this.h,
      p = this.p,
      t = this.h.save.quiet ? 0 : this.t;
    c.save();
    let bg =
      p === 0 || p === 4
        ? "guru"
        : p === 13
          ? "mapsky"
          : p === 14
            ? "nalanda"
            : p === 22
              ? "lastknot"
              : p === 15
                ? this.page >= 5
                  ? "laststand"
                  : "library"
                : p === 16
                  ? "reunion"
                  : p >= 17
                    ? "epilogue"
                    : p < 7
                      ? "solar"
                      : "rooftops";
    let z = films[p] ? Math.min(45, t * 6) : 0;
    c.drawImage(im[bg], -z, -z * 0.56, 1280 + z * 2, 720 + z * 1.12);
    function line(
      x: number,
      y: number,
      u: number,
      v: number,
      col: string,
      w = 3,
    ) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    }
    function disk(x: number, y: number, r: number, col: string) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
    function words(
      s: string,
      x: number,
      y: number,
      size = 21,
      col = "#fff3cd",
    ) {
      c.font = "bold " + size + "px Georgia,Segoe UI Symbol";
      c.textAlign = "center";
      c.strokeStyle = "#291523";
      c.lineWidth = 4;
      c.strokeText(s, x, y);
      c.fillStyle = col;
      c.fillText(s, x, y);
    }
    function box(
      x: number,
      y: number,
      w: number,
      h: number,
      col = "#1e1325ed",
      stroke = "#d7a157",
      r = 14,
    ) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fillStyle = col;
      c.fill();
      c.strokeStyle = stroke;
      c.lineWidth = 1.5;
      c.stroke();
    }
    function tag(s: string, x: number, y: number, size = 20, col = "#fff3cd") {
      c.font = "bold " + size + "px Georgia";
      let w = c.measureText(s).width + 34;
      box(x - w / 2, y - size - 7, w, size + 19);
      words(s, x, y, size, col);
    }
    function glow(x: number, y: number, r = 117) {
      c.drawImage(im.glow, x - r / 2, y - r / 2, r, r);
    }
    function ray(x: number, y: number, u: number, v: number, color = gold) {
      c.save();
      c.shadowColor = color;
      c.shadowBlur = 16;
      line(x, y, u, v, color, 8);
      line(x, y, u, v, "#fffce7", 3);
      c.restore();
    }
    function chop(x: number, y: number, w: number) {
      const h = (w * im.chopper.height) / im.chopper.width;
      c.drawImage(im.chopper, x - w * 0.63, y - h * 0.5, w, h);
      let spread = w * (0.3 + 0.31 * Math.abs(Math.cos(t * 44)));
      line(x - spread, y - h * 0.47, x + spread, y - h * 0.47, "#371e35cc", 6);
      line(
        x - spread * 0.9,
        y - h * 0.51,
        x + spread * 0.9,
        y - h * 0.43,
        "#18162177",
        4,
      );
      disk(x + w * 0.29, y + h * 0.18, 6, "#fff7c7");
      glow(x + w * 0.29, y + h * 0.18, 50);
    }
    function floor(l: number, r: number, y: number) {
      let n = Math.ceil((r - l) / 196);
      for (let i = 0; i < n; i++)
        sprite(
          "floor",
          l + ((i + 0.5) * (r - l)) / n,
          y + 104,
          110,
          (r - l) / n + 3,
        );
    }
    for (let i = 1; i < 53; i++)
      disk(
        (i * 247 + t * 22) % 1280,
        (i * i * 51 + 800 - ((t * 15) % 720)) % 720,
        1.8 + Math.sin(i + t * 4),
        "#ffe48987",
      );
    if (p === 8) {
      chop(791 + Math.sin(t) * 54, 209 + Math.cos(t) * 15, 525);
      floor(0, 1280, 508);
      sprite("watch", 307, 507, 168);
      sprite("scroll", 432, 411, 109);
      glow(427, 359, 191);
      sprite(
        Math.sin(t * 17) > 0 ? "up" : "down",
        370 + Math.min(820, t * 212),
        320 - Math.min(200, t * 50),
        61,
      );
    }
    if (p === 22 && this.page >= 3) {
      sprite(
        Math.sin(t * 19) > 0 ? "up" : "down",
        718 + Math.sin(t * 2) * 147,
        306 + Math.sin(t * 4) * 48,
        83,
      );
      sprite(
        "key",
        730 + Math.sin(t * 2) * 147,
        355 + Math.sin(t * 4) * 48,
        52,
      );
    }
    if (p === 17 && this.page === 3) glow(700, 492, 184 + Math.sin(t * 4) * 27);
    if (films[p] || p === 18) {
      c.restore();
      return;
    }
    if (this.dance || p === 14) {
      c.fillStyle = "#160b20a1";
      c.fillRect(0, 0, 1280, 720);
    }
    if (this.optics) {
      const state = beam(p, this.values),
        [sx, sy] = state.path[0],
        [tx, ty] = target(p);
      glow(sx, sy, 248);
      disk(sx, sy, 33, "#fffcc4");
      for (let j = 0; j < 8; j++) {
        let a = (j * Math.PI) / 4;
        disk(
          wheel[0] + 149 * Math.cos(a),
          wheel[1] + 149 * Math.sin(a),
          8,
          "#ffeab3",
        );
      }
      glow(tx, ty, 128);
      disk(tx, ty, 20, "#ffb719");
      disk(tx, ty, 11, "#fffeca");
      for (let i = 0; i < 3; i++) {
        const [x, y] = mirrors[i];
        sprite("column", x, 695, 700 - y, 82);
        sprite("hub", x, y + 26, 56);
      }
      for (let [i, [u, v]] of state.path.slice(1).entries())
        ray(state.path[i][0], state.path[i][1], u, v);
      for (let [i, [x, y]] of mirrors.entries()) {
        if (this.selected === i) glow(x, y, 202);
        c.save();
        c.translate(x, y);
        c.rotate(state.tilts[i]);
        let gradient = c.createLinearGradient(-49, -9, 49, 9);
        gradient.addColorStop(0, "#6592a4");
        gradient.addColorStop(0.47, "#fffef3");
        gradient.addColorStop(1, "#739ab6");
        c.fillStyle = gradient;
        c.beginPath();
        c.ellipse(0, 0, 53, 14, 0, 0, 7);
        c.fill();
        c.lineWidth = this.selected === i ? 6 : 3;
        c.strokeStyle = this.selected === i ? "#fff680" : "#f7b951";
        c.stroke();
        c.restore();
        const delta = gears[p - 1][this.selected][i];
        tag(
          this.values[i] +
            1 +
            " → " +
            (goals[p - 1][i] + 1) +
            "    " +
            (delta > 0 ? "+" : "") +
            delta,
          x,
          y - 72,
          21,
          this.selected === i ? gold : "#fff7d7",
        );
      }
      sprite("idle" + ((Math.floor(t * 5) % 6) + 1), 111, 648, 153);
      tag(
        guide[p][0] +
          "     •     " +
          (this.limit - this.moves) +
          (this.limit - this.moves === 1 ? " turn" : " turns"),
        643,
        56,
        22,
      );
      tag(
        state.aligned
          ? "Aligned   •   E to seal"
          : "A / D  select    •    W / S  turn    •    E  lock    •    R  reset",
        632,
        619,
        20,
      );
    }
    if (this.dance) {
      let { seen, answer } = this.phrase,
        show = this.t < this.demo,
        current = show
          ? seen[Math.floor(this.t / 0.99)]
          : this.selected + (this.flip ? 3 : 0);
      const pose = (
        n: number,
        x: number,
        y: number,
        w: number,
        h: number,
        stone: boolean,
      ) => {
        box(
          x - w / 2 - 5,
          y - 5,
          w + 10,
          h + 10,
          "#421e1f",
          stone ? "#ffddab" : "#e59835",
        );
        c.save();
        c.translate(x, y);
        if (n >= 3) c.scale(-1, 1);
        if (stone) c.filter = "sepia(1) saturate(1.45) brightness(.91)";
        let sheet = im.odissi,
          tw = sheet.width / 3;
        c.drawImage(sheet, tw * (n % 3), 0, tw, sheet.height, -w / 2, 0, w, h);
        c.restore();
        tag(
          ["A", "W", "D"][n % 3] + "   " + (n >= 3 ? "◀" : "▶"),
          x,
          y + h - 12,
          22,
          gold,
        );
      };
      tag(
        show
          ? "Guru Sanjukta    •    Watch " +
              (Math.floor(this.t / 0.99) + 1) +
              " / " +
              seen.length
          : (p === 6 ? "Reverse and mirror" : "Repeat the dance") +
              "   •   " +
              Math.ceil(this.deadline - this.elapsed) +
              " s",
        640,
        53,
        22,
      );
      pose(current, show ? 640 : 838, 126, 285, 422, show);
      if (!show) {
        pose(
          this.moves
            ? answer[this.moves - 1]
            : this.selected + (this.flip ? 3 : 0),
          444,
          126,
          285,
          422,
          true,
        );
        tag(this.moves ? "Last step" : "Stone echo", 444, 104, 18);
        tag("Meera", 838, 104, 18);
      }
      for (let j = 0; j < seen.length; j++) {
        let x = 640 + (j - ((seen.length - 1) * 49) / 98) * 49;
        disk(x, 583, 11, "#ebae5b");
        disk(
          x,
          583,
          8,
          j < this.moves ? green : show && this.beat === j ? gold : "#241426",
        );
      }
      tag(
        show
          ? "Remember pose and facing"
          : "A / W / D   pose     •     Space   mirror     •     E   commit     •     R   replay",
        640,
        627,
        19,
      );
    }
    if (p === 14) {
      tag(
        "The Last Library     •     " +
          (5 - this.moves) +
          (this.moves === 4 ? " turn" : " turns"),
        640,
        53,
        23,
      );
      for (let j = 0; j < 6; j++) {
        let a = (Math.PI * j) / 3 - Math.PI / 2,
          x = 640 + 294 * Math.cos(a),
          y = 338 + 176 * Math.sin(a);
        if (!this.values[j]) {
          ray(x, y, 640, 353);
          glow(x, y, 140);
        }
        disk(x, y, 49, j === this.selected ? gold : "#885a37");
        disk(x, y, 44, "#221930");
        words(
          ["↑", "→", "↓", "←"][this.values[j]],
          x,
          y + 13,
          43,
          this.values[j] ? blue : gold,
        );
        words(
          ["Sound", "Rivers", "Strength", "Patience", "Stories", "Light"][j],
          x,
          y + 72,
          19,
        );
      }
      sprite("watch", 173, 590, 173);
      glow(640, 353, 140);
      sprite("scroll", 640, 402, 97);
      tag(
        "A / D   select    •    W / S   turn    •    E   Sunbeam    •    R   reset",
        640,
        644,
      );
    }
    if (this.boss || this.run) {
      const guard = (x: number, y: number, size: number, right = false) => {
        c.save();
        c.translate(x, y);
        if (right) c.scale(-1, 1);
        c.drawImage(im.scout, -size * 0.34, -size, size * 0.68, size);
        c.restore();
      };
      const me = (x: number, y: number, pose = "", height = 122) => {
        let low = this.slide || (this.boss && this.low);
        c.save();
        if (this.hurt && Math.floor(t * 11) % 2) c.globalAlpha = 0.49;
        c.shadowColor = "#ffe996";
        c.shadowBlur = 6;
        sprite(
          pose ||
            (this.roll
              ? "roll"
              : this.cast
                ? "echo"
                : this.vy < 0
                  ? "jump"
                  : this.vy > 0
                    ? "fall"
                    : low
                      ? "slide"
                      : this.dir
                        ? "run" + (1 + (Math.floor(t * 14) % 8))
                        : "idle" + (1 + (Math.floor(t * 5) % 6))),
          x,
          y + 3,
          pose ? height : this.roll ? 85 : low ? 56 : height,
          undefined,
          this.roll ? t * 15 : 0,
          this.back,
        );
        c.restore();
      };
      if (this.boss) {
        const hx = 649 + Math.sin(t * 0.96) * 344,
          hy = 176 + Math.sin(t * 2.33) * 24;
        if (p === 10) {
          c.fillStyle = "#1f15465e";
          c.fillRect(0, 0, 1280, 720);
          for (let i = 0; i < 130; i++) {
            let x = (i * 291 + t * 138) % 1280,
              y = (i * i * 97 + t * 825) % 720;
            line(x, y, x + 5, y + 19, "#ddefff56", 1.5);
          }
        }
        let spot = this.mark < 0 ? this.x : this.mark;
        c.beginPath();
        c.moveTo(hx + 101, hy + 23);
        c.lineTo(spot - 98, 508);
        c.lineTo(spot + 98, 508);
        c.closePath();
        c.fillStyle = this.mark < 0 ? "#ffec7852" : "#ff474678";
        c.fill();
        chop(hx, hy, 368);
        floor(-10, 1290, 505);
        for (let [i, x] of pads.entries()) {
          const hot = x === this.pad;
          if (hot) glow(x, 495, 254);
          sprite(
            i % 2 ? "wheelB" : "wheelA",
            x,
            601,
            146,
            146,
            hot ? t * 0.65 : 0,
          );
          line(x - 80, 506, x + 80, 506, hot ? gold : "#4f2923", 8);
        }
        if (!this.open && !this.won) {
          let gx =
            this.pad +
            (this.attack > 0.65 ? (this.x > this.pad ? 41 : -41) : 0);
          guard(gx, 505, 150, this.x > gx);
          if (this.guard === 1) {
            if (this.heavy) sprite("vine", gx, 501, 110, 100);
            else ray(this.x, 411, gx, 448);
          } else {
            disk(gx, 428, 35, this.heavy ? "#72db7c9c" : "#c077ffad");
            words(this.heavy ? "Q" : "F", gx, 437, 29);
          }
          tag(
            this.heavy
              ? this.guard === 2
                ? "Q   •   K"
                : "K"
              : this.guard === 2
                ? "F   •   J"
                : "J",
            this.pad,
            329,
            22,
            this.heavy ? green : "#f2b3ff",
          );
          if (this.attack)
            line(
              gx - 48,
              349,
              gx - 48 + (96 * this.attack) / 0.88,
              349,
              red,
              7,
            );
        }
        if (this.mark >= 0)
          for (let at of this.rocks) {
            let y = 493 - 534 * (1 - Math.pow(1 - this.rock / 1.05, 2));
            line(at - 74, 503, at + 74, 503, "#ff333a", 12);
            sprite("boulder", at, y, 83, 83, t * 4);
            words("!", at, 364, 32, red);
          }
        if (this.shock) {
          for (let j = 0; j < 14; j++)
            sprite(
              "debris",
              this.impactX + Math.sin(j * 16) * 124,
              505 - this.shock * 204,
              20,
              20,
              t * 5,
            );
        }
        if (this.dim) {
          line(
            0,
            428,
            1280,
            428,
            this.sweep ? "#ffe942" : "#fbca6855",
            this.sweep ? 22 : 5,
          );
          tag("S   •   Duck", 641, 288, 21, gold);
        }
        me(this.x, this.y, "", 140);
        if (this.blast) {
          ray(this.lastX, 421, hx + 98, hy + 24);
          glow(hx, hy, 286);
        }
        tag(
          "The Collector    •    " +
            (this.order.length - this.hits) +
            " lenses     /     " +
            (p === 9 ? "I" : "II"),
          640,
          49,
          22,
        );
        tag(
          this.charge === 1
            ? "E   •   Redirect sunlight"
            : this.open
              ? "Charge on the gold wheel"
              : "Break the guard’s crest    •    Space rolls",
          640,
          619,
        );
        line(463, 79, 817, 79, "#2d1d34", 13);
        line(463, 79, 463 + 354 * this.charge, 79, gold, 10);
      } else {
        const track = this.run,
          cam = Math.min(track.end - 1054, Math.max(0, this.x - 360));
        c.save();
        c.translate(-cam, 0);
        let start = Math.max(this.edge, cam - 50),
          swing = 0,
          swim = false;
        for (let [at, k] of track.obstacles) {
          let width = widths[k] || 0,
            done = this.cleared.has(at);
          if (at > cam + 1500) break;
          if (width) {
            if (at > start) floor(start, at, 505);
            start = Math.max(start, at + width);
          }
          if (at + width < this.edge || at + width < cam - 150) continue;
          if (k === "jump") {
            for (let i = 0; i <= 12; i++)
              disk(
                at + (i * width) / 12,
                482 - 112 * Math.sin((i * Math.PI) / 12),
                4,
                gold,
              );
          }
          if (k === "water") {
            c.fillStyle = "#047389cc";
            c.fillRect(at, 497, width, 250);
            for (let j = 0; j < 28; j++) {
              let u = at + 12 + ((j * 57 + t * 74) % 265),
                v = 505 + j * 3 + Math.sin(j + t * 6) * 6;
              line(u, v, u + 27, v + 2, blue, 2);
            }
            swim = this.x > at && this.x < at + width;
          }
          if (k === "roots") {
            for (let i = 0; i < 6; i++) {
              let u = at;
              let y = 500;
              for (let j = 1; j <= (done ? 24 : 3); j++) {
                let nx = at + (j * width) / 24,
                  ny = 512 + Math.sin(i + j * 0.51) * 11;
                line(u, y, nx, ny, i % 2 ? "#417732" : "#aec43a", 7);
                u = nx;
                y = ny;
              }
            }
            glow(at, 490, 122);
          }
          if (k === "string") {
            let attach = at + width * 0.5;
            sprite("hub", attach, 199, 72);
            let f = clamp((this.x - at) / width, 0, 1);
            if (done && this.x >= at && this.x <= at + width) {
              swing = Math.sin(f * Math.PI) * 61 + 0.1;
              ray(attach, 167, this.x, 393 + swing);
            } else ray(attach, 167, at - 41, 402);
          }
          if (k === "roll") {
            line(at, 0, at, 351, "#6f432b", 15);
            sprite("wheelA", at, 435, 201, 201, 2 * t);
          }
          if (k === "guard" && !done) guard(at, 505, 134);
          if (k === "echo" && !done) {
            sprite("cracked", at, 505, 155, 102);
            disk(at, 427, 33, "#a050f5d6");
            words("♫", at, 437, 32);
          }
          if (k === "sun" && !done) {
            ray(at - 150, 117, at, 505, red);
            disk(at, 440, 25, "#ec4139");
          }
          if (!done && this.x < at - 8 && !(k === "jump" && this.vy))
            tag(
              keys[k],
              at + (k === "water" || k === "jump" ? width / 2 : 0),
              k === "roll" ? 303 : 317,
              20,
              k === "roots"
                ? green
                : k === "water"
                  ? blue
                  : k === "sun"
                    ? red
                    : gold,
            );
        }
        if (start < cam + 1450) floor(start, cam + 1450, 505);
        if (p !== 7)
          for (let j = 0; j < 23; j++) {
            let f = (j * 0.61 + t * 0.85) % 1;
            sprite(
              "debris",
              this.edge - 188 * f,
              527 + 192 * f * f,
              23 + (j % 5) * 13,
              40 + (j % 5) * 11,
              t * 6 + j,
            );
          }
        if (p === 7) {
          glow(track.end + 70, 437, 212);
          sprite("scroll", track.end + 70, 465 + Math.sin(t * 3) * 9, 87);
        }
        if (p === 12) c.drawImage(im.steed, track.end - 145, 315, 285, 191);
        if (swim) sprite("slide", this.x, 528 + Math.sin(t * 11) * 6, 64);
        else if (swing) me(this.x, this.y + swing, "grab", 121);
        else if (this.won && p === 12) me(this.x, 396, "celebrate", 122);
        else me(this.x, this.y);
        c.restore();
        if (p !== 7)
          chop(240 + 72 * Math.sin(t), 142 + 33 * Math.cos(t * 2), 279);
        tag(
          guide[p][0] +
            "     •     " +
            (this.won
              ? 100
              : Math.min(99, Math.floor((this.x / track.end) * 100))) +
            "%",
          640,
          52,
          21,
        );
      }
    }
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = i < this.life ? 1 : 0.2;
      c.drawImage(im.heart, 28 + i * 41, 24, 38, 36);
    }
    c.globalAlpha = 1;
    if (this.won && p !== 12 && p !== 7 && p !== 14)
      this.h.portal(1141, 561, t);
    if (this.note && this.t < this.until) tag(this.note, 640, 111);
    c.restore();
  }
}
