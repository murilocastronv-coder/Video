'use strict';

const {randomBytes}=require('node:crypto');
const PANEL='/painel/atividade', API='/api/atividade', COLLECT='/api/atividade/sinal';
const liveMs=50000, sessionMs=30*60*1000;
const names={flame:'A Chama Desperta',sky:'Guardiões do Céu Quebrado',crystal:'Forja de Cristal',eternal:'Eternal Monsters Online'};
const own=(o,k)=>Object.hasOwn(o,k);
const games=Object.freeze({
 '/jogo':'flame','/en/game':'flame','/fr/jeu':'flame','/es/juego':'flame',
 '/guardioes-do-ceu-quebrado':'sky','/en/guardians-of-the-broken-sky':'sky','/fr/gardiens-du-ciel-brise':'sky','/es/guardianes-del-cielo-roto':'sky',
 '/forja-de-cristal':'crystal','/en/crystal-forge':'crystal','/fr/forge-de-cristal':'crystal','/es/forja-de-cristal':'crystal',
 '/eternal-monsters-online':'eternal','/en/eternal-monsters-online':'eternal','/fr/eternal-monsters-online':'eternal','/es/eternal-monsters-online':'eternal',
});
const routes=new Set([PANEL,API,COLLECT]);
const tz="(now() AT TIME ZONE 'Europe/Paris')::date";
const schema=`CREATE TABLE IF NOT EXISTS sol_activity_days (
 day date NOT NULL, kind text NOT NULL CHECK (kind IN ('series','video','music','game')),
 game text NOT NULL DEFAULT '' CHECK (game IN ('','flame','sky','crystal','eternal')),
 n integer NOT NULL CHECK(n>=0), PRIMARY KEY(day,kind,game),
 CHECK ((kind='game')=(game<>''))
);`;
function json(res,s,o,headers={}){
 res.writeHead(s,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex,nofollow',...headers});res.end(s===204?undefined:JSON.stringify(o));
}
function addBrowserControls(html,{game='',series=false}={}){
 const b=String(html);
 if((game&&!own(names,game))||!/<\/body>/i.test(b)||b.includes('data-activity-controls'))return b;
 return b.replace(/<\/head>/i,'<link rel="stylesheet" href="/cartas/studio-activity.css?v=1"></head>').replace(/<\/body>/i,'<script src="/cartas/studio-activity.js?v=1" data-activity-controls data-game="'+game+'" data-series="'+(series?'1':'0')+'" defer></script></body>');
}
function createActivity({pool,isAdmin,origin='https://muriloarts.art',now=Date.now,onError=()=>{}}={}){
 const sessions=new Map();
 let initialized, globalAt=0, global=0,lastSweep=0, pruneAt=-86400000;
 async function ready(){
  if(!pool)return false;
  initialized ||= pool.query(schema).catch(e=>{initialized=undefined;throw e;});
  await initialized;return true;
 }
 const expiry=setInterval(()=>clean(now()),30000);expiry.unref?.();
 function clean(t){
  if(t-lastSweep<30000)return;
  lastSweep=t;
  for(const [id,s] of sessions)if(t-s.ts>sessionMs)sessions.delete(id);
 }
 const opaque=/^[a-f0-9]{32}$/;
 const kindOk=k=>['site','series','video','music','game'].includes(k);
 async function store(kind,game){
  if(!await ready())return;
  await pool.query(`INSERT INTO sol_activity_days(day,kind,game,n) VALUES(${tz},$1,$2,1)
   ON CONFLICT(day,kind,game) DO UPDATE SET n=sol_activity_days.n+1`,[kind,game]);
  const t=now();
  if(t-pruneAt>=86400000){pruneAt=t;await pool.query(`DELETE FROM sol_activity_days WHERE day<${tz}-90`).catch(e=>onError(e?.code||'gc'));}
 }
 async function collect(req,res){
  if(req.method!=='POST')return json(res,405,{}, {Allow:'POST'});
  const supplied=req.headers.origin, site=req.headers['sec-fetch-site'];
  // Same-origin credentialless POSTs can omit Origin; accept only the two
  // browser-controlled same-origin signals together in that case.
  let refOrigin=null;
  try{refOrigin=new URL(req.headers.referer).origin;}catch{}
  if(site==='cross-site'||(supplied!==origin&&!(supplied===undefined&&site==='same-origin'&&refOrigin===origin)))return json(res,403,{});
  if(req.headers.dnt==='1'||req.headers['sec-gpc']==='1')return json(res,204,{});
  if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers['content-type']||'')))return json(res,415,{});
  if(+req.headers['content-length']>512)return json(res,413,{});
  const t=now();clean(t);
  if(t-globalAt>=60000){globalAt=t;global=0;}
  if(++global>4000)return json(res,429,{});
  let chunks=[],size=0;
  for await (const chunk of req){size+=chunk.length;if(size>512)return json(res,413,{});chunks.push(chunk);}
  let b;try{b=JSON.parse(Buffer.concat(chunks).toString());}catch{return json(res,400,{});}
  if(!b||typeof b!=='object'||Array.isArray(b)||!Object.keys(b).every(k=>['id','kind','game','event','consent'].includes(k))||typeof b.id!=='string'||!opaque.test(b.id))return json(res,400,{});
  if(b.event==='leave'){
   sessions.delete(b.id);return json(res,204,{});
  }
  if(b.consent!==true||!kindOk(b.kind)||typeof b.game!=='string'||(b.kind==='game'?!own(names,b.game):b.game!=='')||
   !['pulse','qualified'].includes(b.event)||(['site'].includes(b.kind)&&b.event!=='pulse'))return json(res,400,{});
  let record=sessions.get(b.id);
  if(!record){
   if(sessions.size>=5000)return json(res,429,{});
   record={ts:t,start:t,qualified:new Map(),count:0,lastPulse:-10000};sessions.set(b.id,record);
  }
  if(b.event==='pulse'){
   if(t-record.lastPulse<3000&&record.kind===b.kind&&record.game===b.game)return json(res,204,{});
   record.lastPulse=t;record.ts=t;record.kind=b.kind;record.game=b.game;
  }else if(t-record.start>=8000&&t-record.ts<liveMs&&record.kind===b.kind&&record.game===b.game){
   const key=b.kind+':'+b.game, last=record.qualified.get(key)??-Infinity;
   // Pulse is not a play. Count at most one qualified item per category per tab every 18s.
   if(t-last>=18000&&record.count<40){
    record.qualified.set(key,t);record.count++;
    try{await store(b.kind,b.game);}catch(e){onError(e?.code||'store');}
   }
  }
  return json(res,204,{});
 }
 async function data(){
  const t=now();clean(t);
  const live={site:0,series:0,video:0,music:0,game:0}, byGame=Object.entries(names).map(([id,title])=>({id,title,live:0,today:0,week:0}));
  for(const v of sessions.values())if(v.kind&&t-v.ts<=liveMs){live[v.kind]++;if(v.kind==='game')byGame.find(x=>x.id===v.game).live++;}
  const history={series:{today:0,week:0},video:{today:0,week:0},music:{today:0,week:0}};
  const available=await ready();
  if(available){
   const {rows}=await pool.query(`SELECT kind,game,sum(n) FILTER (WHERE day=${tz}) today,sum(n) week
      FROM sol_activity_days WHERE day>=${tz}-6 GROUP BY kind,game`);
   for(const r of rows){
    const value=r.kind==='game'?byGame.find(g=>g.id===r.game):history[r.kind];
    if(value){value.today=Number(r.today)||0;value.week=Number(r.week)||0;}
   }
  }
  return {live,byGame,history,available,liveWindowSeconds:liveMs/1000};
 }
 async function handle(req,res,url){
  if(url.pathname===COLLECT)return collect(req,res);
  if(!isAdmin?.(req)){
   if(url.pathname===PANEL){res.writeHead(303,{'Location':'/admin','Cache-Control':'private, no-store','X-Robots-Tag':'noindex,nofollow'});return res.end();}
   return json(res,401,{});
  }
  if(!['GET','HEAD'].includes(req.method))return json(res,405,{},{Allow:'GET, HEAD'});
  if(url.pathname===API){
   if(req.method==='HEAD'){res.writeHead(200,{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex,nofollow'});return res.end();}
   try{return json(res,200,await data());}catch(e){onError(e?.code||'read');return json(res,503,{error:'unavailable'});}
  }
  const nonce=randomBytes(18).toString('base64');
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex,nofollow','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
  return res.end(req.method==='HEAD'?undefined:dashboard(nonce));
 }
 return {handle,stop:()=>clearInterval(expiry)};
}
function dashboard(nonce){return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Atividade · Murilo Arts</title>
<style nonce="${nonce}">:root{color-scheme:dark;font:16px/1.5 system-ui;background:#13121b;color:#f7ecff}body{margin:0}main{max-width:62rem;margin:auto;padding:1.5rem}header{margin-bottom:2rem}a{color:#ffd39e}h1{font-size:clamp(2rem,7vw,3.8rem);margin:.35em 0;letter-spacing:-.04em}p{color:#d8cde0;max-width:55rem}ul{padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.6rem;list-style:none}li,td,th{background:#242036;padding:.75rem}strong{display:block;color:#ffddae;font-size:1.6rem}table{width:100%;border-spacing:3px;text-align:left}caption{text-align:left;font-weight:bold;margin:.5rem 0}.scroll{overflow:auto}</style>
<main><header><nav><a href="/admin">← Painel principal</a></nav><h1>Atividade do Murilo Arts</h1><p>Só inclui quem aceitou a medição neste navegador. Não são pessoas únicas: abas diferentes podem contar separadamente. Sem nomes, e-mails, IPs, identificação de aparelhos ou histórico individual neste painel.</p></header>
<h2>Agora</h2><p>Último sinal recebido em até 50 segundos. Abas sem sinal recente saem da contagem.</p><ul id="live"></ul>
<h2>Jogos próprios</h2><div class="scroll"><table><caption>Por título</caption><thead><tr><th>Jogo</th><th>Abas jogando</th><th>Sessões hoje</th><th>7 dias</th></tr></thead><tbody id="games"></tbody></table></div>
<h2>Reprodução no próprio site</h2><div class="scroll"><table><caption>Reproduções com pelo menos 10 segundos de avanço</caption><thead><tr><th>Categoria</th><th>Hoje</th><th>7 dias</th></tr></thead><tbody id="media"></tbody></table></div>
<p>YouTube, SoundCloud e outros players externos, bem como jogos de terceiros e apps externos, não são contados. Não há dados retroativos. Os totais são agregados por dia no horário de Paris. Uma sessão qualificada não significa que a obra foi terminada.</p><p id="status" role="status">Carregando…</p>
</main><script nonce="${nonce}">'use strict';const by=id=>document.getElementById(id);
const labels={site:'Só navegando',game:'Jogando',series:'Vendo série',video:'Vendo outro vídeo',music:'Ouvindo música'};
const fmt=n=>Number(n).toLocaleString('pt-BR'), row=values=>{const tr=document.createElement('tr');values.forEach((v,i)=>{const cell=document.createElement(i?'td':'th');if(!i)cell.scope='row';cell.textContent=v;tr.append(cell)});return tr};
async function load(){try{const r=await fetch('/api/atividade',{cache:'no-store'});if(r.status===401){location.replace('/admin');return}if(!r.ok)throw Error();const p=await r.json();by('live').replaceChildren(...Object.entries(labels).map(([k,label])=>{const li=document.createElement('li'),strong=document.createElement('strong');strong.textContent=fmt(p.live[k]);li.append(strong,label);return li}));const n=v=>p.available?fmt(v):'—';by('games').replaceChildren(...p.byGame.map(g=>row([g.title,fmt(g.live),n(g.today),n(g.week)])));by('media').replaceChildren(...['series','video','music'].map(k=>row([labels[k],n(p.history[k].today),n(p.history[k].week)])));by('status').textContent=p.available?'Atualizado às '+new Date().toLocaleTimeString('pt-BR'):'Totais históricos indisponíveis.'}catch{by('status').textContent='Não foi possível atualizar. Tentando novamente.'}finally{setTimeout(load,15000)}}load();</script></html>`;}
module.exports={createActivity,addBrowserControls,games,routes};
