import order from "../content/demo-route.json";
import { initial } from "./rules";

type Stop = { name: string; checkpoint: Partial<typeof initial> };
const south = { scroll:true, rivers:true };
const east = { ...south, strength:true, roots:true };
const challenges: Record<string, Stop> = {
  "hampi-pillars": { name:"Hampi pillars", checkpoint:{stage:"pillars"} },
  "boulder-chase": { name:"Boulder chase", checkpoint:{stage:"escape",round:5} },
  "kerala-race": { name:"Kerala boat race", checkpoint:{stage:"kerala",kerala:4,...south} },
  "meghalaya-bridge": { name:"Meghalaya root bridge", checkpoint:{stage:"meghalaya",mountain:6,...south,strength:true} },
  "abhaneri-stealth": { name:"Abhaneri stealth", checkpoint:{stage:"abhaneri",well:8,clues:3,...east} },
  "konark-light": { name:"Konark light puzzle", checkpoint:{stage:"konark",sun:1,...east,strings:true} },
  collector: { name:"The Collector", checkpoint:{stage:"konark",sun:19,...east,strings:true,light:true} },
};
export const demoRoute = order.map(id=>{
  if (!Object.hasOwn(challenges,id)) throw Error("Unknown demo challenge "+id);
  return {id,...challenges[id]};
});
export function demoSave(index:number, settings:typeof initial):typeof initial {
  const {mute,quiet,slow}=settings;
  return {...initial, ...demoRoute[index].checkpoint, mute,quiet,slow,stamps:[],lanePos:{...initial.lanePos}};
}

export const profile = {
  index:-1,
  capture:false,
  debug:false,
  get demo(){return this.index>=0;},
  get current(){return demoRoute[this.index];},
  get next(){return demoRoute[this.index+1];},
};

// Only pace presentation in Capture. Deliver elapsed time to both Phaser
// scenes so a slow display never turns a missed frame into slower gameplay.
export function paceFrames(step:(time:number,delta:number)=>void){
  const frame=1000/60;
  let next=0, last=0;
  return (time:number,delta:number)=>{
    if(!profile.capture){ next=0; step(time,delta); return; }
    if(next && time+0.5<next)return;
    const elapsed=next?time-last:delta;
    last=time;
    next=!next || time-next>=frame ? time+frame : next+frame;
    step(time,elapsed);
  };
}
