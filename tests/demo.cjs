const {chromium,_electron}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const {hazards}=require("../src/keralaRules.ts");
const desktop=process.argv.includes("--desktop");
const folder="test-results/demo"+(desktop?"-desktop":"");
require("fs").mkdirSync(folder,{recursive:true});
(async()=>{
 const app=desktop?await _electron.launch({executablePath:path.resolve("out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe"),args:["--user-data-dir="+path.resolve(folder,Date.now()+"")]}):await chromium.launch({channel:"chrome"});
 const p=desktop?await app.firstWindow():await app.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 p.setDefaultTimeout(19000);
 const wait=s=>p.waitForSelector("body[data-scene="+s+"]");
 const state=s=>p.waitForSelector("body[data-state="+s+"]");
 const key=k=>p.keyboard.press(k),e=()=>key("e");
 const click=a=>p.locator("[data-do="+a+"]").first().click();
 const at=x=>p.waitForFunction(x=>+document.body.dataset.distance>=x,x);
 const delay=n=>p.waitForTimeout(n);
 const shot=name=>p.screenshot({path:folder+"/"+name+".jpg"});
 const saved=()=>p.evaluate(()=>localStorage.getItem("scrolls.hampi.preview.1"));
 async function begin(stop,part){
  await p.waitForSelector("body[data-stop="+stop+"][data-part='"+part+"'][data-state=brief]");
  console.log(stop,part);
  await e();await state("active");
 }
 const exit=async()=>{await state("portal");await delay(360);await e()};
 try{
 if(!desktop)await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
 await require("./skip-opening.cjs")(p);
 await click("new");await wait("lane");await click("pause");await click("title");await wait("title");
 const original=await saved();assert.ok(original);
 await shot("title");await click("demo");await shot("route");
 await click("demoDebug");await click("capture");
 const started=Date.now();await click("startDemo");await wait("pillars");
 const ms=Date.now()-started;console.log("Hampi ms",ms);assert.ok(ms<90000);
 assert.equal(await p.locator(".demo-performance").isVisible(),false);
 await click("pause");await click("settings");
 assert.equal(await p.locator("[data-do=quality]").count(),0);
 await click("capture");await p.waitForSelector(".demo-performance");
 await click("capture");await click("back");await click("title");await wait("title");
 assert.equal(await saved(),original);
 await click("demo");await click("startDemo");await wait("pillars");
 await click("listen");
 for(const seq of ["132","1324","13241"]){
  await p.waitForSelector("[data-do=note0]");
  for(const k of seq)await key(k);
 }
 await state("guardian");
 for(const k of "3142"){
  await p.waitForSelector("body[data-beat=wait]");
  await p.waitForSelector("body[data-beat=gold]");await key(k);
 }
 await exit();await wait("escape");console.log("boulder chase");
 await click("run");
 for(const [x,k] of [[832,"w"],[1472,"s"],[1970,"f"],[2360,"s"],[2680,"e"],[3180,"s"],[3744,"s"],[4176,"w"],[4712,"s"],[5184,"w"],[5670,"w"],[6250,"s"]]){
  await at(x-58);await key(k);
 }
 await exit();await begin("kerala-race",4);
 let lane=1;
 for(let i=1;i<=48;i++){
  await p.waitForFunction(n=>document.body.dataset.state==="portal"||+document.body.dataset.clock>=n-.045,i);
  const ds=await p.evaluate(()=>({...document.body.dataset}));
  if(ds.state==="portal")break;
  await key("Space");
  const hazard=hazards.find(h=>h[0]>+ds.score);
  if(hazard&&hazard[1].includes(lane)){
   const target=[0,1,2].find(x=>!hazard[1].includes(x));
   while(lane!==target){await key(lane<target?"d":"a");lane+=Math.sign(target-lane)}
  }
  if(i%6===0)await key("f");
 }
 await exit();await begin("meghalaya-bridge",6);
 await p.keyboard.down("d");
 for(const [x,k] of [[473,"w"],[870,"s"],[1030,"q"],[1660,"s"],[1950,"w"],[2780,"f"],[3380,"s"],[3690,"w"],[4030,"s"],[4270,"q"],[4930,"s"],[5230,"w"],[5650,"f"],[6210,"s"],[6492,"w"],[6760,"q"],[7260,"s"]]){
  await at(x);await key(k);
 }
 await state("portal");await p.keyboard.up("d");await exit();
 await begin("abhaneri-stealth",8);await delay(230);
 for(let i=0;i<3;i++){
  const dir=i===1?"a":"d";
  const to=x=>p.waitForFunction(([n,s])=>s*(+document.body.dataset.distance-n)>=0,[x,i===1?-1:1]);
  if(i)await p.waitForFunction(n=>+document.body.dataset.clock>=n,[0,5,10][i]);
  await p.keyboard.down(dir);await to([515,970,515][i]);await key(i===1?"q":"f");
  await to(i===1?350:899);await e();await to(i===1?180:1095);
  await p.keyboard.up(dir);await key("s");if(i<2)await delay(560);
 }
 await exit();await begin("konark-light",1);
 for(const k of "wwdssdw"){await key(k);await delay(93)}
 await delay(200);await e();await exit();
 await require("./collector-route.cjs")(p,shot,false,true);
 await shot("complete");assert.equal(await saved(),original);
 await click("back");await click("continue");await wait("lane");
 assert.deepEqual(errors,[]);console.log("Demo completed, save preserved, Continue passed");
 }catch(err){console.log(await p.locator("body").innerText(),await p.evaluate(()=>({...document.body.dataset})));await shot("error");throw err}
 finally{await app.close()}
})();
