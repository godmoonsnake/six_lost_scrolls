import { afterEach, expect, it } from "vitest";
import { profile, demoRoute, demoSave, paceFrames } from "../src/profiles";
import { initial } from "../src/rules";
import { powers } from "../src/laneRules";

afterEach(()=>{profile.capture=false;profile.index=-1});
it("follows the approved seven stops, with the whole Collector duel",()=>{
  expect(demoRoute.map(v=>v.id)).toEqual(["hampi-pillars","boulder-chase","kerala-race","meghalaya-bridge","abhaneri-stealth","konark-light","collector"]);
  expect(demoRoute.map(v=>v.checkpoint.stage)).toEqual(["pillars","escape","kerala","meghalaya","abhaneri","konark","konark"]);
  expect(powers(demoSave(6,initial))).toEqual([true,true,true,true,true,true]);
  expect(demoSave(6,initial).sun).toBe(19);
});
it("starts each demo challenge clean without borrowing campaign progress",()=>{
  const saved={...initial,quiet:true,mute:true,slow:true,stamps:["0/escape"],finished:true,halfway:true};
  for(let i=0;i<demoRoute.length;i++){
    const d=demoSave(i,saved);
    expect([d.quiet,d.mute,d.slow]).toEqual([true,true,true]);
    expect(d.finished || d.halfway).toBe(false);
    expect(d.stamps).toHaveLength(0);
    d.stamps.push("test");
    d.lanePos.x=0;
    expect(saved.stamps).toEqual(["0/escape"]);
    expect(saved.lanePos.x).toBeGreaterThan(0);
  }
});
it.each([60,90,120,144,165,180,240])("paces capture at 60 fps on a %i Hz input",hz=>{
  profile.capture=true;
  let frames=0,seconds=0;
  const cb=paceFrames((_,delta)=>{frames++;seconds+=delta/1000;});
  for(let i=0;i<hz*10;i++)cb(1000*i/hz,1000/hz);
  expect(frames).toBe(600);
  expect(Math.abs(seconds-10)).toBeLessThan(.02);
});
it("passes through normal frames, drops no simulation time on slow displays",()=>{
  let frames=0,total=0;
  const cb=paceFrames((_,dt)=>{frames++;total+=dt;});
  for(let i=1;i<=100;i++)cb(i*5,5);
  expect(frames).toBe(100);
  profile.capture=true;
  for(let i=1;i<=30;i++)cb(500+i*1000/30,1000/30);
  expect(frames).toBe(130);
  expect(total).toBeCloseTo(1500);
});
