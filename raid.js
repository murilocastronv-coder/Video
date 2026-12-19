'use strict';
/* RPG online: até 4 pessoas juntas contra Vorak. O servidor faz a conta da luta; salas só na memória, sem nomes nem conversa. */
const crypto=require('crypto');
const HEROIS=[0,8,10,3]; // Kael, Doran, Naia, Centelha
const ESCOLHE=[...HEROIS,11]; // Sira só entra quando alguém escolhe
const P=new Map(),SALAS=new Map(),TODAS=new Set(),freio=new Map();
const T=globalThis.RAID_TEMPOS||{espera:12000,queda:20000,voto:20000,parado:600000,passo:250};
const rnd=n=>crypto.randomInt(n),lim=(x,a,b)=>Math.min(b,Math.max(a,x));
let cartasDe=async()=>[],vila=null,contaDe=async()=>null;
const escreve=(p,d,id)=>{if(p.res)try{p.res.write((id?'id: '+id+'\n':'')+'data: '+JSON.stringify(d)+'\n\n')}catch{}};
function manda(p,d){if(p.bot)return;p.log.push(d);if(p.log.length>120){p.log.shift();p.base++}escreve(p,d,p.base+p.log.length)}
const todos=(R,d)=>{for(const p of R.p)manda(p,d)};
const gente=R=>R.p.filter(p=>!p.bot);
function acaba(R){TODAS.delete(R);if(R.cod)SALAS.delete(R.cod);clearInterval(R.rel);R.rel=null;for(const p of R.p)if(!p.bot)P.delete(p.t)}
function lista(R){R.p.forEach((p,k)=>manda(p,{e:'sala',cod:R.cod,p:R.p.map(q=>q.i),eu:k,dono:k===0,ate:R.ate?Math.max(0,R.ate-Date.now()):0}))}
const robo=i=>({bot:true,i,d:1,v:0,g:1,c:1});
function sai(p){const R=p.R;P.delete(p.t);if(p.res){try{p.res.end()}catch{}p.res=null}if(!R)return;p.R=null;const k=R.p.indexOf(p);if(k<0)return;
 if(R.fase==='espera'){R.p.splice(k,1);if(!R.p.length)acaba(R);else lista(R)}
 else{R.p[k]={...robo(p.i),n:p.n,cd:p.cd,a:p.a,def:false};if(!gente(R).length)acaba(R);else{todos(R,{e:'saiu',k});if(R.fase==='fim')votos(R)}}}
function comeca(R){if(R.cod)SALAS.delete(R.cod);R.ate=0;const usa=new Set(R.p.map(p=>p.i));for(const i of[...HEROIS.filter(h=>!usa.has(h)),...HEROIS])if(R.p.length<4)R.p.push(robo(i));
 const h=gente(R).length,nv=R.nv;R.fase='luta';R.vm=R.vh=(2500+1650*h)*Math.pow(1.2,nv-1);R.mx=R.hp=1000*(1+R.p.reduce((s,p)=>s+p.v,0)/4);R.t=0;R.bt=3;R.rc=11;R.ru=0;R.buff=0;
 for(const p of R.p){p.n=0;p.cd=p.bot?6+rnd(8):0;p.a=.4+Math.random()*.8;p.tk=8;p.def=false;p.voto=false;p.usou=Date.now()}
 R.p.forEach((p,k)=>manda(p,{e:'inicio',p:R.p.map(q=>({i:q.i,b:q.bot?1:0,eq:q.eq||[]})),eu:k,nv}));clearInterval(R.rel);R.rel=setInterval(()=>{try{passo(R,T.passo/1000)}catch(e){console.error('Raid:',e.message);acaba(R)}},T.passo)}
function dano(R,p,x){const d=x*p.d*(R.buff>0?1.5:1);p.n+=d;R.vh=Math.max(0,R.vh-d)}
function especial(R,k){const p=R.p[k];if(p.cd>0||R.fase!=='luta')return false;p.cd=(p.bot?26:20)*p.c;const f=p.g*(p.bot?.6:1);
 if(p.i===0)dano(R,p,170*f);else if(p.i===11)dano(R,p,185*f);else if(p.i===8){dano(R,p,120*f);R.bt=Math.max(R.bt,3)}else if(p.i===10){R.buff=8*p.g;dano(R,p,50*f)}else{R.hp=Math.min(R.mx,R.hp+R.mx*.22*p.g);dano(R,p,60*f)}
 todos(R,{e:'g',k});return true}
function passo(R,dt){if(R.fase!=='luta')return;R.t+=dt;if(R.buff>0)R.buff-=dt;
 R.p.forEach((p,k)=>{p.cd=Math.max(0,p.cd-dt);p.tk=Math.min(8,(p.tk||0)+8*dt);p.a-=dt;if(p.a<=0){p.a+=1;dano(R,p,p.bot?9:10)}if(p.bot&&p.cd<=0&&(p.i!==3||R.hp<R.mx*.7))especial(R,k);if(p.bot&&R.ru>0&&!p.def&&Math.random()<dt*.45)p.def=true});
 if(R.vh<=0)return fim(R,true);
 if(R.ru>0){R.ru-=dt;if(R.ru<=0){const n=R.p.filter(p=>p.def).length,d=250*Math.pow(1.1,R.nv-1)*(1-.21*n);R.hp-=d;todos(R,{e:'raio',n,d:Math.round(d)});R.rc=13;for(const p of R.p)p.def=false}}
 else{if((R.rc-=dt)<=0){R.ru=3.2;for(const p of R.p)p.def=false;todos(R,{e:'ruina',ms:3200})}else if((R.bt-=dt)<=0){R.bt=2;R.hp-=15*Math.pow(1.1,R.nv-1);R.soco=(R.soco||0)+1}}
 if(R.hp<=0)return fim(R,false);
 const b={e:'s',v:+(R.vh/R.vm).toFixed(4),h:+(R.hp/R.mx).toFixed(4),t:Math.round(R.t),bf:R.buff>0?1:0,so:R.soco||0,n:R.p.map(p=>Math.round(p.n)),df:R.p.map(p=>p.def?1:0)};for(const p of R.p)if(!p.bot)escreve(p,{...b,cd:Math.ceil(p.cd)})}
function fim(R,win){R.fase='fim';clearInterval(R.rel);R.rel=null;const tot=R.p.reduce((s,p)=>s+p.n,0)||1;R.ganhou=win;R.lim=Date.now()+T.voto;R.p.forEach(p=>manda(p,{e:'fim',win,nv:R.nv,n:R.p.map(q=>Math.round(q.n/tot*100)),t:Math.round(R.t)}));
 /* quem tem conta ganha um item por vitória */
 if(win&&vila)for(const p of gente(R))if(p.u)vila.premia(p.u).then(r=>{if(r)manda(p,{e:'item',...r})}).catch(e=>console.error('Prêmio:',e.code||e.message))}
function votos(R){const g=gente(R);todos(R,{e:'votos',sim:g.filter(p=>p.voto).length,de:g.length});if(g.length&&g.every(p=>p.voto))dinovo(R)}
function dinovo(R){for(const p of gente(R))if(!p.voto)sai(p);if(!gente(R).length)return acaba(R);R.p=R.p.filter(p=>!p.bot);if(R.ganhou)R.nv=Math.min(60,R.nv+1);comeca(R)}
setInterval(()=>{const t=Date.now();for(const R of[...TODAS]){if(R.fase==='espera'&&R.ate&&t>R.ate&&R.p.length)comeca(R);else if(R.fase==='fim'&&t>R.lim)gente(R).some(p=>p.voto)?dinovo(R):gente(R).forEach(p=>{manda(p,{e:'expirou'});sai(p)});else if(R.fase==='espera'&&!R.ate&&t-R.nasc>T.parado)gente(R).forEach(p=>{manda(p,{e:'expirou'});sai(p)})}},Math.min(500,T.espera)).unref();
setInterval(()=>{const t=Date.now();for(const p of[...P.values()]){if(p.res)try{p.res.write(': oi\n\n')}catch{}else if(t-p.caiu>T.queda)sai(p)}for(const[k,v]of freio)if(v.ate<t)freio.delete(k)},Math.min(5000,T.queda)).unref();
const corpo=req=>new Promise((ok,no)=>{let s='';req.on('data',d=>{s+=d;if(s.length>2000){no(new Error('grande'));req.destroy()}});req.on('end',()=>{try{const o=JSON.parse(s||'{}');ok(o&&typeof o==='object'?o:{})}catch(e){no(e)}});req.on('error',no)});
function json(res,c,o){if(res.en&&o.erro)o={...o,erro:require('./i18n').t(o.erro)};res.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(o))}
async function handle(req,res,url){const path=url.pathname.slice('/api/raid/'.length);
 if(path==='eventos'&&req.method==='GET'){const p=P.get(url.searchParams.get('t')||'');if(!p)return json(res,404,{erro:'Sala encerrada.'});if(p.res){const v=p.res;p.res=null;try{v.end()}catch{}}
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no',Connection:'keep-alive'});res.write('retry: 1500\n\n');p.res=res;const ja=Math.max(0,(Number(req.headers['last-event-id'])||0)-p.base);p.log.slice(ja).forEach((d,k)=>escreve(p,d,p.base+ja+k+1));
  const cai=()=>{if(p.res===res){p.res=null;p.caiu=Date.now()}};req.on('close',cai);res.on('error',cai);return}
 if(path==='agora'&&req.method==='GET')return json(res,200,{online:[...P.values()].filter(p=>p.res).length,esperando:[...TODAS].filter(R=>R.pub&&R.fase==='espera').reduce((s,R)=>s+R.p.length,0)});
 if(req.method!=='POST')return json(res,405,{erro:'Método inválido.'});
 let o=null;try{o=new URL(req.headers.origin||'').host}catch{}if(o!==req.headers.host)return json(res,403,{erro:'Origem inválida.'});
 let d;try{d=await corpo(req)}catch{return json(res,400,{erro:'Pedido inválido.'})}
 if(path==='entrar'){const ip=String(req.headers['cf-connecting-ip']||req.socket.remoteAddress),t=Date.now(),f=freio.get(ip)||{n:0,ate:t+600000};if(f.ate<t){f.n=0;f.ate=t+600000}f.n++;freio.set(ip,f);if(f.n>60)return json(res,429,{erro:'Muitas partidas seguidas. Espere alguns minutos.'});if(P.size>600)return json(res,503,{erro:'O online está cheio agora. Tente daqui a pouco.'});
  if(!ESCOLHE.includes(d.i))return json(res,400,{erro:'Personagem inválido.'});if(!['rapida','criar','sala'].includes(d.modo))return json(res,400,{erro:'Modo inválido.'});
  /* o treino ajuda um pouco (até dobrar); as cartas valem só as compradas na conta */
  const ct=await cartasDe(req).catch(()=>null)||[],u=await contaDe(req).catch(()=>null),fo=u&&vila?await vila.forca(u.id).catch(()=>null):null,tem=n=>ct.includes(n),tr=1+lim(Math.log10(Math.max(1,Number(d.dano)||1))/12,0,1);
  let R=null;if(d.modo==='sala'){R=SALAS.get(String(d.codigo||'').toUpperCase().replace(/[^A-Z0-9]/g,''));if(!R)return json(res,404,{erro:'Não achei essa sala. Confira o código com seu amigo.'});if(R.p.length>=4)return json(res,409,{erro:'Essa sala já está cheia.'})}
  else if(d.modo==='rapida')R=[...TODAS].find(r=>r.pub&&r.fase==='espera'&&r.p.length<4);
  const p={t:crypto.randomBytes(18).toString('base64url'),i:d.i,u:u?String(u.id):null,eq:fo?fo.eq:[],d:(fo?fo.d:1)*tr*(tem(0)?1.3:1)*(tem(1)?1.3:1)*(tem(6)?1.1:1)*(tem(7)?1.1:1),v:(tem(2)?.3:0)+(fo?fo.v:0),g:(tem(4)?1.3:1)*(fo?fo.g:1),c:tem(8)?.8:1,log:[],base:0,res:null,caiu:t};
  if(!R){R={pub:d.modo==='rapida',cod:null,p:[],fase:'espera',nv:1,nasc:t,ate:d.modo==='rapida'?t+T.espera:0};TODAS.add(R);if(!R.pub){const L='ABCDEFGHJKMNPQRSTUVWXYZ23456789';do R.cod=Array.from({length:5},()=>L[rnd(L.length)]).join('');while(SALAS.has(R.cod));SALAS.set(R.cod,R)}}
  P.set(p.t,p);p.R=R;R.p.push(p);lista(R);if(R.pub&&R.p.length===4)R.ate=Math.min(R.ate,t+1500);return json(res,200,{t:p.t})}
 const p=P.get(String(d.t||'')),R=p&&p.R;if(!R)return json(res,404,{erro:'Sala encerrada.'});
 if(path==='sair'){sai(p);return json(res,200,{ok:true})}
 if(path==='comecar'){if(R.fase!=='espera'||R.p[0]!==p||R.pub)return json(res,409,{erro:'Ainda não dá para começar.'});comeca(R);return json(res,200,{ok:true})}
 if(path==='denovo'){if(R.fase!=='fim')return json(res,409,{});p.voto=true;votos(R);return json(res,200,{ok:true})}
 if(R.fase!=='luta')return json(res,409,{erro:'A luta já terminou.'});
 if(path==='toque'){const n=Math.min(Math.floor(p.tk),lim(Math.floor(Number(d.n))||0,0,8));p.tk-=n;if(n>0)dano(R,p,3*n);return json(res,200,{ok:true})}
 if(path==='golpe')return json(res,200,{ok:especial(R,R.p.indexOf(p))});
 if(path==='defender'){if(R.ru>0)p.def=true;return json(res,200,{ok:p.def})}
 json(res,404,{erro:'Não encontrado'})}
module.exports={paths:/^\/api\/raid\//,handle,cartas:f=>{cartasDe=f},itens:(v,f)=>{vila=v;contaDe=f}};
