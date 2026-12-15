const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process'),{createInterface}=require('readline'),assert=require('assert/strict');
const mode=process.argv[2]||'battery';
assert(['battery','desktop','check'].includes(mode));
const desktop=mode==='desktop',seconds=desktop?20:900,period=desktop?2000:30000;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dir=path.join(__dirname,mode+'-'+Date.now());
fs.mkdirSync(dir);
const samples=[],gpu=[],results=[],children=[];
let fault='',exe;
function stream(command,args,fn){
 const proc=spawn(command,args,{env:{...process.env,MEASURE_MODE:mode},windowsHide:true});
 children.push(proc);
 proc.on('error',e=>fault=e.message);
 proc.stderr.on('data',b=>console.error(String(b)));
 createInterface({input:proc.stdout}).on('line',l=>{try{fn(l)}catch(e){fault=e.message}});
}
function check(){
 if(fault)throw Error(fault);
 if(!samples.length||Date.now()-samples.at(-1).at>12000)throw Error('Missing or stale readings');
}
async function trial(label,index){
 const {_electron}=require('playwright-core'),local=label!=='Offline';
 const app=await _electron.launch({executablePath:exe,args:['--user-data-dir='+path.join(os.tmpdir(),'scroll-energy-'+Date.now())],
 env:{...process.env,SCROLLS_LOCAL_HINTS:local?'1':'0',SCROLLS_PROOF_OFFLINE:'1',SCROLLS_PROOF_DEVICE:label==='Auto'||!local?'':label,SCROLLS_WINDOWED:desktop?'1':'0'}});
 try{
 const p=await app.firstWindow();p.setDefaultTimeout(20000);
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.show();w.focus()});
 const click=a=>p.locator('[data-do='+a+']').first().click();
 await p.waitForSelector('body[data-scene=boot],body[data-scene=cold],body[data-scene=title]');
 if(!await p.locator('body[data-scene=title]').count()){
   if(await p.locator('[data-do=resume]').count())await click('resume');
   await p.keyboard.press('Escape');
 }
 await p.waitForSelector('body[data-scene=title]');
 await p.evaluate(()=>localStorage.setItem('scrolls.hampi.preview.1',JSON.stringify({stage:'pillars',version:1,round:3,scroll:false,mute:true,quiet:false,slow:false})));
 await p.reload();await click('continue');await click('listen');
 await p.waitForSelector('[data-do=note0]');
 async function mistake(){
  for(const n of [2,0,1])await click('note'+n);
  await click('pause');await click('coach');
  const result=await p.waitForSelector('#coaching[data-source][data-observation=order]');
  const source=await result.getAttribute('data-source');
  assert.match(source,local?/OpenVINO/:/Offline hint/);
  if(local&&label!=='Auto')assert.ok(source.includes(label));
  const latency=Number(await result.getAttribute('data-ms'));
  await click('resume');
  return {source,latency};
 }
 await mistake();await wait(desktop?2500:10000);check();
 const pre=samples.length;
 while(samples.length===pre){await wait(50);check()}
 const start=samples.at(-1);
 console.log('Measuring',index+1,label,seconds+'s');
 const requests=[];
 for(let i=0;i<seconds*1000/period;i++){
   const target=start.at+i*period;
   while(Date.now()<target){check();await wait(Math.min(500,target-Date.now()))}
   check();
   if(Date.now()-target>1000)throw Error('Schedule interrupted');
   requests.push(await mistake());
 }
 while(samples.at(-1).at-start.at<seconds*1000-120){check();await wait(100)}
 check();
 const end=samples.at(-1),elapsed=(end.at-start.at)/1000;
 const window=samples.filter(x=>x.at>start.at&&x.at<=end.at);
 const avg=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
 const summary={label,elapsed,requests:requests.length,device:requests[0].source,latencyMs:avg(requests.map(r=>r.latency))};
 if(desktop){
  const draws=gpu.filter(x=>x.at>start.at&&x.at<=end.at).map(x=>x.w);
  assert(draws.length>seconds*.7);
  summary.cpuWh=(end.energy-start.energy)/1e12;
  summary.cpuW=summary.cpuWh*3600000/(end.ms-start.ms);
  summary.gpuW=avg(draws);
  summary.gpuWh=summary.gpuW*elapsed/3600;
  summary.load=avg(window.map(x=>x.load));
 }else{
  assert(window.every(x=>x.tag===start.tag&&x.full===start.full));
  assert(elapsed<seconds+12);
  assert(window.every((x,i)=>x.at-(i?window[i-1]:start).at<12000),'Sampling gap');
  summary.capacityDrop=start.remaining-end.remaining;
  assert(summary.capacityDrop>0,'No measurable change');
  summary.percentPointsHour=100*summary.capacityDrop/start.full*3600/elapsed;
  if(start.units==='mWh'&&end.units==='mWh'){
    summary.Wh=summary.capacityDrop/1000;
    summary.averageWatts=summary.Wh*3600/elapsed;
  }
 }
 results.push(summary);
 fs.writeFileSync(path.join(dir,'trial-'+index+'.json'),JSON.stringify({start,end,requests,summary},null,2));
 fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(results,null,2));
 console.log(summary);
 }catch(e){console.error(await (await app.firstWindow()).locator('body').innerText({timeout:1000}).catch(()=>'closed'));throw e}finally{await app.close()}
}
async function main(){
 stream('pwsh.exe',['-NoProfile','-NonInteractive','-File',path.join(__dirname,'meter.ps1')],l=>{
   const sample=JSON.parse(l);if(sample.error){fault=sample.error;return}
   samples.push(sample);fs.appendFileSync(path.join(dir,'meter.jsonl'),l+'\n');
 });
 for(let i=0;i<60&&!samples.length&&!fault;i++)await wait(200);
 check();console.log('Meter ready',samples[0]);
 if(mode==='check')return;
 exe=path.resolve(process.argv[3]||path.join(__dirname,'The Six Lost Scrolls-win32-x64/SixLostScrolls.exe'));
 assert(fs.existsSync(exe),'Extract the test kit beside the game folder');
 if(desktop)stream('nvidia-smi.exe',['--query-gpu=power.draw','--format=csv,noheader,nounits','-lms','1000'],l=>{
  const w=Number(l);if(!Number.isFinite(w))throw Error('Invalid GPU reading');
  const row={at:Date.now(),w};gpu.push(row);fs.appendFileSync(path.join(dir,'gpu.jsonl'),JSON.stringify(row)+'\n');
 });
 const target=process.argv[4]||'Auto';
 assert(['Auto','CPU','GPU','NPU'].includes(target));
 const order=['Offline',target,target,'Offline','Offline',target];
 for(let i=0;i<order.length;i++){check();await trial(order[i],i)}
 if(!desktop){
   const report=['# Hampi battery discharge','',
     'Three trials per mode. Energy includes the entire laptop and background processes.',
     '','|Mode|Actual source|Seconds|Capacity points/hour|Wh|W|','|---|---|---:|---:|---:|---:|'];
   const val=n=>Number.isFinite(n)?n.toFixed(3):'unavailable';
   for(const r of results)report.push('|'+[r.label,r.device,val(r.elapsed),val(r.percentPointsHour),val(r.Wh),val(r.averageWatts)].join('|')+'|');
   for(const label of ['Offline',target]){
     const rates=results.filter(x=>x.label===label).map(x=>x.percentPointsHour);
     report.push('','**'+label+'** averaged '+val(rates.reduce((a,b)=>a+b)/rates.length)+' capacity percentage points per hour. Range '+val(Math.min(...rates))+' to '+val(Math.max(...rates))+'.');
   }
   report.push('','A short puzzle loop cannot predict campaign runtime. Record brightness, power mode and whether Battery Saver activated. Compare matched devices only.');
   fs.writeFileSync(path.join(dir,'report.md'),report.join('\n'));
   console.log(report.join('\n'));
 }
 console.log('Completed',dir);
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>children.forEach(p=>p.kill()));
