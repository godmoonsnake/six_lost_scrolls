import {miss, notes,strategy,songMiss,describe} from "./observations";
import {team} from "./ending";
import { profile, demoRoute, demoSave, paceFrames } from "./profiles";
import { RhythmClock, tapOffset } from "./rhythm";
import { campaignReward, showStamp, dismissStamp } from "./rewards";
import { quality } from "./canvasQuality";
import { exploration, feel, Feedback, Jump } from "./gameFeel";
import { GameAudio, type Voice } from "./gameAudio";
import { RoomArt } from "./roomArt";
import { Costume, emptyWardrobe, enabled as scarvesEnabled } from "./scarves";
import { startDiagnostics } from "./diagnostics";
import { ask, alternative, rowing, routes, truthfulHint, type Snapshot, type Task } from "./assistance";
import heritage from "../content/hub.json";
import { chooseHint, defaultOnline, noticed, type Local } from "./hintRouter";
import { Opening } from "./opening";
import { OpeningArt } from "./openingArt";
import { JournalLane } from "./journalLane";
import { chapterEntry, enterLane, returnHouse } from "./rules";
import { Konark } from "./konark";
import { playVault } from "./vaultReveal";
import {openWing} from "./sunbeam";
import {freshWing,wingEnabled} from "./sunbeamRules";
import { Abhaneri } from "./abhaneri";
import { Meghalaya } from "./meghalaya";
import { Kerala } from "./kerala";
import { Desert } from "./desert";
import {
  cover,
  keys,
  resonators,
  songs,
  bridges,
  scouts,
  exposed,
  attack,
  dodged,
  canHook,
} from "./encounters";
import Phaser from "phaser";
import story from "../assets/hampi/story.json";
import layout from "../assets/hampi/layout.json";
import frames from "../assets/hampi/frames.json";
import cues from "../assets/hampi/audio/cues.json";
import {
  initial,
  restore,
  gearTurn,
  stretches,
  beams,
  gaps,
  obstacles,
  checkpoint,
  finish,
  errorType,
  onFloor,
  type Stage,
} from "./rules";
const diagnostics = startDiagnostics();
const ui = document.querySelector<HTMLElement>("#ui")!;
const root = "./assets/hampi/";
const art = new RoomArt();
const costume = scarvesEnabled ? new Costume() : undefined;
const leap = new Jump();
const landing = new Feedback();
let preparing = false;
let settling = 0;
let wasPortal = false;
const firstDraw = new Set<Stage>();
const preparedScenes = new Set<Stage>([
  "lane",
  "patrol",
  "pillars",
  "escape",
  "echo",
  "wheels",
  "warden",
  "bazaar",
]);
function holdEntry() {
  preparing = true;
  ui.replaceChildren();
  document.body.dataset.scene = "transition";
  document.body.dataset.state = "preparing";
  held.clear();
}
function present() {
  draw();
  if (settling > 0) {
    if (wasPortal) {
      ctx.fillStyle = "rgba(255,231,162," + (settling / 3) ** 2 + ")";
      ctx.fillRect(0, 0, 1280, 720);
    }
    if (--settling === 0) {
      preparing = false;
      renderUI();
    }
  }
}
const images: Record<string, HTMLImageElement> = {};
const preview = location.pathname.endsWith("/preview.html");
const key = preview ? "scrolls.lane.karnataka.1" : "scrolls.hampi.preview.1";
const desktop = location.protocol === "scrolls:";
const settingKey = key + ".onlineHints";
let onlineHints = defaultOnline(desktop);
try {
  const value = localStorage.getItem(settingKey);
  if (value !== null) onlineHints = value === "on";
} catch {}
const localHint = (window as Window & { chotu?: { choose: Local } }).chotu
  ?.choose;
let save = { ...initial };
const warn = () =>
  (document.querySelector("#notice")!.textContent =
    "Storage unavailable • progress lasts for this session");
let practice: typeof initial | undefined;
let campaign: typeof initial | undefined;
let beforeDemo: { lives:number; failures:number; offset:number; offered:boolean };
const perf=document.createElement("div");
perf.className="demo-performance";
perf.hidden=true;
document.querySelector("#stage")!.appendChild(perf);
let framesSince=0, measuredAt=0;
function syncProfile(){
  const ds=document.body.dataset;
  ds.capture=profile.capture?"on":"off";
  ds.profile=profile.demo?"demo":"campaign";
  ds.stop=profile.current?.id ?? "";
  ds.quality=quality.name;
  perf.hidden=!(profile.demo && profile.debug && !profile.capture);
  framesSince=0; measuredAt=performance.now();
}
function startStop(index:number){
  if(!campaign){
    campaign=save;
    beforeDemo={lives, failures, offset, offered};
  }
  if(index>=demoRoute.length) {
    go("title");
    pause("demoDone");
    return;
  }
  profile.index=index;
  syncProfile();
  save=demoSave(index,save);
  lives=3;
  failures=0;
  south.retries=0;
  menu="";
  dismissStamp();
  go(save.stage);
}
function advanceDemo(){
  if(!profile.demo)return false;
  startStop(profile.index+1);
  return true;
}
function endDemo(){
  if(!campaign)return;
  save=campaign;
  campaign=undefined;
  ({lives,failures,offset,offered}=beforeDemo);
  profile.index=-1;
  syncProfile();
}
function persist() {
  if (practice || profile.demo) return;
  try {
    localStorage.setItem(key, JSON.stringify({ ...save, version: 1 }));
  } catch {
    warn();
  }
}
try {
  const raw = localStorage.getItem(key);
  if (raw) save = restore(raw);
} catch {
  document.querySelector("#notice")!.textContent =
    "Checkpoint unavailable • start a new adventure";
}
let scene: Stage = "title",
  quitReturn = "",
  menu = "",
  time = 0,
  x = 0,
  y = 0,
  vy = 0,
  ground = true,
  face = 1,
  slide = 0,
  walking = false;
let bird = 0,
  lesson = 0,
  ready = false,
  broken = false,
  flash = 0,
  failures = 0,
  lives = 3;
let wheels = [0, 0],
  selected = 0,
  light = 0,
  litUntil = 0,
  beat = 0,
  listening = false,
  input: number[] = [],
  attempts: number[][] = [],
  tier = 0;
let feedback = "",
  hintId = 0,
  transition = 0,
  held = new Set<string>(),
  jumpBuffer = 0,
  coyote = 0;
const exits: Partial<Record<Stage, [Stage, string, number, number]>> = {
  lesson: ["patrol", "Lantern watch", 1095, 544],
  patrol: ["pillars", "Practice hall", 640, 576],
  warden: ["wheels", "Stone Chariot", 640, 576],
  pillars: ["escape", "Boulder passage", 640, 396],
  escape: ["warden", "Guardian vault", 700, 576],
  wheels: ["victory", "Claim the scroll", 640, 380],
  echo: ["journal", "Return to Journal Lane", 1051, 567],
};
let gate = false,
  entering = 0,
  pulse = 0,
  seals = 0,
  cooldown = 0,
  selectedNote = 0,
  echoCount = 0,
  checkpointFlash = 0;
let alert = 0,
  lure = 0,
  recharge = 0,
  loot = 0,
  duck = 0,
  damage = 0,
  rune = 0,
  strikeClock = 0,
  wave = 0,
  melody = 0,
  played = 0,
  bridge = -1,
  hookX = 0,
  shade = 0,
  charges = 0;
const fighting = () => scene === "warden" || scene === "patrol";
const phrase = () => songs[save.phase].map((n) => (n + save.variation) % 4);
const extraHearts = () => (save.relics & 1) + (save.relics >> 1);
const canGrab = () =>
  bridge >= 0 &&
  x >= bridges[bridge].end - 196 &&
  !(save.relics & (1 << bridge));
const period = () => [3.6, 3, 2.45][save.phase] * (save.slow ? 1.35 : 1);
const isHidden = () => duck > 0 || held.has("down");
function message(line: string) {
  feedback = line;
  checkpointFlash = 1.35;
  renderUI();
}
function wound(reason: string) {
  if (damage > 0) return;
  miss(scene==="patrol"?"seen":reason.startsWith("Wrong")?"verse":"pulse");
  lives--;
  damage = 1.1;
  sound("retry", 0.45);
  if (lives <= 0) {
    feedback =
      reason +
      "  •  " +
      (scene === "warden"
        ? "Retry from this verse."
        : "Try using Chotu to distract both scouts.");
    pause("fail");
    return;
  }
  message(reason);
}
function playSong() {
  charges = 0;
  feedback = "";
  melody = phrase().length * 0.72 + 0.55;
  played = 0;
  rune = 0;
  strikeClock = 0;
  wave = 0;
}
function interact() {
  if (!ground || !ready) return;
  if (scene === "patrol") {
    const k = keys.findIndex((pos) => Math.abs(x - pos) < 62);
    if (k >= 0) {
      if (loot & (1 << k)) return;
      loot |= 1 << k;
      sound("ui");
      feedback = "";
      renderUI();
    } else if (Math.abs(x - 640) < 70 && loot === 3) unlock();
    else
      message(
        loot === 3
          ? "Bring the keys to the centre arch."
          : "Get close to a floating key.",
      );
  } else if (
    scene === "warden" &&
    melody <= 0 &&
    !transition &&
    cooldown <= 0
  ) {
    if (!charges) {miss("charge");return message("Dodge a pulse to charge two notes.");}
    const n = resonators.findIndex((pos) => Math.abs(x - pos) < 93);
    if (n < 0) {
      message("Stand beside a carved stone.");
      return;
    }
    cooldown = 0.3;
    sound(story.notes[n]);
    if (n !== phrase()[rune]) {
      rune = 0;
      wound("Wrong note • R to hear the verse again.");
      return;
    }
    charges--;
    rune++;
    feedback = "";
    if (rune === phrase().length) {
      sound("reward", 0.48);
      if (save.phase === 2) {
        unlock();
        return;
      }
      save.phase++;
      persist();
      lives = 3 + extraHearts();
      playSong();
    }
    renderUI();
  }
}
function encounterTick(dt: number) {
  if (!ready) return;
  cooldown = Math.max(0, cooldown - dt);
  damage = Math.max(0, damage - dt);
  duck = Math.max(0, duck - dt);
  if (checkpointFlash > 0 && (checkpointFlash -= dt) <= 0) {
    feedback = "";
    renderUI();
  }
  if (scene === "patrol") {
    lure = Math.max(0, lure - dt);
    recharge = Math.max(0, recharge - dt);
    document.body.dataset.lure = recharge > 0 ? "resting" : "ready";
    const seen = exposed(x, time, isHidden(), lure);
    alert = Phaser.Math.Clamp(
      alert + dt * (seen ? (save.slow ? 0.85 : 1.55) : -1.2),
      0,
      1,
    );
    if (alert >= 1) {
      alert = 0;
      x = 80;
      y = 576;
      ground = true;
      vy = 0;
      recharge = 0;
      held.clear();
      wound("Spotted! Hide behind columns with S.");
    }
  } else if (melody > 0) {
    melody = Math.max(0, melody - dt);
    if (
      played < phrase().length &&
      melody <= (phrase().length - played) * 0.72 + 0.36
    ) {
      sound("hum-" + story.notes[phrase()[played++]]);
    }
    if (!melody) renderUI();
  } else {
    strikeClock += dt;
    if (strikeClock >= period()) {
      const type = attack(save.phase, wave++);
      strikeClock = 0;
      sound("stone", 0.26);
      if (dodged(type, 576 - y, slide)) {
        charges = 2;
        feedback = "";
        sound("ui");
        renderUI();
      } else
        wound(
          type === "jump"
            ? "Leap over the ground pulse."
            : "Slide beneath the high pulse.",
        );
    }
  }
  document.body.dataset.threat =
    melody > 0
      ? "listen"
      : period() - strikeClock < 0.36
        ? attack(save.phase, wave)
        : "clear";
}
const echoSites = [
  { x: 475, y: 490 },
  { x: 785, y: 383 },
  { x: 1051, y: 493 },
];
const goal = () => (save.linked ? [1, 3] : layout.chariot.target);
const guardOrder = [2, 0, 3, 1];
const cycle = () => (save.slow ? 2.6 : 1.9);
const windowSize = () => (save.slow ? 0.39 : 0.255);
function reward(region:number, id:string|number) {
  if (profile.demo || practice || preview || import.meta.env.VITE_REWARDS === "0") return;
  const result = campaignReward(save.stamps,region,id);
  if(!result) return;
  save.stamps = result.stamps;
  persist();
  showStamp(result.stamp,save.quiet);
}
function unlock() {
  save.cleared = gate = true;
  reward(0,scene);
  ready = false;
  walking = false;
  transition = 0;
  listening = false;
  light = 0;
  feedback = "";
  held.clear();
  hintId++;
  persist();
  sound("door", 0.45);
  renderUI();
}
function leave() {
  if (!gate || entering) return;
  entering = 0.78;
  sound("echo", 0.4);
  renderUI();
}
function strike(i: number) {
  if (cooldown > 0) return;
  cooldown = 0.35;
  pulse=phase();
  sound(story.notes[i]);
  rhythm.reset();
  if (
    i !== guardOrder[seals] ||
    Math.abs(pulse - cycle() * 0.72) > windowSize()
  ) {
    miss(i!==guardOrder[seals]?"ring":pulse<cycle()*.72?"early":"late","Seal "+(seals+1)+".");
    feedback =
      i !== guardOrder[seals]
        ? "Follow the moving ring."
        : pulse < cycle() * 0.72
          ? "Too early • wait for gold"
          : "Too late • try the next pulse";
    pulse = 0;
    renderUI();
    return;
  }
  seals++;
  pulse = 0;
  feedback = "";
  sound("ui");
  if (seals === 4) unlock();
  else renderUI();
}
const target = () => story.sequence.slice(0, save.round);
const level = () =>
  ["bazaar", "escape", "echo", "patrol", "warden"].includes(scene);
const cuts = ["legend", "study", "arrival", "victory"];
const gameAudio = new GameAudio();
const rhythm = new RhythmClock(()=>gameAudio.now());
let offset=0, offered=false;
try {
  const stored=localStorage.getItem(key+".beatOffset");
  offered=stored!==null;
  offset=Math.max(-0.16,Math.min(0.16, Number(stored)||0));
} catch {}
let calibration: ReturnType<GameAudio["calibrate"]>;
let samples:number[]=[];
let lastTap=-1;
function keepOffset(value:number){
  offered=true;
  offset=value;
  if(profile.demo)return;
  try{localStorage.setItem(key+".beatOffset",String(value));}catch{}
}
function stopTaps(){
  calibration?.stop();
  calibration=undefined;
}
function calibrate(){
  if(!calibration){
    if(save.mute) {feedback="Turn on sound to tap along.";return renderUI();}
    calibration=gameAudio.calibrate();
    if(!calibration){feedback="Audio unavailable. You can still play.";return renderUI();}
    samples=[];lastTap=-1;
    track?.pause();
    feedback="Venkanna • Tap with each chime. Use Space or Tap.";
  }else{
    const t=gameAudio.now()-calibration.at, i=Math.round(t/0.65);
    if(i<0||i>5||i<=lastTap)return;
    lastTap=i;
    samples.push(t-i*0.65);
    feedback="Venkanna • "+samples.length+" taps recorded";
  }
  renderUI();
}
function finishTaps(){
  stopTaps();
  if(samples.length>=4)keepOffset(tapOffset(samples));
  feedback=samples.length>=4 ? "Beat offset saved · "+Math.round(offset*1000)+" ms" : "Tap at least four times or choose Listen.";
  if(!menu&&!save.mute)track?.play().catch(()=>{});
  renderUI();
}
function phase(){
  return (rhythm.elapsed + cycle() - offset) % cycle();
}
const activeAudio = new Set<Voice>();
let track: Voice | undefined;
let trackName = "";
function sound(name: string, volume = 0.7) {
  if (save.mute) return;
  const cue =
    name === "reckoning" || name === "dawn" || name === "finale"
      ? { file: "../../konark/" + name + ".ogg", loop: true }
      : name === "fair" || name === "depths"
        ? { file: "../../abhaneri/" + name + ".ogg", loop: true }
        : name === "mist"
          ? { file: "../../meghalaya/mist.ogg", loop: true }
          : ["swish", "impact", "parry"].includes(name)
            ? { file: "../../kerala/" + name + ".wav", loop: false }
            : name.startsWith("pulse") || name === "palms" || name === "tide"
              ? {
                  file:
                    "../../kerala/" +
                    name +
                    (name.startsWith("pulse") ? ".wav" : ".ogg"),
                  loop: !name.startsWith("pulse"),
                }
              : name === "rann" || name === "sandstorm"
                ? { file: "../../dholavira/" + name + ".ogg", loop: true }
                : cues[name as keyof typeof cues];
  const a = gameAudio.voice(root + "audio/" + cue.file, cue.loop, volume);
  activeAudio.add(a);
  a.onended = () => activeAudio.delete(a);
  a.play().catch(() => activeAudio.delete(a));
  return a;
}
function silence() {
  for (const a of activeAudio) a.pause();
  activeAudio.clear();
  track = undefined;
}
function music() {
  const song =
    scene === "title" ? "ember" : scene === "lane"
      ? lane.track === "wind" ? "ember" : lane.track
      : scene === "konark"
        ? [16,17,18,22].includes(save.sun) ? "grand" : save.sun >= 15
          ? "reckoning"
          : save.sun >= 7 && save.sun <= 12
            ? "finale"
            : "dawn"
        : scene === "abhaneri"
          ? save.well <= 3
            ? "fair"
            : "depths"
          : scene === "meghalaya"
            ? "mist"
            : scene === "kerala"
              ? south.duel || (south.part === 4 && !south.intro && !south.won && !south.failed)
                ? "tide"
                : "palms"
              : scene === "dholavira"
                ? chapter.storm || chapter.part === 12
                  ? "sandstorm"
                  : "rann"
                : scene === "escape" || scene === "warden"
                  ? "chase"
                  : "explore";
  if (track && trackName === song) return;
  if (track) {
    track.pause();
    activeAudio.delete(track);
  }
  if(save.mute) {track=undefined;return;}
  trackName = song;
  const level = scene === "pillars" || (scene==="kerala" && south.part===4) ? 0.085 : 0.20;
  const voice = gameAudio.music(song,level);
  track=voice;
  activeAudio.add(voice);
  voice.play().catch(()=>{if(track===voice)track=undefined;activeAudio.delete(voice);});
}
let pendingFlourish = -1;
function returnToLane(i: number) {
  save = enterLane(save, i);
  pendingFlourish = i < 6 ? i : -1;
  go("lane");
}
function chapterCommit() {
  const i = returnHouse(save);
  if (!practice && i > 0) {
    save = enterLane(save, i);
    persist();
    queueMicrotask(() => {
      if (save.stage === "lane") returnToLane(i);
    });
  } else persist();
}
function go(next: Stage) {
  if(next!==scene||next==="title")notes.clear();
  if (next === "title") { endDemo(); dismissStamp(); }
  if (next === "map") next = "lane";
  if (next === "journal") {
    save.scroll = true;
    return returnToLane(0);
  }
  if (preparing) return;
  if (art.needed(next)) {
    holdEntry();
    silence();
    diagnostics?.enter(next);
    void art.prepare(next).then(() => {
      preparing = false;
      go(next);
    });
    return;
  }
  if (scene === "lane" && next === "title") lane.remember();
  if (scene === "lane") art.releaseLane();

  if (next === "title" && practice) {
    const { slow, mute, quiet } = save;
    save = { ...practice, slow, mute, quiet };
    practice = undefined;
    persist();
  }
  silence();
  hintId++;
  held.clear();
  menu = "";
  if (next !== "title" && save.stage !== next) save.cleared = false;
  diagnostics?.enter(next);
  if (preparedScenes.has(next) && scene !== next) {
    wasPortal = gate && entering !== 0;
    holdEntry();
    settling = 3;
  }
  stopTaps();
  rhythm.reset();
  scene = next;
  costume?.prepare(images,next,save.wardrobe.equipped);
  leap.active = false;
  landing.reset();
  alert =
    lure =
    recharge =
    loot =
    duck =
    damage =
    rune =
    strikeClock =
    wave =
    melody =
    played =
    shade =
    charges =
      0;
  bridge = -1;
  if (fighting()) lives = scene === "warden" ? 3 + extraHearts() : 3;
  gate = Boolean(save.cleared && exits[next]);
  entering =
    pulse =
    seals =
    cooldown =
    selectedNote =
    echoCount =
    checkpointFlash =
      0;
  time = 0;
  flash = 0;
  transition = 0;
  feedback = "";
  ready = false;
  walking = false;
  ground = true;
  face = 1;
  broken = false;
  slide = vy = bird = lesson = tier = jumpBuffer = coyote = 0;
  x = next === "echo" ? 215 : 110;
  y = next === "bazaar" ? 544 : 576;
  wheels = [0, 0];
  if (next === "escape") x = gate ? finish : save.halfway ? checkpoint : 110;
  document.body.dataset.distance = String(x);
  document.body.dataset.height = String(y);
  if (next === "lesson") bird = 2;
  if (next === "echo" && gate) {
    broken = true;
    x = 913;
  }
  if (next === "wheels")
    wheels = gate ? [...goal()] : save.linked ? [2, 6] : [0, 0];
  selected = 0;
  input = [];
  attempts = [];
  light = 0;
  listening = false;
  if (next === "lane") {
    lane.begin(pendingFlourish);
    pendingFlourish = -1;
  }
  if (next === "title" && !entry.active) music();
  if (next !== "title") {
    save.stage = next;
    if (next === "echo") save.scroll = true;
    persist();
    music();
  }
  if (preparedScenes.has(next) && (next === "lane" || !firstDraw.has(next))) {
    warmEntry(next);
    firstDraw.add(next);
  }
  if (next === "konark") return sun.reset();
  if (next === "abhaneri") return well.reset();
  if (next === "meghalaya") return hill.reset();
  if (next === "kerala") return south.reset();
  if (next === "dholavira") return chapter.reset();
  if (next === "study") sound("dadu-temp");
  if (next === "victory") sound("reward");
  renderUI();
}
const btn = (name: string, action: string, primary = false) =>
  '<button data-do="' +
  action +
  '" class="' +
  (primary ? "primary" : "") +
  '">' +
  (profile.demo && action==="use" && name.includes("gateway") && profile.next
    ? profile.next.name+" · Enter gateway [E]" : name) +
  "</button>";
const row = (...items: string[]) =>
  '<div class="row">' + items.join("") + "</div>";
const dialog = (who: string, line: string, controls: string) =>
  '<section class="dialog"><small>' +
  who +
  "</small><p>" +
  line +
  "</p>" +
  controls +
  "</section>";
const panel = (name: string, body: string) =>
  '<section class="panel"><h2>' + name + "</h2>" + body + "</section>";
const msg = (s: string) => '<div class="message" role="status">' + s + "</div>";
const bottom = (...s: string[]) =>
  '<div class="bottom">' + s.join("") + "</div>";
const chapter = new Desert({
  get save() {
    return save;
  },
  held,
  images,
  sprite,
  portal,
  music,
  refresh: renderUI,
  commit: chapterCommit,
  reward: part => reward(1,part),
  sound,
  btn,
});
const south = new Kerala({
  get save() {
    return save;
  },
  held,
  images,
  sprite,
  portal,
  music,
  refresh: renderUI,
  commit: chapterCommit,
  reward: part => reward(2,part),
  advanceDemo,
  audioNow: ()=>rhythm.elapsed,
  resetBeat: ()=>rhythm.reset(),
  offset: ()=>offset,
  sound,
  btn,
});
const hill = new Meghalaya({
  get save() {
    return save;
  },
  held,
  images,
  sprite,
  portal,
  music,
  refresh: renderUI,
  commit: chapterCommit,
  reward: part => reward(3,part),
  advanceDemo,
  sound,
  btn,
});
const well = new Abhaneri({
  get save() {
    return save;
  },
  held,
  images,
  sprite,
  portal,
  music,
  refresh: renderUI,
  commit: chapterCommit,
  reward: part => reward(4,part),
  advanceDemo,
  sound,
  btn,
});
let engine: Phaser.Game;
let revealing = false;
let inWing=false;
const sun = new Konark({
  finishRegion: returnToLane,
  get save() {
    return save;
  },
  held,
  images,
  sprite,
  portal,
  music,
  refresh: renderUI,
  commit: chapterCommit,
  reward: part => reward(5,part),
  advanceDemo,
  sound,
  btn,
}, () => {
  if (profile.demo || revealing || import.meta.env.VITE_VAULT_REVEAL === "off") return;
  revealing = true;
  engine.pause();
  ui.inert = true;
  playVault(images, save.quiet, quality.name, () => {
    revealing = ui.inert = false;
    held.clear();
    engine.resume();
  });
});
const lane = new JournalLane({
  enterWing(){
    if(!wingEnabled || inWing || scene!=="lane" || profile.demo || preview)return;
    inWing=true;
    held.clear();
    ui.inert=true;
    ui.style.visibility="hidden";
    engine.pause();
    document.body.dataset.scene="sky";
    openWing({
      state:save.wing,images,quiet:save.quiet,low:quality.name==="LOW",
      save:persist,sound,win:()=>reward(5,"wing"),
      audio(paused){if(paused)track?.pause();else if(!save.mute)track?.play().catch(()=>{});},
      exit(failed){
        inWing=ui.inert=false;
        ui.style.visibility="";
        held.clear();engine.resume();
        if(!save.mute)track?.play().catch(()=>{});
        if(failed)lane.say("Chotu   •   The Sky Library needs WebGL 2. Your place is saved.",6);
        renderUI();
      }
    });
  },
  wear() {
    costume?.prepare(images,"lane",save.wardrobe.equipped);
  },
  get save() {
    return save;
  },
  preview,
  images,
  sprite,
  held,
  btn,
  portal,
  music,
  sound,
  commit: persist,
  refresh: renderUI,
  active: () => scene === "lane",
  paused: () => preparing || !!menu || entry.active,
  settings: () => pause("settings"),
  enter(i) {
    const next = chapterEntry(save, i, preview);
    if (next) {
      save = next;
      go(next.stage);
    }
  },
});
const entry = new Opening({
  get save() {
    return save;
  },
  key,
  art: new OpeningArt(images),
  refresh: renderUI,
  exit(start) {
    if (start) return action("startLane");
    if (scene === "lane" || scene === "title") {
      if (save.mute) silence();
      else if (track) track.play().catch(() => {});
      else music();
    }
    renderUI();
  },
});
// Read only while paused. No state from the simulation crosses the network.
function syncNotes(){
  const part=scene==="kerala"?save.kerala:scene==="meghalaya"?save.mountain:scene==="abhaneri"?save.well:
    scene==="konark"?save.sun:scene==="dholavira"?save.desert:scene==="pillars"?save.round+":"+save.guardian:
    scene==="warden"?save.phase:scene==="wheels"?save.linked:"";
  notes.enter(scene+"/"+part);
}
function coachingContext(): Snapshot | undefined {
  const snap=(task:Task|undefined, second:boolean,region:number,phase:number,done=false):Snapshot|undefined=>
    task?{task,observation:done?undefined:notes.read(),signal:second?1:0,region,phase,done}:undefined;
  switch(scene){
    case "lane":{
      const i=lane.current>=0&&lane.current<6?lane.current:lane.near>=0&&lane.near<6?lane.near:Math.min(lane.home,5);
      return snap(["room","place","notes","journal"].includes(lane.mode)?"gallery":"lane",lane.state(i)==="restored",i,i);
    }
    case "bazaar":return snap("bazaar",bird===2,0,bird);
    case "lesson":return snap("lesson",lesson>0,0,lesson,gate);
    case "patrol":return snap("patrol",!alert,0,loot,gate);
    case "pillars":{
      const last=attempts.at(-1);
      return snap(save.guardian?"guardian":last?errorType(target(),last):"pillars",
        save.guardian?seals>0:last?attempts.length>1&&last.join()===attempts[0].join():save.round>3,0,save.round,gate);
    }
    case "escape":return snap(bridge>=0?"slide":"escape",canGrab()||save.halfway,0,+save.halfway,gate);
    case "warden":return snap("warden",melody>0,0,save.phase,gate);
    case "wheels":return snap("wheels",save.linked,0,+save.linked,gate);
    case "echo":return snap("echo",echoCount===1,0,echoCount,gate);
    case "dholavira":{
      const p=chapter.part;
      return snap(routes.dholavira[p],chapter.water?chapter.board.some(t=>t.mask!==t.goal)&&chapter.guide>0:
        chapter.storm?chapter.charges>0:p===10?chapter.breath<5:p===5?chapter.select%5===0||chapter.select===3||chapter.select===6||chapter.select===9||chapter.select===12:chapter.loot>=3,1,p,chapter.cleared);
    }
    case "kerala":{
      if(south.story)return;
      const p=south.part;
      const timing=p===4&&south.failed&&!south.collisions&&["rowLate","rowEarly"].includes(notes.read()?.code||"")?rowing(south.strokes):undefined;
      return snap(timing||routes.kerala[p],south.fight?Math.abs(south.battle.hero.x-south.battle.foe.x)>185:
        p===3?south.air<6:p===4?south.collisions>0:south.x>400,2,p,south.won);
    }
    case "meghalaya":{
      const p=hill.p;
      return snap(routes.meghalaya[p],hill.puzzle?hill.sap<=hill.length-hill.path.length+3:
        p===4?hill.wet||hill.grip<hill.capacity/2:p===8?hill.y<290:hill.x>900,3,p,hill.won);
    }
    case "abhaneri":{
      const p=well.p;
      return snap(routes.abhaneri[p],well.puppet||p===13?well.moves>1:well.maze?p===6?well.breath<=1:well.got>0:
        well.sneak?p===9?well.noise>0:well.hidden:well.phase>0,4,p,well.won);
    }
    case "konark":{
      const p=sun.p, duel=sun.fightEnd;
      return snap(routes.konark[p],sun.duel?duel.ward==="none"||duel.segment>0:
        sun.optics?p>1&&sun.moves>0:sun.dance?sun.beat>0:sun.boss?sun.hits>0:p===14?sun.selected===5:sun.x>640,
        5,p,sun.duel?duel.mode==="portal":sun.won);
    }
  }
}
let coachingEpoch=0;
const coachingEnabled=import.meta.env.VITE_CHOTU_COMPANION!=="0";
function companionButton(){
  return coachingEnabled&&!profile.capture&&coachingContext()
    ?btn("Ask Chotu","coach"):"";
}
function coachControls(){
  const askButton=companionButton();
  return row(askButton,desktop?btn("Quit","quit"):"")+
    (askButton?'<div id="coaching" aria-live="polite"></div>':"");
}
async function reviewCoach(fixed=false,focus=0){
  const box=document.getElementById("coaching"), snapshot=coachingContext();
  if(!box||!snapshot||box.dataset.busy)return;
  const epoch=++coachingEpoch;
  box.dataset.busy="1";
  box.textContent="Chotu is looking through the journal…";
  const result=await ask(snapshot,focus!==0||(snapshot.observation?.count??0)>1,fixed,focus);
  if(!box.isConnected||epoch!==coachingEpoch)return;
  if(JSON.stringify(snapshot)!==JSON.stringify(coachingContext())){delete box.dataset.busy;box.textContent="The situation changed. Ask me again.";return;}
  delete box.dataset.busy;
  const {region,task,done}=snapshot;
  if(!fixed&&snapshot.observation)notes.remember(result.variant);
  const room=heritage.houses[region];
  const proof=profile.debug&&!profile.capture;
  const note=document.createElement("p");
  note.textContent=(done?"Looking back · ":"Chotu · ")+result.line;
  box.replaceChildren(note);
  function more(title:string,body:string){
    const el=document.createElement("details"),header=document.createElement("summary");
    header.textContent=title;
    el.append(header,document.createTextNode(body));
    box!.append(el);
  }
  if(!snapshot.observation&&!fixed&&!done){
    const neutral=document.createElement("small");
    neutral.textContent="No missed attempt recorded here yet · general guidance";
    box.append(neutral);
  }
  if(snapshot.observation&&!fixed){
    more("Another approach",strategy(snapshot.observation,result.variant===0?1:0));
  }else if(!fixed)more("Another approach",alternative(task,result.variant));
  const focusRow=document.createElement("div");
  ["Observe","Act","Recall"].forEach((name,i)=>{
    const button=document.createElement("button");
    button.textContent=name;
    button.setAttribute("aria-pressed",String(focus===i+1));
    button.onclick=()=>void reviewCoach(false,i+1);
    focusRow.append(button);
  });
  box.append(focusRow);
  if(!profile.demo&&lane.state(region)==="restored"){
    const source=new URL(room.lobby.source);
    more("Heritage Card · "+room.place,room.lobby.card+" · "+source.hostname+" · Please never touch or climb historic stone.");
  }
  if(proof){
    const line=document.createElement("small");
    line.textContent=[task,result.source,result.ms+" ms",result.reason].filter(Boolean).join(" · ");
    box.append(line);
    more("Fixed comparison · "+result.topic,result.baseline);
    if(snapshot.observation&&!fixed)box.querySelectorAll("details").forEach(el=>{if(el.lastChild?.textContent===result.baseline)el.open=true;});
    const compare=document.createElement("button");
    compare.textContent=fixed?"Try OpenVINO":"Run fixed";
    compare.onclick=()=>void reviewCoach(!fixed,focus);
    box.append(compare);
  }
  box.dataset.observation=fixed?"":snapshot.observation?.code??"";
  box.dataset.variant=String(result.variant);
  box.dataset.source=result.source;
  box.dataset.task=task;
  box.dataset.ms=String(result.ms);
}
window.addEventListener("blur",()=>{
  coachingEpoch++;
  hintId++;
  const box=document.getElementById("coaching");
  if(box?.dataset.busy){delete box.dataset.busy;box.textContent="";}
});
function renderUI() {
  syncNotes();
  if (preparing) return;
  if (entry.active) {
    document.body.dataset.scene = entry.mode;
    document.body.dataset.state = entry.paused
      ? "paused"
      : entry.fallback
        ? "fallback"
        : "playing";
    ui.innerHTML = entry.ui();
    return;
  }
  document.body.dataset.scene = scene;
  document.body.dataset.state =
    menu || (listening ? "listen" : ready ? "active" : "ready");
  const again = btn("Restart checkpoint", "reset");
  const assist = btn("Slower pace " + (save.slow ? "✓" : ""), "slow");
  const controls = btn("Settings", "settings");
  const next = btn("Continue  ›", "next", true);
  const back = btn("Back", "back");
  if (menu) {
    let html = "";
    if(menu==="demo" || menu==="demoDone"){
      const done=menu==="demoDone";
      html=panel(done?"Demo complete":"Demo route",
        (done?"<p>All seven challenges cleared.</p>":"<p>Start at Hampi. Your campaign save stays untouched.</p>")+
        '<div class="demo-list">'+demoRoute.map((v,i)=>"<span>"+(i+1)+"  ·  "+v.name+"</span>").join("")+"</div>"+
        row(btn("Canvas · "+quality.name,"quality"),btn("Capture "+(profile.capture?"on · 60 fps":"off"),"capture"),
          btn("Diagnostics "+(profile.debug?"on":"off"),"demoDebug"))+
        "<p>"+(profile.capture?"Capture hides diagnostics. Use your screen recorder.":"Canvas quality locks for the entire run.")+"</p>"+
        row(btn(done?"Replay demo":"Start demo","startDemo",true),back));
    }
    if (menu==="quit")
      html=panel("Quit game?", "<p>Your last checkpoint will be kept.</p>"+row(btn("Keep playing","cancelQuit",true),btn("Quit game","quitNow")));
    if (menu === "pause")
      html = panel(
        profile.demo ? "Demo · "+(profile.index+1)+" / "+demoRoute.length : "Paused",
        (profile.demo?"<p>"+profile.current.name+"</p>":"")+row(
          btn("Resume", "resume", true),
          again,
          ...(profile.demo ? [btn("Restart demo","startDemo")] : []),
          controls,
          btn("Title", "title"),
        )+coachControls(),
      );
    if (menu === "settings")
      html = panel(
        "Settings",
        row(
          btn(save.mute ? "Sound off" : "Sound on", "mute"),
          profile.demo ? "<small>Canvas · "+quality.name+" (locked)</small>" : btn("Canvas · " + quality.name, "quality"),
          btn("Capture "+(profile.capture?"on · 60 fps":"off"),"capture"),
          ...(profile.demo?[btn("Diagnostics "+(profile.debug?"on":"off"),"demoDebug")]:[]),
          btn("Online hints " + (onlineHints ? "on" : "off"), "onlineHints"),
          btn("Intro captions " + (entry.captions ? "on" : "off"), "cc"),
          assist,
          btn("Reduced motion " + (save.quiet ? "✓" : ""), "quiet"),
        ) +
          (scene === "lane"
            ? "<p>WASD or arrows move. Hold Shift to sprint or Z to walk. E interacts. M opens map travel, G emotes, Tab the journal and H calls Chotu. Use arrows and E in menus. All bird calls are captioned.</p>"
            : scene === "konark"
              ? "<p>WASD or arrows move and select. E interacts or directs Sunbeam. Q grows roots or binds a guard. F uses strings. J strikes, K kicks. Space rolls or turns a pose. H shows the current rules. R resets puzzles.</p>"
              : scene === "abhaneri"
                ? "<p>WASD or arrows move. E confirms. Space changes view, hides, or dodges. F uses Strength or calls Chotu. Q calls roots or pulls a string. J strikes, R rewinds puzzles, H shows instructions.</p>"
                : scene === "meghalaya"
                  ? "<p>WASD or arrows guide roots and move. Space jumps or swings. S slides. F uses Strength or frees a bird. Q grows roots. E continues. H gives a hint.</p>"
                  : scene === "kerala"
                    ? "<p>Fight • A/D move, double-tap to dash. W jumps, S crouches. J palm, K kick, L guard, Space roll. Try J J K or S + K. Q spends full focus. F slams in midair. Swim with WASD. Steer with A and D, row with Space, sprint with F. Q spins and F slams at the boathouse. E continues.</p>"
                    : scene === "dholavira"
                      ? sun.duel
                        ? "<p>WASD or arrows move, jump and duck. Space rolls. J and K strike. L parries. E casts the suggested scroll. Q pauses for manual selection. Use arrows and E, or click a scroll. H shows help.</p>"
                        : "<p>WASD or arrows move and select. W jumps, Q breaks the gate or freezes the storm after collecting a key. E turns tiles or enters a gateway. F opens a sluice or spends a key charge on a marked wall. Ring the four tower bells with Q. R resets the reservoir. 1–4 place seals. H offers puzzle and route hints. Esc pauses.</p>"
                      : "<p>A / D move or select. W jumps, S slides. Arrows and Space also work. In the hall, select with A / D and strike with W or use 1–4. W / S turn wheels. E interacts. F calls Chotu, hooks a high road or leaves an echo double. H asks Chotu, R replays and Q uses Echo Strike. Esc pauses.</p>") +
          row(back),
      );
    if (menu === "credits")
      html = panel(
        "Credits",
        '<div tabindex="0" style="max-height:30cqw;overflow:auto;font-size:1.36cqw">'+[
          "Leathmind",
          ...team.map(row=>row.join(" · ")),
          ...story.credits,
        ]
          .map((c) => "<p>" + c + "</p>")
          .join("") + "</div>" + row(back),
      );
    if (menu === "confirm")
      html = panel(
        "Begin again?",
        "Replace the current adventure checkpoint." +
          row(btn("Start over", "fresh", true), back),
      );
    if (menu === "fail")
      html = panel(
        scene === "patrol"
          ? "The alarm sounded"
          : scene === "warden"
            ? "The Guardian held"
            : "Try the corridor again",
        feedback +
          row(btn("Retry", "retry", true), assist, btn("Title", "title"))+coachControls(),
      );
    ui.innerHTML = html;
    return;
  }
  const bar =
    '<div class="bar">' +
    btn(save.mute ? "Sound off" : "Sound on", "mute") +
    btn("Pause  Ⅱ", "pause") +
    "</div>";
  let html = bar;
  if (scene === "lane") {
    ui.innerHTML = bar + lane.ui();
    return;
  }
  if (scene === "konark") {
    ui.innerHTML = (save.sun === 18 ? "" : bar) + sun.ui();
    return;
  }
  if (scene === "abhaneri") {
    ui.innerHTML = (save.well === 14 ? "" : bar) + well.ui();
    return;
  }
  if (scene === "meghalaya") {
    ui.innerHTML = (save.mountain === 9 ? "" : bar) + hill.ui();
    return;
  }
  if (scene === "kerala") {
    const body = south.ui();
    ui.innerHTML =
      (south.part === 10
        ? ""
        : south.story || (south.duel && south.won)
          ? bar.replace(
              'class="bar"',
              'class="bar" style="right:40%;top:1%;opacity:.85"',
            )
          : bar) +
      (practice && south.won
        ? bottom(btn("Duel won · Return to title [E]", "use", true))
        : body);
    return;
  }
  if (scene === "dholavira") {
    ui.innerHTML = (chapter.part === 11 ? "" : bar) + chapter.ui();
    return;
  }
  if (gate) {
    const exit = exits[scene]!;
    document.body.dataset.state = entering ? "entering" : "portal";
    ui.innerHTML = entering
      ? ""
      : bar + bottom(btn((profile.demo ? profile.next?.name ?? "Finish demo" : exit[1]) + "  ·  Enter gateway [E]", "enter", true));
    return;
  }
  if (scene === "title") {
    const resume = save.stage !== "title";
    html =
      '<section aria-label="The Six Lost Scrolls" class="book-menu">' +
      row(
        resume ? btn("Continue", "continue", true) : "",
        btn("New game", "new", !resume),
        btn("Journal", "shelf"),
      ) +
      row(controls, ...(preview?[]:[btn("Demo","demo")]), btn("Credits", "credits"),...(desktop?[btn("Quit","quit")]:[])) +
      '<div class="read-note">Primer · Read anytime in the journal</div>' +
      (preview
        ? "<small>Karnataka preview</small>"
        : '<div class="duels">' +
          btn("Collector duel", "collector") +
          btn("Captain duel", "practice") +
          "</div>") +
      "</section>";
  }
  if (cuts.includes(scene)) {
    const p = story.panels[cuts.indexOf(scene)];
    html += dialog(
      p.speaker,
      scene === "study" ? cues["dadu-temp"].caption + "<br>" + p.line : p.line,
      row(next, btn("Skip", "skip")),
    );
  }
  if (scene === "map" || scene === "journal") {
    const end = scene === "journal";
    html =
      (end ? "" : bar) +
      '<section class="paper"><small>' +
      (end
        ? "Hampi • " +
          ((save.relics & 1) + (save.relics >> 1)) +
          " / 2 sky relics"
        : "Grandfather’s route") +
      "</small><h2>" +
      (end ? story.card.title : "The six regions") +
      "</h2>" +
      (end
        ? "<p>" +
          story.note +
          "</p><p>" +
          story.card.fact +
          "</p><p>" +
          story.card.fiction +
          "</p><p>" +
          story.card.action +
          "</p>" +
          row(
            '<a target="_blank" rel="noopener" href="' +
              story.card.source +
              '">District gallery ↗</a>',
            btn("Dholavira ›", "travel", true),
            btn("Title", "title"),
          )
        : "<p>Start at Hampi. Find Thatha Venkanna and follow the song of the stones.</p><p>Next • Dholavira and Kerala</p><p>Future chapters • " +
          story.pins.slice(3).join(" · ") +
          "</p>" +
          row(btn("Travel to Hampi", "next", true))) +
      "</section>";
  }
  if (scene === "lesson")
    html += dialog("Thatha Venkanna", story.lesson[lesson], row(next));
  if (scene === "bazaar" || scene === "echo") {
    const objective =
      scene === "bazaar"
        ? bird === 0
          ? "Jump onto the stone ledge. Call Chotu for the key."
          : bird < 2
            ? "Chotu is fetching the key…"
            : "Meet Venkanna on the right."
        : broken
          ? "Walk through the open passage."
          : "Echo Strike · " +
            (echoCount + 1) +
            " / 3   ◆   " +
            [
              "Stand by the first gold seal and press Q.",
              shade
                ? "Jump beside the high seal and press Q in the air."
                : "Stand on the glowing plate and press F to leave a double.",
              "Break the marked slab with Q.",
            ][echoCount];
    html +=
      msg(feedback || objective) +
      bottom(
        btn("← A", "left"),
        btn("D →", "right"),
        btn("Jump · W", "jump"),
        scene === "echo"
          ? btn("Echo · Q", "echo", true) + btn("Leave double · F", "double")
          : btn(bird === 2 ? "Talk · E" : "Call · E", "use", true),
      );
  }
  if (scene === "pillars" && save.guardian) {
    document.body.dataset.state = "guardian";
    html += msg(
      "Guardian seal " +
        (seals + 1) +
        " / 4   ◆   " +
        (feedback || "Strike the marked pillar as its ring turns gold."),
    );
    html += bottom(
      ...story.notes.map((n, i) =>
        btn(i + 1 + " · " + n, "note" + i, selectedNote === i),
      ),
      assist,
    );
  } else if (scene === "pillars" && calibration) {
    html += msg(feedback) + bottom(btn("Tap · Space","calibrate",true),btn("Cancel","cancelTap"));
  } else if (scene === "pillars") {
    html += msg(
      "Round " +
        (save.round - 2) +
        " / 3 &nbsp; ◆ &nbsp; " +
        (feedback ||
          (listening
            ? "Listen to Chotu"
            : ready
              ? "Repeat the song · " + input.length + " / " + save.round
              : offered ? "Learn the melody" : "Optional · Tap along with Venkanna before you listen")),
    );
    html += bottom(
      ...(ready
        ? story.notes.map((n, i) =>
            btn(i + 1 + " · " + n, "note" + i, selectedNote === i),
          )
        : []),
      ...(!ready && !listening && !transition ? [btn(offered ? "Adjust rhythm" : "Tap with Venkanna","calibrate")] : []),
      btn(ready ? "Replay · R" : "Listen · R", "listen", !ready),
      btn("Chotu · H", "hint"),
    );
  }
  if (fighting()) {
    const sneak = scene === "patrol";
    if (!ready)
      html += dialog(
        sneak ? "Lantern watch" : "The Stone Guardian",
        sneak
          ? "Take both keys with E and return to the middle arch. Hold S behind a column to hide. F sends Chotu to distract both scouts briefly."
          : "Memorise the carvings. When the bar turns teal, jump or slide to charge two notes. Strike the stones in order with E. Each sky relic gives an extra heart per verse.",
        row(btn("Begin · E", "start", true), assist),
      );
    else
      html +=
        msg(
          feedback ||
            (sneak
              ? loot === 3
                ? "Unlock the middle arch · E"
                : "Collect both keys · E   ◆   Hide beside columns · S"
              : "Verse " +
                (save.phase + 1) +
                " / 3   ◆   " +
                (melody > 0
                  ? "Watch the carvings…"
                  : !charges
                    ? "Dodge a pulse to charge two notes"
                    : "Play the call · " +
                      rune +
                      " / " +
                      phrase().length +
                      "   ◆   " +
                      charges +
                      " charged")),
        ) +
        bottom(
          btn("A ←", "left"),
          btn("D →", "right"),
          sneak ? btn("Hide · S", "hide") : btn("Jump · W", "jump"),
          sneak ? btn("Distract · F", "lure") : btn("Slide · S", "slide"),
          btn(sneak ? "Use · E" : "Strike · E", "use", true),
          sneak ? "" : btn("Replay · R", "recall"),
        );
  }
  if (scene === "escape") {
    html += ready
      ? bottom(
          btn("Jump · W", "jump"),
          btn("Slide · S", "slide"),
          btn("Hook · F", "hook"),
          btn("Grab · E", "use"),
        )
      : dialog(
          "Boulder chase",
          (save.halfway
            ? "Midpoint saved. The boulder is getting faster!"
            : "Two stretches with a checkpoint halfway.") +
            " Jump gaps with W and slide with S. For an extra boss heart, hook a gold anchor with F, slide under the stone, then grab the relic with E.",
          row(btn("Run · W", "run", true), assist),
        );
  }
  if (scene === "wheels")
    html +=
      msg(
        feedback ||
          (save.linked
            ? "Linked • Left turns both together. Right turns left back two."
            : "1 / 2   ◆   Turn each star into the gold ring."),
      ) +
      bottom(
        btn("A · Left wheel", "leftWheel", selected === 0),
        btn("S ↶", "ccw"),
        btn("W ↷", "cw"),
        btn("D · Right wheel", "rightWheel", selected === 1),
        btn("Hint · H", "wheelHint"),
      );
  ui.innerHTML = html;
}
function pause(mode: string) {
  coachingEpoch++;
  hintId++;
  menu = mode;
  if (mode) {rhythm.pause(); if(calibration){stopTaps();feedback="Calibration paused. Try again.";}} else rhythm.resume();
  held.clear();
  for (const a of activeAudio)
    if (mode) a.pause();
    else a.play().catch(() => {});
  renderUI();
}
function listen() {
  if(!offered)keepOffset(0);
  rhythm.reset();
  hintId++;
  input = [];
  beat = 0;
  light = 0;
  ready = false;
  listening = true;
  feedback = "";
  time = 0;
  renderUI();
}
async function hint() {
  if (listening || transition) return;
  const token = ++hintId;
  const which = tier;
  tier = 1;
  const last = attempts.at(-1);
  const kind = last ? errorType(target(), last) : "glyph";
  let source = "Local",
    variant = last ? 1 : 0;
  const started = performance.now();
  let detail = "Offline hint";
  if (last) {
    const url =
      import.meta.env.VITE_HINT_URL ||
      (desktop
        ? "http://127.0.0.1:8787/v1/hints"
        : location.protocol.startsWith("http")
          ? "/v1/hints"
          : "");
    const result = await chooseHint(
      { puzzle: "hampi-1", round: save.round, attempts, tier: which },
      kind,
      desktop,
      localHint,
      onlineHints && navigator.onLine && !!url,
      url,
    );
    source = result.source;
    variant = result.variant;
    detail = result.detail;
  }
  if (hintId !== token) return;
  const observed=notes.read(),line=story.hints[kind][which][variant];
  // The older catalogue can identify the exact swap. Never reveal the repair.
  const advice=last&&observed&&coachingEnabled
    ?describe(observed)+" "+strategy(observed,variant)
    :truthfulHint(line,target(),last);
  feedback="Chotu · "+source+" — "+advice;
  const elapsed = Math.round(performance.now() - started);
  console.info("[Chotu]", detail, elapsed, "ms");
  if (!profile.capture && (!profile.demo || profile.debug) && import.meta.env.VITE_HINT_DEMO !== "0")
    feedback +=
      "<br><small>Chotu noticed: " +
      (last&&kind==="order"?"listen for where the sounds trade places":noticed(target(), attempts, kind)) +
      " · " +
      detail +
      " · " +
      elapsed +
      " ms</small>";
  renderUI();
}
function note(i: number) {
  if (gate || menu || calibration || scene !== "pillars") return;
  if (save.guardian) return strike(i);
  if (!ready || listening || transition) return;
  hintId++;
  sound(story.notes[i]);
  light = i + 1;
  litUntil = time + 0.32;
  feedback = "";
  input.push(i + 1);
  if (input.length === save.round) {
    if (input.join() === target().join()) {
      notes.clear();
      ready = false;
      feedback =
        save.round === 5 ? "The Guardian awakens…" : "Perfect. One more note…";
      transition = 1;
      sound("reward", 0.35);
    } else {
      songMiss(target(),input);
      attempts = [...attempts, input].slice(-2);
      input = [];
      feedback = "Try again, replay the song or ask Chotu.";
      sound("retry", 0.3);
    }
  }
  renderUI();
}
function action(a: string) {
  if(menu==="quit"){
    if(a==="cancelQuit"||a==="back")return pause(quitReturn);
    if(a==="quitNow"&&desktop)window.close();
    return;
  }
  if(a==="quit"&&desktop){quitReturn=menu;return pause("quit");}
  if(a==="coach"&&(menu==="pause"||menu==="fail"))return void reviewCoach();
  if (preparing) return;
  if (entry.active) {
    if (a === "entryMute" || a === "entryQuiet") {
      const k = a === "entryMute" ? "mute" : "quiet";
      save[k] = !save[k];
      persist();
      entry.audio();
      if (!save.mute) entry.unlock();
      renderUI();
      return;
    }
    return entry.action(a);
  }
  if(scene==="title" && !menu && a==="demo" && !preview) return pause("demo");
  if(a==="startDemo" && (menu==="demo" || menu==="demoDone" || (profile.demo&&menu==="pause")))return startStop(0);
  if((menu==="settings" || menu==="demo" || menu==="demoDone") && (a==="capture" || a==="demoDebug")){
    if(a==="capture")profile.capture=!profile.capture;
    else profile.debug=!profile.debug;
    syncProfile();
    return renderUI();
  }
  if (a === "cc") {
    entry.toggle();
    return renderUI();
  }
  if (a === "shelf") {
    held.clear();
    track?.pause();
    return entry.action(a);
  }
  if (
    menu &&
    ![
      "resume",
      "reset",
      "retry",
      "settings",
      "onlineHints",
      "quality",
      "slow",
      "quiet",
      "mute",
      "title",
      "back",
      "fresh",
    ].includes(a)
  )
    return;
  if (["settings","demo","demoDone"].includes(menu) && a === "quality" && !profile.demo) {
    quality.cycle();
    syncProfile();
    warmHampi();
    return renderUI();
  }
  if (menu === "settings" && a === "onlineHints") {
    onlineHints = !onlineHints;
    try {
      localStorage.setItem(settingKey, onlineHints ? "on" : "off");
    } catch {}
    renderUI();
    return;
  }
  if (a === "pause" || a === "settings" || a === "credits") return pause(a);
  if (a === "back") return pause(scene === "title" ? "" : "pause");
  if (a === "resume") return pause("");
  if (a === "title") return go("title");
  if (a === "reset")notes.clear();
  if (a === "reset" && profile.demo) return go(scene);
  if (a === "continue" || a === "reset") {
    if (save.stage === "konark" && save.finished && save.sun === 18)
      return returnToLane(7);
    let i = returnHouse(save);
    if (i >= 0) return returnToLane(i);
    return go(save.stage);
  }
  if (a === "new" && save.stage !== "title") return pause("confirm");
  if (a === "new" || a === "fresh") {
    menu = "";
    held.clear();
    silence();
    return action("startLane");
  }
  if (a === "startLane") {
    save.wing=freshWing();
    save.wardrobe = emptyWardrobe();
    save.stamps = [];
    dismissStamp();
    save.guardian = save.halfway = save.linked = save.cleared = false;
    if (save.scroll) save.variation = (save.variation + 1) % 4;
    save.relics = save.phase = 0;
    save.round = 3;
    save.lanePos = { ...initial.lanePos };
    save.laneFace = "down";
    save.visited = 0;
    save.scroll = false;
    save.desert = 0;
    save.rivers = false;
    save.sun = 0;
    save.light = save.finished = false;
    save.well = save.clues = 0;
    save.strings = false;
    save.mountain = 0;
    save.roots = false;
    save.kerala = 0;
    save.strength = save.shell = false;
    lives = 3;
    failures = 0;
    return go("lane");
  }
  if (a === "mute" || a === "slow" || a === "quiet") {
    save[a] = !save[a];
    persist();
    if (a === "mute") {
      if(calibration){stopTaps();feedback="";}
      silence();
      if (!save.mute) {
        music();
        if (menu) track?.pause();
      }
    }
    renderUI();
    return;
  }
  if (a === "practice" && scene === "title") {
    practice = save;
    save = { ...save, kerala: 5 };
    return go("kerala");
  }
  if (practice && scene === "kerala" && south.won && a === "use")
    return go("title");
  if (a === "collector" && scene === "title") {
    practice = save;
    save = { ...save, sun: 15, light: true };
    return go("konark");
  }
  if (a === "lane") {
    if (practice) return go("title");
    return returnToLane(7);
  }
  if (scene === "lane") return lane.command(a);
  if (scene === "konark") return sun.input(a);
  if (scene === "abhaneri") return well.input(a);
  if (scene === "meghalaya") return hill.input(a);
  if (scene === "kerala") return south.input(a);
  if (scene === "dholavira") return chapter.input(a);
  if (gate) {
    if (["enter", "use", "next"].includes(a)) leave();
    return;
  }
  if (a === "retry") {
    if (!lives) lives = 3;
    go(scene);
    return;
  }
  if (a === "next" || a === "skip") {
    if (scene === "lesson" && !lesson) {
      lesson = 1;
      renderUI();
      return;
    }
    if (scene === "lesson") return unlock();
    const next: Partial<Record<Stage, Stage>> = {
      legend: a === "skip" ? "lane" : "study",
      study: "lane",
      map: "arrival",
      arrival: "bazaar",
      lesson: "pillars",
      victory: "echo",
    };
    const stage = next[scene];
    if (stage) go(stage);
  }
  if (fighting()) {
    if (!ready) {
      if (a === "use" || a === "start") {
        ready = true;
        time = 0;
        if (scene === "warden") playSong();
        renderUI();
      }
      return;
    }
    if (a === "use") return interact();
    if (a === "lure" && scene === "patrol" && recharge <= 0) {
      lure = 2.3;
      recharge = 8;
      sound("hum-bull");
      alert = 0;
    }
    if (a === "hide") duck = 1.7;
    if (a === "recall" && scene === "warden" && melody <= 0) {
      playSong();
      renderUI();
    }
  }
  if (a === "double" && scene === "echo" && echoCount === 1) {
    if (ground && Math.abs(x - 475) < 62) {
      shade = save.slow ? 8 : 4.5;
      sound("echo");
      feedback = "";
    } else {miss("distance");feedback = "Stand on the first seal before leaving your double.";}
    renderUI();
  }
  if (a === "use" && scene === "escape" && canGrab()) {
    save.relics |= 1 << bridge;
    sound("reward", 0.45);
    persist();
  }
  if (a === "hook" && scene === "escape" && ready && bridge < 0 && ground) {
    const path = canHook(x);
    if (path >= 0) {
      bridge = path;
      hookX = x;
      slide = 0;
      sound("jump");
    }
  }
  if (a === "jump" && level()) jumpBuffer = 0.12;
  if (a === "slide" && ground) slide = save.slow ? 1.34 : 1.08;
  if (a === "run" && scene === "escape" && !ready) {
    ready = true;
    renderUI();
  }
  if (a === "use" && scene === "bazaar") {
    if (!bird && y === 448 && ground) {
      bird = 1;
      flash = 1.2;
      sound("ui");
      feedback = "";
    } else if (bird === 2 && Math.abs(x - 845) < 110) { reward(0,"bazaar"); return go("lesson"); }
    else {
      miss(bird===2?"distance":"ledge");
      feedback =
        bird === 2
          ? "Stand beside Venkanna."
          : "Call Chotu while standing on the raised platform.";}
    renderUI();
  }
  if (a === "echo" && scene === "echo" && !broken) {
    const seal = echoSites[echoCount];
    const near = Math.abs(x - seal.x) < (echoCount === 2 ? 190 : 96);
    if (echoCount === 1 && !shade) {
      feedback = "Leave your double on the first seal with F.";
      renderUI();
      return;
    }
    if (near && Math.abs(y - 76 - seal.y) < 65) {
      flash = 0.72;
      sound("echo");
      feedback = "";
      if (++echoCount === 3) {
        broken = true;
        sound("break", 0.35);
        unlock();
      }
    } else {
      miss(near?"echoHeight":"distance");
      feedback = near
        ? "Jump and strike near the top of your leap."
        : "Move closer to the glowing seal.";}
    renderUI();
  }
  if (
    scene === "pillars" &&
    !transition &&
    (!save.guardian || a.startsWith("note"))
  ) {
    if (a === "calibrate" && !ready && !listening) return calibrate();
    if (calibration) {
      if(a==="cancelTap"){stopTaps();feedback="";track?.play().catch(()=>{});renderUI();}
      return;
    }
    if (a === "listen") listen();
    if (a === "hint") void hint();
    if (a.startsWith("note")) note(Number(a.slice(4)));
  }
  if (scene === "wheels" && !transition) {
    if (a === "leftWheel" || a === "rightWheel")
      selected = Number(a === "rightWheel");
    if (a === "wheelHint")
      feedback = save.linked
        ? "Watch which marks move together. Try one turn and compare both wheels."
        : "Use a star as a reference and watch how its distance from the ring changes.";
    if (a === "cw" || a === "ccw") {
      feedback = "";
      const prior=wheels;
      wheels = gearTurn(wheels, selected, a === "cw" ? 1 : -1, save.linked);
      if(prior.some((v,i)=>v===goal()[i]&&wheels[i]!==v))miss("wheel");
      sound("ui");
      if (wheels.every((v, i) => v === goal()[i])) {
        sound("reward");
        transition = 1.6;
        feedback = save.linked
          ? "The Scroll of Sound!"
          : "Now the gears interlock…";
      }
    }
    renderUI();
  }
}
const contacts = new Map<number, string>();
const combatButtons = [
  "left",
  "right",
  "up",
  "down",
  "guard",
  "punch",
  "kick",
  "roll",
  "echo",
  "pour",
];
ui.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).dataset.do;
  if (e.detail && exploration(scene) && a === "jump") return;
  if (
    e.detail &&
    scene === "kerala" &&
    south.fight &&
    a &&
    combatButtons.includes(a)
  )
    return;
  if (
    a &&
    !(
      (scene === "konark" ||
        scene === "abhaneri" ||
        scene === "meghalaya" ||
        scene === "dholavira" ||
        scene === "kerala") &&
      e.detail &&
      ["left", "right", "up", "down"].includes(a)
    )
  )
    action(a);
});
ui.onpointerdown = (e) => {
  const a = (e.target as HTMLElement).dataset.do;
  if (exploration(scene) && a === "jump") {
    contacts.set(e.pointerId, "jump");
    held.add("jump");
    ui.setPointerCapture(e.pointerId);
    action("jump");
    return;
  }
  if (scene === "kerala" && south.fight && a && combatButtons.includes(a)) {
    contacts.set(e.pointerId, a);
    held.add(a);
    ui.setPointerCapture(e.pointerId);
    south.input(a);
    return;
  }
  if (
    a === "left" ||
    a === "right" ||
    ((scene === "konark" ||
      scene === "abhaneri" ||
      scene === "meghalaya" ||
      scene === "dholavira" ||
      scene === "kerala") &&
      (a === "up" || a === "down"))
  ) {
    held.add(a);
    if (scene === "konark") {
      contacts.set(e.pointerId, a);
      sun.input(a);
    }
    if (scene === "abhaneri") {
      contacts.set(e.pointerId, a);
      well.input(a);
    }
    if (scene === "meghalaya") {
      contacts.set(e.pointerId, a);
      hill.input(a);
    }
    if (scene === "dholavira") {
      if (exploration(scene, chapter.part)) contacts.set(e.pointerId, a);
      chapter.input(a);
    }
    if (scene === "kerala") south.input(a);
    ui.setPointerCapture(e.pointerId);
  }
};
ui.onlostpointercapture = (e) => {
  const action = contacts.get(e.pointerId);
  if (action) {
    contacts.delete(e.pointerId);
    if (![...contacts.values()].includes(action)) held.delete(action);
    return;
  }
  held.delete("up");
  held.delete("down");
  held.delete("left");
  held.delete("right");
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspendGame();
});
window.addEventListener("blur", suspendGame);
window.addEventListener("scrolls-suspend", suspendGame);
function suspendGame() {
  held.clear();
  if (revealing||inWing) return;
  if (entry.active) return entry.suspend();
  if (!menu && scene !== "title" && scene !== "journal") pause("pause");
}
const dirs: Record<string, string> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyA: "left",
  KeyD: "right",
  ArrowDown: "down",
  KeyS: "down",
};
window.onkeyup = (e) =>
  held.delete(
    e.code === "Space" ? "jump" : e.code.startsWith("Shift")
      ? "sprint"
      : e.code === "KeyZ"
        ? "walk"
        : e.code === "KeyL"
          ? "guard"
          : dirs[e.code],
  );
window.addEventListener("pagehide", () => {
  if (scene === "lane") lane.remember();
});
window.onkeydown = (e) => {
  if (preparing) return;
  const k = e.code;
  if (entry.active) {
    if (e.repeat || k === "Tab") return;
    if (
      entry.film &&
      !entry.paused &&
      k === "Enter" &&
      !document.activeElement?.matches("button:focus-visible,a:focus-visible")
    ) {
      e.preventDefault();
      return entry.action("skip");
    }
    if (k === "Enter" && document.activeElement?.matches("button,a")) return;
    e.preventDefault();
    if (entry.paused) return entry.action("resume");
    if (k === "ArrowLeft" || k === "ArrowRight")
      return entry.action(k === "ArrowLeft" ? "prev" : "next");
    if (["Escape", "Enter", "Space"].includes(k))
      entry.action(entry.film ? "skip" : "close");
    return;
  }
  if (scene === "lane" && !menu) {
    if (k === "Tab" || k.startsWith("Arrow") || k === "Space")
      e.preventDefault();
    if (e.repeat) return;
    if (k === "Escape" && lane.mode !== "walk") return lane.command("close");
    if (k === "KeyN" && lane.mode === "journal" && scarvesEnabled) return lane.command("textiles");
    if (k !== "Escape") {
      if (k === "Enter" && document.activeElement?.tagName === "BUTTON") return;
      let a =
        dirs[k] ||
        (
          {
            KeyM: "map",
            Tab: "journal",
            KeyH: "goal",
            KeyG: "emotes",
            KeyE: "use",
            Enter: "use",
            Space: "use",
          } as Record<string, string>
        )[k];
      if (lane.mode === "walk") {
        if (dirs[k]) held.add(dirs[k]);
        if (k.startsWith("Shift")) held.add("sprint");
        if (k === "KeyZ") held.add("walk");
      }
      if (a) lane.command(a);
      return;
    }
  }
  if (e.repeat) return;
  if(calibration && !menu){
    e.preventDefault();
    if(k==="Space"||k==="Enter")calibrate();
    if(k==="Escape")action("cancelTap");
    return;
  }
  if(k==="KeyH"&&(menu==="pause"||menu==="fail")&&document.getElementById("coaching"))return void reviewCoach();
  if (k === "Escape") {
    if(menu==="quit")return action("cancelQuit");
    if (
      !menu &&
      scene === "konark" &&
      sun.duel &&
      sun.fightEnd.mode === "wheel"
    )
      return sun.input("cancel");
    if (menu === "fail") return;
    if (menu === "pause") pause("");
    else if (menu) action("back");
    else if (scene !== "title") pause("pause");
    return;
  }
  if (
    k === "Enter" &&
    ["BUTTON", "A"].includes(document.activeElement?.tagName || "")
  )
    return;
  if (menu) return;
  if (k === "Space" || k.startsWith("Arrow")) e.preventDefault();
  if (dirs[k]) held.add(dirs[k]);
  if (k === "Space" && exploration(scene, chapter.part)) held.add("jump");
  if (scene === "konark") {
    if (sun.duel) {
      const duelKeys: Record<string, string> = {
        Space: "space",
        KeyE: "use",
        Enter: "use",
        KeyQ: "wheel",
        KeyL: "guard",
        KeyH: "hint",
        KeyJ: "strike",
        KeyK: "kick",
      };
      return sun.input(dirs[k] || duelKeys[k]);
    }
    const keys: Record<string, string> = {
      Space: "space",
      KeyE: "use",
      Enter: "use",
      KeyF: "force",
      KeyQ: "grow",
      KeyH: "hint",
      KeyR: "undo",
      KeyJ: "strike",
      KeyK: "kick",
    };
    return sun.input(dirs[k] || keys[k]);
  }
  if (scene === "abhaneri") {
    const keys: Record<string, string> = {
      Space: "space",
      KeyE: "use",
      Enter: "use",
      KeyF: "force",
      KeyQ: "grow",
      KeyH: "hint",
      KeyR: "undo",
      KeyJ: "strike",
    };
    return well.input(dirs[k] || keys[k]);
  }
  if (scene === "meghalaya") {
    const keys: Record<string, string> = {
      Space: "jump",
      KeyE: "use",
      Enter: "use",
      KeyF: "force",
      KeyQ: "grow",
      KeyH: "hint",
      KeyR: "undo",
    };
    return hill.input(dirs[k] || keys[k]);
  }
  if (scene === "kerala") {
    if (
      south.fight &&
      !south.story &&
      !south.intro &&
      !south.failed &&
      !south.won
    ) {
      const special: Record<string, string> = {
        KeyJ: "punch",
        KeyK: "kick",
        KeyL: "guard",
        Space: "roll",
        KeyQ: "echo",
        KeyF: "pour",
      };
      if (k === "KeyL") held.add("guard");
      const move = dirs[k] || special[k];
      if (move) south.input(move);
      return;
    }
    const actions: Record<string, string> = {
      KeyE: "use",
      Enter: "use",
      Space: "use",
      KeyQ: "echo",
      KeyF: "pour",
    };
    const cmd = dirs[k] || actions[k];
    if (cmd) action(cmd);
    return;
  }
  if (scene === "dholavira") {
    const commands: Record<string, string> = {
      KeyE: "use",
      Enter: "use",
      Space:
        (chapter.part === 1 || chapter.part === 12) &&
        !chapter.intro &&
        !chapter.cleared
          ? "up"
          : "use",
      KeyF: "pour",
      KeyQ: "echo",
      KeyH: "hint",
      KeyR: "again",
      Digit1: "seal0",
      Digit2: "seal1",
      Digit3: "seal2",
      Digit4: "seal3",
      Backspace: "erase",
    };
    const cmd = dirs[k] || commands[k];
    if (cmd) chapter.input(cmd);
    return;
  }
  if (scene === "title" && k === "Enter")
    return action(save.stage === "title" ? "new" : "continue");
  if (k === "Enter" || (k === "Space" && !level())) action("next");
  if (level() && ["Space", "KeyW", "ArrowUp"].includes(k))
    action(scene === "escape" && !ready ? "run" : "jump");
  if (dirs[k] === "down" && (scene === "escape" || scene === "warden"))
    action("slide");
  if (k === "KeyF")
    action(scene === "echo" ? "double" : scene === "escape" ? "hook" : "lure");
  if (k === "KeyR" && scene === "warden") action("recall");
  if (k === "KeyE") action("use");
  if (k === "KeyQ") action("echo");
  if (scene === "pillars") {
    if (dirs[k] === "left" || dirs[k] === "right") {
      selectedNote = (selectedNote + (dirs[k] === "left" ? 3 : 1)) % 4;
      renderUI();
    }
    if (k === "KeyW" || k === "ArrowUp") {
      if (!save.guardian && !ready && !listening) action("listen");
      else note(selectedNote);
    }
    if (k === "KeyH") action("hint");
    if (k === "KeyR") action("listen");
    if (/^Digit[1-4]$/.test(k)) note(Number(k.slice(-1)) - 1);
  }
  if (scene === "wheels") {
    const keys: Record<string, string> = {
      KeyA: "leftWheel",
      KeyD: "rightWheel",
      KeyW: "cw",
      KeyS: "ccw",
      KeyH: "wheelHint",
      ArrowRight: "rightWheel",
      ArrowLeft: "leftWheel",
      ArrowUp: "cw",
      ArrowDown: "ccw",
    };
    if (keys[k]) action(keys[k]);
  }
};
function update(dt: number) {
  if (preparing) return;
  if (entry.active || entry.fade) {
    entry.tick(dt);
    if (entry.active) return;
  }
  if (menu || scene === "lane") return;
  if (scene === "konark") return sun.tick(dt);
  if (scene === "abhaneri") return well.tick(dt);
  if (scene === "meghalaya") return hill.tick(dt);
  if (scene === "kerala") return south.tick(dt);
  if (scene === "dholavira") return chapter.tick(dt);
  landing.tick();
  time += dt;
  flash = Math.max(0, flash - dt);
  if (gate) {
    if (entering > 0 && (entering -= dt) <= 0 && !advanceDemo()) go(exits[scene]![0]);
    return;
  }
  if (scene === "pillars" && save.guardian) {
    cooldown = Math.max(0, cooldown - dt);
    pulse = phase();
    document.body.dataset.beat =
      Math.abs(pulse - cycle() * 0.72) <= windowSize() ? "gold" : "wait";
    return;
  }
  if (transition > 0) {
    transition -= dt;
    if (transition <= 0) {
      transition = 0;
      if (scene === "wheels") {
        if (save.linked) return unlock();
        save.linked = true;
        persist();
        feedback = "";
        renderUI();
        return;
      }
      if (save.round === 5) {
        save.guardian = true;
        rhythm.reset();
        light = 0;
        feedback = "";
        persist();
        renderUI();
        return;
      }
      save.round++;
      attempts = [];
      tier = 0;
      persist();
      listen();
    }
    return;
  }
  if (scene === "pillars") {
    if (time >= litUntil) light = 0;
    const spacing = save.slow ? 1 : 0.65;
    if (calibration && gameAudio.now() >= calibration.at+3.65) finishTaps();
    if (listening && rhythm.elapsed >= 0.38 + beat * spacing) {
      if (beat === save.round) {
        listening = false;
        ready = true;
        light = 0;
        renderUI();
        return;
      }
      light = target()[beat++];
      litUntil = time + spacing * 0.78;
      sound("hum-" + story.notes[light - 1]);
    }
  }
  if (scene === "echo" && shade > 0 && !broken) {
    shade -= dt;
    if (shade <= 0) {
      shade = 0;
      echoCount = 1;
      miss("double");
      feedback = "The double faded. Return to the plate and press F.";
      sound("retry");
      renderUI();
    }
  }
  if (fighting() && !ready) return;
  if (!level() || (scene === "escape" && !ready)) return;
  if (bird === 1 && !flash) {
    bird = 2;
    sound("reward", 0.4);
    feedback = "";
    renderUI();
  }
  const chase = scene === "escape";
  const speed =
    scene === "patrol" && isHidden()
      ? 96
      : scene === "warden"
        ? 340
        : chase
          ? save.slow
            ? 214
            : save.halfway
              ? 312
              : 268
          : 260;
  if (!fighting()) checkpointFlash = Math.max(0, checkpointFlash - dt);
  const direction = chase
    ? 1
    : Number(held.has("right")) - Number(held.has("left"));
  walking = direction !== 0;
  if (walking) face = direction;
  slide = Math.max(0, slide - dt);
  const prevX = x;
  x = Phaser.Math.Clamp(
    x + speed * dt * direction,
    30,
    chase ? finish : scene === "echo" && !broken ? 950 : 1240,
  );
  const free = exploration(scene);
  const collisionY = leap.active ? leap.reference : y;
  if (scene === "bazaar" && collisionY > 448 && x > 475 && x < 681) {
    x = prevX <= 475 ? 475 : 681;
  }
  if (ground) coyote = 0.1;
  else coyote -= dt;
  if (jumpBuffer > 0 && coyote > 0 && !slide) {
    vy = chase ? (save.slow ? -800 : -705) : -600;
    if (free) leap.begin(y, -vy, 1600);
    ground = false;
    coyote = 0;
    jumpBuffer = 0;
    sound("jump", 0.36);
  }
  jumpBuffer -= dt;
  const previous = leap.active ? leap.reference : y;
  if (leap.active) {
    y = leap.step(held.has("up") || held.has("jump"));
    const gap = Math.max(475 - x, x - 681);
    y = leap.protect(y, 448, gap);
    if (gap <= 0) {
      // Align a grazing foot with the lip without changing the original
      // wall clearance tick, horizontal speed or coyote window.
      y = leap.lip(y, 448);
    }
    vy = leap.speed;
  } else {
    vy += 1600 * dt;
    y += vy * dt;
  }
  let floor = 576;
  if (scene === "bazaar")
    floor = x >= 475 && x <= 681 && previous <= 448 ? 448 : 544;
  if (chase && !onFloor(x, stretches)) floor = Infinity;
  ground = previous <= floor + 0.01 && (leap.active ? leap.reference : y) >= floor;
  if (ground) {
    leap.active = false;
    if (free && vy > 240) landing.land();
    if (free && vy > feel.hardLanding) landing.hit();
    if (vy > 240) sound("land", 0.32);
    y = floor;
    vy = 0;
  }
  if (fighting()) {
    encounterTick(dt);
    if (scene === "warden" && held.has("down") && ground)
      slide = Math.max(slide, 0.12);
  }
  if (chase) {
    if (bridge >= 0) {
      const path = bridges[bridge];
      if (x < path.end) {
        const factor = Math.min(1, (x - hookX) / 160);
        y = 576 - 162 * Math.sin((factor * Math.PI) / 2);
        ground = factor === 1;
        vy = 0;
      } else bridge = -1;
    }
    document.body.dataset.distance = String(Math.round(x));
    if (x >= checkpoint && !save.halfway) {
      save.halfway = true;
      persist();
      checkpointFlash = 1.15;
      sound("ui");
    }
    const hit =
      (bridge >= 0
        ? x > bridges[bridge].start + 275 && x < bridges[bridge].start + 403
        : beams.some((b) => x > b - 12 && x < b + 152)) && !slide;
    if (y > 680 || hit) {
      lives--;
      failures++;
      miss(hit?"beam":"fall",save.halfway?"That was after the checkpoint.":"That was before the checkpoint.");
      feedback = hit
        ? "Slide just before the beam. Hold Down to stay low."
        : "Jump close to the edge and aim for the gold marker.";
      if (failures >= 2) feedback += " Try the slower pace for more time.";
      sound("retry");
      pause("fail");
      return;
    }
    if (held.has("down") && ground) slide = Math.max(slide, 0.12);
    if (x >= finish) unlock();
  }
  if (level()) {
    document.body.dataset.distance = String(Math.round(x));
    document.body.dataset.height = String(Math.round(y));
  }
}
let ctx: CanvasRenderingContext2D;
function sprite(
  name: string,
  cx: number,
  base: number,
  h: number,
  width?: number,
  angle = 0,
  mirror = false,
) {
  const { file, frame: f } = frames[name as keyof typeof frames];
  const w = width ?? (h * f.w) / f.h;
  ctx.save();
  ctx.translate(cx, base - h / 2);
  ctx.rotate(angle);
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(images[file], f.x, f.y, f.w, f.h, -w / 2, -h / 2, w, h);
  ctx.restore();
}
function label(
  str: string,
  cx: number,
  cy: number,
  size = 25,
  color = "#fff2c1",
) {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.font = size + "px Georgia";
  ctx.fillText(str, cx, cy);
}
const plates = new Map<string, HTMLCanvasElement>();
function bg(name: string) {
  const plate = plates.get(name);
  if (plate && quality.name !== "HIGH") ctx.drawImage(plate, 0, 0);
  else ctx.drawImage(images[name], 0, 0, 1280, 720);
}
// Precompose only invariant artwork, at its original target size and transform.
function warmHampi() {
  if (quality.name === "HIGH" || plates.size) return;
  const main = ctx;
  try {
    for (const name of [
      "corridor",
      "hall",
      "vista",
      "chariot",
      "bazaar",
      "passage",
    ]) {
      const layer = document.createElement("canvas");
      layer.width = 1280;
      layer.height = 720;
      ctx = layer.getContext("2d")!;
      art.attach(ctx);
      ctx.drawImage(images[name], 0, 0, 1280, 720);
      if (name === "corridor") {
        ctx.fillStyle = "#03143694";
        ctx.fillRect(0, 0, 1280, 720);
        for (const c of cover) sprite("column", c, 586, 388, 110);
      }
      plates.set(name, layer);
    }
  } finally {
    ctx = main;
  }
}
// Submit first-use uploads and effects before input, while the outgoing frame
// is still visible. Never read back the game canvas or advance game time.
function warmEntry(next: Stage) {
  const visible = ctx;
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  try {
    ctx = canvas.getContext("2d")!;
    art.attach(ctx);
    if (next === "lane") art.warmLane(images, lane.travelArt());
    draw();
    if (next === "pillars") {
      ctx.shadowColor = "#ffca27";
      ctx.shadowBlur = quality.blur(32);
      ctx.drawImage(images.glow, 0, 0, 364, 364);
      sprite("amber", 220, 460, 294);
      label("NOW", 220, 200, 26);
    }
    if (next === "escape") {
      ctx.drawImage(images.glow, 15, 15, 164, 164);
      sprite("vine", 220, 306, 210, 144);
      sprite("hub", 240, 245, 60);
    }
    if (next === "lane") {
      lane.warmTravel(ctx);
      // Leave the spawn view hot for the first visible frame.
      lane.draw(ctx);
    }
    // A snapshot forces lazy raster work to finish on this disposable surface.
    ctx.getImageData(0, 0, 1, 1);
  } catch (error) {
    console.warn("Canvas warm-up unavailable", next, error);
  } finally {
    ctx = visible;
    canvas.width = canvas.height = 0;
  }
}
function circle(
  cx: number,
  cy: number,
  r: number,
  color: string,
  fill = false,
) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  if (fill) {
    ctx.fillStyle = color;
    ctx.fill();
  } else ctx.stroke();
}
function portal(cx: number, base: number, t: number) {
  ctx.save();
  ctx.translate(cx, base - 102);
  const aura = ctx.createRadialGradient(0, 0, 5, 0, 0, 151);
  aura.addColorStop(0, "#faffdc");
  aura.addColorStop(0.22, "#73f9e3");
  aura.addColorStop(0.54, "#097a78");
  aura.addColorStop(1, "#031628");
  ctx.shadowColor = "#ffbd50";
  ctx.shadowBlur = quality.blur(22);
  ctx.scale(0.65, 1);
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, Math.PI * 2);
  ctx.fillStyle = aura;
  ctx.fill();
  for (const r of [92, 101, 109])
    circle(0, 0, r, r === 101 ? "#7a4017" : "#ffe59a");
  ctx.shadowBlur = 0;
  for (let i = 0; i < 24; i += quality.stride) {
    ctx.rotate(Math.PI / 12);
    ctx.drawImage(images.star, -7, 94, 14, 14);
  }
  for (let i = 0; i < 7; i++) {
    const a = t * 1.3 + i * 2.4,
      rad = 24 + 9 * i;
    ctx.drawImage(
      images.star,
      Math.cos(a) * rad - 6,
      Math.sin(a) * rad - 6,
      12,
      12,
    );
  }
  ctx.restore();
}
function draw() {
  if (costume) {
    // While paused, preserve the frame's existing choice. Films, including
    // the rooftop story's live sprite, are always in the original costume.
    if (entry.active || scene === "title" || cuts.includes(scene) || profile.demo)
      art.costume = undefined;
    else if (!menu) {
      const film = document.body.dataset.state === "story" ||
        (scene === "kerala" && !!south.story) ||
        (scene === "dholavira" && [0,9,11].includes(chapter.part));
      art.costume = film ? undefined : costume.swaps;
    }
  }
  if (entry.active) {
    entry.draw(ctx);
    if (entry.h.art.missing) entry.fail();
    return;
  }
  if (scene === "title") {
    entry.h.art.title(ctx, 6 + time, save.quiet);
    return;
  }
  if (scene === "lane") {
    lane.draw(ctx);
    if (entry.fade) {
      art.costume = undefined;
      ctx.save();
      ctx.globalAlpha = entry.fade;
      entry.h.art.primer(ctx, 59.99, save.quiet);
      ctx.restore();
    }
    return;
  }
  if (scene === "konark") return sun.draw(ctx);
  if (scene === "abhaneri") return well.draw(ctx);
  if (scene === "meghalaya") return hill.draw(ctx);
  if (scene === "kerala") return south.draw(ctx);
  if (scene === "dholavira") return chapter.draw(ctx);
  const t = save.quiet ? 0 : time;
  const idle = "idle" + (1 + (Math.floor(t * 6) % 6));
  const wing = Math.floor(t * 8) % 2 ? "up" : "down";
  function hero(px: number) {
    const pose =
      scene === "echo" && flash > 0.28
        ? "echo"
        : !ground
          ? (leap.active ? !leap.falling : vy < 0)
            ? "jump"
            : "fall"
          : slide
            ? "slide"
            : walking
              ? "run" + (1 + (Math.floor(time * 12) % 8))
              : idle;
    if (ground) {
      ctx.save();
      ctx.translate(px, y);
      ctx.scale(1, 0.17);
      circle(0, 0, 34, "#21110688", true);
      ctx.restore();
    }
    if (ground && exploration(scene)) {
      ctx.save();
      landing.pose(ctx, px, y, save.quiet);
    }
    sprite(
      pose,
      px,
      y,
      pose === "slide" ? 55 : pose === "jump" ? 88 : 112,
      undefined,
      0,
      face < 0,
    );
    if (ground && exploration(scene)) ctx.restore();
  }
  if (cuts.includes(scene)) {
    const [a, b, w, h] = story.panels[cuts.indexOf(scene)].crop;
    ctx.drawImage(images.story, a, b, w, h, 0, 0, 1280, 720);
  } else if (scene === "map" || scene === "journal") {
    bg("journal");
    label(story.chapter, 346, 150, 42, "#422721");
    label(story.location, 346, 193, 25, "#422721");
    ctx.drawImage(images.bazaar, 105, 224, 480, 270);
    for (let i = 0; i < 6; i++)
      ctx.drawImage(
        images[i === 0 && save.scroll ? "icon" : "shelf"],
        110 + i * 81,
        530,
        68,
        68,
      );
  } else if (scene === "bazaar" || scene === "lesson") {
    bg("bazaar");
    ctx.save();
    ctx.translate(landing.offset(save.quiet), 0);
    sprite("floor", 576, 581, 142, 196);
    sprite(scene === "lesson" ? "guidePoint" : "guideShow", 845, 544, 121);
    if (scene === "lesson") {
      if (!entering) sprite(idle, 704, 544, 112);
    } else hero(x);
    const bx = bird === 1 ? 595 + Math.sin((flash / 1.2) * Math.PI) * 154 : 630;
    sprite(wing, bx, 323 + Math.sin(t * 4) * 7, 44);
    if (!bird || flash > 0.6) sprite("key", 754, 319, 49);
    else if (bird === 1) sprite("key", bx + 15, 352, 38);
    sprite("bush", 90, 735, 156);
    ctx.restore();
  } else if (scene === "patrol") {
    bg("corridor");
    if (quality.name === "HIGH") {
      ctx.fillStyle = "#03143694";
      ctx.fillRect(0, 0, 1280, 720);
      for (const c of cover) sprite("column", c, 586, 388, 110);
    }

    for (const { position, facing } of scouts(gate ? 0 : time)) {
      ctx.save();
      ctx.translate(position, 576);
      ctx.scale(-facing, 1);
      if (!lure && !gate) {
        const cone = ctx.createLinearGradient(-20, 0, -236, 0);
        cone.addColorStop(0, "#ffe46cb5");
        cone.addColorStop(1, "#ff50365a");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(-28, -70);
        ctx.lineTo(-236, -164);
        ctx.lineTo(-236, 0);
        ctx.lineTo(-50, 0);
        ctx.fill();
      }
      ctx.drawImage(images.scout, -52, -151 + Math.sin(t * 9) * 3, 102, 153);
      if (lure) label("?", 0, -154, 34);
      ctx.restore();
    }
    if (!gate) {
      keys.forEach((pos, i) => {
        if (!(loot & (1 << i))) {
          ctx.drawImage(images.glow, pos - 78, 331, 156, 156);
          sprite("key", pos, 445 + 6 * Math.sin(3 * t), 78);
        }
      });
      sprite("door", 640, 576, 226, 155);
      if (loot === 3) ctx.drawImage(images.glow, 530, 346, 220, 220);
      sprite(
        wing,
        lure ? 640 + 375 * Math.cos(t * 4) : x + 50,
        lure ? 300 : 415,
        46,
      );
      ctx.fillStyle = "#061b21ef";
      ctx.fillRect(387, 153, 506, 56);
      label(
        (loot === 3 ? "2" : loot ? "1" : "0") +
          " / 2 keys     ◆     " +
          (lure
            ? "Distracting"
            : recharge
              ? "Chotu rests · " + Math.ceil(recharge) + "s"
              : "Chotu ready"),
        640,
        182,
        22,
      );
      ctx.fillStyle = "#c43d32";
      ctx.fillRect(387, 201, 506 * alert, 8);
      const hiding = isHidden() && cover.some((c) => Math.abs(x - c) < 49);
      if (hiding) label("Hidden", x, 471, 22);
      ctx.save();
      ctx.globalAlpha = hiding ? 0.42 : 1;
      if (isHidden() && ground) sprite("land", x, y, 74);
      else hero(x);
      ctx.restore();
    }
  } else if (scene === "warden") {
    bg("hall");
    ctx.fillStyle = "#0316268a";
    ctx.fillRect(0, 0, 1280, 720);
    if (!gate) {
      const size = 245 + save.phase * 14 + Math.sin(t * 3) * 4;
      ctx.drawImage(images.sentinel, 640 - size / 2, 141, size, size);
      const current = phrase()[played - 1];
      resonators.forEach((cx, i) => {
        const lit = melody > 0 && current === i;
        if (lit || (!melody && Math.abs(x - cx) < 93)) {
          ctx.save();
          ctx.shadowColor = lit ? "#ffe244" : "#79ffe8";
          ctx.shadowBlur = quality.blur(36);
        }
        sprite(["amber", "violet", "sapphire", "emerald"][i], cx, 585, 180);
        if (lit || (!melody && Math.abs(x - cx) < 93)) ctx.restore();
        if (lit) ctx.drawImage(images.star, cx - 32, 334, 64, 64);
      });
      if (ready && !melody) {
        const low = attack(save.phase, wave) === "jump";
        const left = period() - strikeClock;
        const lineY = low ? 551 : 484;
        if (left < 1.38 || (strikeClock < 0.2 && wave > 0)) {
          ctx.fillStyle = low ? "#ffa93758" : "#dd456f69";
          ctx.fillRect(0, lineY - 16, 1280, 32);
          ctx.fillStyle = "#fff1a6";
          ctx.fillRect(0, lineY - 2, 1280, 4);
          if (left < 1.38) {
            ctx.fillStyle = "#071e23f5";
            ctx.fillRect(476, 335, 328, 66);
            label(
              (left < 0.48 ? "NOW  •  " : "Ready  •  ") +
                (low ? "Jump W" : "Slide S"),
              640,
              374,
              27,
            );
            ctx.fillStyle = left < 0.48 ? "#70fee6" : "#ffbf49";
            ctx.fillRect(476, 390, (328 * left) / 1.38, 9);
          }
        }
      }
      for (let i = 0; i < phrase().length; i++)
        circle(
          640 + (i - (phrase().length - 1) / 2) * 38,
          423,
          10,
          "#ffeeb5",
          i < rune,
        );
    }
    if (!entering) hero(x);
  } else if (scene === "pillars") {
    bg("hall");
    const lift = gate ? 380 : save.guardian ? seals * 62 : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(490, 40, 300, 380);
    ctx.clip();
    sprite("door", 640, 418 - lift, 380, 280);
    ctx.restore();
    if (!entering) sprite(idle, 211, 608, 212);
    sprite(wing, 240, 352 + Math.sin(t * 4) * 8, 64);
    layout.hall.pillars.forEach((cx, i) => {
      ctx.save();
      if (light === i + 1) {
        ctx.shadowColor = "#ffca27";
        ctx.shadowBlur = quality.blur(32);
        ctx.drawImage(images.glow, cx - 182, 258, 364, 364);
      }
      sprite(["amber", "violet", "sapphire", "emerald"][i], cx, 608, 294);
      circle(cx, 274, 25, light === i + 1 ? "#ffdf71" : "#071e22ef", true);
      label(String(i + 1), cx, 284, 30, light === i + 1 ? "#111" : "#ffe293");
      if (save.guardian && !gate && guardOrder[seals] === i) {
        const delta = cycle() * 0.72 - pulse;
        const gold = Math.abs(delta) <= windowSize();
        circle(cx, 394, 53, "#ffe5aa");
        circle(
          cx,
          394,
          save.quiet ? 68 : 53 + delta * 57,
          gold ? "#ffdc24" : "#9ffeff",
        );
        if (gold) {
          ctx.drawImage(images.glow, cx - 95, 299, 190, 190);
          label("NOW", cx, 245, 26);
        }
      }
      ctx.restore();
    });
    if (!gate)
      for (let i = 0; i < (save.guardian ? 4 : save.round); i++)
        circle(
          640 + (i - ((save.guardian ? 4 : save.round) - 1) / 2) * 38,
          183,
          10,
          i < (save.guardian ? seals : input.length) ? "#ffce50" : "#fff2cc",
          i < (save.guardian ? seals : input.length),
        );
  } else if (scene === "escape") {
    bg("vista");
    const scroll = Math.max(0, x - 385);
    const archOffset = (scroll * 0.52) % 1260;
    for (let j = -1; j < 3; j++) {
      const left = 1260 * j - archOffset;
      if (left <= 1280 && left + 1280 >= 0)
        ctx.drawImage(images.arches, left, -36, 1280, 630);
    }
    ctx.save();
    ctx.translate(-scroll, 0);
    for (const [l, r] of stretches) {
      const count = Math.round((r - l) / 190),
        width = (r - l) / count;
      for (let i = 0; i < count; i++) {
        const center = l + width * (i + 0.5);
        if (center - scroll < -170 || center - scroll > 1460) continue;
        const drop = Math.max(0, x - center - 542);
        sprite(
          i === 0 ? "left" : i === count - 1 ? "right" : "floor",
          center,
          746 + drop * drop * 0.007,
          181,
          width + 17,
        );
      }
    }
    for (const b of beams)
      if (b > scroll - 200 && b < scroll + 1280) {
        sprite("beam", b + 70, 516, 60, 140);
        sprite("vine", b + 70, 462, 100, 140);
      }
    for (const gap of gaps) {
      const a = gap[1] + 40;
      if (a - scroll >= -26 && a - scroll <= 1306)
        ctx.drawImage(images.landing, a - 26, 531, 52, 52);
    }
    bridges.forEach(({ start, end }, i) => {
      if (start - scroll > 1560 || end < scroll) return;
      const anchor = start - 60;
      ctx.drawImage(images.glow, anchor - 82, 132, 164, 164);
      sprite("hub", anchor, 245, 60);
      if (bridge === i && x < start + 100) {
        ctx.strokeStyle = "#ffdf7b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(anchor, 218);
        ctx.lineTo(x, y - 90);
        ctx.stroke();
      }
      for (let p = start; p < end; p += 136)
        sprite("beam", p + 62, 441, 33, 142);
      sprite("vine", start + 337, 306, 210, 144);
      sprite("beam", start + 337, 350, 55, 140);
      if (!(save.relics & (1 << i))) sprite("icon", end - 85, 391, 58);
    });
    sprite("boulder", x - 206, 577, 272, 272, x / 136);
    if (!entering) hero(x);
    ctx.restore();
    if (ready) {
      const next = obstacles.find((o) => o.edge > x);
      const distance = next ? next.edge - x : Infinity;
      const warning = canGrab()
        ? "E • Grab"
        : canHook(x) >= 0 && bridge < 0
          ? "F • Hook"
          : bridge >= 0
            ? x < bridges[bridge].start + 350 && x > bridges[bridge].start + 155
              ? "Slide!"
              : "High road"
            : checkpointFlash
              ? "Saved!"
              : distance < 96
                ? next?.jump
                  ? "Jump!"
                  : "Slide!"
                : distance < 310
                  ? next?.jump
                    ? "Gap ahead"
                    : "Low beam"
                  : "";
      ctx.fillStyle = "#081d24dd";
      ctx.fillRect(356, 48, 568, 8);
      ctx.fillStyle = "#ffd576";
      ctx.fillRect(356, 48, (568 * x) / finish, 8);
      ctx.drawImage(images.star, 625, 37, 30, 30);
      if (warning) {
        ctx.fillStyle = "#092326ea";
        ctx.fillRect(547, 114, 186, 58);
        label(warning, 640, 155, 36);
      }
    }
  } else if (scene === "wheels") {
    bg("chariot");
    if (!entering) sprite(idle, 230, 592, 112);
    layout.chariot.wheels.forEach(([cx, cy], i) => {
      const angle = (wheels[i] * Math.PI) / 4;
      const targetAngle = (goal()[i] * Math.PI) / 4;
      const match = wheels[i] === goal()[i];
      sprite(i ? "wheelB" : "wheelA", cx, cy + 84, 168, 168, angle);
      sprite("hub", cx, cy + 20, 40, 40);
      circle(
        cx,
        cy,
        88,
        match ? "#87feca" : i === selected ? "#ffe797" : "#574224",
      );
      const tx = cx + 64 * Math.sin(targetAngle),
        ty = cy - 64 * Math.cos(targetAngle);
      circle(tx, ty, 19, "#38230c", true);
      circle(tx, ty, 19, "#ffdf64");
      ctx.drawImage(
        images.star,
        cx + 64 * Math.sin(angle) - 20,
        cy - 64 * Math.cos(angle) - 20,
        40,
        40,
      );
      if (match) {
        ctx.strokeStyle = "#ffec8a";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(640, 194);
        ctx.stroke();
      }
    });
    if (gate || (transition && save.linked)) sprite("scroll", 640, 180, 88);
  } else {
    bg("passage");
    if (!entering) hero(x);
    if (echoCount || shade) {
      sprite("beam", 475, 596, 24, 128);
      if (shade) {
        ctx.fillStyle = "#072426ed";
        ctx.fillRect(373, 159, 534, 44);
        label("Echo double  •  " + shade.toFixed(1) + " s", 640, 188, 23);
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.shadowBlur = quality.blur(24);
        ctx.shadowColor = "#75fff3";
        sprite(idle, 475, 576, 112);
        ctx.restore();
      } else ctx.drawImage(images.glow, 409, 503, 132, 132);
    }
    if (!broken) {
      sprite("cracked", 1051, 562, 290, 146);
      const mark = echoSites[echoCount];
      circle(mark.x, mark.y, 39 + Math.sin(t * 4) * 3, "#ffdb73");
      ctx.drawImage(images.glow, mark.x - 74, mark.y - 74, 148, 148);
      sprite("hub", mark.x, mark.y + 25, 50);
      if (flash) circle(x + 30, y - 70, 170 * (1 - flash / 0.72), "#ffe3a3");
    } else {
      sprite("debris", 1051, 577, 48);
      if (flash) {
        ctx.drawImage(images.glow, 920, 295, 288, 288);
        circle(x + 50, 500, (1 - flash) * 310, "#ffe9ac");
      }
    }
  }
  if (!save.quiet && ["title", "pillars", "wheels", "echo"].includes(scene))
    for (let i = 0; i < 38; i += quality.stride) {
      circle(
        (i * 233 + t * 9) % 1280,
        720 - ((i * 71 + t * 19) % 720),
        1 + (i % 3) * 0.46,
        "#ffda787f",
        true,
      );
    }
  if (damage > 0 && fighting()) {
    ctx.strokeStyle = "#f84731aa";
    ctx.lineWidth = 24;
    ctx.strokeRect(0, 0, 1280, 720);
  }
  if (gate) {
    const [, , cx, base] = exits[scene]!;
    portal(cx, base, t);
    if (entering) {
      const p = 1 - entering / 0.78;
      const [from, feet, size] = fighting()
        ? [x, y, 112]
        : scene === "lesson"
          ? [704, 544, 112]
          : scene === "pillars"
            ? [211, 608, 212]
            : scene === "escape"
              ? [385, 576, 112]
              : scene === "wheels"
                ? [230, 592, 112]
                : [x, y, 112];
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - p) * 3);
      sprite(
        save.quiet ? idle : "run" + (1 + (Math.floor(p * 10) % 8)),
        from + (cx - from) * p,
        feet + (base - feet) * p,
        size * (1 - 0.5 * p),
      );
      ctx.restore();
      ctx.fillStyle = "rgba(255,231,162," + p * p + ")";
      ctx.fillRect(0, 0, 1280, 720);
    }
  }
  if (level())
    for (let j = 0; j < (scene === "escape" || fighting() ? lives : 3); j++)
      ctx.drawImage(images.heart, 32 + j * 44, 28, 40, 40);
}
class Hampi extends Phaser.Scene {
  create() {
    ctx = this.game.canvas.getContext("2d")!;
    art.attach(ctx);
    warmHampi();
    if (diagnostics) {
      const d = diagnostics;
      d.attach(ctx);
      this.game.events.on("postrender", () => {
        d.begin();
        present();
        d.end(
          document.body.dataset.scene || scene,
          menu ||
            (scene === "escape"
              ? gate
                ? "exit"
                : ready
                  ? "running"
                  : "waiting"
              : "active"),
          x,
        );
      });
    } else this.game.events.on("postrender", present);
    this.scene.launch("JournalLane");
    this.game.canvas.onclick = () => {
      if (entry.film && !entry.paused) entry.action("skip");
    };
    this.game.canvas.onpointerdown = (e) => {
      if (entry.active || preparing) return;
      if (menu) return;
      const box = this.game.canvas.getBoundingClientRect();
      const px = ((e.clientX - box.left) * 1280) / box.width,
        py = ((e.clientY - box.top) * 720) / box.height;
      if (scene === "lane") return lane.point(px, py);
      if (scene === "konark") return sun.point(px, py);
      if (scene === "abhaneri") return well.point(px, py);
      if (scene === "meghalaya") return hill.point(px, py);
      if (scene === "kerala") {
        if (
          south.won &&
          !south.duel &&
          Math.abs(px - 1140) < 100 &&
          Math.abs(py - 462) < 125
        )
          action("use");
        return;
      }
      if (scene === "dholavira") return chapter.point(px, py);
      if (gate) {
        const [, , a, b] = exits[scene]!;
        if (Math.abs(px - a) < 90 && Math.abs(py - b + 102) < 115) leave();
        return;
      }
      if (scene === "pillars" && py >= 240 && py <= 610) {
        const i = layout.hall.pillars.findIndex((v) => Math.abs(px - v) < 80);
        if (i >= 0) note(i);
      }
      if (scene === "wheels")
        layout.chariot.wheels.forEach(([a, b], i) => {
          if (Math.hypot(px - a, py - b) < 92) {
            selected = i;
            action(px < a ? "ccw" : "cw");
          }
        });
    };
    syncProfile();
    if(!entry.active && scene==="title") music();
    renderUI();
  }
  accumulator = 0;
  update(_: number, delta: number) {
    if(!perf.hidden){
      framesSince++;
      const t=performance.now(), span=t-measuredAt;
      if(span>=500){
        perf.textContent=profile.current.name+" · "+quality.name+" · "+Math.round(framesSince*1000/span)+" fps · "+(span/framesSince).toFixed(1)+" ms";
        framesSince=0; measuredAt=t;
      }
    }
    this.accumulator += Math.min(delta, 100) / 1000;
    while (this.accumulator >= 1 / 60) {
      update(1 / 60);
      this.accumulator -= 1 / 60;
    }
  }
}
const files = [
  "corridor",
  "hall",
  "scout",
  "sentinel",
  "bazaar",
  "chariot",
  "passage",
  "vista",
  "arches",
  "journal",
  "story",
]
  .map((n) => n + ".webp")
  .concat(
    [...new Set(Object.values(frames).map((f) => f.file + ".png"))],
    [
      "star.svg",
      "heart.svg",
      "landing.svg",
      "glow.svg",
      "shelf.svg",
      "icon.png",
    ],
  );
files.push(
  ...[
    "arrival2",
    "rann",
    "river",
    "riverscroll",
    "seals",
    "swimmer",
    "tanks",
  ].map((n) => "../dholavira/" + n + ".webp"),
);
files.push(
  ...[
    "kalari",
    "deck",
    "regatta",
    "crew",
    "opponents",
    "stance",
    "strength",
    "prizetheft",
    "prizechase",
    "prizereturn",
  ].map((n) => "../kerala/" + n + ".webp"),
);
files.push(
  ...[
    "gorge",
    "ascent",
    "ravine",
    "tangle",
    "haven",
    "summit",
    "falls",
    "keeper",
    "blaze",
    "patience",
  ].map((n) => "../meghalaya/" + n + ".webp"),
);
files.push(
  ...[
    "rang",
    "baori",
    "midnight",
    "mela",
    "shadowwell",
    "ceiling",
    "dolls",
    "lieutenant",
  ].map((n) => "../abhaneri/" + n + ".webp"),
);
files.push(
  ...[
    "solar",
    "odissi",
    "rooftops",
    "chopper",
    "steed",
    "guru",
    "mapsky",
    "nalanda",
    "library",
    "reunion",
    "epilogue",
    "vault",
    "collectorguard",
    "collectorrush",
    "collectorcast",
    "collectorrecoil",
    "collectorkneel",
    "laststand",
    "lastknot",
  ].map((n) => "../konark/" + n + ".webp"),
);
files.push(
  ...[
    "karnataka",
    "gujarat",
    "keralahouse",
    "cloudhouse",
    "haveli",
    "odishahouse",
  ]
    .flatMap((n) => [n, n + "-ink", n + "-wash"])
    .concat([
      "studyhouse",
      "gatehub",
      "treehub",
      "meeralane",
      "meeramotes",
      "laneground",
      "lanekeepers",
    ])
    .map((n) => "../hub/" + n + ".webp"),
);
async function loadArtwork() {
  const first = [
    "journal",
    "vista",
    "portraits",
    "rest",
    "tiles",
    "karnataka",
    "cast",
    "story",
  ];
  const order = (f: string) => {
    const i = first.indexOf(f.split("/").at(-1)!.split(".")[0]);
    return i < 0 ? 100 : i;
  };
  const queue = [...files].sort((a, b) => order(a) - order(b));
  async function worker() {
    while (queue.length) {
      const file = queue.shift()!;
      for (let i = 0; i < 3; i++) {
        const img = new Image();
        try {
          // Fetch compressed artwork as before. Prepare decoded sources before entry.
          await new Promise<void>((resolve, reject) => {
            const stamp = diagnostics ? performance.now() : 0;
            img.onload = () => {
              diagnostics?.image(file, stamp);
              resolve();
            };
            img.onerror = () => reject(new Error("Image load failed"));
            img.src = root + file + (i ? "?retry=" + i : "");
          });
          images[file.split("/").at(-1)!.split(".")[0]] = img;
          art.register(file, img);
          break;
        } catch (err) {
          if (i === 2) {
            entry.fail();
            // Keep the rest of the illustrated sequence usable if an asset is missing.
            const placeholder = new Image();
            placeholder.src = images.journal?.src || root + "vista.webp";
            images[file.split("/").at(-1)!.split(".")[0]] = placeholder;
            break;
          }
          await new Promise((r) => setTimeout(r, 150 * (i + 1)));
        }
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  await art.prepare("shared");
}
Promise.all([loadArtwork(), gameAudio.prepare(), gameAudio.prepareMusic()])
  .then(
    () =>
      new Phaser.Game({
        parent: "stage",
        type: Phaser.CANVAS,
        callbacks:{postBoot(game){
          engine = game;
          game.step=paceFrames(game.step.bind(game));
        }},
        width: 1280,
        height: 720,
        scene: [Hampi, lane],
        audio: { noAudio: true },
        banner: false,
      }),
  )
  .catch((err) => {
    ui.textContent = String(err) + " • Keep the assets folder beside the game.";
  });
