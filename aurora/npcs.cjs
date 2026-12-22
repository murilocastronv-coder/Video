'use strict'
// Server-owned villagers: no accounts, referral credits, chat impersonation,
// ranking entries, real-player PvP, or database writes. Their progress is local.
const names='Ari Bia Caio Dália Elian Fani Gael Hana Íris Juno Kai Luma Mavi Nilo Olívia Pingo Quim Ravi Sora Tali Uli Vivi Wren Yara Zeno Alina Breno Celina Davi Estela Félix Iara Jonas Lia Mauro'.split(' ')
const homes=[[-4,5],[0,6],[4,5],[-5,0],[5,0],[-4,-3],[3,-7],[-2,-10],[2,-14],[-2,-18],[0,17],[5,13],[-5,11],[11,15],[-9,15],[-15,-14],[15,-14],[0,0],[-6,5],[6,-4],[4,10],[-3,14],[1,-19],[-6,-12],[6,17],[2,4],[-1,-5],[4,-16],[-4,8],[6,0],[-5,15],[10,14],[14,15],[-2,19],[3,15]]
function create({guest,tick,wild,houses,now=()=>Date.now()/1000,random=Math.random}){
 const actors=names.map((name,i)=>{
  const p=guest(now());Object.assign(p,{name,x:homes[i][0],z:homes[i][1],active:i%10,owned:[i%10]})
  return {id:'npc-'+String(i+1).padStart(2,'0'),p,i,online:i<25,mode:i%3===0?'rest':i%3===1?'patrol':'hunt',until:now()+1+i%8,route:[],nextAction:0,walkSpeed:.37+(i%5)*.11}
 })
 let nextChange=now()+45+random()*30,direction=1,firstRise=true
 function rotate(t){
  if(t<nextChange)return
  nextChange=t+45+random()*30
  const online=actors.filter(a=>a.online),offline=actors.filter(a=>!a.online)
  if(online.length>=35){firstRise=false;direction=-1}
  else if(online.length<=25)direction=1
  else if(!firstRise&&random()<.22)direction=-direction
  if(direction>0&&offline.length){
   const a=offline[Math.floor(random()*offline.length)]
   a.online=true;a.route=[];a.target=null;a.mode='patrol';a.until=t+12+a.i%7;a.p.last=t;a.p.battle=null;a.p.auto=false
  }else if(direction<0&&online.length>25){
   const free=online.filter(a=>!a.p.battle)
   if(free.length){const a=free[Math.floor(random()*free.length)];a.online=false;a.route=[];a.target=null}
  }
 }
 const safe=(x,z)=>Math.abs(x)<17.9&&Math.abs(z)<21.9&&!houses.some(([a,b])=>Math.abs(x-a)<=3.05&&Math.abs(z-b)<=3.05)
 function path(p,target){
  const ix=Math.round(p.x),iz=Math.round(p.z),tx=Math.round(target[0]),tz=Math.round(target[1]),key=(x,z)=>x+','+z
  const first=key(ix,iz),last=key(tx,tz),queue=[[ix,iz]],prev=new Map([[first,null]])
  if(!safe(tx,tz))return []
  for(let n=0;n<queue.length;n++){
   const [x,z]=queue[n],k=key(x,z)
   if(k===last){const steps=[];let cur=k;while(cur!==first){steps.push(cur.split(',').map(Number));cur=prev.get(cur)}return steps.reverse()}
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=z+b,id=key(u,v);if(!prev.has(id)&&safe(u,v)){prev.set(id,k);queue.push([u,v])}}
  }
  return []
 }
 function navigate(a,target){
  const p=a.p
  if(!a.route.length)a.route=path(p,target)
  while(a.route.length&&Math.hypot(a.route[0][0]-p.x,a.route[0][1]-p.z)<.43)a.route.shift()
  if(!a.route.length)return {}
  const [x,z]=a.route[0],dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz)||1
  const speed=Math.min(a.walkSpeed,len/2)
  return {x:dx/len*speed,z:dz/len*speed}
 }
 function step(t=now()){
  rotate(t)
  const positions=wild(t)
  for(const a of actors){
   if(!a.online)continue
   const p=a.p;let d={}
   // A previous story objective may turn auto off; NPCs use manual decisions.
   if(p.battle){a.mode='battle';a.route=[]
    if(t>=a.nextAction){const b=p.battle,canCatch=!p.owned.includes(b.i)&&p.crystals&&b.hp/b.max<.56
     d.action=canCatch?'capture':p.hp<40&&t>=p.roll?'dodge':p.energy>=35&&b.hp>22?'magic':'attack'
     a.nextAction=t+.7+(a.i%4)*.17
    }
   }else{
    if(a.mode==='battle'||t>=a.until){
     a.mode=p.hp<43?'rest':((Math.floor(t/15)+a.i)%5===0?'rest':(Math.floor(t/16)+a.i)%3===0?'patrol':'hunt')
     a.until=t+12+(a.i%7)*3;a.route=[];a.target=null
    }
    if(p.crystals<2&&p.gold>=10)d.action='buy'
    else if(a.mode==='rest'){
     // Stay still and let the existing game's health and energy recovery function.
    }else if(a.mode==='patrol'){
     if(!a.target||Math.hypot(p.x-a.target[0],p.z-a.target[1])<.9){a.target=homes[(a.i+3+Math.floor(t/18))%homes.length];a.route=[]}
     d=navigate(a,a.target)
    }else{
     const nearest=positions.map(([x,z],i)=>({i,dist:Math.hypot(x-p.x,z-p.z)})).filter(b=>p.respawn[b.i]<=t).sort((a,b)=>a.dist-b.dist)[0]
     if(nearest?.dist<3.75){d.action='attack';a.route=[]}
     else if(nearest){
      const pos=positions[nearest.i]
      if(a.targetIndex!==nearest.i||!a.route.length){
       a.targetIndex=nearest.i;a.route=[]
       // Choose an accessible point within encounter distance, not a house.
       const candidates=[[0,0],[0,2],[0,-2],[2,0],[-2,0]].map(([x,z])=>[Math.round(pos[0])+x,Math.round(pos[1])+z]).filter(([x,z])=>safe(x,z))
       a.target=candidates.sort((u,v)=>Math.hypot(p.x-u[0],p.z-u[1])-Math.hypot(p.x-v[0],p.z-v[1]))[0]
      }
      if(a.target)d=navigate(a,a.target)
     }
    }
   }
   tick(p,d,t,positions,[])
  }
 }
 function snapshot(t=now()){
  return actors.filter(a=>a.online&&t-a.p.last<=2&&a.p.last<=t).map(({p,id,mode,i})=>({id,name:p.name,x:p.x,z:p.z,npc:true,role:mode,level:p.level,active:p.active,wins:p.wins,captures:p.catches,color:i%5,cast:p.cast,battle:p.battle?.i??null}))
 }
 return {step,snapshot}
}
module.exports={create,names}
