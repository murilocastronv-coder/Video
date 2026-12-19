'use strict';
const webpush=require('web-push');
const {randomBytes,createHash}=require('node:crypto');
const games=[
 {pt:['A Chama Desperta','/jogo'],en:['The Flame Awakens','/en/game'],fr:['A Chama Desperta','/en/game'],es:['A Chama Desperta','/en/game']},
 {pt:['Guardiões do Céu Quebrado','/guardioes-do-ceu-quebrado'],en:['Guardians of the Broken Sky','/en/guardians-of-the-broken-sky'],fr:['Les Gardiens du Ciel Brisé','/fr/gardiens-du-ciel-brise'],es:['Guardianes del Cielo Roto','/es/guardianes-del-cielo-roto']}
];
const lines={pt:'Bora jogar? Toque para abrir o jogo.',en:'Ready to play? Tap to open the game.',fr:'Prêt à jouer ? Touchez pour ouvrir le jeu.',es:'¿Jugamos? Toca para abrir el juego.'};
const front={pt:['Volte para descobrir novidades no Murilo Arts.','/'],en:['Come back and discover what’s new at Murilo Arts.','/en'],fr:['Revenez découvrir les nouveautés sur Murilo Arts.','/fr'],es:['Vuelve a descubrir las novedades de Murilo Arts.','/es']};
const dailyWords={pt:['Bônus diário disponível','Resgate seu bônus de hoje.','Resgate hoje nos dois jogos.','Bônus de hoje'],en:['Daily bonus available','Claim today’s bonus.','Claim today’s bonus in both games.','Today’s bonus'],fr:['Bonus du jour disponible','Récupérez votre bonus du jour.','Récupérez le bonus du jour dans les deux jeux.','Bonus du jour'],es:['Bono diario disponible','Reclama el bono de hoy.','Reclama el bono de hoy en los dos juegos.','Bono de hoy']};
const gameCatalog={pt:'/catalogo/jogos',en:'/en/catalog/games',fr:'/fr/catalogue/jeux',es:'/es/catalogo/juegos'};
const endpoints=new Map([['fcm.googleapis.com',/^\/fcm\/send\/[A-Za-z0-9_:%.-]+$/],['updates.push.services.mozilla.com',/^\/wpush\/v[12]\/[A-Za-z0-9_-]+$/],['web.push.apple.com',/^\/[A-Za-z0-9_/-]+$/],['notify.windows.com',/^\/[A-Za-z0-9_/-]+$/]]);
function subscription(o){
 const raw=o?.endpoint,p=o?.keys?.p256dh,a=o?.keys?.auth;
 if(typeof raw!=='string'||raw.length>2048||!/^[A-Za-z0-9_-]{87}$/.test(p||'')||!/^[A-Za-z0-9_-]{22}$/.test(a||'')||Buffer.from(p,'base64url')[0]!==4)return null;
 try{const u=new URL(raw);const host=u.hostname;if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!endpoints.get(host)?.test(u.pathname)||(u.search&&host!=='notify.windows.com'))return null;
 return {endpoint:u.href,keys:{p256dh:p,auth:a}};}catch{return null;}
}
const hash=v=>createHash('sha256').update(v).digest('hex');
const cookieName='__Host-murilo_game_push';
const session=req=>String(req.headers.cookie||'').match(/(?:^|;\s*)__Host-murilo_game_push=([0-9a-f]{64})(?:;|$)/)?.[1];
const cookie=(r,v,max)=>r.setHeader('Set-Cookie',cookieName+'='+v+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+max);
const maxAge=30*24*60*60;
const reply=(r,status,data)=>{r.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});r.end(JSON.stringify(data));};
function createGamePush({pool,origin,sender=webpush.sendNotification.bind(webpush),background=true}){
 let init,busy=false,lastClean=0;
 const limit=new Map();
 function limited(req){
  const k=String(req.headers['cf-connecting-ip']||req.socket.remoteAddress||'unknown').slice(0,100),now=Date.now();if(limit.size>=4096){for(const [x,v] of limit)if(v.until<=now)limit.delete(x);if(limit.size>=4096&&!limit.has(k))return true;}
  let x=limit.get(k);if(!x||x.until<=now){x={count:0,until:now+60000};limit.set(k,x);}return ++x.count>60;
 }
 async function db(){
  if(!pool)throw Error('disabled');
  return init??=(async()=>{
   await pool.query(`CREATE TABLE IF NOT EXISTS murilo_game_push_config (app text PRIMARY KEY, public_key text NOT NULL, private_key text NOT NULL)`);
   await pool.query(`CREATE TABLE IF NOT EXISTS murilo_game_push_subs (id text PRIMARY KEY, endpoint text UNIQUE NOT NULL, sub jsonb NOT NULL, lang text NOT NULL, tz text NOT NULL, last_play timestamptz NOT NULL DEFAULT now(), next_at timestamptz NOT NULL, game smallint NOT NULL CHECK (game IN (0,1)))`);
   await pool.query("ALTER TABLE murilo_game_push_subs ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'game'");
   await pool.query("ALTER TABLE murilo_game_push_subs ADD COLUMN IF NOT EXISTS daily_mask integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS bonus0 date, ADD COLUMN IF NOT EXISTS bonus1 date");
   await pool.query(`CREATE INDEX IF NOT EXISTS murilo_game_push_due ON murilo_game_push_subs(next_at);`);
   const old=(await pool.query("SELECT public_key,private_key FROM murilo_game_push_config WHERE app='web'")).rows[0];if(old)return old;
   const keys=webpush.generateVAPIDKeys();
   await pool.query("INSERT INTO murilo_game_push_config VALUES ('web',$1,$2) ON CONFLICT DO NOTHING",[keys.publicKey,keys.privateKey]);
   return (await pool.query("SELECT public_key,private_key FROM murilo_game_push_config WHERE app='web'")).rows[0];
  })().catch(e=>{init=null;throw e;});
 }
 async function handle(req,res){
  if(limited(req))return reply(res,429,{});
  const token=session(req),id=token?hash(token):null;
  try{
   if(req.method==='GET'){
    const config=await db();const row=id&&(await pool.query("SELECT kind,daily_mask,last_play > now()-(CASE WHEN kind='site' THEN interval '30 days' ELSE interval '14 days' END) AS active FROM murilo_game_push_subs WHERE id=$1",[id])).rows[0];
    return reply(res,200,{key:config.public_key,registered:!!row,kind:row?.kind??null,daily:row?.daily_mask??0,active:row?.active===true});
   }
   if(!['POST','DELETE'].includes(req.method))return reply(res,405,{});
   if(req.headers.origin!==origin||String(req.headers['sec-fetch-site']||'same-origin')!=='same-origin')return reply(res,403,{});
   if(req.method==='DELETE'){
    let remaining=false;
    if(id){
     await db();
     const keep=await pool.query("UPDATE murilo_game_push_subs SET kind='daily' WHERE id=$1 AND daily_mask<>0 RETURNING id",[id]);
     remaining=!!keep.rows.length;
     if(!remaining)await pool.query('DELETE FROM murilo_game_push_subs WHERE id=$1',[id]);
    }
    if(!remaining)cookie(res,'',0);return reply(res,200,{remaining});
   }
   if(String(req.headers['content-type']||'').split(';')[0]!=='application/json')return reply(res,415,{});
   let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096){req.resume();return reply(res,413,{});}}
   let p;try{p=JSON.parse(raw);}catch{return reply(res,400,{});}
   if(!p||!Object.hasOwn(lines,p.lang)||!['played','enable','enable-site','visit','daily-enable','daily-disable','daily-claimed'].includes(p.action)||(p.action==='played'||p.action==='enable'||p.action.startsWith('daily-'))&&![0,1].includes(p.game))return reply(res,400,{});
   const tz=typeof p.tz==='string'&&/^[A-Za-z0-9_+/-]{1,60}$/.test(p.tz)?p.tz:'Europe/Paris';
   const bit=1<<p.game;
   await db();
   if(p.action==='played'||p.action==='visit'){
    if(id)await pool.query("UPDATE murilo_game_push_subs SET last_play=now(),lang=$2 WHERE id=$1 AND ($3='played' OR kind='site' AND last_play<now()-interval '1 day')",[id,p.lang,p.action]);
    if(token)cookie(res,token,maxAge);return reply(res,200,{});
   }
   if(p.action==='daily-claimed'){
    if(id)await pool.query(p.game===0?"UPDATE murilo_game_push_subs SET bonus0=(now() AT TIME ZONE tz)::date,last_play=now() WHERE id=$1":"UPDATE murilo_game_push_subs SET bonus1=(now() AT TIME ZONE tz)::date,last_play=now() WHERE id=$1",[id]);
    return reply(res,200,{});
   }
   if(p.action==='daily-disable'){
    let remaining=false;
    if(id){
     const rows=await pool.query("UPDATE murilo_game_push_subs SET daily_mask=daily_mask & ~$2::int WHERE id=$1 RETURNING daily_mask,kind",[id,bit]);
     remaining=rows.rows.some(r=>r.kind!=='daily'||r.daily_mask!==0);
     if(!remaining)await pool.query("DELETE FROM murilo_game_push_subs WHERE id=$1 AND kind='daily' AND daily_mask=0",[id]);
    }
    if(!remaining)cookie(res,'',0);return reply(res,200,{remaining});
   }
   const sub=subscription(p.sub);
   if(p.optIn!==true||!sub)return reply(res,400,{});
   const newToken=token||randomBytes(32).toString('hex'),newId=hash(newToken);
   if(p.action==='daily-enable'){
    await pool.query(`INSERT INTO murilo_game_push_subs AS s (id,endpoint,sub,lang,tz,last_play,next_at,game,kind,daily_mask) VALUES ($1,$2,$3,$4,COALESCE((SELECT name FROM pg_timezone_names WHERE name=$5 LIMIT 1),'Europe/Paris'),now(),now()+interval '2 hours',$6,'daily',$7)
     ON CONFLICT(id) DO UPDATE SET endpoint=excluded.endpoint,sub=excluded.sub,lang=excluded.lang,tz=excluded.tz,last_play=now(),daily_mask=s.daily_mask | excluded.daily_mask`,[newId,sub.endpoint,JSON.stringify(sub),p.lang,tz,p.game,bit]);
    if(p.claimedToday===true)await pool.query(p.game===0?"UPDATE murilo_game_push_subs SET bonus0=(now() AT TIME ZONE tz)::date WHERE id=$1":"UPDATE murilo_game_push_subs SET bonus1=(now() AT TIME ZONE tz)::date WHERE id=$1",[newId]);
    cookie(res,newToken,maxAge);return reply(res,200,{});
   }
   const kind=p.action==='enable-site'?'site':'game';
   await pool.query(`INSERT INTO murilo_game_push_subs(id,endpoint,sub,lang,tz,last_play,next_at,game,kind) VALUES ($1,$2,$3,$4,COALESCE((SELECT name FROM pg_timezone_names WHERE name=$5 LIMIT 1),'Europe/Paris'),now(),now()+(CASE WHEN $7='site' THEN interval '3 hours' ELSE interval '2 hours' END),$6,$7)
   ON CONFLICT(id) DO UPDATE SET endpoint=excluded.endpoint,sub=excluded.sub,lang=excluded.lang,tz=excluded.tz,last_play=now(),next_at=excluded.next_at,game=excluded.game,kind=excluded.kind
   WHERE NOT (murilo_game_push_subs.kind='game' AND excluded.kind='site')`,[newId,sub.endpoint,JSON.stringify(sub),p.lang,tz,p.game??0,kind]);
   cookie(res,newToken,maxAge);return reply(res,200,{});
  }catch(e){if(!res.headersSent)reply(res,e.code==='23505'?409:503,{});}
 }
 async function tick(){
  if(!pool||busy)return;busy=true;
  try{
   const config=await db();
   if(Date.now()-lastClean>3600000){await pool.query("DELETE FROM murilo_game_push_subs WHERE last_play < now()-(CASE WHEN kind='site' THEN interval '31 days' ELSE interval '15 days' END)");lastClean=Date.now();}
   const bonus=(await pool.query(`WITH due AS (
    SELECT id,(now() AT TIME ZONE tz)::date AS d,
     (daily_mask & 1)=1 AND (bonus0 IS NULL OR bonus0<(now() AT TIME ZONE tz)::date) AS first,
     (daily_mask & 2)=2 AND (bonus1 IS NULL OR bonus1<(now() AT TIME ZONE tz)::date) AS second
    FROM murilo_game_push_subs WHERE daily_mask>0 AND last_play>now()-interval '14 days'
     AND (now() AT TIME ZONE tz)::time>='09:15' AND (now() AT TIME ZONE tz)::time<'20:30'
     AND ((daily_mask & 1)=1 AND (bonus0 IS NULL OR bonus0<(now() AT TIME ZONE tz)::date)
       OR (daily_mask & 2)=2 AND (bonus1 IS NULL OR bonus1<(now() AT TIME ZONE tz)::date))
     ORDER BY last_play DESC LIMIT 50 FOR UPDATE SKIP LOCKED)
    UPDATE murilo_game_push_subs s SET bonus0=CASE WHEN due.first THEN due.d ELSE s.bonus0 END,
     bonus1=CASE WHEN due.second THEN due.d ELSE s.bonus1 END,
     next_at=GREATEST(s.next_at,now()+interval '15 minutes')
     FROM due WHERE s.id=due.id RETURNING s.id,s.sub,s.lang,due.first,due.second`)).rows;
   const rows=(await pool.query(`WITH due AS (SELECT id FROM murilo_game_push_subs WHERE kind<>'daily' AND next_at<=now() AND last_play>now()-(CASE WHEN kind='site' THEN interval '30 days' ELSE interval '14 days' END) AND last_play<=now()-interval '15 minutes' AND (now() AT TIME ZONE tz)::time>='09:00' AND (now() AT TIME ZONE tz)::time<'21:00' ORDER BY next_at LIMIT 50 FOR UPDATE SKIP LOCKED)
    UPDATE murilo_game_push_subs s SET next_at=now()+(CASE WHEN s.kind='site' THEN interval '3 hours' ELSE interval '2 hours' END),game=(1-s.game) FROM due WHERE s.id=due.id RETURNING s.id,s.sub,s.lang,s.kind,(1-s.game) AS game`)).rows;
   const jobs=[...bonus.map(x=>({...x,kind:'bonus'})),...rows];
   for(let i=0;i<jobs.length;i+=10)await Promise.all(jobs.slice(i,i+10).map(async r=>{
    const checked=subscription(r.sub);if(!checked)return;
    const l=Object.hasOwn(lines,r.lang)?r.lang:'pt',game=games[r.game];
    let message;
    if(r.kind==='bonus'){
      const both=r.first&&r.second,one=games[r.first?0:1][l];
      const title=both?dailyWords[l][0]:one[0]+' · '+dailyWords[l][3];
      message={title,body:dailyWords[l][both?2:1],path:both?gameCatalog[l]:one[1],bonus:true,
       options:both?games.map(g=>({title:g[l][0],path:g[l][1]})):[]};
    }else if(r.kind==='site'){message={title:'Murilo Arts',body:front[l][0],path:front[l][1]};}
    else if(game){message={title:game[l][0],body:lines[l],path:game[l][1]};}else return;
    try{await sender(checked,JSON.stringify(message),{TTL:900,urgency:'low',timeout:8500,vapidDetails:{subject:origin,publicKey:config.public_key,privateKey:config.private_key}});}
    catch(e){if(e.statusCode===410||e.statusCode===404)await pool.query('DELETE FROM murilo_game_push_subs WHERE id=$1 AND endpoint=$2',[r.id,checked.endpoint]);}
   }));
  }catch(e){console.error('Game reminders:',e.code||e.name||'error');}finally{busy=false;}
 }
 if(pool&&background){setInterval(tick,60000).unref();}
 return {handle,tick};
}
module.exports={createGamePush,subscription,games};
