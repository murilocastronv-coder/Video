'use strict'
const {randomBytes}=require('node:crypto')
const fs=require('node:fs')
const {gzipSync}=require('node:zlib')
const rooms=new Map()
const files=new Map(['index.html','game.js','three.js','LICENSE'].map(name=>{
 const data=fs.readFileSync(__dirname+'/'+name)
 return ['/darkness/'+name,{data,gzip:gzipSync(data),mime:name.endsWith('html')?'text/html':name.endsWith('.js')?'text/javascript':'text/plain'}]
}))
const token=n=>randomBytes(n).toString('hex')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const live=(r,t)=>[...r.players.values()].filter(p=>t-p.seen<4500)
function spawn(r){
 const n=r.kills
 if(n>=4){r.enemy=null;return}
 const max=(n===3?185:54+12*n)+18*(r.cycle-1)
 r.enemy={x:[-1.6,-2,2,0][n],z:[5,0,-6,-13][n],hp:max,max,at:0,hit:0,target:''}
}
function invite(now){
 const r={id:token(8),players:new Map(),kills:0,cycle:1,seen:now,time:now}
 spawn(r);rooms.set(r.id,r);return r
}
function note(p,msg){p.message=msg;p.seq++}
function join(r,t){
 for(const [k,p] of r.players)if(t-p.seen>30000)r.players.delete(k)
 if(r.players.size>=4)return
 const slot=[0,1,2,3].find(i=>![...r.players.values()].some(p=>p.slot===i))
 const p={slot,x:slot-1.5,z:12,hp:100,mp:100,rank:1,coins:0,seen:t,dx:0,dz:0,auto:false,
  next:0,healAt:0,cut:0,burst:0,seq:0,angle:Math.PI,action:'',ready:false}
 const k=token(24);r.players.set(k,p);return k
}
function step(r,t){
 const team=live(r,t),e=r.enemy
 for(const p of team){
  p.mp=Math.min(100,p.mp+.3)
  const a=p.action;p.action=''
  if(a==='again'&&!e)p.ready=true
  if(a==='upgrade'&&p.coins>=20*p.rank){
   p.coins-=20*p.rank;p.rank++;note(p,'Espada reforçada!')
  }
  if(a==='auto')p.auto=!p.auto
  let x=p.dx,z=p.dz
  if(t-p.seen>500){x=z=0}
  if(x||z)p.auto=false
  if(e&&p.auto&&distance(p,e)>1.94){
   x=e.x-p.x+(p.slot-1.5)*.64;z=e.z-p.z+.56
  }
  const len=Math.max(1,Math.hypot(x,z))
  if(x||z)p.angle=Math.atan2(x,z)
  p.x=Math.max(-3.85,Math.min(3.85,p.x+.23*x/len))
  p.z=Math.max(-15.5,Math.min(15,p.z+.23*z/len))
  if((a==='heal'||p.auto&&p.hp<53)&&t>=p.healAt&&p.mp>=23&&p.hp<100){
   p.hp=Math.min(100,p.hp+42);p.mp-=23;p.healAt=t+5000;note(p,'Luz de Véspera')
  }
  if(!e||e.hp<=0||t<p.next)continue
  let skill=a==='spell'||p.auto&&p.mp>=53&&distance(p,e)<2.1
  if(!skill&&a!=='strike'&&!(p.auto&&distance(p,e)<2.1))continue
  if(distance(p,e)>(skill?5:2.55)){note(p,'Aproxime-se do inimigo');continue}
  if(skill&&p.mp<32)continue
  p.cut=t;p.next=t+(skill?910:580);p.angle=Math.atan2(e.x-p.x,e.z-p.z)
  if(skill){p.burst=t;p.mp-=32}
  e.hp-=(12+5*p.rank)*(skill?2:1);e.hit=t
 }
 if(!team.length)return
 if(!e){
  if(team.every(p=>p.ready)){
   r.cycle++;r.kills=0;spawn(r)
   for(const p of r.players.values())Object.assign(p,{ready:false,hp:100,mp:100,z:12,x:p.slot-1.5,auto:false})
  }
  return
 }
 if(e.hp<=0){
  const loot=r.kills===3?90:24
  r.kills++;spawn(r)
  for(const p of team){
   p.coins+=loot;p.hp=Math.min(100,p.hp+20)
   if(!r.enemy)p.auto=false
   note(p,'Vitória do grupo · +'+loot+' ouro')
  }
  return
 }
 const target=team.sort((a,b)=>distance(e,a)-distance(e,b))[0],d=distance(e,target)
 e.target=target.slot
 if(d>1.75&&d<5.4){e.x+=(target.x-e.x)*.076/d;e.z+=(target.z-e.z)*.076/d}
 if(d>2.25)e.at=0
 else if(!e.at)e.at=t+1240
 else if(t>=e.at){
  e.at=t+1600;target.hp-=r.kills===3?22:12
  if(target.hp<=0){
   Object.assign(target,{hp:100,mp:100,x:target.slot-1.5,z:12,auto:false})
   note(target,'Você despertou na vila')
  }
 }
}
function sync(d,t=Date.now()){
 if(!d||typeof d!=='object')return {error:'invalid'}
 if(!d.room&&rooms.size>=200)return {error:'busy'}
 const r=d.room?rooms.get(d.room):invite(t)
 if(!r)return {error:'expired'}
 const key=r.players.has(d.token)?d.token:join(r,t)
 if(!key)return {error:'full'}
 const p=r.players.get(key)
 if(t-r.time>5000)r.time=t
 while(r.time+50<=t){r.time+=50;step(r,r.time)}
 p.seen=r.seen=t
 p.dx=Number.isFinite(d.x)&&Math.abs(d.x)<=1?d.x:0
 p.dz=Number.isFinite(d.z)&&Math.abs(d.z)<=1?d.z:0
 if(typeof d.action==='string')p.action=d.action.slice(0,12)
 const players=live(r,t).map(({slot,x,z,angle,hp,rank,auto,ready,cut,burst})=>({slot,x,z,angle,hp,rank,auto,ready,cut,burst}))
 return {room:r.id,token:key,time:t,me:p.slot,players,coins:p.coins,mp:p.mp,seq:p.seq,message:p.message,
  healAt:p.healAt,kills:r.kills,cycle:r.cycle,enemy:r.enemy}
}
setInterval(()=>{for(const [id,r] of rooms)if(Date.now()-r.seen>1800000)rooms.delete(id)},60000).unref()
function handle(req,res,path){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 if(path==='/darkness'){res.writeHead(302,{Location:'/darkness/index.html'});return res.end()}
 const file=files.get(path)
 if(file&&['HEAD','GET'].includes(req.method)){
  res.setHeader('Content-Type',file.mime+'; charset=utf-8')
  res.setHeader('Vary','Accept-Encoding')
  const compressed=/\bgzip\b/.test(req.headers['accept-encoding']||'')
  if(compressed)res.setHeader('Content-Encoding','gzip')
  return res.end(req.method==='HEAD'?undefined:compressed?file.gzip:file.data)
 }
 if(path!=='/darkness/sync'||req.method!=='POST'){res.writeHead(404);return res.end()}
 if(req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);return res.end()}
 let input=''
 req.setEncoding('utf8')
 req.on('data',part=>{if(input.length<=1024)input+=part})
 req.on('end',()=>{
  if(input.length>1024){res.writeHead(413);return res.end()}
  try{const reply=sync(JSON.parse(input));res.setHeader('Content-Type','application/json');res.end(JSON.stringify(reply))}
  catch{res.writeHead(400);res.end()}
 })
}
module.exports={handle,sync}
if(require.main===module)require('node:http').createServer((req,res)=>handle(req,res,req.url.split('?')[0])).listen(process.env.PORT||3092)
