import { takes } from "./screenActing";
import { Monsoon } from "./monsoon";
import story from "../assets/hampi/story.json";
import hub from "../content/hub.json";
import { powers } from "./laneRules";
import type { initial } from "./rules";
import { OpeningArt } from "./openingArt";

type Mode = "boot" | "cold" | "ink" | "primer" | "shelf" | "cards" | "";
type Host = {
  save: typeof initial;
  key: string;
  art: OpeningArt;
  refresh: () => void;
  exit: (start: boolean) => void;
};
const dialogue: [number, string, string][] = [
  [0, "Pune · Present day", "Monsoon rain drums on the study window."],
  [4, "Meera", "Dadu? … Your recorder’s still on."],
  [8, "Dadu · Recording", "Meera, if you’re hearing this, they’ve found me."],
  [12, "Dadu · Recording", "The six scrolls of Nalanda are real."],
  [15.2, "Dadu · Recording", "Together, they lead to the Last Library."],
  [18.5, "Dadu’s journal", "A man called the Collector wants it."],
  [21.4, "Dadu · Recording", "You cannot let him have it. Follow the journal."],
  [25, "Dadu · Recording", "I’m sorry, my dear."],
  [27.15, "Chotu", "Finally! He said you’d come. I said you’d be late."],
  [31.25, "Meera", "Chotu … is that me on the other side?"],
  [35, "The journal", "A thread of gold splits the room."],
  [38, "Karnataka · Hampi", "The stone pillars hum."],
  [40.75, "Gujarat · Dholavira", "Water rushes through the tanks."],
  [43.5, "Kerala · Alappuzha", "Oars strike together in the rain."],
  [46.25, "Meghalaya", "Living roots reach across the gorge."],
  [49, "Rajasthan · Abhaneri", "Puppets dance above the stepwell."],
  [51.75, "Odisha · Konark", "Dawn catches a stone wheel."],
  [54.5, "The journal · Nalanda, 1193", story.panels[0].line],
  [60.46, "The monk", "Hide them where only the worthy can follow."],
  [64, "The Collector · Radio", "Good. Let her do the work."],
  [68, "Meera", story.panels[1].line],
  [72.7, "Meera", "I’ll find every one of them. I promise."],
  [75.6, "Chotu", "[A sharp screech. The journal snaps shut.]"],
];
export const pages = [
  [
    "The quest",
    "Six scrolls are hidden across six states. Together they point to the Last Library. Find them before the Collector does.",
    "First stop, Hampi. I’m coming, Dadu.",
  ],
  [
    "The Keepers",
    "A tradition lives because someone passes it on. Listen to the Keepers. Each has something to teach you about their home.",
    "Ask first. Listen twice.",
  ],
  [
    "Six gifts",
    "Each scroll lends you a power. Use it to open the next door. At Nalanda, you’ll need all six.",
    "Echo first. Sunbeam last.",
  ],
  [
    "A little help",
    "When you lose the trail, press H. Chotu will give you a nudge and leave the discovery to you.",
    "He also likes the last word.",
  ],
  [
    "Journal Lane",
    "Walk with WASD or the arrows. Press E by a house to visit its gallery. Earn Heritage Cards on your travels. Tab opens your journal.",
    "M for the map. Meet me at the banyan.",
  ],
  [
    "A promise",
    "The monuments and traditions are real. The chases, magic and villains are not. Please never touch or climb historic stone.",
    "The real stories live in the Heritage Cards.",
  ],
];
const motifs = [
  "music/explore.mp3",
  "music/rann.mp3",
  "music/palms.mp3",
  "music/mist.mp3",
  "music/fair.mp3",
  "music/dawn.mp3",
];
const button = (action: string, name: string) =>
  '<button data-do="' + action + '">' + name + "</button>";
const row = (s: string) => '<div class="row">' + s + "</div>";
export class Opening {
  mode: Mode = "";
  replay = false;
  paused = false;
  captions = true;
  fallback = false;
  blocked = false;
  t = 0;
  page = 0;
  fade = 0;
  last = "";
  seen = false;
  back: Mode = "";
  rain = new Monsoon();
  sounds = new Map<string, HTMLAudioElement>();
  constructor(public h: Host) {
    try {
      this.seen = localStorage.getItem(h.key + ".01") === "seen";
      this.captions = localStorage.getItem(h.key + ".cc") !== "off";
    } catch {}
    if (!this.seen) this.mode = "boot";
  }
  get active() {
    return !!this.mode;
  }
  get film() {
    return ["boot", "cold", "ink", "primer"].includes(this.mode);
  }
  get quiet() {
    return this.h.save.quiet || this.fallback;
  }
  get line() {
    return dialogue.reduce(
      (last, d) => (this.t >= d[0] ? d : last),
      dialogue[0],
    );
  }
  set(mode: Mode) {
    this.stop();
    this.mode = mode;
    this.paused = false;
    this.t = 0;
    this.last = "";
    this.audio();
    this.h.refresh();
  }
  toggle() {
    this.captions = !this.captions;
    try {
      localStorage.setItem(this.h.key + ".cc", this.captions ? "on" : "off");
    } catch {}
  }
  stop() {
    this.rain.stop();
    this.sounds.forEach((a) => {
      a.pause();
      a.onerror = null;
    });
    this.sounds.clear();
  }
  fail() {
    if (!this.fallback) {
      this.fallback = true;
      this.last = "";
    }
  }
  play(a: HTMLAudioElement) {
    a.play().catch((e) => {
      if (
        ![...this.sounds.values()].includes(a) ||
        this.paused ||
        e.name === "AbortError"
      )
        return;
      if (e.name === "NotAllowedError") {
        if (!this.blocked) {
          this.blocked = true;
          this.last = "";
        }
      } else this.fail();
    });
  }
  unlock() {
    this.rain.resume();
    this.blocked = false;
    this.last = "";
    this.sounds.forEach((a) => {
      if (!this.h.save.mute && !a.ended && a.paused && !this.paused) {
        if (a.duration > 0)
          a.currentTime = (this.t - Number(a.dataset.begin)) % a.duration;
        this.play(a);
      }
    });
  }
  audio() {
    if (this.paused || this.h.save.mute) {
      this.rain.stop();
      this.sounds.forEach((a) => a.pause());
      return;
    }
    if (this.mode === "boot" || (this.mode === "cold" && this.t < 38)) {
      try {
        this.rain.start();
      } catch {
        this.fail();
      }
    } else if (this.rain.context) this.rain.stop();
    const t = this.t,
      live = new Set<string>();
    const cue = (
      path: string,
      from: number,
      to: number,
      vol: number,
      loop = false,
      rate = 1,
    ) => {
      if (t < from || t >= to) return;
      live.add(path);
      let a = this.sounds.get(path);
      if (!a) {
        a = new Audio("./assets/" + path);
        a.loop = loop;
        a.playbackRate = rate;
        a.onerror = () => this.fail();
        this.sounds.set(path, a);
        if (t - from > 0.15) a.currentTime = (t - from) * rate;
        a.dataset.begin = String(from);
        a.volume = 0;
        this.play(a);
      }
      a.volume =
        vol *
        Math.min(
          1,
          (t - from) * (path.endsWith(".wav") ? 22 : 2),
          (to - t) * 2,
        );
    };
    const fx = (n: string, start: number, len: number, v = 0.55) =>
      cue("hampi/audio/" + n + ".wav", start, start + len, v);
    if (this.mode === "boot" || this.mode === "cold")
      cue("hampi/audio/wind.ogg", 0, this.mode === "boot" ? 6 : 38, 0.24, true);
    if (this.mode === "cold") {
      cue("music/ember.mp3", 0, 37.9, 0.105, true);
      fx(story.recording, 8, 19.3, 0.98);
      for (const [name, start] of takes) fx(name, start, name === "resolve" ? 8.25 : 6.55, 0.94);
      fx("chotu-3", 26.96, 1.2, 0.11);
      fx("echo", 31, 4, 0.17);
      motifs.forEach((m, i) => cue(m, 38 + 2.75 * i, 41.26 + 2.75 * i, 0.38));
      fx("hum-elephant", 38, 2.7);
      cue("music/reckoning.mp3", 54.5, 68, 0.24);
      fx("radio", 64, 3.8, 0.9);
      fx("chotu-5", 75.65, 1.5);
      fx("door", 76.3, 1);
    }
    if (this.mode === "ink") {
      cue("music/grand.mp3", 0, 5, 0.3);
      ["elephant", "peacock", "lion", "bull"].forEach((n, i) =>
        fx(n, 0.6 + i * 0.66, 1.6, 0.27),
      );
    }
    if (this.mode === "primer") cue(motifs[0], 0, 60, 0.18, true);
    this.sounds.forEach((a, k) => {
      if (!live.has(k)) {
        a.pause();
        a.onerror = null;
        this.sounds.delete(k);
      }
    });
  }
  suspend() {
    if (this.film) {
      this.paused = true;
      this.audio();
      this.h.refresh();
    }
  }
  finish(skip = false) {
    const m = this.mode;
    if (m === "boot" && !skip) return this.set("cold");
    if (m === "cold" && !skip) return this.set("ink");
    if (m === "primer" && !this.replay) {
      this.fade = 1;
      this.stop();
      this.mode = "";
      this.h.exit(true);
      return;
    }
    if (this.replay) {
      this.replay = false;
      return this.set("shelf");
    }
    if (this.film) {
      this.seen = true;
      try {
        localStorage.setItem(this.h.key + ".01", "seen");
      } catch {}
    }
    this.stop();
    this.mode = "";
    this.h.exit(false);
  }
  tick(dt: number) {
    this.fade = Math.max(0, this.fade - dt * 1.2);
    if (this.paused || !this.film) return;
    document.body.dataset.cueTime = this.t.toFixed(2);
    this.t += dt;
    if (
      this.t >=
      ({ boot: 6, cold: 77.6, ink: 5, primer: 60 } as Record<string, number>)[
        this.mode
      ]
    )
      return this.finish();
    this.audio();
    const id = [
      this.mode,
      this.mode === "cold"
        ? this.line[0]
        : this.mode === "primer"
          ? Math.floor(this.t / 10)
          : this.t > 1,
      this.t >= 1,
      this.t >= 2.5,
      this.blocked,
      this.fallback,
    ].join("/");
    if (id !== this.last) {
      this.last = id;
      this.h.refresh();
    }
  }

  action(a: string) {
    if (a === "cc") {
      this.unlock();
      this.toggle();
      this.h.refresh();
      return;
    }
    if (a === "enable") {
      this.unlock();
      return;
    }
    if (this.paused) {
      if (a === "resume") {
        this.paused = false;
        this.audio();
        this.unlock();
        this.h.refresh();
      }
      return;
    }
    if (a === "shelf") {
      this.replay = false;
      return this.set("shelf");
    }
    if (a === "cards") {
      this.back = this.mode;
      this.page = 0;
      this.sounds.forEach((a) => a.pause());
      this.mode = "cards";
      this.h.refresh();
      return;
    }
    if (this.mode === "cards") {
      if (a === "close") {
        this.mode = this.back;
        this.unlock();
      }
      if (a === "prev" || a === "next")
        this.page = (this.page + (a === "prev" ? 5 : 1)) % 6;
      this.h.refresh();
      return;
    }
    if (this.mode === "shelf") {
      if (a === "intro" || a === "book") {
        this.replay = true;
        return this.set(a === "intro" ? "cold" : "primer");
      }
      if (a === "close") this.finish(true);
      return;
    }
    if (this.mode === "primer" && (a === "next" || a === "prev")) {
      const page = Math.floor(this.t / 10) + (a === "next" ? 1 : -1);
      if (page >= 6) return this.finish();
      this.t = Math.max(0, page * 10);
      this.last = "";
      this.h.refresh();
      return;
    }
    if (this.film && a === "skip" && (this.mode !== "cold" || this.t >= 1))
      this.finish(true);
  }
  ui() {
    const m = this.mode,
      cc = button("cc", "Captions " + (this.captions ? "on" : "off"));
    const panel = (title: string, body: string, buttons: string) =>
      '<section class="panel"><small>THE SIX LOST SCROLLS</small><h2>' +
      title +
      "</h2><p>" +
      body +
      "</p>" +
      row(buttons) +
      "</section>";
    if (this.paused)
      return panel(
        "Paused",
        "The journal is waiting.",
        button("resume", "Resume"),
      );
    if (m === "shelf")
      return panel(
        "Journal",
        "The Fire and the Promise · Read the primer anytime in the journal.",
        button("intro", "Replay intro") +
          button("book", "Read primer") +
          button("cards", "Heritage Cards") +
          button("close", "Back"),
      );
    if (m === "cards") {
      const h = hub.houses[this.page],
        earned = powers(this.h.save)[this.page];
      return panel(
        h.place,
        (earned
          ? h.lobby.card
          : "Earn this card by recovering the scroll in " + h.state + ".") +
          '<br><a target="_blank" rel="noopener" href="' +
          h.lobby.source +
          '">Read the source ↗</a>',
        button("prev", "‹ Previous") +
          button("close", "Back") +
          button("next", "Next ›"),
      );
    }
    const skip = m === "cold" && this.t < 1 ? "" : button("skip", "Skip  ›");
    const head =
      '<div class="bar">' +
      (this.blocked && !this.h.save.mute
        ? button("enable", "Enable sound")
        : "") +
      button(
        "entryMute",
        this.h.save.mute ? "Sound off" : this.blocked ? "Mute" : "Sound on",
      ) +
      (m === "boot" ? "" : cc) +
      skip +
      "</div>";
    const cap = (who: string, line: string) =>
      '<div class="opening-cap" role="status"><small>' +
      who +
      "</small>" +
      line +
      "</div>";
    if (m === "boot")
      return (
        head +
        '<div class="boot-card">Best with sound · captions available' +
        row(
          cc +
            button(
              "entryQuiet",
              "Reduced motion " + (this.h.save.quiet ? "on" : "off"),
            ),
        ) +
        "</div>"
      );
    if (m === "primer") {
      const i = Math.floor(this.t / 10),
        p = pages[i];
      return (
        head +
        '<section class="leaf"><small>DADU’S JOURNAL　 /　 0' +
        (i + 1) +
        "　OF　06</small><h2>" +
        p[0] +
        "</h2><p>" +
        p[1] +
        "</p><i>Meera　·　" +
        p[2] +
        '</i></section><div class="bottom">' +
        (i ? button("prev", "‹ Back") : "") +
        (i >= 4 ? button("cards", "Heritage Cards") : "") +
        button("next", i === 5 ? "Enter Journal Lane ›" : "Turn page ›") +
        "</div>"
      );
    }
    let [, speaker, line] = this.line;
    return (
      head +
      (this.captions || this.fallback || this.blocked
        ? m === "ink"
          ? cap("Music", "Meera’s theme · Six melodies meet.")
          : cap(speaker, line)
        : "")
    );
  }
  draw(c: CanvasRenderingContext2D) {
    const art = this.h.art;
    c.save();
    try {
      if (this.mode === "boot") art.boot(c, this.t);
      else if (this.mode === "cold")
        art.cold(c, this.t, this.quiet, this.fallback);
      else if (this.mode === "primer") art.primer(c, this.t, this.quiet);
      else {
        art.title(c, this.mode === "ink" ? this.t : 6 + this.t, this.quiet);
        if (this.mode === "ink" && this.t < 0.65) {
          c.globalAlpha = 1 - this.t / 0.65;
          c.fillStyle = "#000";
          c.fillRect(0, 0, 1280, 720);
        }
      }
    } catch {
      this.fail();
      c.restore();
      c.save();
      art.still(c, this.mode, this.t);
    }
    c.restore();
  }
}
