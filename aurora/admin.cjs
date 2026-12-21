'use strict'
const path='/admin/vila-aurora'
const paths=new Set([path,path+'/dados',path+'/estilo.css',path+'/painel.js'])
const live=require('./live-events.cjs')
const village=require('./village.cjs')
const {current}=require('./events.cjs')
const headers={
 'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow',
 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
}
const html=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Painel privado da Vila Aurora</title><link rel="stylesheet" href="${path}/estilo.css"><script defer src="${path}/painel.js"></script><body><main>
<header><p>ETERNAL MONSTERS ONLINE</p><h1>Painel da Vila Aurora</h1><p>Área privada do administrador · Murilo Arts</p></header>
<form id="entrar" hidden><label for="senha">Senha de administrador</label><input id="senha" type="password" autocomplete="current-password" maxlength="256" required><button>Entrar</button></form>
<p id="mensagem" role="status">Conferindo a sessão…</p>
<section id="painel" hidden><nav><button id="atualizar" type="button">Atualizar agora</button><button id="sair" type="button">Sair</button></nav>
<dl>
<div><dt>Online agora</dt><dd id="online">—</dd><small>Conectados nos últimos 30 segundos.</small></div>
<div><dt>Guardiões salvos</dt><dd id="guardians">—</dd><small>Perfis de convidado do jogo, não pessoas únicas.</small></div>
<div><dt>Jogaram nas últimas 24 h</dt><dd id="day">—</dd></div>
<div><dt>Jogaram nos últimos 7 dias</dt><dd id="week">—</dd></div>
<div><dt>Batalhas registradas</dt><dd id="battles">—</dd><small>Inclui capturas que encerraram batalhas.</small></div>
<div><dt>Capturas registradas</dt><dd id="captures">—</dd></div>
<div><dt>Campanhas concluídas</dt><dd id="stories">—</dd></div>
<div><dt>Contas cadastradas no site</dt><dd id="accounts">—</dd><small>Contas do Murilo Arts, separadas dos guardiões da vila.</small></div>
</dl><h2>Atividade da vila</h2><p id="agenda"></p><p id="clima"></p><p id="semanal"></p><small id="hora"></small></section></main></body></html>`
const css=`*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:#101c18;color:#f4f3e8;font:1rem system-ui;line-height:1.55}main{max-width:980px;margin:auto;padding:clamp(20px,5vw,60px)}header>p:first-child{color:#ddcf9f;letter-spacing:.13em;font-weight:700}h1{font-size:clamp(1.9rem,6vw,3rem);margin:.1em 0;line-height:1.12}header>p,small{color:#c6d3c9}form,nav{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:24px 0}form label{width:100%;font-weight:600}input,button{font:inherit;border:1px solid #536e59;border-radius:12px;padding:10px 14px}input{background:#263a30;color:white;max-width:100%}button{background:#e8d5a5;color:#18241d;font-weight:700;cursor:pointer}button:disabled{opacity:.55}button:focus-visible,input:focus-visible{outline:2px solid #fff2c2;outline-offset:3px}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:12px}dl>div{background:#1b2c24;border:1px solid #3c574a;border-radius:15px;padding:15px}dd{font-size:2rem;margin:0;font-weight:750;color:#b8e3cc}p[role=status]{color:#ffdc9e}h2{margin-bottom:4px}`
const js=`'use strict';
const q=id=>document.getElementById(id),root=${JSON.stringify(path)};
const numbers=['online','guardians','day','week','battles','captures','stories','accounts'];
const counts=new Intl.NumberFormat('pt-BR'),local=new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});
const names={pvp:'Arena PvP',race:'Corrida da Vila',invasion:'Invasão das Marés'};
const climates={clear:'Céu limpo',mist:'Neblina',rain:'Chuva',golden:'Fim de tarde',night:'Noite'};
const weekly={guardians:'Guardiões da Vila',bonds:'Festival dos Vínculos',patrol:'Patrulha das Marés'};
let timer,busy=false,generation=0;
function notice(message){q('mensagem').textContent=message}
function lock(message){q('painel').hidden=true;q('entrar').hidden=false;notice(message)}
async function call(url,body){
 const opts=body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
 const r=await fetch(url,opts), j=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(j.erro||'Não foi possível carregar agora.'),{status:r.status});return j;
}
async function load(){
 if(busy)return;busy=true;clearTimeout(timer);const version=generation;
 try{
  const d=await call(root+'/dados');if(version!==generation)return;
  for(const key of numbers)q(key).textContent=Number.isFinite(d[key])?counts.format(d[key]):'—';
  const {active,next}=d.schedule;
  q('agenda').textContent=(active?'Agora: '+names[active.kind]+'. ':'Entre eventos. ')+
   'Próximo: '+names[next.kind]+' às '+local.format(next.starts*1000)+' (Brasília).';
  q('clima').textContent='Clima: '+climates[d.weather.id]+'.';
  q('semanal').textContent='Desafio semanal: '+weekly[d.weekly.id]+'.';
  q('hora').textContent='Atualizado às '+local.format(d.now*1000)+' (Brasília). Atualização a cada 15 segundos.';
  q('entrar').hidden=true;q('painel').hidden=false;notice('');
 }catch(e){if(version!==generation)return;if(e.status===401)lock('Entre com a senha do painel de administração do Murilo Arts.');else notice(e.message)}
 finally{busy=false;if(version===generation&&!q('painel').hidden)timer=setTimeout(load,15000)}
}
q('entrar').addEventListener('submit',async e=>{
 e.preventDefault();const button=e.submitter;button.disabled=true;
 try{await call('/api/admin/entrar',{senha:q('senha').value});q('senha').value='';await load()}
 catch(e){notice(e.message)}
 finally{button.disabled=false}
});
q('atualizar').addEventListener('click',load);
q('sair').addEventListener('click',async()=>{try{await call('/api/admin/sair',{});generation++;clearTimeout(timer);lock('Sessão encerrada.')}catch(e){notice(e.message)}});
load();
`
const metrics=`
 SELECT count(*)::int AS guardians,
 count(*) FILTER(WHERE ts >= $1::double precision - 86400 AND ts <= $1)::int AS day,
 count(*) FILTER(WHERE ts >= $1::double precision - 604800 AND ts <= $1)::int AS week,
 COALESCE(sum(wins),0)::text AS battles, COALESCE(sum(catches),0)::text AS captures,
 count(*) FILTER(WHERE finished)::int AS stories
 FROM (SELECT CASE WHEN jsonb_typeof(state->'last')='number' THEN (state->>'last')::double precision END AS ts,
 CASE WHEN jsonb_typeof(state->'wins')='number' THEN (state->>'wins')::numeric ELSE 0 END AS wins,
 CASE WHEN jsonb_typeof(state->'catches')='number' THEN (state->>'catches')::numeric ELSE 0 END AS catches,
 state #> '{story,ending}' IN ('0'::jsonb,'1'::jsonb) AS finished FROM aurora_guardians) games`
async function count(pool,sql,args,fallback){
 try{return (await pool.query(sql,args)).rows[0]}catch(e){if(e.code==='42P01')return fallback;throw e}
}
function create({pool,isAdmin,online}){
 return async function handle(req,res,pathname){
  function send(status,type,body,more={}){res.writeHead(status,{...headers,'Content-Type':type+'; charset=utf-8',...more});return res.end(req.method==='HEAD'?undefined:body)}
  if(!['GET','HEAD'].includes(req.method))return send(405,'application/json','{"erro":"Método não permitido."}',{Allow:'GET, HEAD'})
  if(pathname===path)return send(200,'text/html',html)
  if(pathname===path+'/painel.js')return send(200,'text/javascript',js)
  if(pathname===path+'/estilo.css')return send(200,'text/css',css)
  if(!isAdmin(req))return send(401,'application/json','{"erro":"Acesso restrito."}')
  if(req.method==='HEAD')return send(200,'application/json','')
  try{
   const now=Date.now()/1000
   const [m,site]=await Promise.all([
    count(pool,metrics,[now],{guardians:0,day:0,week:0,battles:0,captures:0,stories:0}),
    count(pool,'SELECT count(*)::int AS accounts FROM sol_users',[],{accounts:0})
   ])
   return send(200,'application/json',JSON.stringify({...m,...site,battles:Number(m.battles),captures:Number(m.captures),online:online(now),now,schedule:live.schedule(now),weather:village.weather(now),weekly:current(now)}))
  }catch{return send(503,'application/json','{"erro":"Números temporariamente indisponíveis. Nenhum dado foi alterado."}')}
 }
}
module.exports={paths,path,create}
