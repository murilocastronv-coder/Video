const test=require('node:test')
const assert=require('node:assert/strict')
const v=require('../aurora/village.cjs')
const start=Date.UTC(2026,0,1)/1000
test('weather is shared and rotates every twelve minutes',()=>{
 assert.deepEqual(v.weather(start+5),{id:'clear',until:start+720})
 assert.equal(v.weather(start+720).id,'mist')
 assert.equal(v.weather(start+1440).id,'rain')
 assert.equal(v.weather(start+3600).id,'clear')
})
test('VIP is free for 48 hours only and older saves are preserved',()=>{
 const old={name:'Luz'},p={welcome:v.welcome(start)}
 assert.equal(v.profile(old,start).vip,false)
 assert.equal(v.profile(old,start).points,0)
 assert.equal(v.profile(p,start+172799).vip,true)
 assert.equal(v.profile(p,start+172800).vip,false)
 assert.equal(v.profile(p,start+500000).points,500)
})
test('virtual cosmetics cannot charge twice, overspend or spoof an ID',()=>{
 const p={welcome:v.welcome(start)}
 v.cosmetic(p,'__proto__',()=>assert.fail())
 v.cosmetic(p,'aurora',()=>{})
 v.cosmetic(p,'aurora',()=>{})
 v.cosmetic(p,'aurora',()=>{})
 v.cosmetic(p,'tides',()=>assert.fail())
 assert.equal(p.welcome.points,250)
 assert.deepEqual(p.welcome.items,['aurora'])
 assert.equal(p.welcome.equipped,'aurora')
})
