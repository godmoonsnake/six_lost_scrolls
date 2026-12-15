const {chromium,_electron}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const desktop=process.argv.includes("--desktop");
(async()=>{
 const app=desktop?await _electron.launch({
   executablePath:path.resolve("out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe"),
   args:["--user-data-dir="+path.resolve("test-results/profile-"+Date.now())],
   env:{...process.env,SCROLLS_DIAGNOSTICS:"overlay"}
 }):await chromium.launch({channel:"chrome"});
 const p=desktop?await app.firstWindow():await app.newPage({viewport:{width:1280,height:720}});
 try{
  p.setDefaultTimeout(13500);
  const click=a=>p.locator("[data-do="+a+"]").first().click();
  const key=k=>p.keyboard.press(k);
  const scene=s=>p.waitForSelector("body[data-scene="+s+"]");
  const save=()=>p.evaluate(()=>localStorage.getItem("scrolls.hampi.preview.1"));
  if(!desktop)await p.goto(require("node:url").pathToFileURL("dist/index.html").href);
  await scene("boot");await key("Enter");await scene("title");
  await click("shelf");await click("intro");await scene("cold");
  await p.waitForSelector("[data-do=skip]");await key("Escape");await scene("shelf");
  await click("book");await scene("primer");
  await p.locator("canvas").click({position:{x:240,y:230}});await scene("shelf");
  await click("close");await scene("title");assert.equal(await save(),null);
  await click("demo");await click("quality");
  const chosen=await p.getAttribute("body","data-quality");
  await click("startDemo");await scene("pillars");
  assert.equal(await p.locator(".demo-performance").isVisible(),false);
  assert.equal(await p.locator(".diagnostic-overlay").isVisible(),false);
  await click("pause");await click("settings");await click("demoDebug");
  await p.waitForSelector(".demo-performance");await click("capture");
  assert.equal(await p.locator(".demo-performance").isVisible(),false);
  await click("back");await click("startDemo");await scene("pillars");
  assert.equal(await p.getAttribute("body","data-quality"),chosen);
  assert.equal(await p.getAttribute("body","data-capture"),"on");
  await click("pause");await click("title");await scene("title");
  assert.equal(await save(),null);
  await click("new");await scene("lane");await p.waitForTimeout(850);
  assert.equal(JSON.parse(await save()).stage,"lane");
  assert.equal(await p.locator(".diagnostic-overlay").isVisible(),false);
  await click("pause");await click("settings");await click("capture");
  if(desktop)await p.waitForSelector(".diagnostic-overlay");
  await p.reload();await scene("title");await click("continue");await scene("lane");
  console.log("Intro, primer replay, clean demo, quality lock, capture, overlay and Continue passed",chosen);
 }finally{await app.close()}
})();
