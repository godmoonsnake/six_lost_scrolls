import { expect,it } from "vitest";
import { campaignReward, pagesByRegion, restoreStamps, tricks } from "../src/rewards";
import { restore, initial } from "../src/rules";
import { boatBeats, RhythmClock, tapOffset } from "../src/rhythm";
import { timing } from "../src/keralaRules";
import tracks from "../assets/music/tracks.json";
import { readFileSync } from "node:fs";

it("has a distinct permanent entry for every playable challenge",()=>{
 const all=pagesByRegion.flat();
 expect(new Set(all.map(e=>e.id)).size).toBe(54);
 expect(tricks.length).toBe(6);
 for(const e of all)expect(e.label&&e.line&&e.keeper).toBeTruthy();
});
it("never issues another stamp on retries or reload, with or without hints",()=>{
 const run=(hints:number)=>{
  let s={...initial,version:1,hints};
  for(const {region,id} of pagesByRegion.flat()){
   const part=id.split("/")[1];
   const award=campaignReward(s.stamps,region,part)!;
   expect(award.stamp.id).toEqual(id);
   s.stamps=award.stamps;
   const loaded=restore(JSON.stringify(s));
   expect(campaignReward(loaded.stamps,region,part)).toBeUndefined();
   s.stamps=loaded.stamps;
  }
  return s.stamps;
 };
 expect(run(0)).toEqual(run(12));
});
it("rejects unknown events and migrates saves with no ledger",()=>{
 expect(restore(JSON.stringify({...initial,version:1,stamps:undefined})).stamps).toEqual([]);
 expect(restoreStamps(["0/escape","0/escape",99,"0/unknown"])).toEqual(["0/escape"]);
 expect(campaignReward([],5,18)).toBeUndefined();
});
it("uses median tap latency and limits extreme input",()=>{
 expect(tapOffset([0,.03,.03,.13,.03,-.11])).toBeCloseTo(.03);
 expect(tapOffset([.8,.9,.8,.9])).toBe(.16);
 expect(tapOffset([.01,.05])).toBe(0);
});
it("resumes the audio clock without counting paused seconds",()=>{
 let now=12;
 const clock=new RhythmClock(()=>now);
 clock.reset();now+=.75;clock.pause();now+=10;clock.pause();
 expect(clock.elapsed).toBe(.75);
 clock.resume();now+=.5;expect(clock.elapsed).toBe(1.25);
});
it("grades the same tap sequence at 30 and 60 fps including the tempo change",()=>{
 function replay(fps:number){
  let now=0;const clock=new RhythmClock(()=>now);clock.reset();
  return Array.from({length:48},(_,i)=>{
   const beat=i+1;
   const t=Math.min(32.32,beat)*.59+Math.max(0,beat-32.32)*.49+[0,.12,.23][i%3];
   while(now+1/fps<t){now+=1/fps;void clock.elapsed;}
   now=t+.04;
   return timing(boatBeats(clock.elapsed-.04,1)-beat);
  });
 }
 expect(replay(30)).toEqual(replay(60));
 expect(replay(30).slice(0,3)).toEqual([2,1,0]);
});
it("includes all fourteen replacement tracks",()=>{
 expect(Object.keys(tracks)).toHaveLength(14);
 for(const id of Object.keys(tracks)) expect(readFileSync("assets/music/"+id+".mp3").length).toBeGreaterThan(100000);
});
