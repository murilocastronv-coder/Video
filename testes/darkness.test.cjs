const test=require('node:test'), assert=require('node:assert/strict')
const {sync}=require('../darkness/server.cjs')
test('slots, isolation, reconnect and forged stats',()=>{
 let t=Date.now(),a=sync({},t),room=a.room
 let b=sync({room},t)
 assert.equal(b.players.length,2)
 assert.notEqual(a.token,b.token)
 assert(!JSON.stringify(b).includes(a.token))
 sync({room},t);sync({room},t)
 assert.equal(sync({room},t).error,'full')
 assert.equal(sync({},t).players.length,1)
 let c=sync({room,token:a.token,coins:999,rank:99,x:20},t+100)
 assert.equal(c.me,a.me);assert.equal(c.coins,0);assert.equal(c.players[0].rank,1)
 assert.equal(sync({room,token:a.token},t+5000).players.length,1)
 assert.equal(sync({room,token:b.token},t+5100).me,b.me)
})
test('real shared enemy, shared rewards, upgrades and next round',()=>{
 let t=Date.now(),a=sync({},t),room=a.room,b=sync({room},t)
 const ask=(who,action)=>sync({room,token:who.token,action},t)
 ask(a,'auto');ask(b,'auto')
 let first,second,hit=[false,false]
 for(let j=0;j<600;j++){
  t+=100;first=ask(a);second=ask(b)
  assert.deepEqual(first.enemy,second.enemy)
  first.players.forEach(p=>{if(p.cut)hit[p.slot]=true})
  if(first.kills===4)break
 }
 assert.deepEqual(hit,[true,true]);assert.equal(first.kills,4)
 assert.equal(first.coins,162);assert.equal(second.coins,162)
 ask(a,'upgrade');t+=100;assert.equal(ask(a).coins,142)
 ask(a,'again');t+=100;assert.equal(ask(b,'again').cycle,1)
 t+=100;assert.equal(ask(a).cycle,2)
})
