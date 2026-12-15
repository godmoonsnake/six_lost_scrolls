// Real packaged Windows application, fresh test profile, no changes to Windows networking.
const { _electron } = require("playwright");
const fs=require('node:fs'), path=require("node:path"), assert=require('node:assert/strict');
const exe=path.resolve(process.env.SCROLLS_TEST_EXE);
const quality=process.env.SCROLLS_TEST_QUALITY||"HIGH";
assert.ok(["HIGH","BALANCED","LOW"].includes(quality));
const dir=path.resolve("test-results","offline-"+Date.now());
const profile=path.join(dir,"PlayerData");
fs.mkdirSync(dir,{recursive:true});
console.log("Release test",dir,quality);
const report={quality,version:require("../package.json").version,hints:[],blocked:[],errors:[],sessions:[]};
async function launch(){
 const app=await _electron.launch({executablePath:exe,args:[
 "--user-data-dir="+profile,"--host-resolver-rules=MAP * ~NOTFOUND","--disable-background-networking","--disable-backgrounding-occluded-windows"
 ],env:{...process.env,SCROLLS_DIAGNOSTICS:"log",SCROLLS_LOCAL_HINTS:"1"}});
 try{
 const p=await app.firstWindow();
 await p.context().setOffline(true);
 await app.evaluate(({app,BrowserWindow})=>{
 const w=BrowserWindow.getAllWindows()[0];
 w.setMinimizable(false);
 w.show(); w.focus();
 global.denied=[];
 w.webContents.session.webRequest.onBeforeRequest({urls:["http://*/*","https://*/*","ws://*/*","wss://*/*"]},(d,done)=>{global.denied.push(new URL(d.url).origin);done({cancel:true})});
 });
 p.on('pageerror',e=>report.errors.push(e.message));
 p.on('console',m=>{if(m.text().startsWith('[Chotu]')){report.hints.push(m.text());console.log(m.text())}});
 await p.waitForSelector("body[data-scene]",{timeout:25000});
 const hw=await p.evaluate(async()=>{const {active,canvas,battery}=await window.canvasDiagnostics.status();return {active,canvas,battery,online:navigator.onLine}});
 const packaged=await app.evaluate(({app})=>({packaged:app.isPackaged,version:app.getVersion()}));
 report.sessions.push({...hw,...packaged});
 console.log("Session",hw.active?.deviceString,hw.canvas,hw.online,packaged.version);
 assert.equal(packaged.packaged,true);assert.equal(packaged.version,report.version);
 assert.equal(hw.online,false);
 if(process.env.SCROLLS_EXPECT_GPU)assert.match(hw.active.deviceString,new RegExp(process.env.SCROLLS_EXPECT_GPU,'i'));
 return app;
 }catch(e){await app.close();throw e}
}
async function close(app){
 try{report.blocked.push(...await app.evaluate(()=>global.denied));}
 finally{await app.close()}
}
async function enter(p){
 if(await p.locator("body[data-scene=boot]").count()){
   if(process.env.SCROLLS_FULL_INTRO==="1"){
     for(const name of ["cold","ink","title"]){
      await p.waitForSelector("body[data-scene="+name+"]",{timeout:105000});
      console.log("Opening",name);
      assert.equal(await p.locator("body[data-state=fallback]").count(),0);
     }
   }else await require('./skip-opening.cjs')(p)
 }
 await p.waitForSelector('body[data-scene=title]');
 assert.equal(await p.locator('[data-do=continue]').count(),0);
 await p.click('[data-do=settings]');
 for(let i=0;i<3;i++){
  if((await p.innerText('[data-do=quality]')).includes(quality))break;
  await p.click('[data-do=quality]');
 }
 assert.ok((await p.innerText('[data-do=quality]')).includes(quality));
 assert.match(await p.innerText('[data-do=onlineHints]'),/off/i);
 await p.click('[data-do=back]');
 console.log("Quality",quality,"Online hints off");
}
async function finish(app,passed){
 try{
 await close(app);
 if(!passed)return;
 const copy=path.join(dir,"canvas-session.jsonl");
 fs.copyFileSync(path.join(profile,'canvas-session.jsonl'),copy);
 const restarted=await launch();
 try{
 const p=await restarted.firstWindow();
 await p.waitForSelector('body[data-scene=title]');
 await p.click('[data-do=continue]');
 await p.waitForSelector('body[data-scene=lane][data-houses^="restored,painted"][data-near="0"]');
 assert.equal(await p.getAttribute('body','data-quality'),quality);
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("scrolls.hampi.preview.1")));
 assert.equal(saved.stamps.length,7);
 assert.equal(saved.scroll,true);
 report.stamps=saved.stamps;
 report.relaunch=true;
 await p.screenshot({path:path.join(dir,"restored.jpg")});
 }finally{await close(restarted)}
 assert.deepEqual(report.errors,[]);
 assert.deepEqual(report.blocked,[]);
 assert.equal(report.hints.length,2);
 assert.ok(report.hints.every(s=>s.includes('(local)')));
 report.ok=true;
 console.log("Offline Hampi, reload, relaunch, all seven stamps and local hints passed");
 }finally{fs.writeFileSync(path.join(dir,"release.json"),JSON.stringify(report,null,2))}
}
module.exports={launch,enter,finish};

