const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const page=await browser.newPage();
  const external=[];
  page.on("request",r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  await page.goto(pathToFileURL("Part-11-Evidence.html").href);
  assert.equal(await page.locator("[data-area]").count(),57);
  for(const [region,n] of Object.entries({"Journal Lane":1,Karnataka:9,Gujarat:10,Kerala:8,Meghalaya:6,Rajasthan:9,Odisha:10,Nalanda:4})){
   await page.selectOption("select",region);
   assert.equal(await page.locator("[data-area]:visible").count(),n,region);
   assert.equal(await page.innerText("output"),n+" checks");
  }
  assert.equal(await page.locator("a").count(),6);
  assert.deepEqual(external,[]);
  console.log("Eight filters, 57 samples, six source links and zero automatic web requests passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
