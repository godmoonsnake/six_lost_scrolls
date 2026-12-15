import {miss, notes} from "./observations";
import type { Hooks } from "./desert";
import {
  sundials,
  pools,
  links,
  pull,
  start,
  targets,
  symbols,
  offsets,
  flights,
  maps,
  seals,
  loops,
  marks,
  xy,
  gate,
  stations,
  stairs,
  cover,
  guard,
} from "./abhaneriRules";
const film: Record<number, string[][]> = {
  0: [
    [
      "V   •   The puppet’s secret",
      "Folded into the Scroll of Patience is a faded ticket. Meera follows its red tassel to the last puppet tent at the Abhaneri fair.",
    ],
    [
      "Bhanwar Lal ji  •  in a tiny voice",
      "Thirteen floors down it waits! But beware, traveller. The stairs tell lies.",
    ],
    [
      "Meera",
      "That ticket has my grandfather’s handwriting on it. Did he come here?",
    ],
    [
      "Bhanwar Lal ji",
      "Every year. He always stayed for the ending. These days nobody does.",
    ],
    [
      "Bhanwar Lal ji",
      "Here. You take the strings. If you can finish his story, you’ll know which stairs to trust.",
    ],
  ],
  4: [
    [
      "The last bow",
      "A boy in the front row starts clapping. Then the whole tent joins in. Bhanwar Lal ji presses three brass tokens into Meera’s palm.",
    ],
    [
      "Bhanwar Lal ji",
      "Sun, moon, lotus. Follow them down to the water. Below the waterline, a reflection reads backwards.",
    ],
    [
      "Chotu",
      "We’ve got company. Three lanterns in the well, and I recognise that silver mask.",
    ],
  ],
  7: [
    [
      "Chand Baori  •  After dark",
      "A familiar voice rises from the steps. The Lieutenant is handing lanterns to her scouts.",
    ],
    [
      "The Lieutenant",
      "Take the three bells out of the arch. If she rings them together the whole village will hear.",
    ],
    [
      "Meera",
      "That’s the plan, then. Chotu, can you make a sound like a falling coin?",
    ],
    ["Chotu", "That depends. How much is it worth?"],
  ],
  10: [
    [
      "The last landing",
      "The bells ring out across Abhaneri. Footsteps answer from the rim. The Lieutenant cuts the ropes holding the stone lifts.",
    ],
    [
      "The Lieutenant",
      "You saved my life on that bridge. I’ll give you the same chance. Walk away.",
    ],
    ["Meera", "Give me my grandfather back and I will."],
  ],
  12: [
    [
      "Still water",
      "Chotu dips his beak into the golden light. The scroll shatters into ripples.",
    ],
    ["Meera", "The story reads backwards. It’s a reflection! Look up, Chotu."],
    [
      "The Lieutenant",
      "The Collector says thank you, Meera. You’ve done all the hard work for him.",
    ],
    [
      "The Scroll of Stories",
      "The Lieutenant slips into the crowd. A thread of light catches around Meera’s finger, and the fifth scroll falls into her hands.",
    ],
    [
      "Meera",
      "Every scroll we find leads him closer too. This time we choose where the string goes.",
    ],
  ],
};
const brief: Record<number, string[]> = {
  1: [
    "13   •   The king calls the sun",
    "A / D choose a string. W raises it, S lowers it. Each pull also moves linked rings. Match all four gold targets in six pulls. Heights wrap from 5 to 1. E performs, R resets.",
  ],
  2: [
    "13   •   The queen steals the moon",
    "Each cord now moves a different group. Read the signed changes under the rings. Seven pulls, no spare moves. E performs. R resets.",
  ],
  3: [
    "13   •   The lotus opens",
    "Eight pulls. The last cord moves its own ring twice. Work backwards from the gold marks. E performs, R resets.",
  ],
  5: [
    "14   •   The lying stairs",
    "WASD follows stairs. Collect the three emblems in story order, then enter the arch. Use Space at a brass ◐ to swap sunlight and moonlight before the next gate. Q bridges roots, F breaks cracked stone. H shows the legend. R restarts.",
  ],
  6: [
    "14   •   Below the waterline",
    "Reverse the story. Watch for false loops. Space changes light at ◐. Q grows roots and F breaks stone. Fill your lungs with E at a blue pool before crossing water. Your breath lasts three moves.",
  ],
  8: [
    "15   •   The stolen bells",
    "A / D move. Take each bell with E, then S at the stairs. Space toggles hiding at dark screens. F sends Chotu to distract your scout. Q binds one scout briefly. Get all three bells to the arch before dawn.",
  ],
  9: [
    "15   •   The lantern hunt",
    "Recover the three clappers. The Lieutenant sweeps the steps with a second light. Brass plates make noise unless you sneak with W held. F distracts, Q binds. Hide with Space at dark screens.",
  ],
  11: [
    "The moving stones",
    "A / D leap between lifts. Let the Lieutenant close in, then dodge her lunge with Space. J counters on the same stone while she recovers. Q binds her briefly. Escape the red falling stone after each hit. Score four hits.",
  ],
  13: [
    "Puppet Strings   •   The sun gate",
    "The scroll’s reflection points to the anchors above. A / D choose a ring. Q pulls it and its linked neighbour. Light all four rings, then Space swings to the arch. R resets.",
  ],
};
const near = (x: number, y: number, r = 64) => Math.abs(x - y) <= r;
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x));
const slots = [366, 535, 740, 909];
const labels = ["", "Sun", "Moon", "Lotus"];
export class Abhaneri {
  constructor(private h: Hooks) {}
  get p() {
    return this.h.save.well;
  }
  get puppet() {
    return this.p > 0 && this.p < 4;
  }
  get maze() {
    return this.p === 5 || this.p === 6;
  }
  get sneak() {
    return this.p === 8 || this.p === 9;
  }
  get m() {
    return +(this.p === 6 || this.p === 9);
  }
  get order() {
    return marks(this.m);
  }
  get limit() {
    return this.puppet ? 5 + this.p : this.maze ? 22 + this.m * 4 : 6;
  }
  get clock() {
    return (this.m ? 39 : 48) - this.t;
  }
  get lamp() {
    return 630 + 495 * Math.sin(this.t * 1.32 + this.row);
  }
  get patrol() {
    return guard(this.row, this.t - this.pausedPatrol[this.row], this.m === 1);
  }
  get hidden() {
    return this.hide && cover.some((x) => near(x, this.x, 58));
  }
  get board() {
    return this.p === 13 ? [0, 0, 0, 0] : targets[this.p - 1];
  }
  pausedPatrol = [0, 0, 0];
  entered = false;
  t = 0;
  page = 0;
  intro = false;
  won = false;
  failed = "";
  help = false;
  note = "";
  until = 0;
  life = 3;
  cord = 0;
  values: number[] = [];
  moves = 0;
  pos = 0;
  prev = 0;
  lit = 0;
  power = -1;
  breath = 0;
  got = 0;
  travel = 0;
  x = 140;
  row = 0;
  hide = false;
  moving = 0;
  alert = 0;
  lure = 0;
  bind = 0;
  cool = 0;
  bird = 0;
  noise = 0;
  flip = false;
  player = 1;
  oldEnemy = 3;
  hop = 0;
  moveEnemy(n: number) {
    this.oldEnemy = this.enemy;
    this.enemy = n;
    this.hop = 1;
  }
  enemy = 3;
  hp = 4;
  phase = 0;
  timer = 1;
  dodge = 0;
  lock = 0;
  hit = 0;
  sink = -1;
  fall = 0;
  launch = 0;
  last = 1;
  reset(retain = false) {
    if (!retain) this.life = 3;
    this.t =
      this.page =
      this.cord =
      this.moves =
      this.lit =
      this.breath =
      this.got =
      this.travel =
      this.row =
      this.alert =
      this.lure =
      this.bind =
      this.cool =
      this.bird =
      this.noise =
      this.moving =
      this.phase =
      this.dodge =
      this.lock =
      this.hit =
      this.fall =
      this.launch =
        0;
    this.x = 140;
    document.body.dataset.distance = "140";
    document.body.dataset.clock = "0";
    document.body.dataset.phase = "0";
    this.player = this.last = 1;
    this.hop = 0;
    this.enemy = 3;
    this.hp = 4;
    this.timer = 1;
    this.sink = this.power = -1;
    this.failed = this.note = "";
    this.hide = this.flip = this.help = this.won = false;
    this.hide = this.sneak;
    this.pausedPatrol = [0, 0, 0];
    this.entered = false;
    this.intro = !!brief[this.p] && !retain;
    this.values = this.puppet ? [...start[this.p - 1]] : [1, 0, 1, 1];
    this.pos = this.prev = flights[this.m][0];
    this.h.held.clear();
    this.h.refresh();
  }
  change(n: number) {
    if ((this.won) && this.h.advanceDemo?.()) return;
    this.h.save.well = n;
    if (n === 13) this.h.save.strings = true;
    this.h.commit();
    this.reset();
    this.h.music();
  }
  say(s: string) {
    if(s.startsWith("Light all"))miss("strings");
    if(s.includes("Bridge the break")||s.includes("Break the wall"))miss("obstacle");
    if(s.startsWith("No staircase")||s.startsWith("False stair"))miss("stairs");
    if(s.startsWith("Change light"))miss("light");
    if(s.startsWith("Dive from"))miss("breath");
    if(s.startsWith("R to reset"))miss("turns");
    this.note = s;
    this.until = this.t + 1.65;
  }
  lose(s: string) {
    if(this.puppet)miss("strings",this.values.filter((v,i)=>v!==this.board[i]).length+" rings off target.");
    else if(this.maze)miss(s.startsWith("Wrong emblem")?"emblem":"stairs");
    else if(s.startsWith("Dawn"))miss("dawn");
    this.h.sound("retry");
    if (--this.life > 0) {
      this.reset(true);
      this.say(s);
      return;
    }
    this.failed = s;
    this.h.refresh();
  }
  win() {
    this.h.reward?.(this.p);
    if (this.puppet) {
      this.h.save.clues = Math.max(this.p, this.h.save.clues);
      this.h.commit();
    }
    this.won = true;
    this.h.sound("reward");
    this.h.refresh();
  }
  ui() {
    const p = this.p,
      b = this.h.btn,
      story = film[p],
      ds = document.body.dataset;
    ds.part = String(p);
    ds.state = this.failed
      ? "retry"
      : this.won
        ? "portal"
        : story
          ? "story"
          : p === 14
            ? "journal"
            : this.intro || this.help
              ? "brief"
              : "active";
    const dialog = ([title, msg]: string[], actions: string) =>
      '<section class="dialog"><small>' +
      title +
      "</small><p>" +
      msg +
      '</p><div class="row">' +
      actions +
      "</div></section>";
    const next = b("Continue  [E]", "use", true);
    if (p === 14)
      return (
        '<section class="paper"><small>V • Abhaneri</small><h2>The Scroll of Stories</h2><p>Chand Baori has about 3,500 steps. People gathered here for water and relief from the heat. The moving stones belong to Meera’s story.</p><p>Next • The Sun Temple of Konark</p><div class="row"><a target="_blank" rel="noopener" href="https://www.tourism.rajasthan.gov.in/content/rajasthan-tourism/en/tourist-destinations/chand-baori.html">Rajasthan Tourism ↗</a>' +
        b("Replay V", "replay5") +
        b("Konark ›", "sun", true) +
        b("Title", "title") +
        "</div></section>"
      );
    if (story) return dialog(story[this.page], next + b("Skip scene", "skip"));
    if (this.failed)
      return dialog(
        [brief[p][0], this.failed],
        b("Retry  [E]", "use", true) +
          b("Slower pace " + (this.h.save.slow ? "✓" : ""), "slow"),
      );
    if (this.intro || this.help)
      return dialog(
        brief[p],
        b(this.help ? "Resume [E]" : "Begin [E]", "use", true),
      );
    if (this.won)
      return (
        '<div class="bottom">' +
        b(
          (this.puppet ? "Clue " + p + " • " + labels[p] : "Enter gateway") +
            "   [E]",
          "use",
          true,
        ) +
        "</div>"
      );
    if (!window.matchMedia("(any-pointer: coarse)").matches)
      return '<div class="bottom">' + b("Help  H", "hint") + "</div>";
    return (
      '<div class="bottom">' +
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
        ["R", "undo"],
        ["?", "hint"],
      ]
        .map(([l, k]) => b(l, k))
        .join("") +
      "</div>"
    );
  }
  point(x: number, y: number) {
    if (this.won && x > 950) return this.input("use");
    if (this.intro || this.failed || this.help || this.won) return;
    if (this.puppet || this.p === 13) {
      const n = slots.findIndex((u) => near(x, u, 76));
      if (n < 0) return;
      this.cord = n;
      this.input(this.p === 13 ? "grow" : y < 325 ? "up" : "down");
    }
    if (this.maze)
      for (const [k, v] of Object.entries(offsets)) {
        let [u, w] = xy(this.pos + v);
        if (near(x, u, 46) && near(y, w, 43)) return this.input(k);
      }
  }
  input(a: string) {
    if (!a) return;
    if (this.p === 14) {
      if (a === "replay5") {
        this.h.save.clues = 0;
        this.change(0);
      }
      return;
    }
    if (film[this.p]) {
      if (a === "skip" || (a === "use" && ++this.page >= film[this.p].length))
        return this.change(this.p + 1);
      this.h.refresh();
      return;
    }
    if (this.failed || this.won || this.intro || this.help) {
      if (a !== "use" && !(a === "hint" && this.help)) return;
      if (this.failed) return this.reset();
      if (this.won) return this.change(this.p + 1);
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
    if (a === "undo" && !this.sneak && this.p !== 11) return this.reset(true);
    if (this.puppet || this.p === 13) return this.strings(a);
    if (this.maze) return this.walk(a);
    if (this.sneak) return this.sneakInput(a);
    this.fight(a);
  }
  strings(a: string) {
    if (this.launch) return;
    if (a === "left" || a === "right") {
      this.cord = (this.cord + (a === "left" ? 3 : 1)) % 4;
      return;
    }
    const right = String(this.values) === String(this.board);
    if (this.puppet && a === "use") {
      if (right) return this.win();
      return this.lose(
        "The audience giggles. Match every target before taking a bow.",
      );
    }
    if (this.p === 13 && a === "space") {
      if (!right) return this.say("Light all four rings first");
      this.launch = 0.95;
      this.h.sound("swish");
      return;
    }
    if (this.moves === this.limit) return this.say("R to reset the strings");
    const before=this.values;
    if (this.puppet && ["up", "down"].includes(a))
      this.values = pull(this.p, this.values, this.cord, a === "up" ? 1 : -1);
    else if (this.p === 13 && a === "grow")
      this.values = this.values.map((v, i) =>
        i === this.cord || i === this.cord + 1 ? 1 - v : v,
      );
    else return;
    if(before.some((v,i)=>v===this.board[i]&&v!==this.values[i]))miss("ringMove");
    this.moves++;
    this.h.sound(["elephant", "peacock", "lion", "bull"][this.cord], 0.4);
  }
  walk(a: string) {
    if (this.travel > 0) return;
    if (a === "space") {
      if (!sundials[this.m].includes(this.pos))
        return this.say("Find a brass ◐ to turn the light");
      this.lit = 1 - this.lit;
      this.h.sound("ui");
      return;
    }
    if (a === "use" && this.m) {
      if (!pools.includes(this.pos))
        return this.say("Find a blue pool to dive");
      this.breath = 3;
      this.say("Dive • three moves");
      return;
    }
    if (["grow", "force"].includes(a)) {
      this.power = a === "grow" ? 2 : 3;
      this.say(this.power === 2 ? "Roots ready" : "Strength ready");
      return;
    }
    if (!(a in offsets)) return;
    let from = this.pos,
      to = from + offsets[a];
    if (!maps[this.m].some((pair) => pair.includes(from) && pair.includes(to)))
      return this.say("No staircase there");
    let g = gate(this.m, from, to);
    if (g === 0 || g === 1) {
      if (this.lit !== g) return this.say("Change light at the previous ◐");
    }
    if (g === 2 || g === 3) {
      if (this.power !== g)
        return this.say(
          g === 2 ? "Q • Bridge the break" : "F • Break the wall",
        );
      this.h.sound(g === 2 ? "echo" : "break");
    }
    if (g === 4 && !this.breath)
      return this.say("Dive from a blue pool with E");
    this.breath = Math.max(0, this.breath - 1);
    this.power = -1;
    this.moves++;
    this.prev = from;
    this.pos = to;
    this.travel = 0.17;
    if (loops[this.m].includes(to)) {
      this.pos = flights[this.m][0];
      this.say("False stair • back to the entrance");
      this.h.sound("retry");
    } else if (this.order[this.got] === to) {
      this.got++;
      this.h.sound("reward");
    } else if (this.order.slice(this.got).includes(to))
      return this.lose("Wrong emblem. Check the order of the story.");
    if (to === flights[this.m].at(-1)) {
      if (this.got === 3) return this.win();
      this.say("Three emblems open the arch");
    }
    if (this.moves >= this.limit)
      this.lose("The stair folded away. Find a shorter path.");
  }
  sneakInput(a: string) {
    if (this.travel) return;
    if (a === "space") {
      if (!cover.some((x) => near(x, this.x, 58)))
        return this.say("Hide at a dark screen");
      this.hide = !this.hide;
      return;
    }
    if (a === "force" && !this.bird) {
      this.lure = 2.45;
      this.bird = 8;
      this.h.sound("chotu-3", 0.36);
      return;
    }
    if (a === "grow" && !this.cool) {
      this.bind = 2.25;
      this.cool = 10;
      this.h.sound("echo");
      return;
    }
    if (
      a === "use" &&
      this.got === this.row &&
      near(this.x, stations[this.m][this.row])
    ) {
      this.got++;
      this.hide = false;
      this.h.sound("reward");
      this.say("Take the stairs • S");
      return;
    }
    if ((a === "down" || a === "use") && near(this.x, stairs[this.row], 76)) {
      if (this.got <= this.row)
        return this.say("Take the gold piece first • E");
      if (this.row === 2) return this.win();
      this.hide = true;
      this.row++;
      this.travel = 0.48;
      this.lure = this.bind = 0;
      this.x = stairs[this.row - 1];
      this.h.sound("stone");
      return;
    }
  }
  fight(a: string) {
    if (a === "grow" && !this.cool) {
      this.bind = 1.15;
      this.cool = 6;
      this.h.sound("echo");
      return;
    }
    if (this.travel > 0) return;
    if (a === "left" || a === "right") {
      let n = this.player + offsets[a];
      if (n < 0 || n > 4) return;
      this.last = this.player;
      this.player = n;
      this.travel = 0.28;
      this.h.sound("jump", 0.3);
      return;
    }
    if (a === "space" && !this.lock) {
      this.dodge = 0.38;
      this.lock = 0.85;
      this.h.sound("swish");
      return;
    }
    if (a === "strike" && this.enemy === this.player) {
      if (this.phase !== 2) return this.say("Wait for her to miss");
      this.hp--;
      this.hit = 0.35;
      this.h.sound("impact");
      if (!this.hp) return this.win();
      this.phase = 0;
      this.timer = 1.15;
      this.sink = this.player;
      this.fall = 1;
      this.moveEnemy(this.player < 2 ? 4 : 0);
      this.bind = 0;
      return;
    }
  }
  hurt(reason: string) {
    miss(reason.startsWith("The lift")?"lift":"lunge");
    if (this.life === 1) {
      this.life = 0;
      this.failed = reason;
      this.h.refresh();
      return;
    }
    this.life--;
    this.h.sound("impact");
    this.say(reason);
    this.phase = 0;
    this.timer = 1.2;
    this.moveEnemy(this.player < 2 ? 4 : 0);
    this.fall = 0;
    this.sink = -1;
  }
  tick(dt: number) {
    if (this.intro || this.won || this.failed || this.help) return;
    dt *= this.h.save.slow ? 0.76 : 1;
    if (this.sneak && !this.entered) {
      if (!this.h.held.has("right") && !this.h.held.has("left")) return;
      this.entered = true;
    }
    this.t += dt;
    for (let k of [
      "travel",
      "lure",
      "bind",
      "cool",
      "bird",
      "dodge",
      "lock",
      "hit",
      "noise",
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    let ds = document.body.dataset;
    if (this.launch) {
      this.launch = Math.max(0, this.launch - dt);
      if (!this.launch) this.win();
    }
    if (this.sneak) {
      if (this.clock <= 0)
        return this.lose("Dawn broke. Use both distractions to save time.");
      if (this.travel) return;
      const held = this.h.held,
        soft = held.has("up");
      this.moving = +held.has("right") - +held.has("left");
      if (this.moving) {
        this.flip = this.moving < 0;
        this.hide = false;
        this.x = clamp(
          this.x + dt * this.moving * (soft ? 128 : 252),
          110,
          1160,
        );
        if (this.m && !soft && near(this.x, 615, 30)) this.noise = 0.85;
      }
      if (this.bind) this.pausedPatrol[this.row] += dt;
      let g = this.patrol,
        d = (this.x - g.x) * g.dir;
      let seen =
        !this.bind && !this.lure && ((d > 0 && d < 300) || Math.abs(d) < 58);
      let beam = this.m && near(this.x, this.lamp, 72);
      this.alert = clamp(
        this.alert +
          dt *
            (this.hidden
              ? -1.55
              : (seen ? 1.25 : 0) +
                (beam ? 1.35 : 0) +
                (this.noise ? 0.84 : 0) -
                (seen || beam || this.noise ? 0 : 0.73)),
        0,
        1,
      );
      if (this.alert >= 1)miss(this.noise?"noise":beam?"lamp":"scout","Tier "+(this.row+1)+".");
      if (this.alert >= 1)
        return this.lose(
          "Spotted! Cross behind a lantern or hide until it passes.",
        );
      ds.distance = String(Math.round(this.x));
      ds.lane = String(this.row);
      ds.clock = String(this.t);
      ds.alert = String(this.alert);
      ds.bells = String(this.got);
    }
    if (this.p === 11) {
      this.hop = Math.max(0, this.hop - dt / (this.hit ? 0.48 : 0.27));
      if (this.fall > 0) {
        this.fall -= dt;
        if (this.fall <= 0) {
          if (this.player === this.sink)
            return this.hurt("The lift dropped. Jump after each counter.");
          this.sink = -1;
        }
      }
      if (!this.bind) this.timer -= dt;
      if (this.timer <= 0) {
        if (this.phase === 0) {
          if (this.enemy !== this.player)
            this.moveEnemy(this.enemy + Math.sign(this.player - this.enemy));
          if (this.enemy === this.player) {
            this.phase = 1;
            this.timer = 0.76 - (4 - this.hp) * 0.065;
            this.h.sound("stone");
          } else this.timer = 0.42;
        } else if (this.phase === 1) {
          if (this.enemy === this.player && !this.dodge)
            return this.hurt("The lunge landed. Dodge as the ring closes.");
          this.phase = 2;
          this.timer = 0.82;
          this.h.sound("swish");
        } else {
          this.phase = 0;
          this.timer = 0.33;
        }
      }
      ds.phase = String(this.phase);
      ds.wind = String(this.timer);
      ds.hp = String(this.hp);
    }
    ds.node = String(this.pos);
    ds.ready = String(!this.travel);
  }
  draw(c: CanvasRenderingContext2D) {
    let { images: im, sprite } = this.h,
      p = this.p,
      t = this.h.save.quiet ? 0 : this.t;
    let img =
      p === 0
        ? "mela"
        : this.puppet
          ? "rang"
          : p === 4 || p === 5
            ? "baori"
            : p === 7 || p === 10
              ? "shadowwell"
              : p >= 12
                ? "ceiling"
                : "midnight";
    c.save();
    const z = film[p] ? Math.min(46, t * 4) : 0;
    c.drawImage(im[img], -z, -z * 0.56, 1280 + z * 2, 720 + z * 1.12);
    const line = (
      x: number,
      y: number,
      u: number,
      v: number,
      col: string,
      w = 2,
    ) => {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    };
    const circle = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    const words = (
      s: string,
      x: number,
      y: number,
      size = 21,
      col = "#fff2c6",
    ) => {
      c.font = "bold " + size + "px Georgia,Segoe UI Symbol";
      c.textAlign = "center";
      c.lineWidth = 4;
      c.strokeStyle = "#160e20";
      c.strokeText(s, x, y);
      c.fillStyle = col;
      c.fillText(s, x, y);
    };
    const tag = (s: string, x: number, y: number, size = 19) => {
      c.font = "bold " + size + "px Georgia";
      let w = c.measureText(s).width + 38;
      c.beginPath();
      c.roundRect(x - w / 2, y - size - 7, w, size + 19, 14);
      c.fillStyle = "#151327ec";
      c.fill();
      c.strokeStyle = "#d6a557";
      c.lineWidth = 1.2;
      c.stroke();
      words(s, x, y, size);
    };
    const glow = (x: number, y: number, r = 95) =>
      c.drawImage(im.glow, x - r / 2, y - r / 2, r, r);
    const gold = "#ffcf62",
      aqua = "#81efff",
      rose = "#ff8982";
    const medallion = (
      x: number,
      y: number,
      s: string,
      color = gold,
      r = 20,
    ) => {
      circle(x, y, r + 3, "#392039");
      circle(x, y, r, color);
      circle(x, y, r - 3, "#281733");
      words(s, x, y + r * 0.35, r + 1, color);
    };
    const foe = (
      x: number,
      y: number,
      h: number,
      right: boolean,
      angle = 0,
    ) => {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      if (right) c.scale(-1, 1);
      c.drawImage(im.lieutenant, -0.75 * h, -h, 1.5 * h, h);
      c.restore();
    };
    const dots = (x: number, y: number, u: number, v: number) => {
      for (let j = 1; j < 10; j++)
        circle(x + ((u - x) * j) / 10, y + ((v - y) * j) / 10, 3, gold);
    };
    const me = (x: number, y: number, h: number) =>
      sprite("idle" + (1 + (Math.floor(t * 6) % 6)), x, y, h);
    if (p === 4) {
      me(585, 410, 111);
      sprite("up", 520, 282, 38);
    }
    if (film[p] || p === 14) {
      c.restore();
      return;
    }
    if (!this.puppet && p !== 13) {
      c.fillStyle = this.maze && this.lit ? "#12094e80" : "#0b0a203b";
      c.fillRect(0, 0, 1280, 720);
    }
    if (this.puppet || this.maze || this.sneak || p === 11) {
      for (let i = 0; i < 3; i++) {
        c.globalAlpha = this.life > i ? 1 : 0.19;
        c.drawImage(im.heart, 24 + 41 * i, 24, 37, 35);
      }
      c.globalAlpha = 1;
    }
    if (this.puppet) {
      tag(
        brief[p][0] + "     •     " + (this.limit - this.moves) + " pulls left",
        640,
        54,
        22,
      );
      let values = this.values;
      for (let j = 0; j < 2; j++) {
        let l = values[2 * j],
          r = values[2 * j + 1],
          x = j ? 824 : 454,
          y = 365 - 11 * (l + r - 4) + Math.sin(t * 3 + j) * 4,
          rot = (l - r) * 0.12;
        for (let k = 0; k < 2; k++) {
          let i = j * 2 + k,
            u = slots[i],
            v = 230 - this.values[i] * 25;
          line(
            u,
            100,
            x + (k ? 86 : -86) * Math.cos(rot) + 47 * Math.sin(rot),
            y - 47 * Math.cos(rot) + (k ? 86 : -86) * Math.sin(rot),
            this.cord === i ? "#fff6a3" : "#f0bc55",
            this.cord === i ? 4 : 2,
          );
          circle(u, 230 - this.board[i] * 25, 17, gold);
          circle(u, 230 - this.board[i] * 25, 13, "#482843");
          if (i === this.cord) glow(u, v, 87);
          circle(
            u,
            v,
            10,
            this.values[i] === this.board[i] ? "#7bfaac" : "#fffbe2",
          );
          let n = links[p - 1][this.cord][i];
          tag(
            this.values[i] +
              1 +
              " → " +
              (this.board[i] + 1) +
              "    " +
              (n > 0 ? "+" : "") +
              n,
            u,
            559,
            20,
          );
          if (i === this.cord && !this.won) words("▲", u, 604, 26, gold);
        }
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        const dolls = im.dolls;
        c.drawImage(
          dolls,
          (j * dolls.width) / 2,
          0,
          dolls.width / 2,
          dolls.height,
          -101,
          -135,
          202,
          270,
        );
        c.restore();
      }
      me(204, 636, 169);
      if (this.won) {
        glow(640, 289, 174);
        words(symbols[p - 1], 640, 305, 66, gold);
        tag(
          [
            "",
            "The king borrowed the sun to find the hidden well.",
            "The queen stole the moon so no shadow could follow.",
            "A lotus kept their secret beneath the water.",
          ][p],
          640,
          613,
          20,
        );
      } else
        tag(
          "A / D  select      W / S  pull      E  perform      R  reset",
          640,
          641,
          19,
        );
    }
    if (this.maze) {
      let m = this.m;
      tag(
        (this.lit ? "Moon" : "Sun") +
          " view    •    " +
          (this.limit - this.moves) +
          " steps left    •    " +
          (this.breath ? "Air " + this.breath : "Space at ◐"),
        605,
        49,
        20,
      );
      tag(
        this.order
          .map(
            (n, j) =>
              (this.got > j ? "✓ " : "") + labels[seals[m].indexOf(n) + 1],
          )
          .join("   ›   "),
        633,
        96,
        18,
      );
      for (let [a, b] of maps[m]) {
        let [x, y] = xy(a),
          [u, v] = xy(b),
          g = gate(m, a, b);
        let blocked = g >= 0 && g <= 1 && this.lit !== g;
        c.save();
        if (blocked) c.setLineDash([9, 10]);
        line(x, y + 7, u, v + 7, "#21132bee", 26);
        line(
          x,
          y,
          u,
          v,
          blocked ? "#614673" : g === 4 ? "#257ab1" : "#af7558",
          24,
        );
        line(
          x,
          y - 7,
          u,
          v - 7,
          blocked ? "#b4b0ed" : g === 4 ? aqua : "#ffdc8c",
          3,
        );
        if (!blocked) {
          let len = Math.hypot(u - x, v - y);
          for (let i = 1; i < 11; i++) {
            let xx = x + ((u - x) * i) / 11,
              yy = y + ((v - y) * i) / 11;
            line(
              xx + ((v - y) * 10) / len,
              yy - ((u - x) * 10) / len,
              xx - ((v - y) * 10) / len,
              yy + ((u - x) * 10) / len,
              "#45243c9a",
              2,
            );
          }
        }
        c.restore();
        if (g >= 0)
          medallion(
            (x + u) / 2,
            (y + v) / 2,
            ["☀", "☾", "Q", "F", "≈"][g],
            g === 4 ? aqua : g === 2 ? "#aff884" : g === 3 ? rose : gold,
            14,
          );
      }
      for (let i = 0; i < 35; i++) {
        let [x, y] = xy(i),
          id = seals[m].indexOf(i),
          done = this.order.indexOf(i) >= 0 && this.order.indexOf(i) < this.got;
        if (id >= 0 || i === flights[m].at(-1)) {
          glow(x, y, 98);
          medallion(
            x,
            y,
            id < 0 ? "◆" : done ? "✓" : symbols[id],
            done ? "#aeff89" : gold,
            23,
          );
        } else {
          if (sundials[m].includes(i)) {
            medallion(x, y, "◐", gold, 16);
            continue;
          }
          if (m && pools.includes(i)) {
            medallion(x, y, "E", aqua, 16);
            continue;
          }
          circle(x, y, 14, "#4d2733");
          circle(x, y, 10, loops[m].includes(i) ? "#a575d8" : "#ffcf8c");
          circle(x, y, 6, "#744449");
        }
      }
      let [x, y] = xy(this.pos),
        [ox, oy] = xy(this.prev),
        f = this.travel / 0.17;
      c.save();
      c.shadowColor = "#fff494";
      c.shadowBlur = 12;
      glow(x + (ox - x) * f, y + (oy - y) * f - 18, 91);
      sprite(
        this.travel ? "run3" : "stand",
        x + (ox - x) * f,
        y + (oy - y) * f + 7,
        87,
        undefined,
        0,
        ox > x,
      );
      c.restore();
      tag(
        "Purple loops    •    Q roots    •    F stone    •    E dive    •    ◆ exit    •    R reset",
        630,
        614,
        18,
      );
    }
    if (this.sneak) {
      const rowY = (i: number) => 206 + 183 * i;
      for (let i = 0; i < 2; i++) {
        let x = stairs[i],
          y = rowY(i);
        for (let k = 0; k < 13; k++) {
          let u = x + (i ? 1 : -1) * Math.sin((k / 12) * Math.PI) * 99;
          line(u - 52, y + 15 * k, u + 52, y + 15 * k, "#2b263a", 17);
          line(u - 51, y + 15 * k - 6, u + 51, y + 15 * k - 6, "#a294a5", 4);
        }
      }
      for (let i = 0; i < 3; i++) {
        let y = rowY(i);
        for (let j = 0; j < 8; j++) {
          c.save();
          c.filter = "hue-rotate(197deg) saturate(50%) brightness(75%)";
          sprite("floor", 154 + j * 139, y + 56, 63, 148);
          c.restore();
        }
        for (let x of cover) {
          c.fillStyle = "#100e27ce";
          c.beginPath();
          c.roundRect(x - 43, y - 104, 86, 110, [42, 42, 0, 0]);
          c.fill();
          for (let j = -2; j <= 2; j++)
            line(x + j * 14, y - 79, x + j * 14, y, "#79759165", 4);
          words("◐", x, y - 76, 21, aqua);
        }
        if (this.m) {
          line(585, y, 645, y, "#ec9b48", 7);
          words("W", 615, y - 12, 18, gold);
        }
        if (i >= this.got) {
          let x = stations[this.m][i];
          glow(x, y - 43, 105);
          sprite(this.m ? "key" : "amber", x, y - 18, 47);
          words("E", x, y - 76);
        }
        words(i === 2 ? "◆" : "▼", stairs[i], y - 6, 24, gold);
        let g = guard(i, this.t - this.pausedPatrol[i], !!this.m),
          stopped = i === this.row && (this.bind || this.lure);
        let tx = g.x + (stopped ? -1 : 1) * g.dir * 300;
        if (!stopped) {
          let grad = c.createLinearGradient(g.x, 0, tx, 0);
          grad.addColorStop(0, "#ff9743b3");
          grad.addColorStop(1, "#f92d5266");
          c.beginPath();
          c.moveTo(g.x, y - 57);
          c.lineTo(tx, y - 108);
          c.lineTo(tx, y + 6);
          c.closePath();
          c.fillStyle = grad;
          c.fill();
        }
        c.save();
        c.translate(g.x, y + Math.sin(t * 11) * 2);
        if ((stopped ? -g.dir : g.dir) > 0) c.scale(-1, 1);
        c.drawImage(im.scout, -36, -107, 72, 107);
        c.restore();
        if (i === this.row && this.lure)
          sprite(
            Math.sin(t * 15) > 0 ? "up" : "down",
            g.x - g.dir * 84,
            y - 102,
            41,
          );
        if (i === this.row && this.bind) sprite("vine", g.x, y, 78, 80);
      }
      if (this.m) {
        let x = this.lamp,
          y = rowY(this.row);
        c.fillStyle = "#ff506d66";
        c.beginPath();
        c.moveTo(x - 34, y - 160);
        c.lineTo(x - 72, y);
        c.lineTo(x + 72, y);
        c.closePath();
        c.fill();
        glow(x - 34, y - 153, 82);
      }
      let y = rowY(this.row) - (183 * this.travel) / 0.48;
      if (!this.hidden) glow(this.x, y - 42, 92);
      if (this.noise) words("Noise!", this.x, y - 100, 19, rose);
      sprite(
        this.hidden
          ? "land"
          : this.moving
            ? "run" + (1 + (Math.floor(t * 12) % 8))
            : "stand",
        this.x,
        y,
        this.hidden ? 66 : 104,
        undefined,
        0,
        this.flip,
      );
      if (this.hidden) words("Hidden", this.x, y - 68, 17, aqua);
      tag(
        (this.m ? "Clappers  " : "Bells  ") +
          this.got +
          " / 3    •    " +
          Math.ceil(this.clock) +
          " s     •    Alert " +
          Math.round(this.alert * 100) +
          "%",
        609,
        48,
      );
      line(458, 70, 758, 70, "#322137", 10);
      line(458, 70, 458 + 300 * this.alert, 70, rose, 9);
      tag(
        "Space  hide    •    F  Chotu " +
          (Math.ceil(this.bird) || "✓") +
          "    •    Q  roots " +
          (Math.ceil(this.cool) || "✓") +
          "    •    E  take    •    S  stairs",
        632,
        620,
      );
    }
    if (p === 11) {
      let X = (i: number) => 174 + 230 * i,
        Y = (i: number) => 456 + 57 * Math.sin(t * 1.85 + i * 1.7);
      for (let i = 0; i < 5; i++) {
        let x = X(i),
          y = Y(i);
        for (let d of [-78, 78]) {
          line(x + d, 0, x + d, y, "#372337", 8);
          line(x + d - 2, 0, x + d - 2, y, "#c79558", 2);
        }
        sprite("floor", x, y + 77, 84, 204);
        if (this.sink === i) {
          line(x - 93, y, x + 93, y, rose, 12);
          tag("Jump!", x, y + 99);
        }
      }
      let leap = this.hop,
        ex = X(this.enemy) * (1 - leap) + X(this.oldEnemy) * leap + 42,
        ey =
          Y(this.enemy) * (1 - leap) +
          Y(this.oldEnemy) * leap -
          104 * Math.sin(Math.PI * leap),
        f = this.travel / 0.28;
      let x = X(this.player) * (1 - f) + X(this.last) * f - 38,
        y =
          Y(this.player) * (1 - f) +
          Y(this.last) * f -
          135 * Math.sin(f * Math.PI);
      if (this.phase === 1) {
        glow(ex, ey - 88, 214);
        c.beginPath();
        c.arc(ex, ey - 84, 35 + this.timer * 105, 0, 7);
        c.strokeStyle = rose;
        c.lineWidth = 6;
        c.stroke();
      }
      foe(
        ex + (this.hit ? 37 : 0),
        ey,
        161,
        this.player > this.enemy,
        this.hit ? 0.38 : this.phase === 1 ? 0.15 : 0,
      );
      if (this.bind) sprite("vine", ex, ey, 121, 120);
      sprite(
        this.travel
          ? "jump"
          : this.dodge
            ? "roll"
            : this.hit
              ? "echo"
              : "watch",
        x,
        y,
        this.dodge ? 82 : 153,
        undefined,
        this.dodge ? t * 14 : 0,
        this.player > this.enemy,
      );
      if (this.hit) {
        glow(ex - 46, ey - 98, 166);
        for (let i = 0; i < 14; i++) {
          let r = (0.35 - this.hit) * 300;
          dotSpike(i, r);
        }
        function dotSpike(i: number, r: number) {
          circle(
            ex - 36 + r * Math.cos(i * 1.7),
            ey - 78 + r * Math.sin(i * 1.7),
            3,
            gold,
          );
        }
      }
      tag(
        "The Lieutenant     •     " +
          this.hp +
          " / 4     •     Q  roots " +
          (Math.ceil(this.cool) || "✓"),
        625,
        61,
        23,
      );
      tag(
        this.sink >= 0
          ? "Leap off the red stone"
          : this.phase === 1
            ? "Lunge"
            : this.phase === 2
              ? "Counter  J"
              : "A / D  leap     •     Space  dodge",
        632,
        615,
        22,
      );
    }
    if (p === 13) {
      c.fillStyle = "#0e1527aa";
      c.fillRect(0, 0, 1280, 720);
      tag(
        "Q pulls the selected ring and the one to its right    •    " +
          (this.limit - this.moves) +
          " left",
        620,
        60,
      );
      for (let i = 0; i < 4; i++) {
        let x = slots[i],
          y = 202 + 22 * (i % 2);
        line(x, 0, x, y, gold, 3);
        if (!this.values[i]) glow(x, y, 145);
        medallion(
          x,
          y,
          this.values[i] ? "◇" : "◆",
          this.values[i] ? aqua : gold,
          34,
        );
        if (i === this.cord) {
          words("▲", x, y + 77, 30, gold);
          line(238, 454, x, y, gold, 2);
        }
      }
      for (let x of [141, 1133]) sprite("floor", x, 591, 97, 300);
      let f = this.won ? 1 : this.launch ? 1 - this.launch / 0.95 : 0,
        x = 220 + 874 * f,
        y = 500 + 86 * Math.sin(Math.PI * f);
      if (this.launch) line(640, 110, x, y - 125, gold, 4);
      sprite(
        this.launch ? "grab" : this.won ? "celebrate" : "interact",
        x,
        y,
        139,
      );
      tag(
        "A / D  select     •     Q  pull     •     Space  swing     •     R  reset",
        640,
        624,
      );
    }
    if (this.won && !this.puppet) this.h.portal(1145, 556, t);
    else if (this.note && this.t < this.until) tag(this.note, 640, 119, 19);
    c.restore();
  }
}
