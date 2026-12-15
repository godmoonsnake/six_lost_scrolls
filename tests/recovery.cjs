const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage()
 p.setDefaultTimeout(16000)
 const key=k=>p.keyboard.press(k)
 async function checkpoint(stage){
 await p.goto(pathToFileURL('dist/index.html').href)
    await require("./skip-opening.cjs")(p);
 await p.evaluate(stage=>localStorage.setItem('scrolls.hampi.preview.1',JSON.stringify({version:1,stage,round:5,scroll:stage==='echo',slow:false,mute:true,quiet:false,phase:2})),stage)
 await p.reload();await p.click('[data-do=continue]')
 // Inputs during the entry fade are intentionally ignored.
 await p.waitForSelector('body[data-scene="'+stage+'"]')
 }
 await checkpoint('warden')
 await key('e')
 await p.waitForSelector('body[data-threat=clear]')
 await key('e')
 await p.getByText('Dodge a pulse',{exact:false}).waitFor()
 await p.click('[data-do=retry]')
 await key('e')
 await p.getByText('Verse 3',{exact:false}).waitFor()
 await checkpoint('echo')
 await p.keyboard.down('d')
 await p.waitForFunction(()=>+document.body.dataset.distance>450)
 await p.keyboard.up('d')
 await key('q');await key('f')
 await p.getByText('The double faded',{exact:false}).waitFor()
 await key('f')
 await p.getByText('Jump beside',{exact:false}).waitFor()
 assert.equal(await p.locator('[data-do=enter]').count(),0)
 console.log('Guardian defeat, verse retry and echo expiry passed')
 }finally{await browser.close()}
}
run()

