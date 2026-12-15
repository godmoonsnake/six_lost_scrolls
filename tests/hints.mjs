import assert from 'node:assert/strict'
const send=global.fetch
process.env.OPENAI_API_KEY='stub'
let response='order0'
global.fetch=async (url,options)=>{
 assert.equal(url,'https://api.openai.com/v1/responses')
 assert.ok(JSON.parse(options.body).input.includes('target'))
 return Response.json({output:[{type:'message',content:[{text:response}]}]})
}
const {server}=await import('../server/main.mjs')
server.unref()
const request=attempt=>send('http://127.0.0.1:8787/v1/hints',{method:'POST',body:JSON.stringify({round:3,puzzle:'hampi-1',attempts:[attempt],tier:0})})
const valid=await request([1,2,3])
assert.equal(valid.headers.get("x-hint-version"),(await import("../production/chotu/rank.cjs")).default.version)
assert.deepEqual(await valid.json(),{kind:'order',tier:0,variant:0})
response='glyph1'
assert.deepEqual(await (await request([1,4,2])).json(),{kind:'glyph',tier:0,variant:1})
response='unapproved'
assert.equal((await request([1,2,3])).status,502)
assert.equal((await request([9,1,2])).status,400)
console.log('Stub hint checks passed')
server.close()
