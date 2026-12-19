'use strict';
/* PVP: duas pessoas, três heróis de cada lado, uma vez de cada. A luta inteira é calculada aqui: o aparelho só mostra e manda a escolha.
   Todos lutam no mesmo nível; os itens equipados ajudam só um pouco. Salas e fila ficam na memória, os pontos no banco. */
const crypto=require('crypto');
const M=require('./public/cartas/jogo-motor.js');
const T=globalThis.PVP_TEMPOS||{queda:25000,vez:24000,abre:22000,bot:1300,respira:500};
const NV=50,VIDA=2.2,ITEM=.1,RODADAS=14;
/* liberados para todo mundo; os outros entram conforme a história */
const LIVRES=['kael','sira','naia','doran','zafir','taina'],FORA=['menino'];
/* ajuste só do PVP, para nenhum herói sobrar: [ataque, vida] */
const AJ={kael:[.96,.96],sira:[.96,.96],naia:[1.21,1.21],doran:[1.05,1.05],zafir:[1.05,1.05],taina:[.97,.97],agata:[.88,.88],brann:[.75,.75],lis:[1.16,1.16],nyra:[1.1,1.1],vorak:[.73,.73],auren:[1.35,1.35]};
const BON={a:.04,b:.08,c:.12,d:.18,e:.25},ITB={1:['esp',1],2:['vida',1],3:['vel',.5],5:['dano',1]};
const ARENAS=['areia','festa','fogo','cristal','neve','templo','noite','ouro'];
const b0={dano:0,vida:0,naia:0,sira:0,en:0,chama:0,reg:0,chefe:0,cr:0,prim:0,fogo:0,onda:0,esp:0,cura:0,def:0,len:0,vel:0,tec:0,rev:0};
const bonusDe=eq=>{const b={...b0};for(const c of eq||[]){const i=ITB[c[1]];if(i&&BON[c[0]])b[i[0]]+=BON[c[0]]*i[1]*ITEM}return b};
let HER={};
const heroisAte=ep=>Object.values(HER).filter(h=>!FORA.includes(h.id)&&(LIVRES.includes(h.id)||h.de[0][0]<=ep+1||h.sl<=ep));
const time=(tm,ep)=>{const pode=heroisAte(ep).map(h=>h.id),r=[...new Set(Array.isArray(tm)?tm:[])].filter(x=>pode.includes(x)).slice(0,3);for(const x of LIVRES)if(r.length<3&&!r.includes(x))r.push(x);return r};
class Duelo{
 constructor(a,b,rnd=Math.random){this.L=new M.Luta({b:b0,nv:NV,ep:200,her:[],ondas:[],form:{},rnd});this.ch=[0,0];this.rod=1;this.fila=[];this.U=[a,b].map((t,k)=>t.tm.map(id=>{const aj=AJ[id]||[1,1],h={...HER[id],bom:[],ru:[]},u=M.heroi(h,NV,t.b);if(h.e.z)h.e={...h.e,z:h.e.z*.65};if(h.s.z)h.s={...h.s,z:h.s.z*.5};h.s={...h.s,de:1};u.b=t.b;u.mx=u.hp=Math.round(u.mx*VIDA*aj[1]);u.at*=aj[0];u.im=h.im;u.el='';u.tp='';u.cal=0;u.par=0;u.len=0;u.eq=[];return u}))}
 vivos(k){return this.U[k].filter(u=>u.hp>0)}
 /* ordem da rodada: um de cada lado; quem começa troca a cada rodada */
 prox(){for(;;){if(!this.fila.length){const p=this.rod%2?0:1;for(let i=0;i<3;i++)for(const k of[p,1-p])this.fila.push([k,i]);this.rod++}const[k,i]=this.fila.shift(),u=this.U[k][i];if(u.hp>0)return{k,i,u}}}
 lado(k){const L=this.L;L.her=this.U[k];L.foe=this.U[1-k];for(const u of L.her)u.lado=0;for(const u of L.foe)u.lado=1;L.chama=this.ch[k];L.b=b0;return L}
 auto({k,u}){const L=this.lado(k),[a,al]=L.auto(u);return[a,al?L.foe.indexOf(al):-1]}
 pode({k,u},a){return this.lado(k).opcoes(u).some(([n,ok])=>n===a&&ok)}
 perde({u}){u.par--;u.def=0;return[{t:'perdeu',em:u}]}
 age({k,u},a,al){const L=this.lado(k),antes=L.her.map(x=>x.esc),at=u.at;if(u.len>0){u.at*=.6;u.len--}const ev=L.age(u,a,L.foe[al]);u.at=at;if(u.cor>0)u.cor--;
  /* o escudo vale por um número de golpes do outro lado, igual para quem começa ou não */
  L.her.forEach((x,i)=>{if(x.esc>antes[i])x.esc=x.esc*3});for(const x of L.foe)if(x.esc>0)x.esc--;
  this.ch[k]=Math.min(100,a==='sup'?0:L.chama+(L.chama-this.ch[k])*.5);L.fim=0;L.limpa=0;return ev}
 fim(){const a=this.vivos(0).length,b=this.vivos(1).length;if(!b)return 0;if(!a)return 1;if(this.rod>RODADAS+1||this.rod===RODADAS+1&&!this.fila.length){const v=k=>this.U[k].reduce((t,u)=>t+u.hp/u.mx,0);return v(0)>=v(1)?0:1}return-1}
}
/* ---------- salas ---------- */
const P=new Map(),SALAS=new Map(),freio=new Map(),pares=new Map();let fila=[];
let vila=null,contaDe=async()=>null,jogo=null,conta=()=>{},pool=null,pronto;
const int=(x,a,b)=>Number.isFinite(+x)?Math.min(b,Math.max(a,Math.floor(+x))):a;
const muito=(k,n,ms)=>{const t=Date.now();let v=freio.get(k);if(!v||v.ate<t)freio.set(k,v={n:0,ate:t+ms});return ++v.n>n};
const banco=()=>{if(!process.env.DATABASE_URL)return Promise.reject(Error('sem banco'));if(!pool){const{Pool}=require('pg');pool=new Pool({connectionString:process.env.DATABASE_URL,max:2});if(pool.on)pool.on('error',e=>console.error('PVP banco:',e.code||e.name))}return pronto||(pronto=require('./auth').schema().then(()=>pool.query('CREATE TABLE IF NOT EXISTS sol_pvp (user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE, pts int NOT NULL DEFAULT 1000, v int NOT NULL DEFAULT 0, d int NOT NULL DEFAULT 0, em timestamptz NOT NULL DEFAULT now())')).catch(e=>{pronto=null;throw e}))};
const q=async(s,p)=>{await banco();return(await pool.query(s,p)).rows};
const escreve=(p,d,id)=>{if(p.res)try{p.res.write('id: '+id+'\ndata: '+JSON.stringify(d)+'\n\n')}catch{}};
function manda(p,d){if(!p||p.bot)return;p.log.push(d);if(p.log.length>200){p.log.shift();p.base++}escreve(p,d,p.base+p.log.length)}
const semP=p=>{fila=fila.filter(x=>x!==p)};
function sai(p){if(!P.delete(p.t))return;semP(p);const S=p.S,R=p.R;p.S=null;p.R=null;if(S&&!S.acabou)termina(S,1-S.p.indexOf(p),'saiu');if(R){R.p=R.p.filter(x=>x!==p);if(!R.p.length)SALAS.delete(R.cod);else{for(const o of R.p)o.ok=false;sala(R)}}if(p.res){try{p.res.end()}catch{}p.res=null}}
const pub=p=>({n:p.nome,pts:p.pts,bot:p.bot?1:undefined});
const sala=R=>R.p.forEach((p,k)=>manda(p,{e:'sala',cod:R.cod,p:R.p.map(o=>({...pub(o),ok:!!o.ok})),eu:k}));
/* cada pessoa vê o seu time na esquerda */
const ficha=u=>({id:u.id,n:u.n,im:u.im,h:{id:u.id,n:u.h.n,im:u.h.im,cor:u.h.cor,g:u.h.g,e:{n:u.h.e.n},s:{n:u.h.s.n,de:1}},mx:u.mx,hp:u.hp,en:u.en,esc:0,cor:0,def:0,par:0,len:0,cal:0,tp:'',el:'',eq:u.eq});
const estado=(S,k)=>{const f=l=>l.map(u=>[u.hp,u.en,u.esc,u.cor,u.def,u.par,u.len]);return[f(S.D.U[k]),f(S.D.U[1-k]),S.D.ch[k]]};
const refU=(S,k,u)=>{for(const l of[0,1]){const i=S.D.U[l].indexOf(u);if(i>=0)return{r:[l===k?0:1,i]}}return null};
const passa=(S,ev)=>S.p.forEach((p,k)=>manda(p,{e:'ev',ev:ev.map(x=>{const y={...x};for(const c of['u','em','de'])if(y[c]&&typeof y[c]==='object')y[c]=refU(S,k,y[c]);if(y.g)y.g={m:y.g.m,t:y.g.t};return y}),st:estado(S,k)}));
const robo=()=>({bot:true,nome:'',pts:null,eq:[],ep:0,tm:[...LIVRES].sort(()=>Math.random()-.5).slice(0,3),ok:true});
function comeca(a,b,vale){if(Math.random()<.5)[a,b]=[b,a];const S={p:[a,b],vale,ac:0,D:null,acabou:false,t0:Date.now()};S.D=new Duelo({tm:a.tm,b:bonusDe(a.eq)},{tm:b.tm,b:bonusDe(b.eq)});S.p.forEach((p,k)=>{p.S=S;p.ok=!!p.bot;p.falta=0;for(const u of S.D.U[k])u.eq=p.eq});const ar=ARENAS[crypto.randomInt(ARENAS.length)];
 S.p.forEach((p,k)=>{if(p.bot)return;const her=S.D.U[k].map(ficha),foe=S.D.U[1-k].map(ficha);manda(p,{e:'ini',her,foe,ar,vs:pub(S.p[1-k]),eu:pub(p),vale,tr:p.en&&jogo?jogo.traduz([her,foe]):undefined})});conta('pvp');S.rel=setTimeout(()=>vai(S),T.abre)}
function vai(S){if(S.foi||S.acabou)return;S.foi=1;clearTimeout(S.rel);S.rel=setTimeout(()=>passo(S),T.respira)}
function passo(S){if(S.acabou)return;const f=S.D.fim();if(f>=0)return termina(S,f,'');const v=S.v=S.D.prox();S.ac++;if(v.u.par>0){passa(S,S.D.perde(v));S.rel=setTimeout(()=>passo(S),T.respira);return}
 const p=S.p[v.k];S.p.forEach((o,k)=>manda(o,{e:'vez',l:k===v.k?0:1,i:v.i,n:S.ac}));if(p.bot){S.rel=setTimeout(()=>faz(S,...S.D.auto(v)),T.bot);return}
 S.rel=setTimeout(()=>{if(++p.falta>=3)return termina(S,1-v.k,'parado');faz(S,...S.D.auto(v))},T.vez)}
function faz(S,a,al){clearTimeout(S.rel);const v=S.v;S.v=null;if(!S.D.pode(v,a))[a,al]=S.D.auto(v);passa(S,S.D.age(v,a,al));S.rel=setTimeout(()=>passo(S),T.respira)}
const par=(a,b)=>{const k=[a,b].sort().join('-')+new Date().toISOString().slice(0,10),n=(pares.get(k)||0)+1;if(pares.size>5000)pares.clear();pares.set(k,n);return n};
/* pontos: ganhar de alguém mais forte vale mais. A mesma dupla pontua até 3 vezes por dia */
let emOrdem=Promise.resolve();
async function pontua(g,p){return emOrdem=emOrdem.catch(()=>{}).then(async()=>{const l=await q('SELECT user_id::text u,pts FROM sol_pvp WHERE user_id IN ($1,$2)',[g.u,p.u]),pt=x=>(l.find(y=>y.u===x.u)||{pts:1000}).pts,a=pt(g),b=pt(p),d=Math.max(4,Math.round(32*(1-1/(1+10**((b-a)/400))))),e=Math.min(d,Math.max(0,b-100));
 for(const[x,n,c]of[[g,a+d,'v'],[p,b-e,'d']])await q('INSERT INTO sol_pvp(user_id,pts,'+c+') VALUES($1,$2,1) ON CONFLICT(user_id) DO UPDATE SET pts=$2,'+c+'=sol_pvp.'+c+'+1,em=now()',[x.u,n]);g.pts=a+d;p.pts=b-e;return{g:d,p:-e}})}
async function termina(S,k,motivo){if(S.acabou)return;S.acabou=true;clearTimeout(S.rel);const g=S.p[k],p=S.p[1-k];let r=null,it=null;for(const o of S.p)if(o.S===S){o.S=null;o.ok=false}
 const gente=!g.bot&&!p.bot,valeu=S.ac>=6;if(S.vale&&gente&&valeu&&g.u&&p.u){if(par(g.u,p.u)<=3)r=await pontua(g,p).catch(e=>{console.error('PVP:',e.code||e.message);return null});else r={lim:1}}
 if(S.vale&&gente&&valeu&&g.u&&vila&&!(r&&r.lim))it=await vila.premia(g.u).catch(()=>null);
 S.p.forEach((o,i)=>manda(o,{e:'fim',win:i===k,motivo,bot:!gente,vale:S.vale,d:r&&!r.lim?(i===k?r.g:r.p):null,lim:r&&r.lim,pts:o.pts,it:i===k&&it&&it.c||null,ac:S.ac}));
 for(const o of S.p)if(o.R)sala(o.R)}
/* junta quem espera: o mais próximo em pontos */
function junta(){fila=fila.filter(p=>P.has(p.t)&&p.res);while(fila.length>1){const a=fila.shift();let m=-1,md=1e9;fila.forEach((b,i)=>{if(a.u&&a.u===b.u)return;const d=Math.abs((a.pts||1000)-(b.pts||1000));if(d<md){md=d;m=i}});if(m<0)continue;const b=fila.splice(m,1)[0];comeca(a,b,true)}for(const p of fila)manda(p,{e:'fila'})}
setInterval(()=>{const t=Date.now();for(const p of[...P.values()]){if(p.res)try{p.res.write(': oi\n\n')}catch{}else if(t-p.caiu>T.queda)sai(p)}for(const[k,v]of freio)if(v.ate<t)freio.delete(k)},Math.min(5000,T.queda)).unref();
const corpo=req=>new Promise((ok,no)=>{let s='';req.on('data',d=>{s+=d;if(s.length>2000){no(Error('grande'));req.destroy()}});req.on('end',()=>{try{const o=JSON.parse(s||'{}');ok(o&&typeof o==='object'&&!Array.isArray(o)?o:{})}catch(e){no(e)}});req.on('error',no)});
function json(res,c,o){if(res.en&&o.erro)o={...o,erro:require('./i18n').t(o.erro)};res.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(o))}
async function handle(req,res,url){const path=url.pathname.slice('/api/pvp/'.length),ip=String(req.headers['cf-connecting-ip']||req.socket.remoteAddress);try{
 if(path==='eventos'&&req.method==='GET'){const p=P.get(url.searchParams.get('t')||'');if(!p)return json(res,404,{erro:'Essa luta já acabou.'});if(p.res){const v=p.res;p.res=null;try{v.end()}catch{}}
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no',Connection:'keep-alive'});res.write('retry: 1500\n\n');p.res=res;const ja=Math.max(0,(Number(req.headers['last-event-id'])||0)-p.base);p.log.slice(ja).forEach((d,k)=>escreve(p,d,p.base+ja+k+1));
  const cai=()=>{if(p.res===res){p.res=null;p.caiu=Date.now()}};req.on('close',cai);res.on('error',cai);if(p.quer==='rapida'){p.quer='';fila.push(p);junta()}else if(p.quer==='treino'){p.quer='';comeca(p,robo(),false)}return}
 if(path==='eu'&&req.method==='GET'){if(muito('eu'+ip,60,60000))return json(res,429,{erro:'Espere um pouco.'});const u=await contaDe(req).catch(()=>null),ep=int(url.searchParams.get('ep'),0,200),her=heroisAte(ep).map(h=>({id:h.id,n:h.n,im:h.im,cor:h.cor,e:h.e.n}));let eu=null,top=[];
  try{top=(await q('SELECT f.nick n,p.pts,p.v,p.d FROM sol_pvp p JOIN sol_perfil f ON f.user_id=p.user_id WHERE p.v+p.d>0 ORDER BY p.pts DESC,p.em LIMIT 20'));if(u){const m=(await q('SELECT pts,v,d,(SELECT count(*)::int FROM sol_pvp o WHERE o.pts>p.pts)+1 pos FROM sol_pvp p WHERE user_id=$1',[u.id]))[0],f=vila?await vila.ficha(u.id).catch(()=>null):null;eu={pts:1000,v:0,d:0,pos:null,...m,n:f?f.n:null}}}catch(e){console.error('PVP:',e.code||e.message)}
  return json(res,200,{conta:!!u,eu,top,her,on:[...P.values()].filter(p=>p.res).length,fila:fila.length,tr:res.en&&jogo?jogo.traduz(her):undefined})}
 if(req.method!=='POST')return json(res,405,{erro:'Método inválido.'});let h=null;try{h=new URL(req.headers.origin||'').host}catch{}if(h!==req.headers.host)return json(res,403,{erro:'Origem inválida.'});
 let d;try{d=await corpo(req)}catch{return json(res,400,{erro:'Pedido inválido.'})}
 if(path==='entrar'){if(muito('en'+ip,60,600000))return json(res,429,{erro:'Muitas lutas seguidas. Espere alguns minutos.'});if(P.size>800)return json(res,503,{erro:'O online está cheio agora. Tente daqui a pouco.'});if(!['rapida','criar','sala','treino'].includes(d.modo))return json(res,400,{erro:'Modo inválido.'});
  const u=await contaDe(req).catch(()=>null),f=u&&vila?await vila.ficha(u.id).catch(()=>null):null,eq=u&&vila?await vila.vestido(u.id).catch(()=>[]):[],pt=u?((await q('SELECT pts FROM sol_pvp WHERE user_id=$1',[u.id]).catch(()=>[]))[0]||{pts:1000}).pts:null;let R=null;
  if(d.modo==='sala'){R=SALAS.get(String(d.codigo||'').toUpperCase().replace(/[^A-Z0-9]/g,''));if(!R)return json(res,404,{erro:'Não achei essa sala. Confira o código com seu amigo.'});if(R.p.length>=2)return json(res,409,{erro:'Essa sala já está cheia.'})}
  const ep=int(d.ep,0,200),p={t:crypto.randomBytes(18).toString('base64url'),u:u?String(u.id):null,nome:f?f.n:'',eq,pts:pt,ep,tm:time(d.tm,ep),en:!!res.en,log:[],base:0,res:null,caiu:Date.now(),ok:false,S:null,R:null,quer:d.modo};
  if(p.u)for(const o of[...P.values()])if(o.u===p.u)sai(o);if(R&&!SALAS.has(R.cod))return json(res,404,{erro:'Não achei essa sala. Confira o código com seu amigo.'});
  if(d.modo==='criar'){const L='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let cod;do cod=Array.from({length:5},()=>L[crypto.randomInt(L.length)]).join('');while(SALAS.has(cod));R={cod,p:[]};SALAS.set(cod,R)}
  P.set(p.t,p);if(R){p.R=R;R.p.push(p);sala(R)}return json(res,200,{t:p.t})}
 const p=P.get(String(d.t||''));if(!p)return json(res,404,{erro:'Essa luta já acabou.'});
 if(path==='sair'){sai(p);return json(res,200,{})}
 if(path==='pronto'){const S=p.S;if(S&&!S.foi){p.ok=true;if(S.p.every(x=>x.ok))vai(S)}return json(res,200,{})}
 /* quero lutar: na sala com amigo, começa quando os dois tocam */
 if(path==='lutar'){if(p.S)return json(res,409,{erro:'A luta já começou.'});if(muito('lu'+p.t,20,60000))return json(res,429,{erro:'Espere um pouco.'});p.tm=time(d.tm,p.ep);if(p.u&&vila)p.eq=await vila.vestido(p.u).catch(()=>p.eq);if(p.R){p.ok=d.ok!==false;sala(p.R);if(p.R.p.length===2&&p.R.p.every(x=>x.ok&&x.res&&!x.S))comeca(p.R.p[0],p.R.p[1],false);return json(res,200,{})}
  if(d.treino){semP(p);comeca(p,robo(),false)}else if(!fila.includes(p)){fila.push(p);junta()}return json(res,200,{})}
 if(path==='joga'){const S=p.S,v=S&&S.v;if(!v||S.p[v.k]!==p||d.n!==S.ac)return json(res,409,{});p.falta=0;if(typeof d.a!=='string')faz(S,...S.D.auto(v));else faz(S,d.a.slice(0,10),int(d.al,0,2));return json(res,200,{})}
 return json(res,404,{erro:'Não encontrado'})}catch(e){console.error('PVP:',e.code||e.message);if(!res.headersSent)json(res,500,{erro:'Não deu agora. Tente de novo.'});else res.end()}}
module.exports={paths:/^\/api\/pvp\//,handle,liga:(v,f,j,c)=>{vila=v;contaDe=f;jogo=j;conta=c||conta;HER=Object.fromEntries(j.her.map(h=>[h.id,h]))},existe:c=>SALAS.has(c),Duelo,bonusDe,LIVRES,AJ,her:h=>{HER=Object.fromEntries(h.map(x=>[x.id,x]))}};
