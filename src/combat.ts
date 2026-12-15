import {miss, notes} from "./observations";
// Distances in logical pixels, time in seconds. Stage floor is y=0.
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(x, b));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
export type Point = [number, number];
export const blend = (a: Point, b: Point, t: number): Point => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
];
function move(
  start: number,
  active: number,
  end: number,
  damage: number,
  cost: number,
  reach: number,
  high: number,
  drive: number,
) {
  return { start, active, end, damage, cost, reach, high, drive };
}
export const attacks = {
  palm: move(0.12, 0.09, 0.21, 9, 6, 122, 148, 22),
  cross: move(0.13, 0.1, 0.25, 11, 7, 136, 140, 28),
  kick: move(0.23, 0.12, 0.34, 17, 14, 161, 156, 30),
  sweep: move(0.22, 0.16, 0.38, 14, 14, 158, 31, 35),
  flying: move(0.09, 0.25, 0.22, 18, 14, 151, 54, 15),
  spin: move(0.29, 0.25, 0.35, 34, 0, 176, 127, 66),
  slam: move(0, 0.15, 0.44, 25, 24, 190, 0, 0),
  rush: move(0.54, 0.29, 0.59, 14, 0, 128, 139, 262),
  hook: move(0.38, 0.13, 0.46, 12, 0, 120, 150, 37),
  low: move(0.48, 0.17, 0.48, 13, 0, 157, 30, 35),
  feint: move(0.77, 0.18, 0.6, 19, 0, 145, 144, 109),
  heavy: move(0.68, 0.19, 0.72, 23, 0, 147, 108, 65),
};
export type Move = keyof typeof attacks;
export class Fighter {
  x: number;
  dir: number;
  y = 0;
  vy = 0;
  vx = 0;
  pace = 0;
  stride = 0;
  hp = 100;
  energy = 100;
  guard = 60;
  focus = 0;
  move: Move | null = null;
  age = 0;
  hit = false;
  stun = 0;
  recoil = 0;
  immune = 0;
  rolling = 0;
  dash = 0;
  travel = 0;
  blocking = false;
  duck = false;
  recover = 0;
  constructor(
    public enemy = false,
    public captain = false,
  ) {
    this.x = enemy ? 925 : 341;
    this.dir = enemy ? -1 : 1;
  }
  get scale() {
    return this.captain ? 1.19 : 1;
  }
  get free() {
    return !this.move && this.stun <= 0 && this.rolling <= 0 && this.dash <= 0;
  }
  get airborne() {
    return this.y < 0;
  }
  get attack() {
    return this.move ? attacks[this.move] : null;
  }
  get progress() {
    const a = this.attack;
    return a ? this.age / (a.start + a.active + a.end) : 0;
  }
  get extension() {
    const a = this.attack;
    if (!a) return 0;
    if (this.age < a.start) {
      const prep = Math.max(0, a.start - 0.095);
      return this.age < prep
        ? -0.32 * Math.sin((Math.PI * this.age) / prep)
        : 0.65 * smooth((this.age - prep) / (a.start - prep));
    }
    if (this.age < a.start + a.active)
      return 0.65 + 0.35 * smooth((this.age - a.start) / (a.active * 0.48));
    return 1 - smooth((this.age - a.start - a.active) / a.end);
  }
  start(m: Move) {
    this.move = m;
    this.age = 0;
    this.hit = this.blocking = this.duck = false;
    this.energy -= attacks[m].cost;
    this.recover = 0.54;
  }
}
export function pose(f: Fighter, t: number) {
  const m = f.move,
    a = f.attack,
    e = f.extension;
  const leg =
    m === "kick" ||
    m === "sweep" ||
    m === "low" ||
    m === "flying" ||
    m === "spin";
  const walk = f.free && !f.airborne ? f.pace : 0;
  const swing = Math.sin(f.stride) * walk;
  const crouch = f.duck || m === "low" || m === "sweep" || m === "slam";
  const wind = m === "feint" && f.age < 0.46 ? Math.sin(f.age * 7) : 0;
  const lean =
    (f.stun > 0 ? -34 : 9) +
    e * (leg ? -44 : 42) +
    wind * 26 +
    walk * 10 +
    (f.dash > 0 ? 34 : 0);
  const h =
    (crouch ? 63 : f.airborne ? 101 : 107) +
    3 * Math.sin(t * 4) +
    Math.abs(swing) * 5;
  const hip: Point = [0, -h],
    neck: Point = [lean, -h - (crouch ? 54 : 72) + Math.abs(lean) * 0.22];
  const head: Point = [neck[0] + 5, neck[1] - 23];
  let back: Point = [
    -53 - swing * 51,
    -9 - Math.max(0, Math.cos(f.stride) * walk) * 28,
  ];
  let foot: Point = [
    53 + swing * 51,
    -9 - Math.max(0, -Math.cos(f.stride) * walk) * 28,
  ];
  if (walk) {
    back[0] += 44 * walk;
    foot[0] -= 44 * walk;
  }
  if (f.airborne) {
    foot = [64, -53];
    back = [-59, -68];
  }
  if (f.dash > 0) back = [-91, -12];
  let hand: Point = [neck[0] + 61, neck[1] + 2 + 8 * Math.sin(t * 4)];
  let rear: Point = [neck[0] + 22, neck[1] + 18];
  if (f.blocking) {
    hand = [45, neck[1] - 37];
    rear = [33, neck[1] - 26];
  }
  if (f.stun > 0) {
    hand = [38, neck[1] + 64];
    rear = [-61, neck[1] + 56];
  }
  if (a) {
    if (leg) {
      const rise = smooth(Math.min(f.age / 0.12, (1 - f.progress) * 4));
      const chamber: Point = [33, -89];
      foot = blend(
        foot,
        blend(chamber, [a.reach, -a.high], Math.max(0, e)),
        rise,
      );
      back = blend(back, [-16, -9], rise);
      rear = blend(rear, [neck[0] - 49, neck[1] + 39], rise);
    } else if (m === "slam") {
      hand = [70, -9];
      rear = [39, -10];
    } else {
      const end: Point = [a.reach, -a.high];
      const fist = blend([neck[0] + 38, neck[1] + 8], end, e);
      if (m === "cross") rear = fist;
      else hand = fist;
      if (m === "heavy" && f.age < a.start)
        hand = blend(
          hand,
          [12, -228],
          smooth(Math.min(f.age / 0.2, (a.start - f.age) / 0.11)),
        );
      back = [-71, -9];
    }
  }
  if (f.rolling > 0) {
    hip[1] = -54;
    neck[0] = 23;
    neck[1] = -99;
    head[0] = 42;
    head[1] = -106;
    foot = [57, -71];
    back = [36, -41];
    hand = [61, -50];
    rear = [38, -38];
  }
  return {
    hip,
    neck,
    head,
    foot,
    back,
    hand,
    rear,
    tip: leg ? foot : m === "cross" ? rear : hand,
  };
}
export type Effect = {
  x: number;
  y: number;
  age: number;
  kind: string;
  dir: number;
};
export class Combat {
  hero = new Fighter();
  foe: Fighter;
  time = 0;
  stop = 0;
  phase = 0;
  banner = 0;
  cool = 0.76;
  pressure = 0;
  counter = false;
  aiBlock = 0;
  lastMove = "";
  repeat = 0;
  wave = 8;
  surge = 0;
  chain = 0;
  combo = 0;
  best = 0;
  buffer = "";
  bufferTime = 0;
  tap = "";
  tapAt = -1;
  lesson = new Set<string>();
  effects: Effect[] = [];
  notice = "";
  noticeTime = 0;
  outcome = 0;
  victory = 0;
  seed = 123;
  constructor(
    public part: number,
    public sound: (n: string, v?: number) => unknown = () => {},
    public assist = false,
  ) {
    this.phase = Math.max(0, part - 5);
    this.foe = new Fighter(true, part >= 5);
    this.foe.hp = part === 1 ? 100 : part === 2 ? 65 : 270 - 90 * this.phase;
    this.hero.focus = part >= 5 ? 35 : 0;
    this.seed = 103 + part * 21;
  }
  get boss() {
    return this.part >= 5;
  }
  random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  fx(x: number, y: number, kind: string, dir = 1) {
    this.effects.push({ x, y, kind, age: 0, dir });
  }
  tell(s: string) {
    this.notice = s;
    this.noticeTime = 0.85;
  }
  key(a: string, held: Set<string>) {
    if (this.outcome || this.banner > 0 || this.victory > 0) return;
    const h = this.hero;
    if (a === "left" || a === "right") {
      if (
        a === this.tap &&
        this.time - this.tapAt < 0.26 &&
        h.free &&
        !h.airborne &&
        h.energy >= 12
      ) {
        h.dash = 0.17;
        h.travel = a === "left" ? -1 : 1;
        h.energy -= 12;
        h.recover = 0.4;
        this.fx(h.x, 0, "dust");
        this.tap = "";
      } else {
        this.tap = a;
        this.tapAt = this.time;
      }
      return;
    }
    if (!["up", "punch", "kick", "roll", "echo", "pour"].includes(a)) return;
    this.buffer = a;
    this.bufferTime = 0.19;
    this.command(held);
  }
  command(held: Set<string>) {
    const a = this.buffer,
      h = this.hero;
    if (!a || this.stop > 0 || this.bufferTime <= 0) return;
    const follow =
      h.hit &&
      (h.move === "palm" || h.move === "cross") &&
      (a === "punch" || a === "kick");
    if (!h.free && !follow) return;
    this.buffer = "";
    if (a === "up" && !h.airborne) {
      h.vy = -780;
      h.y = -1;
      h.blocking = false;
      this.sound("jump", 0.25);
      this.fx(h.x, 0, "dust");
      return;
    }
    if (a === "roll" && !h.airborne && h.energy >= 20) {
      h.rolling = 0.47;
      h.travel = held.has("left") ? -1 : held.has("right") ? 1 : h.dir;
      h.immune = 0.36;
      h.energy -= 20;
      h.recover = 0.6;
      h.blocking = false;
      this.lesson.add("roll");
      this.sound("swish", 0.35);
      this.fx(h.x, 0, "dust");
      return;
    }
    let m: Move | undefined;
    if (a === "punch" && !h.airborne)
      m = h.move === "palm" ? "cross" : h.move === "cross" ? "kick" : "palm";
    if (a === "kick")
      m = h.airborne ? "flying" : held.has("down") ? "sweep" : "kick";
    if (a === "echo" && !h.airborne) {
      if (h.focus < 100) {
        this.tell("Build focus with hits and blocks");
        return;
      }
      h.focus = 0;
      m = "spin";
    }
    if (a === "pour" && h.airborne) m = "slam";
    if (!m) return;
    if (h.energy < attacks[m].cost) {
      this.tell("Recover stamina");
      return;
    }
    h.start(m);
    if (m === "slam") h.vy = 1120;
    this.sound("swish", 0.26);
  }
  ai(dt: number) {
    const f = this.foe,
      gap = Math.abs(f.x - this.hero.x),
      level = this.phase;
    this.cool -= dt;
    this.aiBlock -= dt;
    if (!f.free) return 0;
    f.blocking = this.aiBlock > 0;
    if (f.blocking) return 0;
    if (this.part === 1) return gap > 172 ? f.dir * 104 : 0;
    if (this.boss && this.pressure >= 2.4 && gap < 252 && this.aiBlock <= 0) {
      this.counter = true;
      this.pressure = 0;
      f.start("heavy");
      this.cool = 2.03;
      this.tell("Captain braced   ◆   Evade or guard");
      return 0;
    }
    if (this.cool > 0)
      return gap > 235
        ? f.dir * 130
        : gap < 152
          ? -f.dir * (106 + level * 24)
          : 0;
    if (gap > 393) return f.dir * (165 + level * 32);
    let m: Move = gap > 209 ? "rush" : "hook";
    if (gap <= 209) {
      const pool: Move[] = this.boss
        ? ["hook", "heavy", "low"]
        : ["hook", "low"];
      if (level > 0) pool.push("feint");
      m = pool[Math.floor(this.random() * pool.length)];
      if (m === this.lastMove && this.repeat >= 2)
        m = m === "hook" ? "low" : "hook";
      if (this.random() < 0.18 + level * 0.07) {
        this.aiBlock = 0.46;
        this.cool = 0.53;
        return 0;
      }
    }
    this.repeat = m === this.lastMove ? this.repeat + 1 : 1;
    this.lastMove = m;
    f.start(m);
    const spec = attacks[m];
    this.cool =
      spec.start +
      spec.active +
      spec.end +
      (this.boss ? 0.53 - level * 0.18 : 1.14);
    return 0;
  }

  step(f: Fighter, other: Fighter, dt: number, walk: number) {
    if (f.enemy && this.aiBlock > 0 && f.stun > 0) f.blocking = false;
    f.stun -= dt;
    f.recoil -= dt;
    f.immune -= dt;
    f.recover -= dt;
    if (f.recover < 0) f.energy = Math.min(100, f.energy + dt * 29);
    if (!f.blocking && f.recoil < -0.4)
      f.guard = Math.min(60, f.guard + dt * 18);
    if (f.free) f.dir = other.x < f.x ? -1 : 1;
    f.pace = 0;
    let speed = 0;
    if (f.rolling > 0 || f.dash > 0) {
      speed = f.travel * (f.rolling > 0 ? 481 : 830);
      f.rolling -= dt;
      f.dash -= dt;
    } else if (f.move && f.attack) {
      const a = f.attack,
        prev = f.age;
      if (f.move !== "slam" || !f.airborne) f.age += dt;
      const duration = a.start + a.active + a.end;
      if (f.enemy && prev < a.start && f.age >= a.start)
        this.sound("swish", 0.4);
      const from = f.move === "rush" ? a.start - 0.11 : a.start * 0.36;
      const to = a.start + a.active;
      speed =
        (a.drive *
          f.dir *
          (smooth((f.age - from) / (to - from)) -
            smooth((prev - from) / (to - from)))) /
        dt;
      if (f.airborne && f.move !== "slam") speed += walk * 0.74;
      if (f.age >= duration) {
        if (f.enemy) this.counter = false;
        else if(!f.hit)miss("whiff","Last move · "+f.move+".");
        f.move = null;
        f.hit = false;
      }
    } else if (f.free) {
      speed = walk * (f.blocking ? 0.32 : f.duck ? 0.22 : 1);
      f.pace = clamp(Math.abs(speed) / 200, 0, 1);
      f.stride += speed * dt * 0.034 * f.dir;
    }
    f.x = clamp(f.x + dt * (speed + f.vx), 86, 1194);
    f.vx *= Math.exp(-dt * 10);
    if (f.airborne) {
      f.y += f.vy * dt;
      f.vy += 1960 * dt;
      if (f.y >= 0) {
        f.y = f.vy = 0;
        this.fx(f.x, 0, f.move === "slam" ? "slam" : "dust");
        if (f.move === "slam") this.sound("impact", 0.65);
        if (f.move === "flying") f.move = null;
      }
    }
  }
  contact(f: Fighter, target: Fighter) {
    const a = f.attack,
      m = f.move;
    if (
      !a ||
      !m ||
      f.hit ||
      f.age < a.start ||
      f.age > a.start + a.active ||
      target.immune > 0 ||
      (m === "slam" && f.airborne)
    )
      return;
    const tip = pose(f, this.time).tip;
    const x = f.x + f.dir * tip[0] * f.scale,
      y = f.y + tip[1] * f.scale;
    const high = (target.duck ? 131 : 215) * target.scale;
    const slam = m === "slam";
    if (
      slam
        ? target.y < -23 || Math.abs(target.x - f.x) > a.reach
        : (x - target.x) * f.dir < -45 * target.scale ||
          (x - target.x) * f.dir >
            Math.max(49 * target.scale, a.reach * f.scale * 0.64) ||
          y < target.y - high ||
          y > target.y + 5
    )
      return;
    if (m !== "slam" && (target.x - f.x) * f.dir <= 0) return;
    f.hit = true;
    const side = Math.sign(target.x - f.x) || f.dir;
    if (
      target.enemy &&
      this.counter &&
      target.move === "heavy" &&
      m !== "spin" &&
      m !== "slam"
    ) {
      this.fx(target.x - side * 40, y, "guard", side);
      this.sound("parry", 0.38);
      this.stop = 0.035;
      f.vx = -side * 124;
      return;
    }
    if (target.enemy) {
      this.pressure += 1;
      if (m === "spin" || m === "slam") this.counter = false;
    }
    const guard =
      target.blocking &&
      target.dir === -side &&
      (!["sweep", "low"].includes(m) || target.duck);
    const px = target.x - side * 30,
      py = slam ? -22 : y;
    if (guard) {
      if(target.enemy)miss("guard");
      target.guard = Math.max(0, target.guard - a.damage * 1.45);
      target.focus = Math.min(100, target.focus + 13);
      target.vx = side * 158;
      target.recoil = 0.13;
      this.fx(px, py, "guard", side);
      this.sound("parry", 0.48);
      this.stop = 0.044;
      if (target.guard > 0) return;
      target.blocking = false;
      target.stun = 0.86;
      if(!target.enemy)miss("break");
      this.tell("Guard broken");
      return;
    }
    let damage = a.damage;
    if (f.enemy) {
      damage *= this.part === 2 ? 0.45 : this.assist ? 0.68 : 1;
      this.combo = this.chain = 0;
    } else {
      this.chain = this.combo > 0 ? this.chain + 1 : 1;
      this.combo = 0.68;
      this.best = Math.max(this.chain, this.best);
      if (this.chain >= 3) {
        target.immune = 0.48;
        damage *= 0.78;
      }
      f.focus = Math.min(100, f.focus + (m === "spin" ? 0 : 14));
      this.lesson.add(m === "palm" || m === "cross" ? "punch" : "kick");
      if (this.part === 1) damage = 0;
      if (this.boss) damage = Math.round(damage * 0.78);
    }
    if(!target.enemy&&damage>0)miss(m==="sweep"||m==="low"?"low":"hit","Last move · "+m+".");
    target.hp = Math.max(0, target.hp - damage);
    target.stun =
      this.chain >= 3 ? 0.34 : m === "heavy" || m === "slam" ? 0.47 : 0.235;
    target.vx = side * (this.chain >= 3 || slam ? 870 : 300);
    target.recoil = 0.21;
    target.move = null;
    target.blocking = false;
    if (target.enemy) {
      this.cool = 0.24;
      this.aiBlock = this.chain >= 3 ? 0.61 : 0;
    }
    this.fx(px, py, "hit", side);
    this.stop = damage >= 16 ? 0.083 : 0.056;
    this.sound("impact", 0.52);
  }
  tick(dt: number, held: Set<string>) {
    if (this.outcome) return;
    this.stop -= dt;
    if (this.stop > 0) return;
    this.time += dt;
    this.noticeTime -= dt;
    this.pressure = Math.max(0, this.pressure - dt * 0.17);
    this.effects = this.effects.filter((f) => (f.age += dt) < 0.44);
    const h = this.hero,
      f = this.foe;
    if (this.banner > 0) {
      this.banner -= dt;
      return;
    }
    this.combo -= dt;
    this.bufferTime -= dt;
    if (this.combo <= 0) this.chain = 0;
    if (this.victory > 0) {
      this.victory += dt;
      if (this.victory > 0.58) this.outcome = 1;
      return;
    }
    this.command(held);
    if (h.free) {
      h.blocking = held.has("guard") && !h.airborne && h.guard > 0;
      h.duck = held.has("down") && !h.airborne;
    }
    const dx = Number(held.has("right")) - Number(held.has("left"));
    const foeDt = dt * (this.assist ? 0.78 : 1);
    const walk = this.ai(foeDt);
    this.step(h, f, dt, dx * 340);
    this.step(f, h, foeDt, walk);
    const gap = Math.abs(h.x - f.x);
    if (gap < 85 && h.y > -80 && h.rolling <= 0) {
      const side = h.x < f.x ? 1 : -1;
      h.x = clamp(h.x - side * (85 - gap) * 0.5, 86, 1194);
      f.x = clamp(h.x + side * 85, 86, 1194);
      h.x = f.x - side * 85;
    }
    this.contact(h, f);
    this.contact(f, h);
    if (this.phase > 0) {
      this.wave -= dt;
      if (this.wave < 0) {
        this.wave = 7.5 - this.phase;
        this.surge = 0.65;
        this.fx(650, 0, "slam");
        this.sound("break", 0.26);
        for (const body of [h, f])
          if (!body.duck && !body.airborne) body.vx = -1300;
      }
    }
    this.surge -= dt;
    if (this.part === 1 && this.lesson.size === 3)
      this.tell("Practice complete");
    if (h.hp <= 0) this.outcome = -1;
    else if ((this.part === 1 && this.lesson.size >= 3) || f.hp <= 0) {
      this.victory += dt;
      if (this.victory > 0.58) this.outcome = 1;
    } else if (this.boss && this.phase < 2 && f.hp <= 180 - 90 * this.phase) {
      this.phase++;
      this.part++;
      this.pressure = 0;
      this.counter = false;
      this.aiBlock = 0;
      this.banner = 1.18;
      this.wave = 4;
      this.cool = 0.85;
      h.hp = Math.min(100, h.hp + 25);
      h.energy = 100;
      for (const body of [h, f]) {
        body.stun =
          body.immune =
          body.age =
          body.vx =
          body.vy =
          body.y =
          body.rolling =
          body.dash =
            0;
        body.move = null;
        body.blocking = false;
        body.x = body.enemy ? 925 : 341;
        body.dir = body.enemy ? -1 : 1;
      }
      this.chain = 0;
      this.buffer = "";
      this.sound("door", 0.4);
    }
  }
}
