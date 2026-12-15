import {miss, notes} from "./observations";
import { stampPage, tricks } from "./rewards";
import { profile } from "./profiles";
import {wingEnabled} from "./sunbeamRules";
import { regions,regionOf,suit } from "./regional";
import { regional,isSuit, unlockLane, type Gift, designs, enabled, equip, grant, messages, names as scarves, reviewMode, weave, type Scarf } from "./scarves";
import Phaser from "phaser";
import type { Hooks } from "./desert";
import story from "../assets/hampi/story.json";
import hub from "../content/hub.json";
import {
  type Point,
  spawn,
  stops,
  walls,
  walkable,
  slide,
  clear,
  pathTo,
  clamp,
  distance,
  available,
  houseState,
  powers,
  goal,
} from "./laneRules";

const houses = hub.houses,
  names = [
    ...houses.map((h) => h.state),
    "Dadu’s study",
    "Nalanda",
    "Chotu’s perch",
    "Keeper notes",
  ];
const gestures = [
  "Wave",
  "Namaste",
  "Bow",
  "Clap",
  "Celebrate",
  "Point",
  "Laugh",
];
const shimmers = [
  "Echo Strike",
  "Water Walker",
  "Kalari Arts",
  "Root Call",
  "Puppet Strings",
  "Sunbeam",
];
const tints = [
  "#ffc176",
  "#89e7ff",
  "#ff9d61",
  "#94e884",
  "#ff96b2",
  "#ffe279",
];
const pools = [
  { x: 871, y: 989 },
  { x: 1580, y: 560 },
  { x: 1460, y: 1111 },
  { x: 727, y: 688 },
];
type UI = "walk" | "map" | "journal" | "emotes" | "place" | "room" | "notes" | "mirror" | "textiles";
type Host = Hooks & {
  enterWing:()=>void;
  wear: () => void;
  preview: boolean;
  enter: (i: number) => void;
  paused: () => boolean;
  active: () => boolean;
  settings: () => void;
};
export class JournalLane extends Phaser.Scene {
  constructor(private h: Host) {
    super({ key: "JournalLane" });
  }
  at: Point = { ...spawn };
  face = "down";
  mode: UI = "walk";
  path: Point[] = [];
  near = -1;
  current = -1;
  cursor = 0;
  clock = 0;
  idle = 0;
  stride = 0;
  speed = 0;
  skid = 0;
  turn = 0;
  pose = -1;
  poseTime = 0;
  caption = "";
  until = 0;
  pending = -1;
  reward = -1;
  private gifts:Gift[]=[];
  private get gift(){return this.gifts[Math.floor((this.clock-2)/8)]}
  private get page(){return Math.floor(this.cursor/3)*3}
  private unlock(i:number){
    if(!this.wardrobe||!unlockLane(this.h.save,i))return false;
    this.remember();
    this.h.sound("ui",.28);
    return true;
  }
  private get notes(){return this.h.save.wardrobe.gifts.filter(k=>!isSuit(k))}
  private selectPage(cursor:number){
    const old=this.page;
    this.cursor=cursor;
    if(this.mode==="mirror" && this.page!==old){
      this.portraits.forEach(p=>p.width=p.height=0);
      this.previewScarves();
    }
  }
  private portraits: HTMLCanvasElement[] = [];
  private owns(id:Scarf) { return id==="red" || this.h.save.wardrobe.gifts.includes(id); }
  private get wardrobe() { return enabled && !profile.demo && !this.preview; }
  private previewScarves() {
    const im=this.h.images.meeralane;
    this.portraits=designs.slice(this.page,this.page+3).map(id=>{
      const portrait=document.createElement("canvas");
      portrait.width=im.width/4;portrait.height=im.height/3;
      const source=id==="red"||!this.owns(id)?im:weave(im,"meeralane",id);
      portrait.getContext("2d")!.drawImage(source,im.width/4,0,im.width/4,im.height/3,0,0,portrait.width,portrait.height);
      if(source!==im)source.width=source.height=0;
      return portrait;
    });
  }
  trick = -1;
  tricksOpen = false;
  trickUntil = 0;
  trickBeat = 0;
  get knownTricks(){
    return tricks.map((_,i)=>i).filter(i=>this.state(i)==="restored");
  }
  local(i:number){
    const count=powers(this.h.save).filter(Boolean).length;
    const worn=this.wardrobe?this.h.save.wardrobe.equipped:"red";
    return ["We heard your pillars across the square!", "Our tanks are full again!", "The crew still sings your song.", "The children crossed your bridge today.", "The puppets have a new story.", "The wheel caught the morning light."][i]+
      (this.h.save.finished ? " Welcome home, Meera!" : count===6 ? " Nalanda awaits!" : worn==="red"?" I spotted your red scarf!":" I spotted your "+scarves[worn]+(isSuit(worn)?"!":" scarf!"));
  }
  wash = 0;
  paintTime = 0;
  ping = -1;
  hintTime = 0;
  bird = { x: 0, y: 0 };
  cameraAt: Point = { ...spawn };
  zoom = 1;
  rest = 0;
  musicId = "wind";
  lastSave = 0;
  fx = 0;
  lock = 0;
  acc = 0;
  lastUI = "";
  exhibit = 0;
  private art = new Map<string, HTMLCanvasElement>();
  get preview() {
    return this.h.preview;
  }
  get home() {
    return goal(this.h.save, this.preview);
  }
  get quiet() {
    return this.h.save.quiet;
  }
  state(i: number) {
    return houseState(this.h.save, i, this.preview);
  }
  allowed(i: number) {
    return available(this.h.save, i, this.preview);
  }
  get goalText() {
    return this.home === 7
      ? "Sunbeam can open the Nalanda gate."
      : this.home === 6
        ? "Karnataka restored. Return to Dadu’s study."
        : "Next stop • " + houses[this.home].place + " in " + names[this.home];
  }
  get track() {
    return this.musicId;
  }
  get close() {
    return this.near >= 0 && this.near < 6;
  }
  get visiting() {
    return this.mode === "room";
  }
  begin(returned = -1) {
    this.trick=-1;this.trickUntil=0;this.tricksOpen=false;
    const s = this.h.save;
    this.gifts=this.wardrobe?grant(s,true):[];
    this.at = walkable(s.lanePos) ? { ...s.lanePos } : { ...spawn };
    this.face = s.laneFace;
    this.mode = "walk";
    this.current = this.pose = this.ping = this.pending = -1;
    this.path = [];
    this.lock =
      this.clock =
      this.idle =
      this.lastSave =
      this.acc =
      this.stride =
      this.poseTime =
      this.speed =
      this.skid =
      this.turn =
      this.hintTime =
      this.fx =
        0;
    this.bird = { x: this.at.x - 60, y: this.at.y - 105 };
    this.reward = returned;
    this.cameraAt = { ...this.at };
    this.zoom = 1;
    this.paintTime = returned >= 0 ? 0.8 : 0;
    this.wash = returned >= 0 && this.home < 6 ? 0.8 : 0;
    this.ping = this.home;
    this.hintTime = 4;
    this.near = this.find();
    this.follow(1, true);
    this.musicId = this.song();
    if (returned >= 0) {
      this.animate(14, 1.1);
      this.say(
        shimmers[returned] + "   •   " + names[returned] + " restored",
        4,
      );
    } else this.say("Chotu   •   " + this.goalText, 4);
    this.lastUI = "";
    this.h.refresh();
  }
  find() {
    return stops.findIndex((p) => distance(p, this.at) < 99);
  }
  say(s: string, duration = 3) {
    this.lastUI = "";
    this.caption = s;
    this.until = this.clock + duration;
  }
  animate(i: number, t = 1.4) {
    this.pose = i;
    this.poseTime = t;
    this.idle = 0;
  }
  song() {
    return this.visiting
      ? houses[this.current].music
      : this.close && this.state(this.near) === "restored"
        ? houses[this.near].music
        : "wind";
  }
  syncMusic() {
    let id = this.song();
    if (this.musicId !== id) {
      this.musicId = id;
      this.h.music();
    }
  }
  remember() {
    this.lastSave = this.clock;
    this.h.save.lanePos = { ...this.at };
    this.h.save.laneFace = this.face;
    this.h.commit();
  }
  follow(dt: number, snap = false) {
    const factor = this.quiet || snap ? 1 : Math.min(1, dt * 7);
    this.zoom +=
      ((this.near >= 0 && this.near !== 8 && this.near !== 9 && !this.quiet
        ? 1.1
        : 1) -
        this.zoom) *
      factor;
    for (let axis of ["x", "y"] as const) {
      let dx = this.at[axis] - (axis === "y" ? 106 : 0) - this.cameraAt[axis],
        dead = axis === "x" ? 52 : 31;
      let limit = (axis === "x" ? 640 : 360) / this.zoom;
      this.cameraAt[axis] = clamp(
        this.cameraAt[axis] + (dx - clamp(dx, -dead, dead)) * factor,
        limit,
        (axis === "x" ? hub.width : hub.height) - limit,
      );
    }
  }
  walk(to: Point) {
    this.path = pathTo(this.at, to);
    this.poseTime = 0;
    this.ping = -1;
  }
  travel(i: number) {
    this.mode = "walk";
    this.hintTime = 0;
    this.h.held.clear();
    this.at = { ...stops[i] };
    this.near = i;
    this.path = [];
    this.face = "up";
    this.idle = this.speed = this.skid = this.poseTime = 0;
    this.cameraAt = { ...this.at };
    this.follow(1, true);
    this.bird = { x: this.at.x - 78, y: this.at.y - 120 };
    this.say(names[i] + "   •   E to explore");
    this.remember();
    this.syncMusic();
    this.h.refresh();
  }
  update(_: number, ms: number) {
    if (!this.h.active() || this.h.paused()) return;
    this.acc += Math.min(100, ms) / 1000;
    while (this.acc >= 1 / 60) {
      this.step(1 / 60);
      this.acc -= 1 / 60;
    }
  }
  step(dt: number) {
    this.clock += dt;
    if (this.mode !== "walk") return;
    if (this.trick>=0 && this.clock<this.trickUntil && this.trickBeat<4 &&
        this.clock>=this.trickUntil-2.4+this.trickBeat*0.52) {
      const beat=this.trickBeat++;
      if (this.trick===2) this.h.sound("pulse"+beat,.32);
      if (this.trick===0) this.h.sound(["elephant","peacock","lion","bull"][beat],.32);
    }
    if (this.pending >= 0) {
      if ((this.lock -= dt) <= 0) {
        let i = this.pending;
        this.pending = -1;
        this.remember();
        this.h.enter(i);
      }
      return;
    }
    for (const k of [
      "skid",
      "turn",
      "poseTime",
      "paintTime",
      "hintTime",
      "fx",
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    let held = this.h.held,
      x = +held.has("right") - +held.has("left"),
      y = +held.has("down") - +held.has("up");
    if (x || y) this.path = [];
    let target = this.path[0];
    if (target) {
      x = target.x - this.at.x;
      y = target.y - this.at.y;
    }
    const len = Math.hypot(x, y),
      old = this.at,
      was = this.speed;
    if (len > 0.001) {
      this.idle = 0;
      this.poseTime = this.skid = 0;
      const facing =
        Math.abs(x) >= Math.abs(y)
          ? x > 0
            ? "right"
            : "left"
          : y > 0
            ? "down"
            : "up";
      if (this.face !== facing) this.turn = 0.12;
      this.face = facing;
      const desired = held.has("sprint")
        ? 320
        : held.has("walk") || this.speed < 150
          ? 150
          : 230;
      this.speed = Math.min(desired, this.speed + dt * 1570);
      const scale = (this.speed * dt) / len;
      if (target) {
        if (scale >= 1) {
          this.at = { ...target };
          this.path.shift();
        } else this.at = { x: old.x + x * scale, y: old.y + y * scale };
      } else this.at = slide(old, x * scale, y * scale);
      const moved = distance(old, this.at);
      this.stride += moved / 19;
      if (!moved) this.speed = 0;
      if (
        pools.some((p) => distance(p, this.at) < 52) &&
        moved &&
        this.fx <= 0
      ) {
        this.fx = 0.34;
        this.say("Splash", 0.48);
      }
      if (this.clock - this.lastSave > 0.45) this.remember();
    } else {
      if (target) this.path.shift();
      if (was) {
        this.skid = was > 210 ? 0.19 : 0;
        this.remember();
      }
      this.speed = 0;
      this.idle += dt;
    }
    const next = this.find();
    if (next !== this.near) {
      this.near = next;
      this.syncMusic();
      if (next >= 0) {
        this.say(
          this.close && this.state(next)==="restored"
            ? "Chotu   •   "+houses[next].lobby.keeper+" is home! Try "+tricks[next]+" with G."
            : this.close && this.state(next) === "painted"
            ? "Chotu   •   This way, Meera!"
            : names[next] + "   •   E to explore",
          2.5,
        );
        if (this.close && this.state(next) === "painted")
          this.h.sound("chotu-3", 0.22);
      }
    }
    this.follow(dt);
    if (
      this.wash &&
      this.home < 6 &&
      Math.abs(stops[this.home].x - this.cameraAt.x) < 550 &&
      Math.abs(stops[this.home].y - 150 - this.cameraAt.y) < 300
    )
      this.wash = Math.max(0, this.wash - dt);
    let perch = this.hintTime ? this.ping : this.near;
    let aim =
      perch >= 0
        ? {
            x: stops[perch].x + (perch === 9 ? 44 : 93),
            y: stops[perch].y - (perch === 9 ? 98 : 178),
          }
        : {
            x: this.at.x + (this.face === "left" ? 63 : -63),
            y: this.at.y - 81,
          };
    let gap = distance(aim, this.bird),
      k = Math.min(
        1,
        dt * (perch >= 0 ? 6 : 4),
        (dt * 650) / Math.max(0.01, gap),
      );
    this.bird.x += (aim.x - this.bird.x) * k;
    this.bird.y += (aim.y - this.bird.y) * k;
    this.rest = gap;
    let ds = document.body.dataset;
    ds.laneX = String(Math.round(this.at.x));
    ds.laneY = String(Math.round(this.at.y));
    ds.near = String(this.near);
    ds.moving = String(this.speed > 0);
    let id = [
      this.near,
      this.until > this.clock ? this.caption : "",
      this.hintTime > 0,
    ].join("/");
    if (id !== this.lastUI) {
      this.lastUI = id;
      this.h.refresh();
    }
  }

  open(m: UI) {
    if(this.mode==="mirror") {
      this.portraits.forEach(p=>p.width=p.height=0);
      this.portraits=[];
    }
    this.tricksOpen=false;
    this.mode = m;
    this.cursor = 0;
    if(m==="mirror"){
      this.cursor=designs.indexOf(this.h.save.wardrobe.equipped);
      this.previewScarves();
    }
    this.exhibit = 0;
    this.h.held.clear();
    this.path = [];
    this.speed = 0;
    if (m === "room") {
      this.h.save.visited |= 1 << this.current;
      this.remember();
      this.animate(12);
    }
    this.syncMusic();
    this.h.refresh();
  }
  get options(): [string, string][] {
    const i = this.current;
    if(this.mode==="mirror")return designs.map(id=>[
      scarves[id]+(this.h.save.wardrobe.equipped===id?" ✓":!this.owns(id)?" · Locked":""),"wear-"+id
    ]);
    if(this.mode==="textiles"){
      const pages:[string,string][]=[];
      if(regional && this.notes.length>2)for(let i=0;i<this.notes.length;i+=2)pages.push([""+(i/2+1),"leaf"+(i/2)]);
      return [...pages,["Heritage journal","journal"]];
    }
    if (this.mode === "map")
      return names.map((n, j) => [
        n + (this.preview && j > 0 && j < 6 ? " · Future chapter" : ""),
        "warp" + j,
      ]);
    if (this.mode === "emotes") {
      const options: [string,string][] = this.tricksOpen
        ? this.knownTricks.map(i=>[tricks[i],"trick"+i])
        : gestures.map((n,j)=>[n,"gesture"+j]);
      if(this.knownTricks.length)options.push([this.tricksOpen?"Meera":"Chotu","swapWheel"]);
      return options;
    }
    if (this.mode === "journal")
      return houses.map((h, j) => [
        this.state(j) === "restored" ? h.place : "◇ " + h.state,
        "card" + j,
      ]);
    if (this.mode === "room")
      return [
        ["Next exhibit", "exhibit"],
        ["Door", "door"],
        ["Outside", "close"],
      ];
    if (this.mode === "notes") return [["Close", "close"]];
    if (this.mode !== "place") return [];
    if (i === 6)
      return [
        ["Journal desk", "journal"],
        ["Map board", "map"],
        ["Settings", "settings"],
        ...(this.wardrobe?[["Wardrobe mirror","mirror"] as [string,string]]:[]),
      ];
    if (i === 7){
      const opts:[string,string][]=[[this.allowed(6) ? "Open with Sunbeam" : "Examine seal", "door"]];
      if(wingEnabled&&this.allowed(6)&&!this.preview)opts.push([this.h.save.stamps.includes("5/wing")?"Sky Library ✓":"Sky Library · Sunbeam wing","wing"]);
      return opts;
    }
    if (i === 8)
      return [
        ["High-five", "five"],
        ["Next goal", "goal"],
      ];
    if (i === 9) return [["Read notes", "notes"]];
    return [
      ...(this.preview && i !== 0
        ? []
        : [["Culture lobby", "room"] as [string, string]]),
      [
        this.allowed(i)
          ? this.state(i) === "restored"
            ? "Replay chapter"
            : "Chapter door"
          : "Examine lock",
        "door",
      ],
    ];
  }
  get lockLabel() {
    if (this.preview) return "Future chapter";
    const i = powers(this.h.save).indexOf(false);
    return i < 0 ? "" : houses[i].icon + "   Requires " + shimmers[i];
  }
  command(a: string): void {
    if (!a || this.pending >= 0) return;
    if(a==="wing"&&this.mode==="place"&&this.current===7&&this.options.some(o=>o[1]==="wing")){
      this.open("walk");this.remember();this.h.enterWing();return;
    }
    if(this.wardrobe){
      if(this.mode==="textiles"&&a.startsWith("leaf")){
        this.cursor=Number(a.slice(4));
        return this.h.refresh();
      }
      if(this.mode==="mirror" && (a==="previous"||a==="next")){
        const n=Math.ceil(designs.length/3);
        this.selectPage(((this.page/3+(a==="next"?1:n-1))%n)*3);
        return this.h.refresh();
      }
      if(a==="mirror" && this.mode==="place" && this.current===6)return this.open("mirror");
      if(a==="textiles" && this.mode==="journal")return this.open("textiles");
      if(this.mode==="mirror" && a.startsWith("wear-")){
        const id=designs.find(id=>a==="wear-"+id);
        if(!id)return;
        this.selectPage(designs.indexOf(id));
        if(equip(this.h.save,id)){
          this.h.wear();
          this.remember();
          this.h.sound("ui",.28);
        }
        return this.h.refresh();
      }
    }
    if (a === "close") {
      this.open("walk");
      return;
    }
    if (a === "map" || a === "journal" || a === "emotes" || a === "notes") {
      if (a === "journal") this.animate(8);
      this.open(this.mode === a ? "walk" : a);
      return;
    }
    if (a === "goal") {
      this.open("walk");
      this.ping = this.home;
      this.hintTime = 6;
      this.say("Chotu   •   " + this.goalText, 6);
      this.h.sound("chotu-3", 0.28);
      return;
    }
    if (a === "five") {
      this.open("walk");
      this.animate(15);
      this.bird = { x: this.at.x + 34, y: this.at.y - 92 };
      this.say("Chotu   •   We make a good team!");
      this.h.sound("chotu-4", 0.35);
      return;
    }
    if (a === "settings") {
      this.open("walk");
      this.h.settings();
      return;
    }
    if (a === "room") {
      if (!this.preview || !this.current) this.open("room");
      return;
    }
    if (a === "exhibit") {
      this.exhibit = 1 - this.exhibit;
      if(this.mode==="room"&&this.exhibit===1)this.unlock(this.current);
      return;
    }
    if (a === "door") {
      const i = this.current;
      this.open("walk");
      if (!this.allowed(i === 7 ? 6 : i)) {
        this.animate(13);
        miss("door");this.say(this.lockLabel);
        return;
      }
      this.pending = i;
      this.lock = 0.48;
      this.animate(12, 0.6);
      this.h.sound("door");
      return;
    }
    if (a.startsWith("warp")) return this.travel(+a.slice(4));
    if(a==="swapWheel"){
      this.tricksOpen=!this.tricksOpen;
      this.cursor=0;
      this.h.refresh();
      return;
    }
    if(a.startsWith("trick")){
      const i=Number(a.slice(5));
      if(!this.knownTricks.includes(i))return;
      this.open("walk");
      this.trick=i;this.trickUntil=this.clock+2.4;this.trickBeat=0;
      this.h.sound("chotu-3",.26);
      const found=this.near===i&&this.unlock(i);
      this.say("Chotu   •   "+tricks[i]+(found?"   •   Secret found! "+names[i]+" outfit unlocked.":""),found?4:2.4);
      return;
    }
    if (a.startsWith("gesture")) {
      this.open("walk");
      this.animate(+a.slice(7), 1.8);
      this.say(gestures[this.pose], 1.65);
      return;
    }
    if (a.startsWith("card")) {
      this.cursor = +a.slice(4);
      this.h.refresh();
      return;
    }
    if (this.mode !== "walk") {
      let opts = this.options;
      if (a === "use") return this.command(opts[this.cursor][1]);
      if (["left", "right", "up", "down"].includes(a)) {
        this.selectPage((this.cursor+(a==="left"||a==="up"?-1:1)+opts.length)%opts.length);
        this.h.refresh();
      }
      return;
    }
    if (a === "use") {
      if (this.near < 0)
        {miss("distance");return this.say("Move closer to a door • M opens the map");}
      this.current = this.near;
      this.animate(this.current === 9 ? 8 : 13);
      this.open(this.current === 9 ? "notes" : "place");
    }
  }
  topOfPlate(i: number) {
    return Math.max(
      this.cameraAt.y - 306 / this.zoom,
      stops[i].y - (i === 9 ? 135 : i === 8 ? 311 : 278),
    );
  }
  point(px: number, py: number) {
    if (this.mode !== "walk" || this.pending >= 0) return;
    let p = {
      x: (px - 640) / this.zoom + this.cameraAt.x,
      y: (py - 360) / this.zoom + this.cameraAt.y,
    };
    const plate = stops.findIndex(
      (q, j) =>
        distance(q, this.at) <= hub.tile * 4 &&
        Math.abs(q.x - p.x) <= 108 &&
        Math.abs(p.y - this.topOfPlate(j) - 5) <= 32,
    );
    if (plate >= 0) return this.walk(stops[plate]);
    let i = stops.findIndex(
      (q, j) =>
        Math.abs(q.x - p.x) < (j === 9 ? 65 : 163) &&
        p.y > q.y - (j === 9 ? 142 : 300) &&
        p.y <= q.y + 19,
    );
    if (i >= 0) {
      if (i === this.near) return this.command("use");
      this.walk(stops[i]);
      return;
    }
    this.walk({
      x: clamp(p.x, 68, hub.width - 68),
      y: clamp(p.y, 68, hub.height - 68),
    });
  }
  ui() {
    const b = this.h.btn,
      i = this.current,
      s = this.mode;
    let ds = document.body.dataset;
    ds.state = s;
    ds.part = "lane";
    ds.houses = houses.map((_, j) => this.state(j)).join(",");
    const cap = this.until > this.clock ? this.caption : "";
    const title =
      '<div class="lane-title"><small>Journal Lane' +
      (this.preview ? "   /   Preview" : "") +
      "</small><br>" +
      powers(this.h.save).filter(Boolean).length +
      " / 6 scrolls</div>";
    if (s === "walk")
      return (
        title +
        '<div class="bottom">' +
        b("Map  M", "map") +
        b("Journal  Tab", "journal") +
        b("Emote  G", "emotes") +
        b("Chotu  H", "goal") +
        (this.near >= 0 ? b(names[this.near] + "  E", "use", true) : "") +
        "</div>" +
        (cap ? '<div class="lane-caption" role="status">' + cap + "</div>" : "")
      );
    if(s==="mirror" && regional){
      const buttons=this.options.slice(this.page,this.page+3).map(([l,a],j)=>b(l.replace(" · Locked"," ◇"),a,j+this.page===this.cursor)).join("");
      return '<div class="bottom">'+b("‹","previous")+buttons+b("›","next")+b("Back  Esc","close")+'</div>';
    }
    let options = this.options
      .map(([l, a], j) => b(l, a, j === this.cursor))
      .join("");
    let close = b("Back  Esc", "close");
    if(s==="mirror")return '<div class="bottom">'+options+close+'</div>';
    if (s === "room") return '<div class="bottom">' + options + "</div>";
    if (s === "emotes")
      return (
        '<div class="lane-wheel">' +
        this.options
          .map(
            ([l, a], j) =>
              '<span style="left:' +
              (50 + 19 * Math.sin((j * 2 * Math.PI) / this.options.length)) +
              "%;top:" +
              (50 - 28 * Math.cos((j * 2 * Math.PI) / this.options.length)) +
              '%">' +
              b(l, a, j === this.cursor) +
              "</span>",
          )
          .join("") +
        '<span style="left:50%;top:50%">' +
        close +
        "</span></div>"
      );
    let titleText =
      s === "map"
        ? "Dadu’s map board"
        : s === "journal"
          ? "Heritage journal"
          : s === "notes"
            ? "Keeper notes"
            : names[i];
    let body = "";
    if(s==="textiles"){
      titleText="Gifts from the Keepers";
      const first=regional&&this.cursor*2<this.notes.length?this.cursor*2:0;
      body=this.notes.slice(first,first+2).map(id=>{
        const i=regionOf(id);
        const extra=regional&&i>=0?(this.owns(suit(regions[i]))?" · Lane outfit earned":" · Visit both exhibits for the outfit"):"";
        return "<b>"+scarves[id]+extra+"</b><br>"+messages[id];
      }).join("<br><br>") || "Complete Hampi to receive your first scarf.";
      body+="<br><br>Change scarves at the wardrobe mirror in Dadu’s study.";
    }
    if (s === "place") {
      if (i < 6)
        body =
          houses[i].place +
          "   •   " +
          (this.allowed(i)
            ? this.state(i) === "restored"
              ? "Restored"
              : "Chapter available"
            : this.lockLabel);
      else
        body =
          i === 7
            ? this.allowed(6)
              ? "Six scrolls   •   Sunbeam ready"
              : this.preview
                ? "Future chapter"
                : "Sealed   •   Collect all six scrolls"
            : i === 8
              ? this.goalText
              : "Read the journal, visit the map board or adjust your settings.";
    }
    if(s==="place" && i<6 && this.state(i)==="restored")
      body+="<br>Neighbour   •   "+this.local(i);
    if (s === "map")
      body =
        "Choose a destination to travel. Locked doors still welcome visitors outside.";
    if (s === "journal") {
      const h = houses[this.cursor];
      body =
        this.state(this.cursor) === "restored"
          ? h.lobby.keeper +
            "   •   " +
            h.power +
            "<br>" +
            (this.cursor
              ? h.lobby.card + " " + h.lobby.story
              : story.note +
                "<br>" +
                story.card.fact +
                " " +
                story.card.fiction +
                " " +
                story.card.action +
                "<br>Sky relics   •   " +
                ((this.h.save.relics & 1) + (this.h.save.relics >> 1)) +
                " / 2") +
            '   <a target="_blank" rel="noopener" href="' +
            h.lobby.source +
            '">Explore ' +
            h.place +
            " ↗</a>"
          : "This card is waiting for the " + h.place + " scroll.";
      body +=
        "<br>Culture lobbies visited   •   " +
        houses.filter((_, j) => this.h.save.visited & (1 << j)).length +
        " / 6";
      body+=stampPage(this.cursor,this.h.save.stamps);
    }
    if (s === "notes")
      body =
        houses
          .map((h, j) =>
            this.state(j) === "restored"
              ? "<b>" + h.lobby.keeper + "</b>   " + h.note
              : "",
          )
          .filter(Boolean)
          .join("<br>") ||
        "Dadu   •   Your first letter will arrive from Karnataka.";
    return (
      '<section class="panel lane-panel"><small>Journal Lane   •   ↑ ↓ choose   /   E select</small><h2>' +
      titleText +
      "</h2><p>" +
      body +
      '</p><div class="row">' +
      options +
      (s === "journal" ? b("Replay & cards", "shelf") : "") +
      (s === "journal" && this.wardrobe ? b("Scarf notes  N","textiles") : "") +
      (s === "notes" ? "" : close) +
      "</div></section>"
    );
  }

  travelArt() {
    return houses.map((h, i) => h.facade[this.state(i)]);
  }
  warmTravel(c: CanvasRenderingContext2D) {
    const stop = stops[this.home];
    const zoom = this.quiet ? 1 : 1.1;
    this.draw(c, {
      x: clamp(stop.x, 640 / zoom, hub.width - 640 / zoom),
      y: clamp(stop.y - 75, 360 / zoom, hub.height - 360 / zoom),
    }, zoom);
    c.getImageData(0, 0, 1, 1);
  }
  draw(c: CanvasRenderingContext2D, camera = this.cameraAt, zoom = this.zoom) {
    const { images: im, sprite } = this.h,
      t = this.quiet ? 0 : this.clock;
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
    const oval = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, w, h, 0, 0, 7);
      c.fill();
    };
    const panel = (
      x: number,
      y: number,
      w: number,
      h: number,
      color = "#0b2429ef",
      stroke = "#d7b36d",
    ) => {
      c.beginPath();
      c.roundRect(x, y, w, h, 11);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 1.6;
      c.strokeStyle = stroke;
      c.stroke();
    };
    const label = (
      s: string,
      x: number,
      y: number,
      size = 20,
      col = "#fff1ce",
    ) => {
      c.font = "bold " + size + "px Georgia,Segoe UI Symbol";
      c.textAlign = "center";
      c.lineWidth = 3;
      c.strokeStyle = "#142327";
      c.strokeText(s, x, y);
      c.fillStyle = col;
      c.fillText(s, x, y);
    };
    const light = (x: number, y: number, r: number) => {
      c.globalCompositeOperation = "lighter";
      c.drawImage(im.glow, x - r / 2, y - r / 2, r, r);
      c.globalCompositeOperation = "source-over";
    };
    const keeper = (i: number, x: number, y: number, h: number) => {
      if (!i) {
        sprite("guideIdle", x, y, h);
        return;
      }
      const img = i === 2 ? im.opponents : im.lanekeepers,
        j = [0, 0, 0, 1, 2, 3][i],
        w = img.width / 2,
        r = img.height / 2;
      c.drawImage(
        img,
        w * (j % 2),
        r * Math.floor(j / 2),
        w,
        r,
        h * -0.5 + x,
        y - h,
        h,
        h,
      );
    };
    const frame = (
      n: number,
      x: number,
      y: number,
      height: number,
      motion = false,
      mirror = false,
    ) => {
      let img = motion ? im.meeralane : im.meeramotes,
        w = img.width / 4,
        h = img.height / (motion ? 3 : 4),
        width = (height * w) / h;
      c.save();
      c.translate(x, y);
      if (mirror) c.scale(-1, 1);
      c.drawImage(
        img,
        (n % 4) * w,
        Math.floor(n / 4) * h,
        w,
        h,
        -width / 2,
        -height,
        width,
        height,
      );
      c.restore();
    };
    const hero = (x: number, y: number) => {
      oval(x, y, 32, 8, "#071b29aa");
      if (this.reward === 2 && this.clock < 2 && !this.speed) {
        const img = im.stance;
        c.drawImage(
          img,
          0,
          0,
          img.width / 2,
          img.height / 2,
          x - 65,
          y - 116,
          130,
          120,
        );
        return;
      }
      let idle = profile.capture ? 0 : this.idle,
        variation =
          idle >= 20
            ? 11
            : idle >= 6 && (idle - 6) % 3.5 < 2.4
              ? [7, 8, 9, 10][Math.floor((idle - 6) / 3.5) % 4]
              : -1;
      let pose = this.poseTime > 0 ? this.pose : variation;
      if (pose >= 0) {
        const rise = this.quiet
          ? 0
          : pose === 12 && this.pending >= 0
            ? (1 - this.lock / 0.48) * 22
            : pose === 4
              ? Math.abs(Math.sin(t * 6)) * 12
              : 0;
        frame(pose, x, y + 5 - rise, 112);
        return;
      }
      let stairs = this.near >= 0 && y < stops[this.near].y + 20;
      let dir = this.face === "up" ? 4 : this.face === "down" ? 0 : 8;
      let step = this.speed
        ? Math.floor(this.stride * (stairs ? 1.25 : 1)) % 4
        : 1;
      let bob = this.quiet
        ? 0
        : this.speed
          ? Math.abs(Math.sin(this.stride * 1.57)) * (stairs ? 5 : 2)
          : Math.sin(t * 2) * 1.5;
      if (this.skid && !this.quiet)
        oval(x, y, 34 + this.skid * 48, 4, "#d7e1d943");
      frame(
        dir + step,
        x,
        y + 4 - bob,
        111 - (this.skid || this.turn ? 5 : 0),
        true,
        this.face === "left",
      );
    };
    c.save();
    if(this.mode==="mirror"){
      c.drawImage(im.journal,0,0,1280,720);
      c.fillStyle="#091b22ba";c.fillRect(0,0,1280,720);
      panel(99,81,1082,503,"#0a2529ef");
      label("Dadu’s study   •   Wardrobe mirror",640,129,32,"#ffda85");
      designs.slice(this.page,this.page+3).forEach((id,i)=>{
        const x=321+i*319, selected=this.cursor===this.page+i;
        c.save();
        c.beginPath();c.ellipse(x,321,119,158,0,0,Math.PI*2);
        c.fillStyle=selected?"#624039":"#14333b";c.fill();
        c.strokeStyle=selected?"#ffd576":"#9a8051";c.lineWidth=selected?4:2;c.stroke();
        if(!this.owns(id))c.globalAlpha=.22;
        c.drawImage(this.portraits[i],x-99,186,198,264);
        c.restore();
        label(scarves[id]+(id===this.h.save.wardrobe.equipped?"   ✓":""),x,512,24,selected?"#ffdc8a":"#fff2dd");
      });
      const id=designs[this.cursor];
      const region=regionOf(id);
      const hint=isSuit(id)?"After the chapter, see both exhibits in "+names[region]+" or try Chotu’s "+tricks[region]+" there.":
        id==="nalanda"?"Collect all six scrolls to unlock this scarf.":"Complete "+houses[Math.max(0,region)].place+" to unlock this scarf.";
      if(regional)label((this.page/3+1)+" / "+Math.ceil(designs.length/3),1100,129,20,"#ffda85");
      label(!this.owns(id)?hint:
        "A / D to choose    •    E to wear    •    Esc to leave",640,554,20);
      if(reviewMode)label("Textile preview   •   Needs cultural review",640,614,18);
      c.restore();return;
    }
    if (this.visiting) {
      const i = this.current,
        h = houses[i],
        room = h.lobby;
      c.drawImage(im.hall, 0, 0, 1280, 720);
      c.fillStyle = "#081927a6";
      c.fillRect(0, 0, 1280, 720);
      panel(72, 104, 1136, 438, "#101c25eb", tints[i]);
      label(h.state + "   /   " + h.place, 640, 69, 34, tints[i]);
      panel(103, 138, 274, 360, "#321d24", tints[i]);
      keeper(i, 240, 444, 274);
      label(room.keeper, 240, 478, 22);
      panel(401, 138, 768, 360);
      const art = im[room.exhibits[this.exhibit]];
      let sw = Math.min(art.width, art.height * 2.66),
        sh = Math.min(art.height, art.width / 2.66);
      c.drawImage(
        art,
        (art.width - sw) / 2,
        (art.height - sh) / 2,
        sw,
        sh,
        418,
        151,
        735,
        272,
      );
      label(
        this.wardrobe&&regional&&this.state(i)==="restored"?
          (this.owns(suit(regions[i]))?"Keeper Bond   •   "+names[i]+" outfit earned":"Next exhibit   •   Earn a Keeper Bond"):
          this.exhibit ? "From the journal" : "Regional collection",
        785,
        463,
        20,
        tints[i],
      );
      frame(8, 156, 627, 128);
      const text =
        this.state(i) === "restored"
          ? room.card
          : "Heritage Card   •   Earn " + h.power + " to reveal it.";
      const lines = text.match(/.{1,82}(?:\s|$)/g) || [text];
      lines.forEach((l, j) => label(l, 687, 574 + j * 26, 20));
      label(
        "♪   " +
          h.place +
          "   •   " +
          (this.h.save.mute ? "Muted" : "Regional theme"),
        640,
        635,
        16,
      );
      c.restore();
      return;
    }
    c.translate(640, 360);
    c.scale(zoom, zoom);
    c.translate(-camera.x, -camera.y);
    c.drawImage(im.laneground, 0, 0, hub.width, hub.height);
    c.save();
    c.translate(hub.banyan.x, hub.banyan.y - 12);
    c.scale(1, 0.52);
    c.strokeStyle = "#ffdf9f99";
    c.lineWidth = 3;
    for (const r of [182, 190, 261, 270]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = "#ef914e70";
    for (let j = 0; j < 24; j++) {
      c.rotate(Math.PI / 12);
      c.fillStyle = "#ef914e70";
      c.beginPath();
      c.ellipse(225, 0, 35, 13, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      oval(225, 0, 6, 6, "#ffeab4bf");
    }
    c.restore();
    for (const [u, v] of [
      [835, 594],
      [1590, 710],
      [910, 1070],
      [1608, 1210],
      [327, 1104],
      [935, 353],
      [1520, 358],
      [2082, 572],
      [2024, 1140],
      [405, 505],
    ]) {
      oval(u, v, 46, 13, "#091421aa");
      sprite("bush", u - 18, v, 60, 85);
      line(u, v, u, v - 77, "#3f2721", 9);
      oval(u, v - 74, 12, 19, "#ffad34");
      oval(u, v - 93, 19, 6, "#663e26");
      light(u, v - 74, 97);
      for (let j = 0; j < 5; j++)
        oval(
          u + 3 * Math.sin(t + j),
          v + 12 + j * 6,
          14 - j * 2,
          2,
          "#ffb55959",
        );
    }
    for (const p of pools) {
      oval(p.x, p.y, 74, 25, "#65889e66");
      oval(p.x, p.y, 55, 17, "#869bae39");
      line(p.x - 37, p.y - 6, p.x + 26, p.y - 7, "#ffe8ae80");
    }
    let sorted = stops.map((q, i) => ({ i, y: walls[i].b }));
    sorted.push({ i: -1, y: this.at.y });
    for (let { i } of sorted.sort((a, b) => a.y - b.y)) {
      if (i < 0) {
        hero(this.at.x, this.at.y);
        continue;
      }
      let { x, y } = stops[i];
      if (
        Math.abs(x - camera.x) > 940 ||
        y - camera.y > 820 ||
        camera.y - y > 430
      )
        continue;
      c.save();
      if (
        this.at.y <= walls[i].t &&
        this.at.y > y - 335 &&
        Math.abs(this.at.x - x) < (i === 9 ? 60 : 186)
      )
        c.globalAlpha = 0.47;
      oval(x, y - 43, i === 9 ? 54 : 190, i === 9 ? 16 : 47, "#06122585");
      if (i === 9) {
        line(x - 32, y - 98, x - 32, y - 16, "#693f27", 10);
        line(x + 32, y - 98, x + 32, y - 16, "#693f27", 10);
        panel(x - 55, y - 109, 110, 68, "#613721");
        for (let j = 0; j < 3; j++) {
          c.fillStyle = "#ead19b";
          c.fillRect(x - 43 + j * 32, y - 99 + j * 3, 25, 36);
          for (let k = 0; k < 4; k++)
            line(
              x - 39 + j * 32,
              y - 90 + k * 5 + j * 3,
              x - 24 + j * 32,
              y - 90 + k * 5 + j * 3,
              "#8a4c2b",
              1,
            );
        }
      } else {
        const state =
          i < 6
            ? this.state(i)
            : i === 7 && !this.allowed(6)
              ? "sketched"
              : "restored";
        const id =
          i < 6
            ? houses[i].facade[state]
            : ["studyhouse", "gatehub", "treehub"][i - 6];
        const w = i === 8 ? 435 : i === 6 ? 404 : i === 7 ? 323 : 368,
          height = i === 8 ? 362 : i === 7 ? 310 : i === 6 ? 302 : 304;
        const draw = (id: string) =>
          c.drawImage(im[id], x - w / 2, y - height - 15, w, height);
        for (const side of [-1, 1])
          sprite("bush", x + side * (w / 2 - 8), y - 29, 78, 92, 0, side > 0);
        if (i === 7 && state === "sketched") {
          if (!this.art.has(id)) {
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = height;
            const g = canvas.getContext("2d")!;
            g.filter = "brightness(.55) saturate(.6)";
            g.drawImage(im[id], 0, 0, w, height);
            this.art.set(id, canvas);
          }
          c.drawImage(this.art.get(id)!, x - w / 2, y - height - 15);
        } else if (
          i < 6 &&
          ((this.paintTime && i === this.reward) ||
            (this.wash && i === this.home)) &&
          !this.quiet
        ) {
          draw(
            i === this.reward
              ? houses[i].facade.painted
              : houses[i].facade.sketched,
          );
          c.save();
          c.beginPath();
          c.rect(
            x - w / 2,
            y - 340,
            w * (1 - (i === this.reward ? this.paintTime : this.wash) / 0.8),
            360,
          );
          c.clip();
          draw(id);
          c.restore();
        } else draw(id);
        if (state !== "sketched") {
          light(x, y - 77, 149 + Math.sin(t * 4 + i) * 8);
          for (let side of [-1, 1]) {
            let u = x + side * (i === 8 ? 146 : 138),
              v = y - 114;
            line(u, v, u, y - 30, "#694229", 6);
            oval(u, v, 9, 16, "#ffb449");
            light(u, v, 99);
          }
        }
        if (i < 6 && state === "restored") {
          keeper(i, x - 108, y - 3, i === 3 ? 80 : 110);
          // Portraits from the existing reunion painting, one per home.
          const portrait=im.reunion;
          if(portrait?.naturalWidth){
            const [u,v]=[[92,144],[163,150],[118,118],[92,225],[577,155],[613,119]][i];
            const size=portrait.width/640;
            c.save();
            c.beginPath();c.arc(x+105,y-52,29,0,Math.PI*2);
            c.strokeStyle="#ffd58b";c.lineWidth=5;c.stroke();c.clip();
            c.drawImage(portrait,(u-26)*size,(v-26)*size,52*size,52*size,x+76,y-81,58,58);
            c.restore();
          }
          panel(x + 95, y - 232, 43, 84, "#921f36");
          sprite("scroll", x + 116, y - 164, 46);
        }
        if (i === 7)
          for (let j = 0; j < 6; j++) {
            let a = (j * Math.PI) / 3;
            oval(
              x + 64 * Math.cos(a),
              y - 138 + 64 * Math.sin(a),
              7,
              7,
              powers(this.h.save)[j] ? tints[j] : "#1a1525",
            );
          }
      }
      c.restore();
    }
    if (this.path.length) {
      let a = this.at;
      for (let p of this.path) {
        let n = distance(a, p) / 22;
        for (let j = 1; j < n; j++)
          oval(
            a.x + ((p.x - a.x) * j) / n,
            a.y + ((p.y - a.y) * j) / n,
            3,
            2,
            "#fed78b",
          );
        a = p;
      }
      oval(a.x, a.y, 8, 5, "#fff2a2");
    }
    if (this.fx && !this.quiet) {
      c.beginPath();
      c.ellipse(
        this.at.x,
        this.at.y,
        38 - this.fx * 61,
        12 - this.fx * 20,
        0,
        0,
        7,
      );
      c.strokeStyle = "#c2eeff";
      c.stroke();
    }
    let { x, y } = this.at;
    if (this.reward >= 0 && this.clock < 2) {
      let i = this.reward,
        k = this.quiet ? 0.5 : this.clock / 2;
      if (i === 3) sprite("vine", x + 35, y, 94 * k + 38, 60);
      else if (i === 4)
        for (let j = -1; j <= 1; j++)
          line(
            x + j * 25,
            y - 54 + 12 * Math.sin(k * 15 + j),
            x + j * 42,
            y - 163,
            tints[i],
            2,
          );
      else if (i === 5) {
        light(x, y - 85, 190 + 85 * Math.sin(k * Math.PI));
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4 + k;
          line(
            x + Math.cos(a) * 31,
            y - 85 + Math.sin(a) * 31,
            x + Math.cos(a) * 83,
            y - 85 + Math.sin(a) * 83,
            tints[i],
            2,
          );
        }
      } else if (i === 2) {
        c.beginPath();
        c.arc(x, y - 55, 69, k * 6, k * 6 + 2.5);
        c.lineWidth = 4;
        c.strokeStyle = tints[i];
        c.stroke();
      } else if (!i) {
        c.strokeStyle = "#ffdb92";
        c.lineWidth = 3;
        for (let j = 0; j < 3; j++) {
          c.beginPath();
          c.arc(x, y - 61, 20 + ((k * 135 + j * 32) % 96), 0, Math.PI * 2);
          c.stroke();
        }
      } else
        for (let j = 0; j < 3; j++) {
          c.beginPath();
          c.ellipse(
            x,
            y - 8,
            24 + k * 50 + j * 14,
            9 + k * 19 + j * 6,
            0,
            0,
            7,
          );
          c.strokeStyle = tints[i];
          c.stroke();
        }
      label(houses[i].icon, x, y - 137, 37, tints[i]);
    }
    const high = this.poseTime && this.pose === 15;
    const playing=this.trick>=0 && this.clock<this.trickUntil;
    if(playing){
      const i=this.trick, k=this.quiet?.5:1-(this.trickUntil-this.clock)/2.4;
      const a=k*Math.PI*4, bx=x+64, by=y-137;
      const px=bx+(i===5?Math.cos(a)*42:0), py=by+(i===4?Math.abs(Math.sin(a))*25:i===5?Math.sin(a)*28:Math.sin(a)*7);
      if(i===1 || i===5)for(let j=0;j<3;j++){
        const r=12+((k*110+j*18)%54);
        c.strokeStyle=i===1?"#92efff":"#ffda70";c.lineWidth=2;
        c.beginPath();c.ellipse(bx,by+18,r,i===1?r*.32:r,0,0,Math.PI*2);c.stroke();
      }
      if(i===3)for(let j=0;j<10;j++)light(bx+55*Math.cos(a+j*2),by+42*Math.sin(j*3+a*.5),24);
      if(i===0 || i===2)label(i===0?"♫":"♪ ♫",bx,by-64,22,tints[i]);
      sprite(i===0||i===2?"sing":i===4?"perch":"up",px,py,54,undefined,i===4?Math.abs(Math.sin(a))*.85:0);
    } else sprite(
      this.rest < 5 && (this.near >= 0 || this.hintTime > 0)
        ? "perch"
        : Math.sin(t * 16) > 0
          ? "up"
          : "down",
      high ? x + 39 : this.bird.x,
      (high ? y - 73 : this.bird.y) + 4 * Math.sin(t * 3),
      44,
    );
    stops.forEach((q, i) => {
      if (distance(q, this.at) > hub.tile * 4) return;
      let s =
        i < 6
          ? this.preview && i
            ? "Future chapter"
            : this.state(i) === "sketched"
              ? this.lockLabel
              : houses[i].place
          : "";
      const top = this.topOfPlate(i);
      panel(q.x - 108, top - 27, 216, s ? 64 : 39);
      label(names[i], q.x, top, 21);
      if (s) label(s, q.x, top + 23, 15, "#ffd081");
    });
    c.restore();
    if (this.hintTime && this.ping >= 0) {
      let q = stops[this.ping],
        dx = q.x - x,
        dy = q.y - y,
        a = Math.atan2(dy, dx);
      label(
        "◆ " + names[this.ping],
        640 + 447 * Math.cos(a),
        376 + 203 * Math.sin(a),
        21,
        "#ffdf81",
      );
    }
    if (!this.quiet) {
      c.beginPath();
      for (let j = 0; j < 139; j++) {
        let u = (j * 283 + 1320 - ((t * 63) % 1320)) % 1320,
          v = (j * j * 41 + t * 480) % 750;
        c.moveTo(u, v);
        c.lineTo(u - 3, v + 17);
      }
      c.strokeStyle = "#d4f4ff44";
      c.lineWidth = 1.4;
      c.stroke();
    }
    if(this.gift && this.clock>2 && this.mode==="walk" && !this.speed){
      panel(176,91,928,126);
      keeper(this.gift==="nalanda"?5:regionOf(this.gift),245,203,102);
      const [speaker,line]=messages[this.gift].split("   •   ");
      label(speaker+"   •   "+scarves[this.gift]+" scarf received",704,126,22,"#ffdb89");
      const cut=line.lastIndexOf(" ",56);
      label(line.slice(0,cut),704,162,20);
      label(line.slice(cut+1),704,190,20);
    }
  }
}

