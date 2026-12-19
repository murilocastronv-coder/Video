'use strict';
const webpush=require('web-push');
const {randomBytes,createHash}=require('node:crypto');
const games=[
 {pt:['A Chama Desperta','/jogo'],en:['The Flame Awakens','/en/game'],fr:['A Chama Desperta','/en/game'],es:['A Chama Desperta','/en/game']},
 {pt:['Guardiões do Céu Quebrado','/guardioes-do-ceu-quebrado'],en:['Guardians of the Broken Sky','/en/guardians-of-the-broken-sky'],fr:['Les Gardiens du Ciel Brisé','/fr/gardiens-du-ciel-brise'],es:['Guardianes del Cielo Roto','/es/guardianes-del-cielo-roto']}
];
const lines={pt:'Bora jogar? Toque para abrir o jogo.',en:'Ready to play? Tap to open the game.',fr:'Prêt à jouer ? Touchez pour ouvrir le jeu.',es:'¿Jugamos? Toca para abrir el juego.'};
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
    const config=await db();const row=id&&(await pool.query("SELECT last_play > now()-interval '14 days' AS active FROM murilo_game_push_subs WHERE id=$1",[id])).rows[0];
    return reply(res,200,{key:config.public_key,registered:!!row,active:row?.active===true});
   }
   if(!['POST','DELETE'].includes(req.method))return reply(res,405,{});
   if(req.headers.origin!==origin||String(req.headers['sec-fetch-site']||'same-origin')!=='same-origin')return reply(res,403,{});
   if(req.method==='DELETE'){
    if(id){await db();await pool.query('DELETE FROM murilo_game_push_subs WHERE id=$1',[id]);}
    cookie(res,'',0);return reply(res,200,{});
   }
   if(String(req.headers['content-type']||'').split(';')[0]!=='application/json')return reply(res,415,{});
   let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096){req.resume();return reply(res,413,{});}}
   let p;try{p=JSON.parse(raw);}catch{return reply(res,400,{});}
   if(!p||![0,1].includes(p.game)||!Object.hasOwn(lines,p.lang))return reply(res,400,{});
   const tz=typeof p.tz==='string'&&/^[A-Za-z0-9_+/-]{1,60}$/.test(p.tz)?p.tz:'Europe/Paris';
   await db();
   if(p.action==='played'){
    if(id)await pool.query('UPDATE murilo_game_push_subs SET last_play=now(),lang=$2 WHERE id=$1',[id,p.lang]);
    if(token)cookie(res,token,maxAge);return reply(res,200,{});
   }
   const sub=subscription(p.sub);
   if(p.action!=='enable'||p.optIn!==true||!sub)return reply(res,400,{});
   const newToken=token||randomBytes(32).toString('hex'),newId=hash(newToken);
   await pool.query(`INSERT INTO murilo_game_push_subs(id,endpoint,sub,lang,tz,last_play,next_at,game) VALUES ($1,$2,$3,$4,COALESCE((SELECT name FROM pg_timezone_names WHERE name=$5 LIMIT 1),'Europe/Paris'),now(),now()+interval '2 hours',$6)
   ON CONFLICT(id) DO UPDATE SET endpoint=excluded.endpoint,sub=excluded.sub,lang=excluded.lang,tz=excluded.tz,last_play=now(),next_at=now()+interval '2 hours',game=excluded.game`,[newId,sub.endpoint,JSON.stringify(sub),p.lang,tz,p.game]);
   cookie(res,newToken,maxAge);return reply(res,200,{});
  }catch(e){if(!res.headersSent)reply(res,e.code==='23505'?409:503,{});}
 }
 async function tick(){
  if(!pool||busy)return;busy=true;
  try{
   const config=await db();
   if(Date.now()-lastClean>3600000){await pool.query("DELETE FROM murilo_game_push_subs WHERE last_play < now()-interval '15 days'");lastClean=Date.now();}
   const rows=(await pool.query(`WITH due AS (SELECT id FROM murilo_game_push_subs WHERE next_at<=now() AND last_play>now()-interval '14 days' AND last_play<=now()-interval '15 minutes' AND (now() AT TIME ZONE tz)::time>='09:00' AND (now() AT TIME ZONE tz)::time<'21:00' ORDER BY next_at LIMIT 50 FOR UPDATE SKIP LOCKED)
    UPDATE murilo_game_push_subs s SET next_at=now()+interval '2 hours',game=(1-s.game) FROM due WHERE s.id=due.id RETURNING s.id,s.sub,s.lang,(1-s.game) AS game`)).rows;
   for(let i=0;i<rows.length;i+=10)await Promise.all(rows.slice(i,i+10).map(async r=>{
    const checked=subscription(r.sub);if(!checked)return;
    const l=Object.hasOwn(lines,r.lang)?r.lang:'pt',game=games[r.game];if(!game)return;
    const [title,path]=game[l];
    try{await sender(checked,JSON.stringify({title,body:lines[l],path}),{TTL:900,urgency:'low',timeout:8500,vapidDetails:{subject:origin,publicKey:config.public_key,privateKey:config.private_key}});}
    catch(e){if(e.statusCode===410||e.statusCode===404)await pool.query('DELETE FROM murilo_game_push_subs WHERE id=$1 AND endpoint=$2',[r.id,checked.endpoint]);}
   }));
  }catch(e){console.error('Game reminders:',e.code||e.name||'error');}finally{busy=false;}
 }
 if(pool&&background){setInterval(tick,60000).unref();}
 return {handle,tick};
}
module.exports={createGamePush,subscription,games};
