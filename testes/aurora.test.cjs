const test=require('node:test')
const assert=require('node:assert/strict')
const {create,guest,tick,wild}=require('../aurora/server.cjs')
test('movement, cooldown, offline cap and forged stats',()=>{
 const p=guest(100)
 tick(p,{x:1,level:500,gold:9999},100.2,wild(100.2),[])
 assert(Math.abs(p.x-1)<.01)
 assert.equal(p.gold,25);assert.equal(p.level,1)
 p.x=2;p.z=1
 tick(p,{action:'attack'},101,wild(101),[])
 const hp=p.battle.hp
 tick(p,{action:'attack'},101.1,wild(101.1),[])
 assert.equal(p.battle.hp,hp)
 tick(p,{},300000,wild(300000),[])
 assert.equal(p.gold,1465);assert.equal(p.crystals,56)
})
test('AUTO battles, capture and quest',t=>{
 t.mock.method(Math,'random',()=>.01)
 let p=guest(1)
 for(let i=0;i<400;i++)tick(p,i?{}:{action:'auto'},1+i*.15,wild(1+i*.15),[])
 assert(p.wins>=3);assert(p.owned.length>=2);assert(p.mission);assert(p.level>=3)
})
test('independent saves and reconnection',async()=>{
 const {PGlite}=require('@electric-sql/pglite')
 const db=new PGlite()
 try{
  const a=create(db),first=await a.play({action:'name',value:'Luz'})
  const second=await a.play({action:'chat',value:'Olá'})
  assert.equal(second.peers[0].name,'Luz')
  assert(!JSON.stringify(second).includes(first.token))
  const reconnected=await create(db).play({token:first.token,action:'buy'})
  assert.equal(reconnected.me.name,'Luz')
  assert.equal(reconnected.me.gold,15)
  assert.equal((await create(db).play({token:first.token})).me.crystals,11)
 }finally{await db.close()}
})
