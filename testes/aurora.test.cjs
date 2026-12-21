const test=require('node:test')
const assert=require('node:assert/strict')
const {create,guest,tick,wild}=require('../aurora/server.cjs')
test('movement, cooldown, offline cap and forged stats',()=>{
 const p=guest(100)
 tick(p,{x:1,level:500,gold:9999},100.2,wild(100.2),[])
 assert(Math.abs(p.x-.675)<.01)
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
const {chapters}=require('../aurora/campaign.cjs')
for(const ending of [0,1])test('complete all 30 chapters and lock ending '+ending,t=>{
 t.mock.method(Math,'random',()=>.01)
 let now=100,p=guest(now)
 function play(action,value,chapter=p.story?.index??0){
  now+=.2
  tick(p,{action,value,chapter},now,wild(now),[])
 }
 play('story',null,29)
 assert.equal(p.story.index,0)
 for(let n=0;n<chapters.length;n++){
  let c=chapters[n]
  assert.equal(p.story.index,n)
  if(c.kind==='riddle'){
   play('story',(c.target+1)%3);assert.equal(p.story.done,false)
  }
  play('story',c.kind==='riddle'?c.target:ending)
  if(c.kind==='visit'&&!p.story.done)play('story')
  if(p.battle){
   if(c.kind==='boss'){
    const crystals=p.crystals
    play('capture');assert.equal(p.crystals,crystals)
   }
   play('auto')
   for(let j=0;j<400&&p.battle;j++)play()
  }
  assert(p.story.done,'chapter '+(n+1))
  assert(!p.auto)
  play('story')
  const gold=p.gold
  play('story',null,n)
  assert.equal(p.gold,gold)
  p=JSON.parse(JSON.stringify(p))
 }
 assert.equal(p.story.index,30);assert.equal(p.story.ending,ending)
 const doneGold=p.gold
 play('story');assert.equal(doneGold,p.gold)
})
