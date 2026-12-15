// Requires the separate sunbeam-mode standalone build in test-results/wing-review.
const {_electron}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict"),{resolve,join}=require("node:path");
async function check(){
 const dir=resolve("test-results/wing-review");
 assert.ok(fs.existsSync(join(dir,"dist/index.html")));
 for(const f of ["package.json","desktop","production/chotu"])fs.cpSync(f,join(dir,f),{recursive:true});
 const app=await _electron.launch({args:[dir,"--user-data-dir="+join(dir,"temp-"+Date.now())],env:{...process.env,SCROLLS_PROOF_OFFLINE:"1"}});
 try{
   const p=await app.firstWindow();
   p.setDefaultTimeout(15000);
   await require("./skip-opening.cjs")(p);
   await p.evaluate(()=>localStorage.setItem("scrolls.hampi.preview.1",JSON.stringify({
     version:1,stage:"lane",round:3,slow:false,mute:true,quiet:false,scroll:true,light:true,roots:true,strings:true,rivers:true,strength:true
   })));
   await p.reload();
   await p.click("[data-do=continue]");
   await p.waitForSelector("body[data-scene=lane]");
   await p.keyboard.press("m");
   await p.click("[data-do=warp7]");
   await p.keyboard.press("e");
   await p.click("[data-do=wing]");
   await p.waitForSelector("#sky-wing");
   await p.waitForTimeout(650);
   await app.evaluate(()=>{
     const original=console.info;
     global.chotuSamples=[];
     console.info=(...args)=>{if(args[0]==="[Chotu]")global.chotuSamples.push(args);original(...args)};
   });
   await p.click("[data-wing=hint]");
   await p.waitForFunction(()=>document.querySelector("#sky-wing [role=status]")?.textContent.includes("Chotu · Mirror"));
   const samples=await app.evaluate(()=>global.chotuSamples);
   console.log(samples,await p.innerText("#sky-wing [role=status]"));
   assert.ok(samples.length===1&&Number.isFinite(samples[0][2]));
   await p.screenshot({path:"test-results/wing-coach.png"});
   await p.keyboard.press("Escape");
   await p.waitForSelector("body[data-scene=lane]");
 }finally{await app.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
