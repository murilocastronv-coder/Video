'use strict'

// All timings and achievements come from the server. These sessions do not affect
// story battles. Duel state is ephemeral; timed race and invasion state is saved.
const kinds=['pvp','race','invasion']
const minute=60,hour=60*minute,opening=15*minute
const raceRoute=[[0,6],[0,-3],[0,-12],[0,-19],[0,6]]
const raceLimit=120,raceMin=8,duelLimit=90,idleLimit=12
const duelLife=100,bossLife=84,guardianLife=80,bossX=0,bossZ=-16
const safe=t=>Number.isFinite(t)&&t>=0

function schedule(t){
 if(!safe(t))throw new RangeError('Invalid event time')
 const base=Math.floor(t/hour)*hour
 const slot=Math.floor((t-base)/(20*minute))
 const starts=base+slot*20*minute
 const event=(start,index)=>({id:kinds[index]+':'+start,kind:kinds[index],starts:start,ends:start+opening})
 return {active:t<starts+opening?event(starts,slot):null,next:event(starts+20*minute,(slot+1)%3)}
}
// Hora Nobre: every day 19:00-22:00 in Brasília (UTC-3, no daylight saving).
// An event keeps the rate of the moment it opened.
const day=24*hour,primeStart=22*hour,primeLength=3*hour,primeRate=2
function prime(t){
 if(!safe(t))throw new RangeError('Invalid event time')
 const last=Math.floor((t-primeStart)/day)*day+primeStart
 const active=t<last+primeLength,starts=active?last:last+day
 return {active,starts,ends:starts+primeLength,rate:primeRate}
}
const rateOf=ev=>prime(ev.starts).active?primeRate:1
function windowAt(t){return schedule(t).active}
const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<=r
const has=(d,k)=>d?.action===k

function create(){
 let queue=new Map(),members=new Map(),windowId=null,lastSweep=-Infinity
 function rotate(ev,t){
  if(windowId!==ev?.id){
   queue=new Map();members=new Map();lastSweep=-Infinity
   windowId=ev?.id
  }
  if(ev?.kind!=='pvp'||t-lastSweep<1)return
  lastSweep=t
  for(const [id,q] of queue)if(q.seen+idleLimit<=t)queue.delete(id)
  for(const duel of new Set(members.values())){
   if(duel.status==='duel'){
    const [a,b]=duel.players
    const aAbsent=a.seen+idleLimit<=t,bAbsent=b.seen+idleLimit<=t
    if(aAbsent&&bAbsent){members.delete(a.id);members.delete(b.id)}
    else if(aAbsent||bAbsent)finish(duel,aAbsent?b.id:a.id)
    else if(duel.ends<=t)finish(duel,a.hp===b.hp?null:a.hp>b.hp?a.id:b.id)
   }
  }
 }
 function finish(duel,winner){
  duel.status='finished'
  duel.winner=winner
 }
 function pvp({id,p,d,t,active,view,note}){
  let duel=members.get(id)
  if(duel){
   const me=duel.players.find(a=>a.id===id),other=duel.players.find(a=>a.id!==id)
   if(duel.status==='duel'){
    me.seen=t
    p.auto=false
    if(has(d,'liveLeave'))finish(duel,other.id)
    else if(has(d,'liveStrike')&&t>=me.strikeAt&&t<duel.ends){
     me.strikeAt=t+1.35
     other.hp=Math.max(0,other.hp-(t<other.guard?6:15))
     if(other.hp===0)finish(duel,id)
    }else if(has(d,'liveGuard')&&t>=me.guardAt&&t<duel.ends){
     me.guardAt=t+5;me.guard=t+1.8
    }
   }
   view.status=duel.status==='duel'?'duel':duel.winner==null?'draw':duel.winner===id?'won':'lost'
   if(duel.status==='duel')view.actions=['liveStrike','liveGuard','liveLeave']
   view.pvp={opponent:other.name,hp:me.hp,opponentHp:other.hp,maxHp:duelLife,ends:duel.ends,
    strikeReadyAt:me.strikeAt,guardReadyAt:me.guardAt}
   return
  }
  const q=queue.get(id)
  if(has(d,'liveLeave')||p.battle){queue.delete(id);if(p.battle)return}
  else if(q||has(d,'liveJoin')){
   p.auto=false
   if(!q)queue.set(id,{id,name:p.name,seen:t})
   else{q.seen=t;q.name=p.name}
   const rival=[...queue.values()].find(x=>x.id!==id&&x.seen+idleLimit>t)
   if(rival){
    const player=(entry)=>({...entry,hp:duelLife,strikeAt:t,guardAt:t,guard:t})
    duel={status:'duel',ends:Math.min(t+duelLimit,active.ends),players:[player(queue.get(id)),player(rival)]}
    for(const a of duel.players){members.set(a.id,duel);queue.delete(a.id)}
    if(note)note('Arena PvP · duelo iniciado')
    return pvp({id,p,d:{},t,active,view,note})
   }
  }
  if(queue.has(id)){view.status='queued';view.actions=['liveLeave']}
  else if(!p.battle&&active.ends-t>10)view.actions=['liveJoin']
 }
 function race({p,d,t,active,view,note,award}){
  let r=p.liveRace?.id===active.id?p.liveRace:null
  if(r?.phase==='running'){
   if(t-r.started>raceLimit||p.battle||has(d,'home')||has(d,'story')||has(d,'liveLeave')){
    r.phase='cancelled';note('Corrida interrompida. Você pode tentar novamente.')
   }else{
    const [x,z]=raceRoute[r.index]
    if(near(p,x,z,1.5)){
     if(r.index+1===raceRoute.length){
      if(t-r.started>=raceMin){
       r.index++;r.phase='done';r.finished=t
       const k=rateOf(active)
       award(50*k,35*k,2*k)
       note((k>1?'Hora Nobre · ':'')+'Corrida concluída · +'+35*k+' ouro, +'+50*k+' XP e +'+2*k+' cristais')
      }
     }else{
      r.index++
      note('Corrida · ponto '+r.index+'/'+raceRoute.length)
     }
    }
   }
  }
  if(r?.phase!=='running'&&r?.phase!=='done'&&!p.battle&&active.ends-t>raceMin){
   const [x,z]=raceRoute[0]
   if(has(d,'liveJoin')&&near(p,x,z,3)){
    p.auto=false
    r=p.liveRace={id:active.id,phase:'running',index:0,started:t}
    note('Corrida iniciada · siga os pontos em ordem')
   }else view.actions=['liveJoin']
  }
  if(r?.phase==='running'){
   p.auto=false
   view.status='racing';view.actions=['liveLeave']
  }
  if(r?.phase==='done')view.status='finished'
  const checkpoint=r?.index??0
  const [x,z]=raceRoute[Math.min(checkpoint,raceRoute.length-1)]
  view.race={checkpoint,total:raceRoute.length,x,z,nearStart:near(p,...raceRoute[0],3),
   elapsed:r?Math.max(0,(r.finished??t)-r.started):0,result:r?.phase==='done'?r.finished-r.started:null}
 }
 function invasion({p,d,t,active,view,note,award}){
  let s=p.liveInvasion?.id===active.id?p.liveInvasion:null
  const nearby=near(p,bossX,bossZ,4)
  if(s?.phase==='fighting'){
   p.auto=false
   if(p.battle||has(d,'home')||has(d,'story')||has(d,'liveLeave')){
    s.phase='defeated';s.retryAt=t+5
    note('Invasão interrompida. Você pode tentar novamente.')
   }else if(nearby){
    if(has(d,'liveGuard')&&t>=s.guardAt){s.guardAt=t+5;s.shield=t+2}
    if(has(d,'liveStrike')&&t>=s.strikeAt){
     s.strikeAt=t+1.4
     s.hp=Math.max(0,s.hp-14)
     if(!s.hp){
      const k=rateOf(active)
      s.phase='done';award(85*k,60*k,3*k)
      note((k>1?'Hora Nobre · ':'')+'Invasor vencido · +'+60*k+' ouro, +'+85*k+' XP e +'+3*k+' cristais')
     }else if(t>=s.shield){
      s.life=Math.max(0,s.life-18)
      if(!s.life){s.phase='defeated';s.retryAt=t+8;note('O invasor venceu. Tente defender antes de golpear.')}
     }
    }
   }
  }
  if(!p.battle&&s?.phase!=='fighting'&&s?.phase!=='done'&&t>=(s?.retryAt??0)&&active.ends-t>10){
   if(has(d,'liveJoin')&&nearby){
    p.auto=false
    s=p.liveInvasion={id:active.id,phase:'fighting',hp:bossLife,life:guardianLife,strikeAt:t,guardAt:t,shield:t}
    note('Invasão iniciada · derrote o invasor na trilha ao norte')
   }else view.actions=['liveJoin']
  }
  if(s?.phase==='fighting'){view.status='invading';view.actions=nearby?['liveStrike','liveGuard','liveLeave']:['liveLeave']}
  if(s?.phase==='done')view.status='complete'
  if(s?.phase==='defeated')view.status='defeated'
  view.invasion={name:'Sentinela da Maré',hp:s?.hp??bossLife,maxHp:bossLife,life:s?.life??guardianLife,maxLife:guardianLife,
   x:bossX,z:bossZ,nearby,personalEncounter:true,strikeReadyAt:s?.strikeAt??t,guardReadyAt:s?.guardAt??t}
 }
 function step({id,p,d={},t,note=()=>{},award}){
  const {active,next}=schedule(t)
  const view={prime:prime(t),active,next,status:'idle',actions:[],pvp:null,race:null,invasion:null}
  rotate(active,t)
  if(!active)return view
  const ctx={id,p,d,t,active,view,note,award}
  if(active.kind==='pvp')pvp(ctx)
  if(active.kind==='race')race(ctx)
  if(active.kind==='invasion')invasion(ctx)
  return view
 }
 return {step}
}
module.exports={schedule,prime,windowAt,create}
