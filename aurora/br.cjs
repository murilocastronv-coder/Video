'use strict'
const {randomBytes,createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(x).digest('hex')
const valid=x=>typeof x==='string'&&/^[a-f0-9]{48}$/.test(x)
const ads=['Escolha seu companheiro e descubra a Vila Aurora. Quem vence a primeira batalha?','Chame um amigo para explorar O Sino das Marés e comparar as capturas!','Hora de jogar! Confira a arena, as corridas e as invasões no mural da vila.','Desafio da noite: convide um amigo para descobrir novos Eternais.']
function ad(now=Date.now()){return ads[Math.floor(((new Date(now).getUTCHours()+21)%24)/6)]}
function create(file,env=process.env,send=fetch){
 const {DatabaseSync}=require('node:sqlite')
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS visitors(k TEXT PRIMARY KEY,day TEXT,src TEXT,owner TEXT,player TEXT);
 CREATE INDEX IF NOT EXISTS by_owner ON visitors(owner);
 CREATE TABLE IF NOT EXISTS team(id TEXT PRIMARY KEY,code TEXT UNIQUE,owner TEXT,src TEXT,won INTEGER DEFAULT 0, fresh INTEGER);
 CREATE INDEX IF NOT EXISTS by_team ON team(owner,won);
 CREATE TABLE IF NOT EXISTS delivery(channel TEXT,day TEXT,status TEXT,PRIMARY KEY(channel,day));`)
 const get=(q,...p)=>db.prepare(q).get(...p),run=(q,...p)=>db.prepare(q).run(...p),all=(q,...p)=>db.prepare(q).all(...p)
 const partner=code=>get('select id from team where code=?',code)?.id
 const day=()=>new Date(Date.now()-10800000).toISOString().slice(0,10)
 function visit(x){
  if(!valid(x.visit))return
  const k=hash(day()+x.visit)
  const src=['discord','telegram','whatsapp','republica','cafeteria','gamereporter','amigos','instagram','facebook','youtube','tiktok','bluesky','reddit'].includes(x.src)?x.src:'direto'
  const owner=typeof x.ref==='string'&&/^[a-f0-9]{16}$/.test(x.ref)?partner(x.ref):null
  run('INSERT OR IGNORE INTO visitors(k,day,src,owner) VALUES(?,?,?,?)',k,day(),src,owner||null)
 }
 function credit(id,p,fresh,x){
  if(!valid(x.visit))return
  const k=hash(day()+x.visit)
  if(!get('SELECT 1 FROM team WHERE id=?',id)){
   visit(x)
   const v=get('select * from visitors where k=?',k)
   const owner=fresh&&!v.player&&v.owner!==id?v.owner:null
   run('INSERT INTO team(id,code,owner,src,fresh) VALUES(?,?,?,?,?)',id,randomBytes(8).toString('hex'),owner||null,v.src,+fresh)
   run('UPDATE visitors SET player=? WHERE k=? AND player IS NULL',id,k)
  }
  if(p.wins>0)run('update team set won=1 where id=? and won=0',id)
  const me=get('select owner,won from team where id=?',id)
  const count=get('select count(*) n from team where owner=? and won=1',id).n
  const earned=50*(Math.min(10,count)+Number(!!me.owner&&!!me.won))
  const delta=earned-(p.brPaid||0)
  if(delta>0&&p.welcome){p.welcome.points+=delta;p.brPaid=earned;p.msg='Convites • +'+delta+' pontos na vila';p.seq++}
 }
 function report(x){
  const mine=typeof x.id==='string'?x.id:valid(x.token)?hash(x.token):null
  const me=mine?get('select code,id from team where id=?',mine):null
  return {ad:ad(),code:me?.code,invites:me?get('select count(*) n,coalesce(sum(won),0) wins from team where owner=?',me.id):null,
   top:all('select t.code,count(*) n from team r join team t on t.id=r.owner where r.won=1 group by t.code order by n desc,t.code limit 10'),
   stats:all('with v as (select src,count(*) visits from visitors where day=? group by src),p as (select src,count(*) players from team where fresh=1 group by src) select src,coalesce(visits,0) visits,coalesce(players,0) players from v full join p using(src) order by players desc',day())}
 }

 db.exec("CREATE TABLE IF NOT EXISTS prospect_settings(k TEXT PRIMARY KEY,v TEXT);CREATE TABLE IF NOT EXISTS prospect_posts(id TEXT PRIMARY KEY,url TEXT,src TEXT,title TEXT,ts INTEGER,topic TEXT,hidden INTEGER DEFAULT 0)")
 const read=k=>get('select v from prospect_settings where k=?',k)?.v
 const save=(k,v)=>run('insert or replace into prospect_settings values(?,?)',k,String(v))
 const platforms=['discord','telegram','facebook','bluesky','reddit']
 const enabled=()=>read('mode')==='on'
 const facebook=()=>read('mode')!=='off'
 const crypto=require('node:crypto')
 function key(){
  if(!env.ADMIN_PASSWORD)throw Error()
  return crypto.scryptSync(env.ADMIN_PASSWORD,'aurora:channels:'+String(env.DATABASE_URL||''),32)
 }
 function seal(o){
  const iv=randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(),iv)
  return Buffer.concat([iv,c.update(JSON.stringify(o)),c.final(),c.getAuthTag()]).toString('base64')
 }
 function channel(k){
  if(!read(k))return null
  const b=Buffer.from(read(k),'base64'),d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
  d.setAuthTag(b.subarray(-16))
  return JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString())
 }
 let scanning=false,delivering=false
 const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 function add(src,url,title,stamp){
  const ts=Date.parse(stamp)
  if(!Number.isFinite(ts)||ts<Date.now()-604800000||ts>Date.now()+300000)return
  title=title.replace(/\s+/g,' ').trim().slice(0,300)
  const t=clean(title)
  if(!/(procur|busc|indic|recomend|sugest|alguem|queria|quero|qual |algum |conhece|preciso)/.test(t)||!/(rpg|mmo|captur.*monstr|pokemon|mu online|jogo.*navegador)/.test(t)||/cassino|aposta|jogo do bicho|vendo |mesa de rpg|rpg de mesa|taverna|onlyfans|sorteio|divulga|meu jogo|nsfw|pirata|18\+/.test(t))return
  const topic=/pokemon|monstr/.test(t)?'captura':/celular|android|mobile|navegador/.test(t)?'navegador':'aventura'
  run('insert or ignore into prospect_posts(id,url,src,title,ts,topic) values(?,?,?,?,?,?)',hash(url),url,src,title,ts,topic)
 }
 async function scan(){
  if(scanning||!enabled()||Date.now()-Number(read('scan')||0)<1800000)return
  scanning=true
  try{
   save('scan',Date.now())
   save('Reddit','use busca oficial; API requer aprovação')
   run('delete from prospect_posts where ts<?',Date.now()-604800000)
   for(const [name,url] of [

    ['Bluesky','https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?lang=pt&sort=latest&limit=100&q='+encodeURIComponent(['mmorpg','jogo de navegador','rpg pra jogar','jogo de pokemon'][Math.floor(Date.now()/1800000)%4])]
   ]){
    if(!enabled())break
    try{
     const r=await send(url,{redirect:'error',headers:{Accept:'application/json','User-Agent':'MuriloArts/1.0 (+https://muriloarts.art/)'},signal:AbortSignal.timeout(9000)})
     if(!r.ok){save(name,'HTTP '+r.status);continue}
     const data=await r.json()
     if(!enabled())break
     if(name==='Reddit'){
      for(const {data:p} of data.data.children){
       if(!p.over_18&&!p.stickied&&!p.locked&&/^[a-z0-9]+$/.test(p.id))add('reddit','https://www.reddit.com/comments/'+p.id,p.title,new Date(p.created_utc*1000).toISOString())
      }
     }else for(const p of data.posts){
      const m=/^at:\/\/(did:plc:[a-z0-9]+)\/app\.bsky\.feed\.post\/([a-z0-9]+)$/.exec(p.uri)
      if(m&&!p.labels?.length&&!p.record.reply)add('bluesky','https://bsky.app/profile/'+m[1]+'/post/'+m[2],p.record.text,p.record.createdAt)
     }
     save(name,'consultado')
    }catch{save(name,'indisponível')}
   }
  }finally{scanning=false}
 }
 function status(){
  return {on:enabled(),facebook:facebook(),running:scanning,scan:+read('scan')||null,
   sources:['Reddit','Bluesky'].map(n=>n+' • '+(read(n)||'aguardando')),
   channels:platforms.filter(k=>read(k)),stats:report({}).stats,
   deliveries:all("select substr(channel,1,instr(channel,'-')-1) platform,day,status from delivery order by day desc,rowid desc limit 8"),
   posts:all('select * from prospect_posts where hidden=0 and ts>=? order by ts desc limit 30',Date.now()-604800000).map(p=>({...p,draft:'Sou o criador do Eternal Monsters Online. '+({captura:'Você pode capturar 10 criaturas originais e escolher seu companheiro na Vila Aurora.',navegador:'Dá para jogar grátis no navegador, sem instalar. Comece pela Vila Aurora.',aventura:'É um RPG brasileiro com 30 capítulos e dois finais. A primeira missão começa na Vila Aurora.'})[p.topic]+' Se quiser testar, aqui está o link https://muriloarts.art/?utm_source='+p.src+'&utm_campaign=convite_'+p.id.slice(0,10)}))}
 }
 function change(x){
  if(x.action==='start'||x.action==='stop'){
   save('mode',x.action==='start'?'on':'off')
   if(enabled())schedule().catch(()=>console.warn('Agenda BR indisponível'))
  }else if(x.action==='hide'&&/^[a-f0-9]{64}$/.test(x.id))run('update prospect_posts set hidden=1 where id=?',x.id)
  else if(x.action==='remove'&&platforms.includes(x.kind))save(x.kind,'')
  else if(x.action==='connect'&&x.authorized===true){
   if(x.kind==='discord'&&/^https:\/\/discord\.com\/api\/webhooks\/\d{10,25}\/[\w-]{25,200}$/.test(x.webhook))save('discord',seal({authorized:true,webhook:x.webhook}))
   else if(x.kind==='telegram'&&/^\d{5,16}:[\w-]{25,100}$/.test(x.token)&&/^(@\w{5,32}|-100\d{6,18})$/.test(x.chat))save('telegram',seal({authorized:true,token:x.token,chat:x.chat}))
   else if(x.kind==='facebook'&&/^\d{5,30}$/.test(x.page)&&/^[A-Za-z0-9._|-]{30,2048}$/.test(x.access))save('facebook',seal({page:x.page,access:x.access}))
   else if(x.kind==='bluesky'&&/^[a-zA-Z0-9.-]{3,253}\.bsky\.social$/.test(x.handle)&&/^[a-z0-9]{4}(?:-[a-z0-9]{4}){3}$/.test(x.appPassword))save('bluesky',seal({handle:x.handle,appPassword:x.appPassword}))
   else if(x.kind==='reddit'&&x.approved===true&&/^[A-Za-z0-9_]{3,21}$/.test(x.subreddit)&&/^[A-Za-z0-9_-]{8,100}$/.test(x.clientId)&&/^[A-Za-z0-9_-]{10,150}$/.test(x.clientSecret)&&/^[A-Za-z0-9_.-]{15,2048}$/.test(x.refreshToken))save('reddit',seal({subreddit:x.subreddit,clientId:x.clientId,clientSecret:x.clientSecret,refreshToken:x.refreshToken}))
   else throw Error()
  }else throw Error()
 }
 module.exports.radar={status,change,facebook}
 async function jsonRequest(url,body,headers={},form=false){
  const res=await send(url,{method:'POST',redirect:'error',headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json',...headers},body:form?new URLSearchParams(body).toString():JSON.stringify(body),signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error('HTTP '+res.status)
  return res.json()
 }
 async function publishSocial(platform,cfg,text,credential){
  const link='https://muriloarts.art/?utm_source='+platform+'&utm_campaign=perfil_diario'
  const msg=text.slice(0,text.indexOf('https://muriloarts.art/')) 
  if(platform==='facebook'){
   const data=await jsonRequest('https://graph.facebook.com/v27.0/'+cfg.page+'/feed',{message:msg,link},{Authorization:'Bearer '+cfg.access})
   return typeof data.id==='string'&&!data.error
  }
  if(platform==='bluesky'){
   const session=await jsonRequest('https://bsky.social/xrpc/com.atproto.server.createSession',{identifier:cfg.handle,password:cfg.appPassword})
   if(!session.accessJwt||!/^did:plc:[a-z0-9]+$/.test(session.did)||!enabled()||read(platform)!==credential)return false
   const prefix=msg.trim()+' '
   const data=await jsonRequest('https://bsky.social/xrpc/com.atproto.repo.createRecord',{repo:session.did,collection:'app.bsky.feed.post',record:{$type:'app.bsky.feed.post',text:prefix+link,createdAt:new Date().toISOString(),langs:['pt'],facets:[{index:{byteStart:Buffer.byteLength(prefix),byteEnd:Buffer.byteLength(prefix+link)},features:[{$type:'app.bsky.richtext.facet#link',uri:link}]}]}},{Authorization:'Bearer '+session.accessJwt})
   return typeof data.uri==='string'&&typeof data.cid==='string'
  }
  const userAgent='web:muriloarts-aurora:1.0 (contact: https://muriloarts.art/)'
  const session=await jsonRequest('https://www.reddit.com/api/v1/access_token',{grant_type:'refresh_token',refresh_token:cfg.refreshToken},{Authorization:'Basic '+Buffer.from(cfg.clientId+':'+cfg.clientSecret).toString('base64'),'User-Agent':userAgent},true)
  if(!session.access_token||!enabled()||read(platform)!==credential)return false
  const data=await jsonRequest('https://oauth.reddit.com/api/submit',{api_type:'json',sr:cfg.subreddit,kind:'self',title:'Eternal Monsters Online — '+msg.trim().slice('Eternal Monsters Online • '.length,140),text:'Sou o criador do Eternal Monsters Online. '+msg+' '+link},{Authorization:'Bearer '+session.access_token,'User-Agent':userAgent},true)
  return Array.isArray(data.json?.errors)&&data.json.errors.length===0&&!!(data.json.data?.id||data.json.data?.name||data.json.data?.url)
 }
 async function socialSchedule(date,text){
  for(const platform of ['facebook','bluesky','reddit']){
   if(!enabled())break
   let cfg
   try{cfg=channel(platform)}catch{save(platform+'Error','reconectar');continue}
   if(!cfg)continue
   const ch=platform+'-'+hash(platform+':'+(cfg.page||cfg.handle||cfg.subreddit)).slice(0,12)
   if(platform==='reddit'&&get("select 1 from delivery where channel=? and day>=date(?,'-6 days') limit 1",ch,date))continue
   if(!run('insert or ignore into delivery values(?,?,?)',ch,date,'pending').changes)continue
   let status='failed'
   try{if(await publishSocial(platform,cfg,text,read(platform)))status='sent'}catch{}
   run('update delivery set status=? where channel=? and day=?',status,ch,date)
   console.info('Campanha BR',ch,date,status)
  }
 }
 let last=''
 async function schedule(now=new Date()){
  const br=new Date(+now-10800000),date=br.toISOString().slice(0,10)
  if(last!==date){run("DELETE FROM visitors WHERE day < ?",date);last=date}
  if(enabled())scan().catch(()=>console.warn('Busca BR indisponível'))
  if(read('mode')==='off'||br.getUTCHours()!==19||delivering)return
  delivering=true
  try{
  const text='Eternal Monsters Online • '+ads[Math.floor(+br/86400000)%ads.length]+' Jogue no navegador: https://muriloarts.art/?utm_source='
  if(enabled())await socialSchedule(date,text)
  const jobs=[],seen=new Set()
  let channels=[]
  try{channels=JSON.parse(env.BR_CANAIS_AUTORIZADOS||'[]')}catch{console.warn('Configuração BR inválida');return}
  if(!Array.isArray(channels))return
  if(enabled())for(const k of ['discord','telegram']){try{const cfg=channel(k);if(cfg)channels.push(cfg)}catch{save(k+'Error','reconectar')}}
  for(const config of channels){
  if(config?.authorized!==true)continue
  const env={BR_DISCORD_WEBHOOK:config.webhook,BR_TELEGRAM_TOKEN:config.token,BR_TELEGRAM_CHAT:config.chat}
  if(/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w.-]+$/.test(env.BR_DISCORD_WEBHOOK||''))jobs.push(['discord',env.BR_DISCORD_WEBHOOK,{content:text+'discord',allowed_mentions:{parse:[]}}])
  if(/^\d+:[\w-]+$/.test(env.BR_TELEGRAM_TOKEN||'')&&/^(@\w+|-100\d+)$/.test(env.BR_TELEGRAM_CHAT||''))jobs.push(['telegram','https://api.telegram.org/bot'+env.BR_TELEGRAM_TOKEN+'/sendMessage',{chat_id:env.BR_TELEGRAM_CHAT,text:text+'telegram'}])
  }
  for(const [platform,url,body] of jobs){
   if(read('mode')==='off')break
   const ch=platform+'-'+hash(String(body.chat_id||url.split('/')[5])).slice(0,12)
   if(seen.has(ch))continue
   seen.add(ch)
   if(body.text)body.text+= '&utm_campaign='+ch
   if(body.content)body.content+='&utm_campaign='+ch
   if(!run('insert or ignore into delivery values(?,?,?)',ch,date,'pending').changes)continue
   let status='failed'
   try{const r=await send(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});if(r.ok)status='sent'}catch{}
   run('update delivery set status=? where channel=? and day=?',status,ch,date)
   console.info('Campanha BR',ch,date,status)
  }
  }finally{delivering=false}
 }
 return {credit,report,visit,schedule}
}
module.exports={create,ad}
