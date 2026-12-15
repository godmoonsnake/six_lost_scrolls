import {miss, notes} from "./observations";
import { Squall } from "./squall";
import { exploration, Feedback, Jump } from "./gameFeel";
import {
  cols as stride,
  switches,
  cracks,
  gears,
  valves,
  twist,
  supplied,
  tower,
  bells,
  levelY,
  drift,
} from "./desertRules";
import {
  maps,
  doors,
  pickups,
  starts,
  limits,
  step,
  peers,
  channels,
  flow,
  waterways,
  solution,
  locks,
  conflict,
  ledges,
  arches,
  bubbles,
} from "./desertRules";
import { initial } from "./rules";
export type Hooks = {
  advanceDemo?: () => boolean;
  reward?: (part: number) => void;
  audioNow?: () => number;
  resetBeat?: () => void;
  offset?: () => number;
  finishRegion?: (i: number) => void;
  save: typeof initial;
  held: Set<string>;
  images: Record<string, HTMLImageElement>;
  sprite: (
    name: string,
    x: number,
    y: number,
    h: number,
    w?: number,
    angle?: number,
    mirror?: boolean,
  ) => void;
  portal: (x: number, y: number, t: number) => void;
  music: () => void;
  refresh: () => void;
  commit: () => void;
  sound: (name: string, vol?: number) => unknown;
  btn: (label: string, action: string, primary?: boolean) => string;
};
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
const moves: Record<string, number> = {
  up: -stride,
  down: stride,
  left: -1,
  right: 1,
};
const names = ["Unicorn", "Bull", "Elephant", "Signs"];
const points = (i: number) => [
  90 + 50 * (i % stride),
  126 + 48 * Math.floor(i / stride),
];
const station = [
  "The White Rann",
  "Buried gate",
  "Upper tank",
  "East tank",
  "Great tank",
  "Seal chamber",
  "Citadel",
  "Lower market",
  "South gate",
  "Scroll of Rivers",
  "Water Walker",
  "The silent city",
  "The rising cistern",
];
export class Desert {
  constructor(private h: Hooks) {}
  get part() {
    return this.h.save.desert;
  }
  get storm() {
    return this.part >= 6 && this.part <= 8;
  }
  get water() {
    return this.part >= 2 && this.part <= 4;
  }
  get index() {
    return this.storm ? this.part - 6 : this.water ? this.part - 2 : 0;
  }
  get width() {
    return waterways[this.index].width;
  }
  get timer() {
    return (
      limits[this.index] * (this.h.save.slow ? 1.65 : 1) +
      Math.min(8, this.retries * 2)
    );
  }
  get next() {
    return this.part === 10 ? 12 : this.part === 12 ? 11 : this.part + 1;
  }
  squall = new Squall();
  streets: string[] = [];
  wind = 0;
  platform = 0;
  tide = 0;
  crumble = new Map<number, number>();
  elapsed = 0;
  time = 0;
  retries = 0;
  cleared = false;
  failed = false;
  charges = 0;
  freeze = 0;
  queued = "";
  intro = false;
  running = false;
  x = 0;
  y = 0;
  vy = 0;
  private leap = new Jump();
  private feedback = new Feedback();
  ground = true;
  facing = 1;
  walking = false;
  loot = 0;
  wall = true;
  flash = 0;
  select = 0;
  board = channels(0);
  tiles: number[] = [];
  player = 0;
  keys: number[] = [];
  cool = 0;
  hint = "";
  trail: number[] = [];
  guide = 0;
  breath = 10;
  reset() {
    this.leap.active = false;
    this.feedback.reset();
    this.h.held.clear();
    this.charges = this.freeze = 0;
    this.queued = "";
    this.wind = this.platform = 0;
    this.tide = 705;
    this.crumble.clear();
    this.streets = maps[this.index].slice();
    this.elapsed =
      this.time =
      this.vy =
      this.loot =
      this.flash =
      this.cool =
      this.guide =
        0;
    this.cleared = this.failed = this.running = this.walking = false;
    this.wall = this.ground = true;
    this.facing = 1;
    this.intro = [1, 2, 5, 6, 10, 12].includes(this.part);
    this.x = 70;
    this.y = this.part === 10 ? 220 : 576;
    if (this.part === 12) {
      this.x = tower[0];
      this.y = levelY(0);
    }
    this.breath = 10;
    this.select = this.part === 5 ? 2 : 0;
    this.board = channels(this.index);
    this.tiles = solution.map((n, i) => (locks.includes(i) ? n : 0));
    this.player = starts[this.index];
    this.keys = pickups[this.index].slice();
    this.hint = "";
    this.trail = [];
    this.h.refresh();
  }
  change(part: number) {
    this.h.save.desert = part;
    this.retries = 0;
    if (part >= 9) this.h.save.rivers = true;
    this.h.commit();
    this.h.music();
    this.reset();
    if (part === 9) this.h.sound("reward");
  }
  win() {
    this.h.reward?.(this.part);
    this.cleared = true;
    this.h.held.clear();
    this.h.sound("reward", 0.42);
    this.h.refresh();
  }
  ui() {
    const { btn } = this.h;
    const next = btn("Continue · E", "use", true);
    const row = (...items: string[]) =>
      '<div class="bottom">' + items.join("") + "</div>";
    const dialog = (title: string, line: string, button = next) =>
      '<section class="dialog"><small>' +
      title +
      "</small><p>" +
      line +
      '</p><div class="row">' +
      button +
      "</div></section>";
    const arrows = [
      btn("← A", "left"),
      btn("W ↑", "up"),
      btn("S ↓", "down"),
      btn("D →", "right"),
    ];
    const help = btn("Hint · H", "hint");
    const assist = btn(
      this.h.save.slow ? "Slower pace ✓" : "Slower pace",
      "slow",
    );
    const title = (s: string) =>
      '<div class="message" style="top:3%;max-width:56%" role="status">' +
      s +
      "</div>";
    document.body.dataset.state = this.cleared
      ? "portal"
      : this.failed
        ? "retry"
        : this.intro
          ? "brief"
          : "active";
    document.body.dataset.part = String(this.part);
    if (this.part === 0)
      return dialog(
        "Chapter II   ◆   Dholavira, Gujarat",
        "“I’m Rukhsana. Two seasonal streams once fed this city. Help me trace the channels before the Collector’s crew seals them for good.”",
      );
    if (this.part === 9)
      return dialog(
        "Rukhsana   ◆   Scroll of Rivers",
        "“You brought the water home! Take the scroll. It will carry you through the flooded passage.”  High above, the Lieutenant whispers into her radio. “She’s good, sir.”",
      );
    if (this.part === 11)
      return (
        '<section class="paper"><small>Chapter II complete</small><h2>Water in the desert</h2><p>At Dholavira, two seasonal streams supplied water. People built reservoirs and drains to manage this scarce resource.</p><p>Our seal puzzle is invented. Matching shapes here does not translate the Indus script.</p><p>Rukhsana’s gift • Water Walker</p><p>Next destination • Alappuzha, Kerala</p><div class="row"><a href="https://whc.unesco.org/en/list/1645/" target="_blank" rel="noopener">UNESCO ↗</a>' +
        btn("Kerala ›", "south", true) +
        btn("Replay II", "replay2") +
        btn("Title", "title") +
        "</div></section>"
      );
    if (this.failed && this.part === 12)
      return dialog(
        "The cistern flooded",
        "Jump from the red ledges before they crumble. Ride the moving stones. Ring each bell with Q to lower the flood.",
        btn("Retry · E", "use", true) + assist,
      );
    if (this.failed)
      return dialog(
        this.storm ? "The storm caught up" : "Out of breath",
        this.storm
          ? "Retry this district. Rukhsana has found you extra time. H offers a clue."
          : "Dive around the walls. Swim through each numbered cluster of bubbles to catch your breath.",
        btn("Retry · E", "use", true) + assist,
      );
    if (this.cleared)
      return row(
        btn(station[this.next] + "  ·  Enter gateway [E]", "use", true),
      );
    if (this.intro) {
      const brief: Record<number, string> = {
        1: "Leap across the ruins to collect four seals. Each ledge is solid from above. Use Echo Strike near the cracked gate, then enter the arch.",
        2: "Route water through numbered wells in order, then to OUT. Stones sharing a letter turn in opposite directions together. Open the sluice with F.",
        5: "Each row, column, outlined box and both colored diagonals must contain one of each seal. Gold studs mark fixed stones. Select an empty slot, then choose a seal.",
        6: "Step on the blue diamond to open the bars. Take every key to the arch. Spend each charge on Q to freeze the storm or F beside a cracked wall to break through. H offers a clue. Time starts on movement.",
        12: "The Lieutenant has opened the floodgates! Climb before the water catches you. Red ledges collapse and blue ones move. Stand on each bell ledge and press Q to lower the water and release the next flight.",
        10: "Water Walker lets you dive. Swim around the stone walls, collect three air pockets in order and reach the right side. Each air pocket refills your breath.",
      };
      return dialog(station[this.part], brief[this.part], next + assist);
    }
    if (this.part === 12)
      return (
        title(
          "Bells " +
            this.loot +
            " / 4   ◆   " +
            (bells[this.loot] === this.platform && this.ground
              ? "Ring now · Q"
              : this.loot === 4
                ? "Reach the summit"
                : "Outrun the flood"),
        ) +
        row(
          arrows[0],
          arrows[3],
          btn("Jump · W", "up"),
          btn("Ring · Q", "echo"),
          assist,
        )
      );
    if (this.part === 1)
      return (
        title(
          this.hint ||
            "Seals " +
              this.loot +
              " / 4  ◆  " +
              (this.loot < 4 ? "Climb the ledges" : "Break the gate with Q"),
        ) +
        row(
          arrows[0],
          arrows[3],
          btn("Jump · W", "up"),
          btn("Echo Strike · Q", "echo"),
        )
      );
    if (this.water)
      return (
        title(
          this.hint ||
            "Reservoir " +
              (this.index + 1) +
              " / 3   ◆   " +
              "Numbered wells in order · letters turn together",
        ) +
        row(
          btn("Turn · E", "use"),
          btn("Open sluice · F", "pour", true),
          help,
          btn("Reset · R", "again"),
        )
      );
    if (this.part === 5)
      return (
        title(this.hint || "One of each per row, column, box and diagonal") +
        row(
          ...names.map((n, i) => btn(i + 1 + " · " + n, "seal" + i)),
          btn("Erase", "erase"),
          help,
        )
      );
    if (this.storm)
      return (
        title(
          (this.guide>0&&this.hint?this.hint+"   ·   ":"")+"District " +
            (this.index + 1) +
            " / 3   ◆   " +
            (this.wall ? "Blue switch" : "Gate open") +
            "   ◆   " +
            (this.keys.length
              ? this.keys.length +
                (this.keys.length === 1 ? " key left" : " keys left")
              : "Reach the arch"),
        ) +
        row(
          ...arrows,
          btn("Q · Freeze", "echo", this.charges > 0),
          btn("F · Break × " + this.charges, "pour"),
          help,
          assist,
        )
      );
    return (
      title("Air pockets  " + this.loot + " / 3   ◆   Swim to the far exit") +
      row(...arrows, assist)
    );
  }
  input(a: string) {
    if (this.part === 11) {
      if (a === "replay2") this.change(0);
      return;
    }
    if (this.part === 0 || this.part === 9) {
      if (a === "use") this.change(this.next);
      return;
    }
    if (this.failed) {
      if (a === "use") {
        this.retries++;
        this.reset();
        this.intro = false;
        this.h.refresh();
      }
      return;
    }
    if (this.cleared) {
      if (a === "use") this.change(this.next);
      return;
    }
    if (this.intro) {
      if (a === "use") {
        this.intro = false;
        this.h.refresh();
      }
      return;
    }
    if (this.part === 12) {
      if (a === "up" && this.ground) {
        this.running = true;
        this.ground = false;
        this.vy = -730;
        this.h.sound("jump", 0.4);
      }
      if (a === "echo" && this.ground && this.platform === bells[this.loot]) {
        this.loot++;
        this.tide += 94;
        this.flash = 0.7;
        this.h.sound(
          ["elephant", "peacock", "lion", "bull"][this.loot - 1],
          0.67,
        );
        this.h.refresh();
      }
      return;
    }
    if (this.part === 1) {
      if (a === "up" && this.ground) {
        this.vy = -715;
        if (exploration("dholavira", this.part)) this.leap.begin(this.y, -this.vy, 1500);
        this.ground = false;
        this.h.sound("jump", 0.4);
      }
      if (a === "echo" && this.wall) {
        if(this.loot<4)miss("gate",this.loot+" of 4 collected.");
        else if(this.x<955)miss("distance");
        if (this.loot === 4 && this.x >= 955) {
          this.wall = false;
          if (exploration("dholavira", this.part)) this.feedback.hit();
          this.h.sound("break");
          this.flash = 0.65;
          this.hint = "Walk through the arch";
        } else
          this.hint =
            this.loot < 4
              ? "Collect the seals from left to right."
              : "Move closer to the gate.";
        this.h.refresh();
      }
      return;
    }
    if (this.storm) {
      if (a === "pour" && this.charges) {
        const hole = cracks[this.index].find((i) => {
          const d = Math.abs(this.player - i);
          return (
            (d === stride ||
              (d === 1 &&
                Math.floor(i / stride) === Math.floor(this.player / stride))) &&
            this.streets.join("")[i] === "#"
          );
        });
        if (hole !== undefined) {
          const r = Math.floor(hole / stride),
            x = hole % stride;
          this.streets[r] =
            this.streets[r].slice(0, x) + "." + this.streets[r].slice(x + 1);
          this.charges--;
          this.h.sound("break");
          this.h.refresh();
        }
        return;
      }
      if (a === "echo" && this.charges) {
        this.charges--;
        this.freeze += 3;
        this.h.sound("door", 0.3);
        this.h.refresh();
        return;
      }
      if (moves[a] && this.cool > 0) {
        this.queued = a;
        return;
      }
      if (a === "hint") {
        this.trail = [];
        this.guide=3;
        this.hint=this.wall?"Look for a way to release the bars.":this.keys.length?"Check which streets still hold keys.":"Recall the arch you passed.";
        this.h.refresh();
        this.guide = 2.2;
        return;
      }
      if (moves[a] && this.cool <= 0) {
        const p = step(this.streets, this.player, moves[a], !this.wall);
        if (p === this.player) return;
        this.player = p;
        this.running = true;
        this.cool = 0.145;
        if (this.wall && p === switches[this.index]) {
          this.wall = false;
          this.h.sound("door");
          this.h.refresh();
        }
        if (this.keys.includes(p)) {
          this.charges++;
          this.keys = this.keys.filter((k) => k !== p);
          this.h.sound("ui");
          this.h.refresh();
        }
        if(p===doors[this.index]&&this.keys.length)miss("way");
        if (p === doors[this.index] && !this.keys.length) this.win();
      }
      return;
    }
    if (!this.water && this.part !== 5) return;
    const w = this.water ? this.width : 4;
    const old = this.select;
    const col = old % w,
      r = Math.floor(old / w);
    const count = this.water ? this.board.length : 16;
    if (a === "left" || a === "right")
      this.select = r * w + ((col + (a === "left" ? w - 1 : 1)) % w);
    if (a === "up" || a === "down")
      this.select = (old + count + (a === "up" ? -w : w)) % count;
    this.hint = "";
    if (this.water) {
      if (a === "use") {
        twist(this.board, this.index, old);
        this.h.sound("stone", 0.13);
      }
      if (a === "again") this.board = channels(this.index);
      if (a === "pour") {
        if (supplied(this.board, this.index)) {
          this.h.sound("door");
          this.win();
          return;
        }
        const water=flow(this.board,this.width);
        const reached=valves[this.index].filter(i=>water.wet.includes(i)).length;
        miss(water.done?"wellOrder":"flow",reached+" of "+valves[this.index].length+" wells reached.");
        this.hint = "Connect IN to OUT through every well in order.";
        this.h.sound("retry", 0.3);
      }
      if (a === "hint") {
        this.hint="Trace one connection at a time. Watch the linked stones.";
        this.guide=0;
      } else this.guide = 0;
    } else {
      if (a === "hint") {
        this.hint = "Check the row, box and coloured diagonals for repeats.";
      }
      if (a === "use" || a.startsWith("seal") || a === "erase") {
        if (locks.includes(old)) {miss("locked");this.hint = "A gold stud marks a fixed stone.";}
        else {
          this.tiles[old] =
            a === "erase"
              ? 0
              : a === "use"
                ? (this.tiles[old] % 4) + 1
                : Number(a.slice(-1)) + 1;
          this.h.sound("ui");
          if (this.tiles.every((v, i) => v && !conflict(this.tiles, i))) {
            this.win();
            return;
          }
          if (conflict(this.tiles, old)){
            const j=this.tiles.findIndex((v,i)=>i!==old&&v===this.tiles[old]&&peers(i,old));
            const zone=Math.floor(old/4)===Math.floor(j/4)?"row":old%4===j%4?"column":
              (old%5===0&&j%5===0)||[3,6,9,12].includes(old)&&[3,6,9,12].includes(j)?"diagonal":"box";
            miss("duplicate","Check the "+zone+" you just changed.");this.hint = "Repeated seal • check the red borders.";}
        }
      }
    }
    this.h.refresh();
  }

  get grid() {
    const cols = this.water ? this.width : 4,
      rows = this.water ? this.board.length / cols : 4;
    return { cols, rows, left: 640 - cols * 56, top: 363 - rows * 56 };
  }
  point(x: number, y: number) {
    if (this.intro || this.failed) return;
    if (this.cleared) {
      if (Math.abs(x - 1140) < 100 && y > 300 && y < 610) this.input("use");
      return;
    }
    if (!this.water && this.part !== 5) return;
    const { cols, rows, left, top } = this.grid;
    const i = Math.floor((x - left) / 112),
      j = Math.floor((y - top) / 112);
    if (i < 0 || i >= cols || j < 0 || j >= rows) return;
    this.select = j * cols + i;
    this.input(this.water ? "use" : "select");
  }
  tick(dt: number) {
    // Freeze the impact pose and burst only. Inputs and travel stay live.
    if (!this.feedback.stopped) {
      this.time += dt;
      this.flash -= dt;
    }
    this.feedback.tick();
    if (this.storm && this.freeze <= 0 && !this.failed && !this.cleared)
      this.wind += dt;
    this.cool -= dt;
    this.guide -= dt;
    const data = document.body.dataset;
    data.distance = String(Math.round(this.x));
    data.height = String(Math.round(this.y));
    data.player = String(this.player);
    data.loot = String(this.loot);
    data.ground = String(this.ground);
    if (this.failed || this.cleared || this.intro) return;
    const held = this.h.held;
    const dx = Number(held.has("right")) - Number(held.has("left"));
    const dy = Number(held.has("down")) - Number(held.has("up"));
    if (dx) this.facing = dx;
    this.walking = !!dx;
    if (this.part === 12) {
      const prev = this.y,
        old = this.platform,
        wasGround = this.ground;
      if (dx) this.running = true;
      if (this.running)
        this.tide -=
          (dt * (this.h.save.slow ? 39 : 73)) /
          (1 + Math.min(4, this.retries) * 0.09);
      if (wasGround)
        this.x += drift(old, this.time) - drift(old, this.time - dt);
      this.x = clamp(this.x + dx * 339 * dt, 36, 1240);
      this.vy += 1500 * dt;
      this.y += this.vy * dt;
      this.ground = false;
      for (let i = 0; i <= (bells[this.loot] ?? tower.length - 1); i++) {
        const y = levelY(i);
        const age = this.time - (this.crumble.get(i) ?? this.time);
        if (age > 2.45) this.crumble.delete(i);
        else if (age > 1.05) continue;
        if (
          this.vy >= 0 &&
          prev <= y &&
          this.y >= y &&
          Math.abs(this.x - tower[i] - drift(i, this.time)) <= 80
        ) {
          this.platform = i;
          this.y = y;
          this.vy = 0;
          this.ground = true;
          if (i % 3 === 1 && i !== tower.length - 1 && !this.crumble.has(i))
            this.crumble.set(i, this.time);
          if (i !== old) {
            // Maintain a visible crest below fast climbers, while a rung bell buys a full extra jump.
            if (i > old) this.tide = Math.min(this.tide, y + 176);
            this.h.refresh();
          }
          if (i === tower.length - 1) {
            this.win();
            return;
          }
          break;
        }
      }
      if (this.y > this.tide + 15) this.fail();
      return;
    }
    if (this.part === 1) {
      this.x = clamp(this.x + dx * 325 * dt, 35, this.wall ? 1045 : 1240);
      const jump = this.leap;
      const prev = jump.active ? jump.reference : this.y;
      if (jump.active) {
        this.y = jump.step(held.has("up") || held.has("jump"));
        this.vy = jump.speed;
      } else {
        this.vy += 1500 * dt;
        this.y += this.vy * dt;
      }
      const contact = jump.active ? jump.reference : this.y;
      this.ground = false;
      for (const [x, y] of [...ledges, [640, 576]]) {
        if (jump.active) this.y = jump.protect(this.y, y, Math.abs(this.x - x) - 84);
        if (
          this.vy >= 0 &&
          prev <= y &&
          contact >= y &&
          (y === 576 || Math.abs(this.x - x) <= 84)
        ) {
          if (exploration("dholavira", this.part) && this.vy > 240) this.feedback.land();
          jump.active = false;
          this.y = y;
          this.vy = 0;
          this.ground = true;
          break;
        }
      }
      const seal = ledges[this.loot];
      if (
        seal &&
        Math.abs(this.x - seal[0]) < 50 &&
        Math.abs((jump.active ? jump.reference : this.y) - seal[1]) < 67
      ) {
        this.loot++;
        this.hint = "";
        this.h.sound("ui");
        this.h.refresh();
      }
      if (!this.wall && this.ground && this.x >= 1120) this.win();
      return;
    }
    if (this.storm) {
      if (this.cool <= 0) {
        const dir = this.queued || [...held].reverse().find((a) => moves[a]);
        this.queued = "";
        if (dir) this.input(dir);
      }
      if (this.freeze > 0) this.freeze -= dt;
      else if (this.running && !this.cleared) this.elapsed += dt;
      if (this.elapsed >= this.timer) this.fail();
    }
    if (this.part === 10) {
      if (dx || dy) this.running = true;
      const speed = (235 * dt) / Math.max(1, Math.hypot(dx, dy));
      const open = (x: number, y: number) =>
        !arches.some(
          (a) => Math.abs(x - a.x) < 67 && y > a.top - 24 && y < a.bottom + 24,
        );
      const x = clamp(this.x + speed * dx, 48, 1220),
        y = clamp(this.y + speed * dy, 100, 595);
      if (open(x, this.y)) this.x = x;
      if (open(this.x, y)) this.y = y;
      if (this.running) this.breath -= dt / (this.h.save.slow ? 1.65 : 1);
      const b = bubbles[this.loot];
      if (b && Math.hypot(this.x - b[0], this.y - b[1]) < 58) {
        this.loot++;
        this.breath = 10;
        this.h.sound("ui");
        this.h.refresh();
      }
      if (this.breath <= 0) this.fail();
      else if (!b && this.x > 1100) this.win();
    }
  }
  fail() {
    if(this.storm)miss("storm",this.keys.length+" keys still on the map.");
    else if(this.part===12)miss("flood",this.loot+" bells reached.");
    else if(this.part===10)miss("swim");
    this.failed = true;
    this.running = false;
    this.h.held.clear();
    this.h.sound("retry");
    this.h.refresh();
  }
  draw(c: CanvasRenderingContext2D) {
    const { images, sprite, portal, save } = this.h;
    const t = save.quiet ? 0 : this.time;
    const bg =
      this.part === 0
        ? "arrival2"
        : this.part === 1 || this.part === 12
          ? "rann"
          : this.part === 9
            ? "riverscroll"
            : this.part === 10
              ? "river"
              : this.part === 11
                ? "journal"
                : "tanks";
    c.save();
    c.drawImage(images[bg], 0, 0, 1280, 720);
    const rect = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string | CanvasGradient,
      edge = "",
      line = 2,
      r = 6,
    ) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fillStyle = color;
      c.fill();
      if (edge) {
        c.lineWidth = line;
        c.strokeStyle = edge;
        c.stroke();
      }
    };
    const dot = (x: number, y: number, r: number, color: string) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    };
    const text = (
      s: string,
      x: number,
      y: number,
      size = 22,
      color = "#fff0c0",
    ) => {
      c.font = "bold " + size + "px Georgia";
      c.textAlign = "center";
      c.fillStyle = color;
      c.fillText(s, x, y);
    };
    const frame = (
      name: string,
      k: number,
      x: number,
      y: number,
      w: number,
      h = w,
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
        y - h / 2,
        w,
        h,
      );
    };
    const shine = (x: number, y: number, w: number) =>
      c.drawImage(images.glow, x - w / 2, y - w / 2, w, w);
    const gold = "#ffc865",
      ink = "#09262b",
      aqua = "#5cfaff";
    const meter = (v: number, label: string) => {
      rect(34, 23, 215, 52, ink, gold);
      rect(43, 60, 197 * clamp(v, 0, 1), 7, v < 0.25 ? "#ff7154" : aqua);
      text(label, 141, 50);
    };
    if (this.part === 12) {
      const camera = Math.min(0, this.y - 476);
      c.drawImage(
        images.rann,
        0,
        10 + Math.max(0, 80 + camera * 0.05),
        1280,
        398,
        0,
        0,
        1280,
        720,
      );
      rect(0, 0, 1280, 720, "#24171554", "", 0, 0);
      for (let i = -1; i < 6; i++) {
        const base = i * 196 - ((camera * 0.65) % 196);
        for (const x of [40, 1240]) sprite("column", x, base, 202, 94);
      }
      c.save();
      c.translate(0, -camera);
      const top = bells[this.loot] ?? tower.length - 1;
      for (let i = 0; i < tower.length; i++) {
        const y = levelY(i),
          x = tower[i] + drift(i, this.time);
        const age = this.time - (this.crumble.get(i) ?? this.time);
        if (y < camera - 60 || y > camera + 740) continue;
        c.globalAlpha = i > top ? 0.24 : age > 1.05 ? 0.12 : 1;
        sprite("beam", x, y + 36, 36, 160);
        const brittle = i % 3 === 1 && i !== tower.length - 1;
        rect(
          x - 78,
          y,
          156 * (brittle ? Math.max(0.01, 1 - age / 1.05) : 1),
          6,
          brittle ? "#fe4424" : i % 3 === 2 ? aqua : gold,
        );
        if (bells.includes(i) && i >= top) {
          shine(x, y - 62, 135);
          c.save();
          c.translate(x, y - 90);
          c.rotate(0.125 * Math.sin(t * 3));
          const bronze = c.createLinearGradient(-31, 0, 31, 0);
          bronze.addColorStop(0, "#9d4810");
          bronze.addColorStop(0.37, "#ffef94");
          bronze.addColorStop(0.72, "#d77713");
          bronze.addColorStop(1, "#813c0a");
          dot(0, 64, 9, gold);
          dot(0, 7, 7, gold);
          c.beginPath();
          c.moveTo(-30, 58);
          c.bezierCurveTo(-12, 49, -30, 11, 0, 10);
          c.bezierCurveTo(30, 11, 12, 49, 30, 58);
          c.closePath();
          c.fillStyle = bronze;
          c.fill();
          c.lineWidth = 2;
          c.strokeStyle = "#673810";
          c.stroke();
          rect(-32, 55, 64, 7, bronze, "#793307");
          rect(-20, 34, 40, 4, ink);
          c.restore();
          text("Q", x, y - 100, 27);
        }
        if (i === tower.length - 1) sprite("door", x, y, 192);
        c.globalAlpha = 1;
      }
      const pose =
        this.flash > 0
          ? "echo"
          : !this.ground
            ? this.vy < 0
              ? "jump"
              : "fall"
            : this.walking
              ? "run" + (1 + (Math.floor(this.time * 12) % 8))
              : "idle1";
      sprite(pose, this.x, this.y, 96, undefined, 0, this.facing < 0);
      if (this.flash > 0) shine(this.x, this.y - 60, this.flash * 280);
      const line = this.tide;
      if (line < camera + 720) {
        c.drawImage(images.river, 0, line, 1280, 720);
        for (let j = 0; j < 100; j++)
          dot(j * 13, line + Math.sin(j * 0.25 + t * 5) * 5, 9, "#c9ffffad");
      }
      c.restore();
      meter(
        (this.tide - this.y) / 450,
        "Flood  " + Math.max(0, Math.ceil((this.tide - this.y) / 10)) + " m",
      );
    }
    if (this.part === 11) {
      text("Dholavira", 370, 207, 36, "#653a1e");
      c.drawImage(images.riverscroll, 175, 235, 390, 219);
      for (let i = 0; i < 4; i++) frame("seals", i, 238 + 88 * i, 510, 72);
    }
    if (this.part === 1) {
      c.save();
      c.translate(this.feedback.offset(save.quiet), 0);
      for (const [i, [x, y]] of ledges.entries()) {
        sprite("beam", x, y + 35, 36, 168);
        if (i >= this.loot) {
          if (i === this.loot) shine(x, y - 49, 132);
          c.globalAlpha = i === this.loot ? 1 : 0.58;
          frame("seals", i, x, y - 50 + 4 * Math.sin(t * 3 + i), 65);
          c.globalAlpha = 1;
        }
      }
      sprite("door", 1140, 578, 233);
      if (this.wall) sprite("cracked", 1108, 578, 209, 114);
      else if (!this.cleared) portal(1140, 576, t);
      const pose =
        this.flash > 0
          ? "echo"
          : !this.ground
            ? (this.leap.active ? !this.leap.falling : this.vy < 0)
              ? "jump"
              : "fall"
            : this.walking
              ? "run" + (1 + (Math.floor(this.time * 12) % 8))
              : "idle" + (1 + (Math.floor(t * 6) % 6));
      c.save();
      if (this.ground) this.feedback.pose(c, this.x, this.y, save.quiet);
      sprite(pose, this.x, this.y, 113, undefined, 0, this.facing < 0);
      c.restore();
      if (this.flash > 0) shine(1080, 485, 325 * this.flash);
      c.restore();
    }
    if (this.water || this.part === 5) {
      rect(0, 0, 1280, 720, "#160e08a8");
      const { cols, rows, left, top } = this.grid;
      rect(
        left - 16,
        top - 16,
        cols * 112 + 32,
        rows * 112 + 32,
        ink,
        gold,
        4,
        12,
      );
      const { wet, done } = flow(this.board, cols);
      if (this.water) {
        for (const [x, y, label, color] of [
          [left - 66, top + 56, "IN", aqua],
          [1280 - left + 66, top + rows * 112 - 56, "OUT", done ? aqua : gold],
        ] as const) {
          rect(x - 46, y - 26, 92, 52, ink, color);
          text(label, x, y + 8, 24, color);
        }
      }
      for (let i = 0; i < rows * cols; i++) {
        const x = left + 56 + 112 * (i % cols),
          y = top + 56 + 112 * Math.floor(i / cols);
        const selected = i === this.select,
          red = !this.water && conflict(this.tiles, i);
        const g = c.createLinearGradient(x, y - 54, x, y + 54);
        g.addColorStop(0, this.water ? "#dc9c56" : "#723b21");
        g.addColorStop(1, this.water ? "#904420" : "#301c16");
        rect(
          x - 53,
          y - 53,
          106,
          106,
          g,
          red ? "#ff403d" : selected ? "#fff9b0" : "#9d6940",
          red || selected ? 5 : 1,
        );
        if (this.water) {
          const { mask, goal } = this.board[i];
          const dirs = [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0],
          ];
          c.lineCap = "round";
          for (const w of [32, 24, 10]) {
            c.lineWidth = w;
            c.strokeStyle =
              w === 32
                ? "#532a13"
                : w === 24
                  ? wet.includes(i)
                    ? "#0096bd"
                    : ink
                  : wet.includes(i)
                    ? aqua
                    : "#285051";
            c.beginPath();
            dirs.forEach(([a, b], j) => {
              if (mask & (1 << j)) {
                c.moveTo(x, y);
                c.lineTo(x + a * 56, y + b * 56);
              }
            });
            c.stroke();
          }
          const g = gears[this.index].findIndex((pair) => pair.includes(i)),
            v = valves[this.index].indexOf(i);
          if (g >= 0) {
            dot(x - 32, y - 31, 16, ink);
            text("ABCD"[g], x - 32, y - 24, 20, gold);
          }
          if (v >= 0) {
            dot(x, y, 18, ink);
            text(String(v + 1), x, y + 8, 23, wet.includes(i) ? aqua : gold);
          }
          if (selected && this.guide > 0)
            dirs.forEach(([a, b], j) => {
              if (goal & (1 << j)) dot(x + a * 44, y + b * 44, 8, gold);
            });
        } else {
          if (this.tiles[i]) frame("seals", this.tiles[i] - 1, x, y, 96);
          if (i % 5 === 0 || [3, 6, 9, 12].includes(i)) {
            const color = i % 5 === 0 ? aqua : "#ff94cf";
            rect(x - 30, y + 42, 60, 6, color);
          }
          if (locks.includes(i)) {
            dot(x - 39, y - 39, 10, ink);
            dot(x - 39, y - 39, 7, gold);
          }
        }
        if (selected)
          rect(x - 50, y - 50, 100, 100, "transparent", "#fffac0", 4);
      }
      if (!this.water) {
        rect(left + 222, top, 4, 448, gold);
        rect(left, top + 222, 448, 4, gold);
      }
    }
    if (this.storm) {
      const n = this.index;
      rect(0, 0, 1280, 720, "#28180985");
      rect(60, 96, 1160, 540, "#331c10f5", gold, 4);
      this.streets.forEach((line, r) =>
        [...line].forEach((s, j) => {
          const i = r * stride + j,
            [x, y] = points(i);
          if (s === "#") {
            c.drawImage(
              images.rann,
              10 + (j % 3) * 48,
              340 + r * 13,
              50,
              48,
              x - 25,
              y - 24,
              50,
              48,
            );
            rect(x - 25, y - 24, 50, 48, "#ef923626", "#693719", 1, 2);
            if (cracks[n].includes(i)) {
              sprite("cracked", x, y + 22, 44, 45);
              rect(x - 21, y - 21, 42, 42, "#53240468", gold, 2);
              text("F", x, y + 8, 25, gold);
            }
          } else if (s === "|" && this.wall) {
            for (let k = -2; k < 3; k++)
              rect(x + k * 10 - 2, y - 23, 5, 46, aqua);
          } else dot(x, y, 2, "#ac7347");
        }),
      );
      const f = this.elapsed / this.timer;
      c.save();
      c.globalAlpha = this.failed ? 1 : 0.74;
      this.squall.draw(c, save.quiet ? 0 : this.wind, f);
      c.restore();
      if (this.guide > 0)
        for (const v of this.trail) {
          const [x, y] = points(v);
          dot(x, y, 6, gold);
        }
      if (this.wall) {
        const [x, y] = points(switches[n]);
        dot(x, y, 22, ink);
        text("◆", x, y + 10, 32, aqua);
      }
      const [ex, ey] = points(doors[n]);
      if (!this.keys.length) shine(ex, ey, 95);
      sprite("door", ex, ey + 23, 49);
      for (const k of this.keys) {
        const [x, y] = points(k);
        shine(x, y, 83);
        dot(x, y, 21, ink);
        sprite("key", x, y + 19 + 2 * Math.sin(t * 4), 39);
      }
      const [x, y] = points(this.player);
      dot(x, y, 24, "#047977");
      sprite(
        this.cool > 0 ? "run" + (1 + (Math.floor(t * 12) % 8)) : "idle1",
        x,
        y + 22,
        51,
        undefined,
        0,
        this.facing < 0,
      );
      meter(
        1 - f,
        this.freeze > 0
          ? "Frozen " + this.freeze.toFixed(1) + " s"
          : this.running
            ? Math.max(0, this.timer - this.elapsed).toFixed(1) + " s"
            : "Plan your route",
      );
    }
    if (this.part === 10) {
      for (const a of arches) {
        c.save();
        c.beginPath();
        c.rect(a.x - 40, a.top, 80, a.bottom - a.top);
        c.clip();
        for (let y = a.top; y < a.bottom; y += 76)
          sprite("floor", a.x, y + 78, 78, 83);
        rect(a.x - 40, a.top, 80, a.bottom - a.top, "#00545275", "#95faf7", 2);
        c.restore();
      }
      bubbles.forEach(([x, y], i) => {
        if (i < this.loot) return;
        for (let j = 0; j < 9; j++) {
          const px = x + Math.sin(j * 13) * 27,
            py = y + 32 - ((t * 38 + 17 * j) % 77);
          dot(px, py, 7 + (j % 6), "#b0ffff88");
          dot(px - 3, py - 4, 3, "white");
        }
        text(String(i + 1), x, y - 53);
      });
      if (this.loot === 3 && !this.cleared) portal(1140, 576, t);
      c.save();
      c.translate(this.x, this.y);
      c.scale(this.facing, 1);
      frame("swimmer", Math.floor(t * 5) % 4, 0, 0, 140, 68);
      c.restore();
      meter(this.breath / 10, "Air  " + Math.ceil(this.breath * 10) + "%");
    }
    if (this.cleared) portal(1140, this.part === 12 ? 476 : 576, t);
    c.restore();
  }
}
