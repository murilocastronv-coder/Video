const test=require('node:test')
const assert=require('node:assert/strict')
const village=require('../aurora/village.cjs')
const live=require('../aurora/live-events.cjs')
const shop=require('../aurora/shop.cjs')
const {guest,tick,wild}=require('../aurora/server.cjs')
const at=s=>Date.parse(s)/1000
function hit(p,t){
 Object.assign(p,{x:2,z:1,last:t-.2})
 tick(p,{action:'attack'},t,wild(t),[])
 return p.battle.max-p.battle.hp
}
test('starter set adds PvE attack for 48 hours and then ends once, keeping items',()=>{
 const t=1000,a=guest(t),b=guest(t)
 b.welcome.until=t
 assert.equal(hit(a,t+.2)-hit(b,t+.2),village.starter.attack)
 const p=guest(t);tick(p,{},t+.2,wild(t+.2),[])
 p.last=t+172800;const seq=p.seq
 tick(p,{},t+172800.2,wild(t),[])
 assert.equal(p.seq,seq+1);assert.match(p.msg,/terminou/)
 tick(p,{},t+172800.4,wild(t),[])
 assert.equal(p.seq,seq+1);assert.equal(p.welcome.points,500)
 assert.equal(village.profile(p,t+172801).kit,null)
})
test('expired or old saves without the set get no bonus and no message',()=>{
 for(const change of [p=>{delete p.welcome},p=>{p.welcome.until=50}]){
  const p=guest(100);change(p);const seq=p.seq
  tick(p,{},100.2,wild(100.2),[]);assert.equal(p.seq,seq)
  assert.equal(village.kit(p,100.2),false)
 }
})
test('wins pay 25% more with the set',()=>{
 const run=ended=>{
  const p=guest(100);if(ended)p.welcome.until=0
  Object.assign(p,{x:2,z:1,battle:{i:0,hp:1,max:46,next:110,enemy:0}})
  tick(p,{action:'attack'},100.2,wild(100.2),[]);return [p.xp,p.gold]
 }
 assert.deepEqual(run(true),[25,33]);assert.deepEqual(run(false),[31,35])
})
test('Hora Nobre is 19h-22h in Brasília',()=>{
 const p=s=>live.prime(at(s))
 assert.equal(p('2026-12-22T18:59:59-03:00').active,false)
 assert.equal(p('2026-12-22T18:59:59-03:00').starts,at('2026-12-22T19:00:00-03:00'))
 assert.equal(p('2026-12-22T19:00:00-03:00').active,true)
 assert.equal(p('2026-12-22T21:59:59-03:00').ends,at('2026-12-22T22:00:00-03:00'))
 assert.equal(p('2026-12-22T22:00:00-03:00').active,false)
 assert.equal(p('2026-12-22T22:00:00-03:00').starts,at('2026-12-23T19:00:00-03:00'))
})
test('race pays double in Hora Nobre, once',()=>{
 const run=start=>{
  const arena=live.create(),p={name:'Ana',x:0,z:6,xp:0,gold:0,crystals:0},t=at(start)
  const s=(dt,action)=>arena.step({id:'a',p,t:t+dt,d:{action},award:(x,g,c)=>{p.xp+=x;p.gold+=g;p.crystals+=c}})
  s(0,'liveJoin');s(.3)
  for(const [dt,z] of [[4,-3],[7,-12],[10,-19],[16,6],[17,6]]){p.z=z;s(dt)}
  s(18,'liveJoin');return [p.xp,p.gold,p.crystals]
 }
 assert.deepEqual(run('2026-12-22T19:20:00-03:00'),[100,70,4])
 assert.deepEqual(run('2026-12-22T12:20:00-03:00'),[50,35,2])
})
test('wings cost earned gold and are never free',()=>{
 const p=guest(1),order='00000000-0000-4000-8000-000000000001'
 shop.action(p,{id:'auroraWings',op:'buy',order},()=>{})
 assert.deepEqual(shop.profile(p).items,[])
 p.gold=900
 shop.action(p,{id:'auroraWings',op:'buy',order:order.replace(/1$/,'2')},()=>{})
 assert.equal(p.gold,0);assert.deepEqual(shop.profile(p).items,['auroraWings'])
})
