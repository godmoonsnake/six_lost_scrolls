const { _electron }=require('playwright'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const log=(...items)=>fs.appendFileSync(path.join(root,'live-comparison.log'),JSON.stringify(items)+'\n');
const rows=require('../test-results/coach-local/result.json').rows;
const first=[4,11,20,28,34,43,53,54,0];
const choices=[...first,...rows.map((_,i)=>i).filter(i=>!first.includes(i))].map(i=>{
 const {stage,task,guardian,desert,kerala,mountain,well,sun}=rows[i];
 const region=sun>=14?'Nalanda':({lane:'Journal Lane',dholavira:'Gujarat',kerala:'Kerala',meghalaya:'Meghalaya',abhaneri:'Rajasthan',konark:'Odisha'}[stage]||'Hampi');
 return {label:region+' · '+task+' '+(desert??kerala??mountain??well??sun??''),save:{stage,guardian,desert,kerala,mountain,well,sun}};
});
async function start(){
 const app=await _electron.launch({
   executablePath:path.join(root,'out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe'),
   args:['--user-data-dir='+path.join(root,'test-results','live-'+Date.now())],
   env:{...process.env,SCROLLS_PROOF_OFFLINE:'1',SCROLLS_LOCAL_HINTS:'1'}
 });
 const page=await app.firstWindow();
 page.on('close',()=>process.exit(0));
 page.on('pageerror',e=>log('page',String(e)));
 page.setDefaultTimeout(15000);
 const click=a=>page.locator('[data-do="'+a+'"]').first().click();
 const box=page.locator('#coaching');
 const wait=()=>page.waitForSelector('#coaching[data-source]:not([data-busy]) p');
 await require('./skip-opening.cjs')(page);
 let busy=false;
 async function jump(index){
   if(busy||!Number.isInteger(index)||!choices[index])return;
   busy=true;
   try{
    const {label,save}=choices[index];
    if(await page.locator('[data-do=title]').count()){
      await click('title');
      await page.waitForSelector('body[data-scene=title]');
    }
    await page.evaluate(s=>localStorage.setItem('scrolls.hampi.preview.1',JSON.stringify({version:1,slow:false,quiet:false,mute:false,round:3,scroll:false,...s})),save);
    await page.reload();
    await click('demo');await click('demoDebug');await click('back');await click('continue');
    await page.waitForSelector('body[data-scene='+save.stage+']');
    if(save.kerala===5)await click('skipScene');
    // Play a short, intentionally imperfect example using regular input.
    const examples=['312','ef','ej','ewww','ee','ee','ee'];
    if(index===7){await page.keyboard.press("e");await page.waitForTimeout(300);await page.keyboard.press("e");}
    if(index===0){await click("listen");await page.waitForSelector("[data-do=note0]");}
    if(index<examples.length){
      for(const key of examples[index])await page.keyboard.press(key);
      if(index===2)await page.waitForTimeout(820);
    }
    await click('pause');await click('coach');await wait();
    await box.getByText('Run fixed',{exact:true}).click();await wait();
    const fixed=await box.locator('p').innerText();
    await box.getByText('Try OpenVINO',{exact:true}).click();await wait();
    const result=await box.evaluate(b=>({...b.dataset,text:b.querySelector('p').textContent}));
    log(label,fixed,result);
    await page.evaluate(({labels,index})=>{
      const host=document.createElement('div');
      host.style.cssText='position:fixed;top:1.4%;left:50%;transform:translateX(-50%);z-index:999999;pointer-events:auto;width:min(96vw,820px)';
      const shadow=host.attachShadow({mode:'open'});
      shadow.innerHTML='<style>div{display:flex;align-items:center;gap:10px;padding:7px 12px;background:#072728fa;color:#ffda8b;font:600 14px system-ui;border:1px solid #bc904b;border-radius:10px}button,select{background:#113d40;color:#fff1cb;padding:6px 10px;border-radius:7px;font:inherit;border:1px solid #bc904b;cursor:pointer}select{min-width:0;flex:1}span{font-size:12px}</style><div>OpenVINO · Offline<select aria-label="Level"></select><button>Next ›</button><span>Act</span></div>';
      const select=shadow.querySelector('select'),next=shadow.querySelector('button'),badge=shadow.querySelector('span');
      labels.forEach((label,i)=>select.add(new Option(label,i)));
      select.selectedIndex=index;
      function go(i){select.disabled=next.disabled=true;badge.textContent='Loading…';window.reviewJump(i)}
      select.onchange=()=>go(select.selectedIndex);
      next.onclick=()=>go((index+1)%labels.length);
      document.body.append(host);
      const sync=()=>{
        const b=document.getElementById('coaching');
        host.style.display=b?'block':'none';
        if(!b||b.dataset.busy)return;
        const comparison=b.querySelector('details:last-of-type');
        if(!comparison?.querySelector('summary')?.textContent.startsWith('Fixed comparison'))return;
        if(!comparison.dataset.opened){comparison.open=true;comparison.dataset.opened="1"}
        const chosen=b.querySelector('p').textContent.split(' · ').slice(1).join(' · ');
        const focus=b.querySelector('[aria-pressed=true]')?.textContent||'Default';
        badge.textContent=b.dataset.source==='Fixed'?'Fixed':focus+' · '+(chosen===comparison.lastChild.textContent?'Same hint':'Different hint');
        if(index<8&&b.dataset.observation)badge.textContent="Practice miss · "+b.dataset.observation;
      };
      new MutationObserver(sync).observe(document.body,{subtree:true,childList:true});
      sync();
    },{labels:choices.map(c=>c.label),index});
    await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.show();w.focus()});
    if(index===0)await page.screenshot({path:path.join(root,'live-hints.png')});
   }catch(e){log('error',String(e));}finally{busy=false}
 }
 await page.exposeFunction('reviewJump',i=>{setTimeout(()=>jump(i),30)});
 await jump(0);
}
start().catch(e=>{log('failed',String(e));process.exit(1)});

