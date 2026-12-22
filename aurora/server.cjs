'use strict'
const {randomBytes,createHash}=require('node:crypto')
const fs=require('node:fs')
const story=require('./progression.cjs')
const events=require('./events.cjs')
const village=require('./village.cjs')
const shop=require('./shop.cjs')
const live=require('./live-events.cjs')
const npcModule=require('./npcs.cjs')
const world={
 shop:shop.catalog,
 campaign:require('./campaign.cjs'),
 houses:[[-10,-8],[10,-9],[-13,4],[12,6],[-6,-18],[7,-19]],
 names:'Lumiri Florim Brasejo Musgote Pluvia Frísio Faísca Miral Vesper Dracora'.split(' '),
 elements:'Água Natureza Fogo Natureza Água Gelo Elétrico Cristal Espírito Dragão'.split(' ')
}
const publicWorld=JSON.stringify(world,(key,value)=>key==='chapters'?value.map(c=>c.kind==='riddle'?{...c,target:null}:c):value)
const sites=[[2,1],[-3,0],[5,-4],[-4,-7],[3,-12],[-2,10],[6,13],[-8,14],[0,-20],[13,16]]
const wild=t=>sites.map(([x,z],i)=>[x+Math.sin(t*.51+i)*.85,z+Math.cos(t*.39+i)*.8])
const chance=b=>b&&!b.boss?Math.round(90-63*b.hp/b.max):0
function note(p,msg){p.msg=msg;p.seq++}
function reward(p,xp,gold){
 p.gold+=gold;p.xp+=xp
 while(p.level<1000&&p.xp>=40*p.level){p.xp-=40*p.level;p.level++}
}
function guest(t){
 return {name:'Guardião '+randomBytes(2).toString('hex'),x:0,z:6,level:1,xp:0,hp:100,energy:100,gold:25,crystals:8,
  welcome:village.welcome(t),owned:[0],active:0,wins:0,catches:0,battle:null,auto:false,mission:false,respawn:sites.map(()=>0),
  last:t,hit:0,roll:0,shield:0,cast:0,chat:0,msg:'Mira • Encontre os Eternais perto da vila.',seq:1}
}
function tick(p,d,t,positions,chat,paid=[]){
 const elapsed=Math.max(0,t-p.last),dt=Math.min(.4,elapsed)
 p.last=t
 const mins=Math.min(1440,Math.floor(elapsed/60))
 if(mins){
  reward(p,2*mins,mins);p.crystals+=Math.floor(mins/30)
  Object.assign(p,{battle:null,hp:100,energy:100})
  note(p,'Retorno • +'+mins*2+' XP, +'+mins+' ouro, +'+Math.floor(mins/30)+' cristais')
 }
 story.init(p)
 if(!mins)village.starterTick(p,t,note)
 const starter=village.kit(p,t)?village.starter:null
 let a=d.action
 if(a==='shop')return shop.action(p,d.value,note,paid)
 if(a==='cosmetic'){
  village.cosmetic(p,d.value,note)
  if(p.welcome?.equipped&&p.shop)p.shop.equipped=null
  return
 }
 if(a==='story')return story.action(p,d,t,positions,note,reward)
 const objective=story.current(p)
 if(objective?.kind==='visit'&&!p.story.done&&!p.battle&&Math.hypot(p.x-objective.target[0],p.z-objective.target[1])<1.45)story.complete(p,note)
 if(a==='auto')p.auto=!p.auto
 if(a==='chat'&&t-p.chat>2&&typeof d.value==='string'){
  const msg=d.value.replace(/[\p{C}]/gu,'').trim().slice(0,100)
  if(msg){chat.push(p.name+' · '+msg);if(chat.length>12)chat.shift();p.chat=t}
 }
 if(a==='name'&&!p.battle&&typeof d.value==='string')p.name=d.value.replace(/[^\p{L}\p{N} ]/gu,'').trim().slice(0,16)||p.name
 if(a==='buy'&&p.gold>=10){p.gold-=10;p.crystals+=3;note(p,'+3 cristais de vínculo')}
 if(a==='pick'&&p.owned.includes(d.value))p.active=d.value
 if(a==='home'){
  Object.assign(p,{x:0,z:6,hp:100,energy:100,battle:null,auto:false,wasMoving:false})
  return note(p,'Vila Aurora • Vida e energia restauradas')
 }
 p.energy=Math.min(100,p.energy+dt*6)
 let b=p.battle
 if(b)p.wasMoving=false
 if(!b){
  p.hp=Math.min(100,p.hp+dt*5)
  const dist=i=>Math.hypot(p.x-positions[i][0],p.z-positions[i][1])
  const target=positions.map((_,i)=>i).filter(i=>p.respawn[i]<=t).sort((a,b)=>dist(a)-dist(b))[0]
  let x=Number.isFinite(d.x)?d.x:0,z=Number.isFinite(d.z)?d.z:0
  if(x||z)p.auto=false
  if(p.auto&&target!=null){
   x=positions[target][0]-p.x;z=positions[target][1]-p.z
   if(Math.abs(p.x)>7&&Math.abs(z)>4){x=-p.x;z=0}
  }
  const len=Math.max(1,Math.hypot(x,z))
  const moving=!!(x||z),detail=p.wasMoving?dt:Math.min(dt,.135)
  p.wasMoving=moving
  for(let [axis,v] of [['x',x],['z',z]]){
   const old=p[axis];p[axis]+=detail*5*v/len
   if(Math.abs(p.x)>=18||Math.abs(p.z)>=22||world.houses.some(([u,w])=>Math.abs(p.x-u)<=2.85&&Math.abs(p.z-w)<=2.85))p[axis]=old
  }
  if(target!=null&&dist(target)<4.2&&(p.auto||['attack','magic','capture'].includes(a))){
   const hp=46+target*8
   b=p.battle={i:target,hp,max:hp,next:t+2,enemy:0}
  }else if(['attack','magic','capture'].includes(a))note(p,'Aproxime-se de uma criatura ou ligue AUTO')
 }
 if(!b)return
 const i=b.i
 if(a==='dodge'&&t>=p.roll){p.roll=t+3;p.shield=t+1.25}
 if(p.auto&&!a&&t>=p.hit)a=!b.boss&&!p.owned.includes(i)&&chance(b)>=55&&p.crystals?'capture':p.energy>=45&&b.hp>65?'magic':'attack'
 if(t>=p.hit&&['attack','magic','capture'].includes(a)){
  let caught=false
  if(a==='capture'){
   if(b.boss)note(p,'Derrote o chefe para libertá-lo')
   else if(!p.crystals)note(p,'Sem cristais • Compre na mochila')
   else{
    p.crystals--;p.hit=t+.8;caught=Math.random()*100<chance(b)
    if(!caught)note(p,'Escapou! Tente novamente')
   }
  }else if(a==='attack'||p.energy>=35){
   const magic=a==='magic',u=world.elements[p.active],v=world.elements[i]
   const strong=['ÁguaFogo','FogoNatureza','NaturezaÁgua','ElétricoÁgua','GeloDragão']
   const factor=strong.includes(u+v)?1.5:strong.includes(v+u)?.8:1
   p.hit=t+(magic?.95:.62);p.cast=t
   if(magic)p.energy-=35
   b.hp-=Math.round((9+Math.min(15,p.level)+(p.level>=3?4:0)+(starter?.attack??0))*(magic?2.1*factor:1))
  }
  if(caught||b.hp<=0){
   const gain=1+(starter?.bonus??0),wonXp=Math.round((25+i*3)*gain),wonGold=Math.round((8+i)*gain)
   p.wins++;p.respawn[i]=t+14;reward(p,wonXp,wonGold);p.battle=null
   if(caught){p.catches++;if(!p.owned.includes(i))p.owned.push(i)}else p.crystals++
   note(p,world.names[i]+(caught?' • Vínculo criado!':' • Vitória! +1 cristal')+' +'+wonXp+' XP')
   if(!p.mission&&p.wins>=3&&p.catches){p.mission=true;reward(p,60,100);note(p,'Missão concluída • +100 ouro e +60 XP')}
   story.victory(p,b,caught,note)
   const prize=events.record(p,t,caught?'capture':'win',reward)
   if(prize)note(p,'Evento concluído · +'+prize.gold+' ouro, +'+prize.xp+' XP e +'+prize.crystals+' cristais')
   return
  }
 }
 if(t>=b.next){
  b.next=t+2;b.enemy=t
  if(t>=p.shield)p.hp-=b.boss?14+objective.act:8+i;else note(p,'Esquiva perfeita!')
  if(p.hp<=0){Object.assign(p,{battle:null,auto:false,hp:100,x:0,z:6});note(p,'Mira trouxe você de volta à vila')}
 }
}
const assets=new Map(['style.css','client.js','scene.js','guardian.js','motion.mjs','performance.mjs','index.html','br.js','convites.html','presence.js','build3d.js','scenery.js','creatures.js'].map(n=>['/aurora/'+n,fs.readFileSync(__dirname+'/'+n)]))
function create(pool,premium,accounts){
 const promo=require('./br.cjs')
 let br
 try{
  br=promo.create(process.env.RENDER?'/var/data/creator-media/.aurora-br.sqlite':':memory:')
  const run=()=>br.schedule().catch(()=>console.warn('Agenda BR indisponível'))
  run();setInterval(run,60000).unref()
  console.info('Aurora BR ativa',process.env.BR_CANAIS_AUTORIZADOS?'configurada':'somente mural')
 }catch(e){console.warn('Aurora BR indisponível',e.code)}
 const active=new Map(),busy=new Set(),chat=[],limits=new Map(),arena=live.create()
 const npcs=npcModule.create({guest,tick,wild,houses:world.houses})
 const npcEpoch=randomBytes(6).toString('hex');let npcFrame=0,lastNpcFrame=Date.now()/1000
 function advanceBots(t=Date.now()/1000){
  if(t-lastNpcFrame<.3)return
  lastNpcFrame=t
  try{npcs.step(t);npcFrame++}catch(e){console.warn('Falha em NPCs da Aurora',e.name)}
 }
 const botLoop=setInterval(()=>advanceBots(),350);botLoop.unref()
 function presence(t=Date.now()/1000,details=false){
  if(Math.abs(t-Date.now()/1000)<2)advanceBots(t)
  const real=Array.from(active.values()).map(s=>s.p).filter(p=>p.last<=t&&t-p.last<=30)
  const bots=npcs.snapshot(t)
  return {real:real.length,npcs:bots.length,total:real.length+bots.length,...(details?{players:real.map(p=>({name:p.name,level:p.level,role:p.battle?'battle':p.auto?'hunt':'online'})),bots:bots.map(({name,level,role,wins,captures})=>({name,level,role,wins,captures}))}:{})}
 }
 let schema
 const cleanup=setInterval(()=>{
  limits.clear()
  for(let [id,s] of active)if(Date.now()/1000-s.p.last>90&&!busy.has(id))active.delete(id)
 },60000);cleanup.unref()
 // With an account the guardian id comes from the signed-in user, never from the page.
 async function play(d,account){
  let token=account?undefined:typeof d.token==='string'&&/^[a-f0-9]{48}$/.test(d.token)?d.token:randomBytes(24).toString('hex')
  const id=account||createHash('sha256').update(token).digest('hex')
  if(busy.has(id)||active.size>1500&&!active.has(id))throw Error('Busy')
  busy.add(id)
  try{
   schema??=pool.query('CREATE TABLE IF NOT EXISTS aurora_guardians (id text PRIMARY KEY, state jsonb NOT NULL)').catch(e=>{schema=null;throw e})
   await schema
   let session=active.get(id)
   if(!session){
    const row=(await pool.query('SELECT state FROM aurora_guardians WHERE id=$1',[id])).rows[0]
    session={p:row?.state||guest(Date.now()/1000),saved:0,fresh:!row}
   }
   const t=Date.now()/1000,positions=wild(t),p=structuredClone(session.p)
   const liveStatus=session.liveEvent?.status
   let paid=[]
   if(premium)try{paid=await premium.owned(id)}catch{}
   const suppress=(liveStatus==='duel'||liveStatus==='invading')&&['attack','magic','capture','dodge','auto'].includes(d.action)
   tick(p,suppress?{...d,action:undefined}:d,t,positions,chat,paid)
   const liveEvent=arena.step({id,p,d,t,award:(xp,gold,crystals)=>{reward(p,xp,gold);p.crystals+=crystals;},note:msg=>note(p,msg)})
   if(br&&(!session.checked||t-session.checked>=30||p.wins>session.p.wins)){
    try{br.credit(id,p,session.fresh===true,d);session.checked=t}catch{console.warn('Falha BR no crédito')}
   }
   if(t-session.saved>5||p.seq!==session.p.seq||['pick','name','auto','story'].includes(d.action)){
    await pool.query('INSERT INTO aurora_guardians(id,state) VALUES($1,$2::jsonb) ON CONFLICT(id) DO UPDATE SET state=excluded.state',[id,JSON.stringify(p)])
    session.saved=t;session.fresh=false
   }
   session.p=p;session.paid=paid;session.liveEvent=liveEvent;active.set(id,session)
   const peers=[]
   for(const [k,q] of active)if(k!==id&&t-q.p.last<3&&peers.length<12)peers.push({id:k.slice(0,12),name:q.p.name,x:q.p.x,z:q.p.z,badge:shop.profile(q.p,q.paid).equipped,kit:village.kit(q.p,t)})
   const event=events.current(t),publicPresence=presence(),npcVersion=npcEpoch+':'+npcFrame
   const crowd=d.npcVersion===npcVersion?{}:{npcs:npcs.snapshot().map(({id,name,x,z,color,cast,battle})=>({id,name,x,z,color,cast,battle,npc:true}))}
   return {me:p,token,time:t,wild:positions,chance:chance(p.battle),peers,npcVersion,...crowd,presence:{total:publicPresence.total},chat,liveEvent,weather:village.weather(t),welcome:village.profile(p,t),shop:{...shop.profile(p,paid),checkout:premium?.ready()===true},event:{...event,...events.progress(p,event)}}
  }finally{busy.delete(id)}
 }
 async function handle(req,res,path){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  if(assets.has(path)&&['GET','HEAD'].includes(req.method)){
   res.setHeader('Content-Type',(path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript')+'; charset=utf-8')
   return res.end(req.method==='HEAD'?undefined:assets.get(path))
  }
  res.setHeader('Content-Type','application/json')
  if(path==='/aurora/world')return res.end(publicWorld)
  if(path==='/aurora/presence'&&['GET','HEAD'].includes(req.method))return res.end(req.method==='HEAD'?undefined:JSON.stringify({total:presence().total}))
  if((path==='/aurora/events'||path==='/aurora/news'||path==='/aurora/live-events')&&['GET','HEAD'].includes(req.method)){
   res.setHeader('Cache-Control','public, max-age=30')
   const now=Date.now()/1000
   const payload=path==='/aurora/news'?{weather:village.weather(now),posts:[{title:'Convide e ganhe • Brasil',text:promo.ad(now*1000)+' Acesse Convites no mural.'},...village.bulletin()],boutique:village.boutique,schedule:live.schedule(now)}:path==='/aurora/live-events'?live.schedule(now):events.current(now)
   return res.end(req.method==='HEAD'?undefined:JSON.stringify(payload))
  }
  const dashboard=path==='/aurora/painel-br'||path==='/aurora/visita'
  if((!dashboard&&path!=='/aurora/sync')||req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(404);return res.end()}
  let input=''
  for await(const part of req){input+=part;if(input.length>2048){res.writeHead(413);return res.end()}}
  let d
  try{d=JSON.parse(input)}catch{}
  if(!d||typeof d!=='object'||Array.isArray(d)){res.writeHead(400);return res.end()}
  const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').pop().trim()
  const rate=limits.get(ip)||{requests:0,joins:0}
  limits.set(ip,rate)
  if(dashboard){
   rate.br=(rate.br||0)+1
   if(!br||rate.br>120){res.writeHead(br?429:503);return res.end()}
   if(path==='/aurora/visita'){br.visit(d);return res.end('{}')}
   return res.end(JSON.stringify(br.report({...d,id:accounts?await accounts.identify(req,d):undefined})))
  }
  if(++rate.requests>4000){res.writeHead(429);return res.end()}
  const account=accounts?await accounts.identify(req,d):null
  if(accounts&&!account){res.writeHead(401);return res.end('{"login":true}')}
  const id=account||(typeof d.token==='string'?createHash('sha256').update(d.token).digest('hex'):'')
  if(!active.has(id)&&++rate.joins>50){res.writeHead(429);return res.end()}
  res.end(JSON.stringify(await play(d,account)))
 }
 return {handle,play,presence,forget:id=>active.delete(id),online(t=Date.now()/1000){return presence(t).real}}
}
module.exports={create,world,tick,guest,wild}
