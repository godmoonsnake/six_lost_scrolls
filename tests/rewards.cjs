const {chromium,_electron}=require("playwright");
const path=require("node:path"),assert=require("node:assert/strict");
const tracks=require("../assets/music/tracks.json");
const desktop=process.argv.includes("--desktop");
(async()=>{
 const app=desktop?await _electron.launch({executablePath:path.resolve("out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe"),args:["--user-data-dir="+path.resolve("test-results/stamps-"+Date.now())]}):await chromium.launch({channel:"chrome"});
 try {
 const p=desktop?await app.firstWindow():await app.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 p.setDefaultTimeout(16000);
 if(!desktop)await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
 await require("./skip-opening.cjs")(p);
 const click=k=>p.locator("[data-do="+k+"]").first().click();
 const key=k=>p.keyboard.press(k);
 await click("new");await p.waitForSelector("body[data-scene=lane]");
 const times=await p.evaluate(async names=>{
  const out={};
  for(const id of names){
   const a=new Audio("./assets/music/"+id+".mp3");
   a.muted=true;
   await a.play();
   if(!Number.isFinite(a.duration)||a.duration<1)throw Error(id);
   out[id]=Math.round(a.duration);
   a.pause();a.removeAttribute("src");a.load();
  }
  return out;
 },Object.keys(tracks));
 console.log("Played",times);
 const seed=async data=>{
  // Leave the Lane first so its pagehide handler saves before test seeding.
  if(await p.locator('body[data-scene=lane]').count()){
    await click("pause");await click("title");
  }
  await p.evaluate(d=>localStorage.setItem("scrolls.hampi.preview.1",JSON.stringify({version:1,round:3,scroll:false,slow:false,quiet:false,mute:false,...d})),data);
  await p.reload();await click("continue");
  await p.waitForSelector("body[data-scene="+data.stage+"]");
 };
 if(desktop){assert.deepEqual(errors,[]);return}
 await seed({stage:"pillars"});
 await click("calibrate");
 await p.waitForSelector("[data-do=cancelTap]");
 await p.waitForTimeout(750);
 for(let i=0;i<6;i++){await key("Space");await p.waitForTimeout(650)}
 await p.waitForFunction(()=>localStorage.getItem("scrolls.hampi.preview.1.beatOffset")!==null);
 console.log("Offset",await p.evaluate(()=>localStorage.getItem("scrolls.hampi.preview.1.beatOffset")));
 await seed({stage:"pillars",guardian:true,round:5});
 for(const k of ["3","1","4","2"]){
  await p.waitForSelector("body[data-beat=wait]");
  await p.waitForSelector("body[data-beat=gold]");
  await key(k);
 }
 await p.waitForSelector(".ink-reward");
 await p.screenshot({path:"work/rewards/stamp.jpg"});
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("scrolls.hampi.preview.1")));
 assert.deepEqual((await saved()).stamps,["0/pillars"]);
 await p.reload();await click("continue");await p.waitForSelector("[data-do=enter]");
 assert.deepEqual((await saved()).stamps,["0/pillars"]);
 assert.equal(await p.locator(".ink-reward").count(),0);
 const ledger=["0/pillars","0/echo","1/4","2/4","3/8","4/13","5/21"];
 await seed({stage:"lane",scroll:true,rivers:true,strength:true,roots:true,strings:true,light:true,stamps:ledger});
 await key("Tab");await p.waitForSelector(".stamp-page");
 assert.match(await p.locator(".stamp-page").innerText(),/Singing pillars/);
 await p.screenshot({path:"work/rewards/journal.jpg"});
 await key("Escape");
 for(let i=0;i<6;i++){
  await key("g");await click("swapWheel");
  if(!i)await p.screenshot({path:"work/rewards/tricks.jpg"});
  await click("trick"+i);await p.waitForSelector("body[data-state=walk]");
  await p.waitForTimeout(400);
 }
 assert.deepEqual((await saved()).stamps,ledger);
 assert.deepEqual(errors,[]);
 console.log("Calibration, stamp, save, journal, six tricks passed");
 }finally{await app.close()}
})()
