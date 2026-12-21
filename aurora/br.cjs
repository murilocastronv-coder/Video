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
  const src=['discord','telegram','whatsapp','republica','cafeteria','gamereporter','amigos','instagram','facebook','youtube','tiktok','reddit'].includes(x.src)?x.src:'direto'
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
  const me=valid(x.token)?get('select code,id from team where id=?',hash(x.token)):null
  return {ad:ad(),code:me?.code,invites:me?get('select count(*) n,coalesce(sum(won),0) wins from team where owner=?',me.id):null,
   top:all('select t.code,count(*) n from team r join team t on t.id=r.owner where r.won=1 group by t.code order by n desc,t.code limit 10'),
   stats:all('with v as (select src,count(*) visits from visitors where day=? group by src),p as (select src,count(*) players from team where fresh=1 group by src) select src,coalesce(visits,0) visits,coalesce(players,0) players from v full join p using(src) order by players desc',day())}
 }
 let last=''
 async function schedule(now=new Date()){
  const br=new Date(+now-10800000),date=br.toISOString().slice(0,10)
  if(last!==date){run("DELETE FROM visitors WHERE day < ?",date);last=date}
  if(br.getUTCHours()!==19)return
  const text='Eternal Monsters Online • '+ads[Math.floor(+br/86400000)%ads.length]+' Jogue no navegador: https://muriloarts.art/?utm_source='
  const jobs=[],seen=new Set()
  let channels=[]
  try{channels=JSON.parse(env.BR_CANAIS_AUTORIZADOS||'[]')}catch{console.warn('Configuração BR inválida');return}
  if(!Array.isArray(channels))return
  for(const config of channels){
  if(config?.authorized!==true)continue
  const env={BR_DISCORD_WEBHOOK:config.webhook,BR_TELEGRAM_TOKEN:config.token,BR_TELEGRAM_CHAT:config.chat}
  if(/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w.-]+$/.test(env.BR_DISCORD_WEBHOOK||''))jobs.push(['discord',env.BR_DISCORD_WEBHOOK,{content:text+'discord',allowed_mentions:{parse:[]}}])
  if(/^\d+:[\w-]+$/.test(env.BR_TELEGRAM_TOKEN||'')&&/^(@\w+|-100\d+)$/.test(env.BR_TELEGRAM_CHAT||''))jobs.push(['telegram','https://api.telegram.org/bot'+env.BR_TELEGRAM_TOKEN+'/sendMessage',{chat_id:env.BR_TELEGRAM_CHAT,text:text+'telegram'}])
  }
  for(const [platform,url,body] of jobs){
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
 }
 return {credit,report,visit,schedule}
}
module.exports={create,ad}
