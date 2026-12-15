const {app,utilityProcess}=require("electron");
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {start}=require('../desktop/chotu.cjs');
const root=path.resolve('out/The Six Lost Scrolls-win32-x64/resources/chotu');
const dir=path.resolve('test-results','personal-worker-'+Date.now());
fs.mkdirSync(dir,{recursive:true});
app.setPath('userData',dir);
const catalogue=require(path.join(root,'observations.json'));
const {digest}=require(path.join(root,'rank.cjs'));
const hash=require('node:crypto').createHash('sha256').update(JSON.stringify(catalogue)).digest('hex');
async function verify(){
 const worker=start(root,dir,utilityProcess),rows=[];
 try{
  await worker.ready;assert.ok(worker.stats().device);
  for(const code of Object.keys(catalogue)){
    const options=[];
    for(const focus of [0,1,2,3]){
      const evidence={code,count:focus?2:1,hash,previous:focus?code:undefined};
      // Isolate the evidence branch, using identical task and signal throughout.
      const payload={task:"pillars",signal:0,focus,puzzle:"coach",version:digest,tier:focus?1:0,evidence};
      const t=performance.now(),r=await worker.choose(payload);
      assert.ok(r&&r.device&&Number.isFinite(r.score)&&[0,1].includes(r.variant),code);
      assert.equal(r.evidence.code,code);
      options.push({focus,variant:r.variant,ms:performance.now()-t});
    }
    rows.push({code,options});
  }
  const bad={task:'pillars',signal:0,puzzle:'coach',version:digest,tier:0};
  for(const evidence of [{code:'grip',count:1,hash:'bad'},{code:'unlisted',count:1,hash},{code:'whiff',count:999,hash}]){
    assert.equal(await worker.choose({...bad,evidence}),null);
  }
  fs.writeFileSync("test-results/observations.json",JSON.stringify(rows,null,2));
  console.log(rows.length,"observations",rows.length*4,"requests",worker.stats().device,"invalid evidence rejected");
 }finally{worker.stop()}
}
app.whenReady().then(verify).then(()=>app.exit(0),err=>{console.error(err);app.exit(1)});
