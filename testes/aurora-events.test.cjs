const test=require('node:test')
const assert=require('node:assert/strict')
const ev=require('../aurora/events.cjs')
const {render}=require('../studio_aurora_landing')
const {guest,tick,wild}=require('../aurora/server.cjs')
const monday=Date.parse('2026-01-05T00:00:00Z')/1000
const week=604800
test('weekly rotation changes exactly on Monday UTC and wraps',()=>{
 assert.equal(ev.current(monday-1).id,'patrol')
 assert.equal(ev.current(monday).id,'guardians')
 assert.equal(ev.current(monday+week-1).id,'guardians')
 assert.equal(ev.current(monday+week).id,'bonds')
 assert.equal(ev.current(monday+2*week).id,'patrol')
 assert.equal(ev.current(monday+3*week).id,'guardians')
})
test('real wins only; grant once, survive JSON save and reset next week',()=>{
 let p=guest(monday)
 p.welcome.until=0 // weekly prize alone, without the starter bonus
 p.auto=true
 tick(p,{action:'weekly',value:999},monday,wild(monday),[])
 assert.equal(p.weeklyEvent,undefined)
 let t=monday
 for(let i=0;i<5;i++){
  t+=1
  p.battle={i:0,hp:1,max:46,next:t+2}
  tick(p,{action:'attack'},t,wild(t),[])
 }
 assert.deepEqual(ev.progress(p,ev.current(t)),{count:5,done:true})
 assert.equal(p.gold,25+5*8+55)
 assert.equal(p.crystals,8+5+3)
 p=JSON.parse(JSON.stringify(p))
 t+=1
 p.battle={i:0,hp:1,max:46,next:t+2}
 tick(p,{action:'attack'},t,wild(t),[])
 assert.equal(p.gold,25+6*8+55)
 assert.deepEqual(ev.progress(p,ev.current(monday+week)),{count:0,done:false})
})
test('capture events ignore wins and give one reward',()=>{
 const t=monday+week,p=guest(t)
 for(let i=0;i<20;i++)ev.record(p,t,'win',()=>assert.fail())
 for(let i=0;i<4;i++)ev.record(p,t,'capture',(_player,xp,gold)=>{p.xp+=xp;p.gold+=gold})
 assert.equal(p.gold,70);assert.equal(p.xp,65);assert.equal(p.crystals,13)
 assert.deepEqual(ev.progress(p,ev.current(t)),{count:3,done:true})
})
test('Portuguese landing describes the live and upcoming event and links the original game',()=>{
 const html=render({base:'https://muriloarts.art',locale:'pt',now:monday})
 for(const pattern of [/Guardiões da Vila/,/Festival dos Vínculos/,/Vença 5 batalhas/,/\/eternal-monsters-online/,/O Sino das Marés/,/id="roadmap"/,/2026-01-12T00:00:00.000Z/])assert.match(html,pattern)
 assert.doesNotMatch(html,/Murilo Rewards|play.google.com/)
 const en=render({base:'https://muriloarts.art',locale:'en',now:monday})
 assert.match(en,/Weekly challenge/)
})
