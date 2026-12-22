'use strict';
const test=require('node:test'),assert=require('node:assert/strict')
const {create,guest,tick,wild,world}=require('../aurora/server.cjs')
const npc=require('../aurora/npcs.cjs')
const {PGlite}=require('@electric-sql/pglite')
const {render}=require('../studio_aurora_landing.js')
test('25 server NPCs evolve, walk, catch and fight on private state with no account or public chat',()=>{
 let t=1000;const bots=npc.create({guest,tick,wild,houses:world.houses,now:()=>t});const start=bots.snapshot()
 assert.equal(start.length,25);assert.equal(new Set(start.map(a=>a.id)).size,25);assert(start.every(a=>a.npc))
 let max=0
 for(let i=0;i<1000;i++){t+=.35;bots.step(t);const s=bots.snapshot();max=Math.max(max,s.filter(a=>a.battle!==null).length);assert(s.every(a=>Math.abs(a.x)<18&&Math.abs(a.z)<22&&!world.houses.some(([x,z])=>Math.abs(a.x-x)<=2.85&&Math.abs(a.z-z)<=2.85)))}
 const end=bots.snapshot();assert(end.every((a,i)=>Math.hypot(a.x-start[i].x,a.z-start[i].z)>1||a.wins>0));assert(end.some(a=>a.captures>0&&a.wins>0&&a.level>1));assert(max>0);assert.equal(bots.snapshot(t+3).length,0)
})
test('public count never includes NPCs as real people; private list distinguishes both and no NPCs persisted',async()=>{
 const db=new PGlite()
 try{
  const game=create(db);assert.deepEqual(game.presence(),{real:0,npcs:25,total:25})
  const a=await game.play({action:'name',value:'Luz'});assert.equal(a.npcs.length,25);assert.equal(a.peers.length,0);assert.equal(a.presence.real,1);assert.equal(a.presence.total,26)
  const b=await game.play({token:a.token});assert.equal(b.presence.real,1);assert.equal(b.npcs.length,25)
  const list=game.presence(undefined,true);assert.equal(list.players[0].name,'Luz');assert.equal(list.bots.length,25);assert(!JSON.stringify(list).includes(a.token))
  const c=await game.play({action:'name',value:'Lia'});assert.equal(c.presence.real,2);assert.equal(c.presence.total,27);assert(!c.peers.some(q=>q.npc));assert.equal((await db.query('SELECT count(*)::int AS n FROM aurora_guardians')).rows[0].n,2)
  const r={headers:{},body:''};await game.handle({method:'GET'},{setHeader:(k,v)=>r.headers[k]=v,end:b=>r.body=b},'/aurora/presence');assert.deepEqual(JSON.parse(r.body),{real:2,npcs:25,total:27})
  assert.equal(game.online(a.time+31),0)
 }finally{await db.close()}
})
test('landing has separately labelled real players, NPCs and combined count, not fake social proof',()=>{
 const html=render({base:'https://muriloarts.art',locale:'pt',presence:{real:0,npcs:25,total:25}})
 assert.match(html,/data-presence="real">0<\/strong><span>Jogadores reais online/)
 assert.match(html,/data-presence="npcs">25<\/strong><span>NPCs ativos/)
 assert.match(html,/data-presence="total">25<\/strong>/)
})
