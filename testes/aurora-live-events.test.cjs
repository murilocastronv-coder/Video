const test=require('node:test')
const assert=require('node:assert/strict')
const {schedule,windowAt,create}=require('../aurora/live-events.cjs')
const epoch=Date.parse('2026-01-05T12:00:00Z')/1000
const add=(m,s=0)=>epoch+m*60+s
const player=(name,x=0,z=6)=>({name,x,z,auto:true,battle:null,xp:0,gold:0,crystals:0})
function session(arena,id,p,t,action,data={}){
 return arena.step({id,p,t,d:{action,...data},
  award:(xp,gold,crystals)=>{p.xp+=xp;p.gold+=gold;p.crystals+=crystals;}})
}

test('hourly schedule and intermissions are fixed in UTC',()=>{
 assert.equal(windowAt(add(0)).kind,'pvp')
 assert.equal(windowAt(add(14,59)).kind,'pvp')
 assert.equal(windowAt(add(15)),null)
 assert.equal(schedule(add(15)).next.kind,'race')
 assert.equal(windowAt(add(20)).kind,'race')
 assert.equal(schedule(add(35)).next.kind,'invasion')
 assert.equal(windowAt(add(40)).kind,'invasion')
 assert.equal(windowAt(add(55)),null)
 assert.equal(schedule(add(55)).next.starts,add(60))
 assert.equal(windowAt(add(60)).kind,'pvp')
})
test('real PvP requires two players opting in, respects guarding and cooldown, prevents rematch rewards',()=>{
 const arena=create(),a=player('Ana'),b=player('Beto'),c=player('Cris'),t=add(0,20)
 assert.equal(session(arena,'a',a,t,'liveStrike',{damage:10000}).status,'idle')
 assert.equal(session(arena,'a',a,t,'liveJoin').status,'queued')
 assert.equal(session(arena,'c',c,t).status,'idle')
 let v=session(arena,'b',b,t+1,'liveJoin')
 assert.equal(v.status,'duel');assert.equal(v.pvp.opponent,'Ana')
 session(arena,'a',a,t+2,'liveGuard')
 v=session(arena,'b',b,t+2.1,'liveStrike',{damage:1e9,target:'c'})
 assert.equal(v.pvp.opponentHp,94)
 assert.equal(session(arena,'b',b,t+2.2,'liveStrike').pvp.opponentHp,94)
 for(let i=0;i<7;i++){
  const now=t+5+i*2
  session(arena,'a',a,now)
  v=session(arena,'b',b,now+.1,'liveStrike')
 }
 assert.equal(v.status,'won')
 assert.equal(session(arena,'a',a,t+20,'liveJoin').status,'lost')
 assert.equal(a.gold,0);assert.equal(b.gold,0)
})
test('PvP stale queue does not enter a duel and active surrender counts as defeat',()=>{
 const arena=create(),a=player('Ana'),b=player('Beto'),t=add(0,20)
 assert.equal(session(arena,'a',a,t,'liveJoin').status,'queued')
 assert.equal(session(arena,'b',b,t+15,'liveJoin').status,'queued')
 assert.equal(session(arena,'a',a,t+16,'liveJoin').status,'duel')
 assert.equal(session(arena,'a',a,t+17,'liveLeave').status,'lost')
 assert.equal(session(arena,'b',b,t+18).status,'won')
})
test('race uses server position and ordered checkpoints, persisting payout once',()=>{
 const arena=create(),p=player('Ana'),t=add(20)
 assert.equal(session(arena,'a',p,t,'liveJoin').status,'racing')
 session(arena,'a',p,t+.3)
 assert.equal(session(arena,'a',p,t+1,'liveStrike',{checkpoint:5,z:-3}).race.checkpoint,1)
 p.z=-19
 assert.equal(session(arena,'a',p,t+2).race.checkpoint,1)
 for(const [delta,z] of [[4,-3],[7,-12],[10,-19],[16,6]]){
  p.z=z;session(arena,'a',p,t+delta)
 }
 assert.equal(session(arena,'a',p,t+17).status,'finished')
 assert.equal(p.gold,35);assert.equal(p.xp,50);assert.equal(p.crystals,2)
 const reload=JSON.parse(JSON.stringify(p))
 assert.equal(session(create(),'a',reload,t+18,'liveJoin').status,'finished')
 assert.equal(reload.gold,35)
})
test('invasion requires location, denies client damage and duplicate awards, and tracks separate encounters',()=>{
 const arena=create(),p=player('Ana'),b=player('Beto',0,-16),t=add(40)
 assert.equal(session(arena,'a',p,t,'liveJoin',{z:-16}).status,'idle')
 p.z=-16
 assert.equal(session(arena,'a',p,t+.1,'liveJoin').status,'invading')
 assert.equal(session(arena,'b',b,t+.1,'liveJoin').invasion.hp,84)
 session(arena,'a',p,t+.2,'liveGuard')
 assert.equal(session(arena,'a',p,t+.3,'liveStrike',{damage:1e9}).invasion.hp,70)
 assert.equal(session(arena,'a',p,t+.4,'liveStrike').invasion.hp,70)
 p.z=3
 assert.equal(session(arena,'a',p,t+2,'liveStrike').invasion.hp,70)
 p.z=-16
 for(const s of [2.2,3.8,5.4,7,8.6]){
  if(s===5.4)session(arena,'a',p,t+s-.1,'liveGuard')
  session(arena,'a',p,t+s,'liveStrike')
 }
 assert.equal(session(arena,'a',p,t+10,'liveJoin').status,'complete')
 assert.equal(p.gold,60);assert.equal(p.xp,85);assert.equal(p.crystals,3)
 assert.equal(b.liveInvasion.hp,84)
})
