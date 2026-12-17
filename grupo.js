'use strict';
/* Jogar a história junto: salas de até 4 pessoas. O aparelho de quem criou faz a conta da luta; aqui só passam os recados entre eles.
   Nada de conversa livre: só frases prontas. Salas ficam na memória. */
const crypto=require('crypto');
const P=new Map(),SALAS=new Map(),freio=new Map();
const T=globalThis.GRUPO_TEMPOS||{queda:20000,parado:1800000,espera:70000};
const HER=['kael','sira','naia','doran','zafir','taina','agata','brann','lis','nyra','vorak','auren','menino'];
let vila=null,contaDe=async()=>null,teto=async()=>200;
const lim=(x,a,b)=>Math.min(b,Math.max(a,x)),int=(x,a,b)=>Number.isFinite(+x)?lim(Math.floor(+x),a,b):a;
const muito=(k,n,ms)=>{const t=Date.now();let v=freio.get(k);if(!v||v.ate<t)freio.set(k,v={n:0,ate:t+ms});return ++v.n>n};
const escreve=(p,d,id)=>{if(p.res)try{p.res.write('id: '+id+'\ndata: '+JSON.stringify(d)+'\n\n')}catch{}};
function manda(p,d){p.log.push(d);if(p.log.length>160){p.log.shift();p.base++}escreve(p,d,p.base+p.log.length)}
const todos=(R,d)=>{for(const p of R.p)manda(p,d)};
const ficha=p=>({n:p.nome,hr:p.hr,nv:p.nv,b:p.b,eq:p.eq});
const lista=R=>R.p.forEach((p,k)=>manda(p,{e:'sala',cod:R.cod,aberta:R.aberta,p:R.p.map(ficha),eu:k,dono:k===0}));
function acaba(R){SALAS.delete(R.cod);clearTimeout(R.rel);for(const p of R.p)P.delete(p.t)}
function sai(p){const R=p.R;if(!P.delete(p.t))return;if(p.res){try{p.res.end()}catch{}p.res=null}if(!R)return;p.R=null;const k=(R.luta||R.p).indexOf(p),i=R.p.indexOf(p);if(i<0)return;R.p.splice(i,1);
 if(i===0||!R.p.length){for(const o of R.p)manda(o,{e:'acabou'});return acaba(R)}
 if(R.luta){for(const o of R.p)manda(o,{e:'saiu',k,n:p.nome});prontos(R)}else lista(R)}
const limpaB=b=>{const r={};if(b&&typeof b==='object')for(const k of['dano','vida','naia','sira','en','chama','chefe','cr','prim','esp','cura','def','vel','tec','eco'])if(Number.isFinite(+b[k]))r[k]=lim(+b[k],0,k==='en'?3:k==='dano'?6:2);return r};
function muda(p,d){if(HER.includes(d.hr))p.hr=d.hr;if(d.nv!=null)p.nv=int(d.nv,1,400);if(d.b)p.b=limpaB(d.b)}
function prontos(R){if(!R.luta||R.foi)return;const v=R.p,n=v.filter(p=>p.ok).length;todos(R,{e:'prontos',sim:n,de:v.length});if(n>=v.length)vai(R)}
function vai(R){if(R.foi)return;R.foi=1;clearTimeout(R.rel);todos(R,{e:'vai'})}
setInterval(()=>{const t=Date.now();for(const p of[...P.values()]){if(p.res)try{p.res.write(': oi\n\n')}catch{}else if(t-p.caiu>T.queda)sai(p)}for(const R of[...SALAS.values()])if(t-R.vivo>T.parado){for(const o of R.p)manda(o,{e:'acabou'});acaba(R)}for(const[k,v]of freio)if(v.ate<t)freio.delete(k)},Math.min(5000,T.queda)).unref();
const corpo=(req,max)=>new Promise((ok,no)=>{let s='';req.on('data',d=>{s+=d;if(s.length>max){no(new Error('grande'));req.destroy()}});req.on('end',()=>{try{const o=JSON.parse(s||'{}');ok(o&&typeof o==='object'&&!Array.isArray(o)?o:{})}catch(e){no(e)}});req.on('error',no)});
function json(res,c,o){if(res.en&&o.erro)o={...o,erro:require('./i18n').t(o.erro)};res.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(o))}
async function handle(req,res,url){const path=url.pathname.slice('/api/grupo/'.length);try{
 if(path==='eventos'&&req.method==='GET'){const p=P.get(url.searchParams.get('t')||'');if(!p)return json(res,404,{erro:'Esse grupo já acabou.'});if(p.res){const v=p.res;p.res=null;try{v.end()}catch{}}
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no',Connection:'keep-alive'});res.write('retry: 1500\n\n');p.res=res;const ja=Math.max(0,(Number(req.headers['last-event-id'])||0)-p.base);p.log.slice(ja).forEach((d,k)=>escreve(p,d,p.base+ja+k+1));
  const cai=()=>{if(p.res===res){p.res=null;p.caiu=Date.now()}};req.on('close',cai);res.on('error',cai);return}
 if(path==='lista'&&req.method==='GET')return json(res,200,{l:[...SALAS.values()].filter(R=>R.aberta&&!R.luta&&R.p.length<4&&R.p[0].res).slice(0,12).map(R=>({cod:R.cod,n:R.p[0].nome,hr:R.p[0].hr,ep:R.n,q:R.p.length}))});
 if(req.method!=='POST')return json(res,405,{erro:'Método inválido.'});let h=null;try{h=new URL(req.headers.origin||'').host}catch{}if(h!==req.headers.host)return json(res,403,{erro:'Origem inválida.'});
 let d;try{d=await corpo(req,path==='manda'?48000:3000)}catch{return json(res,400,{erro:'Pedido inválido.'})}
 if(path==='entrar'){const ip=String(req.headers['cf-connecting-ip']||req.socket.remoteAddress);if(muito('en'+ip,60,600000))return json(res,429,{erro:'Muitos grupos seguidos. Espere alguns minutos.'});if(P.size>800)return json(res,503,{erro:'O online está cheio agora. Tente daqui a pouco.'});if(!['rapida','criar','sala'].includes(d.modo))return json(res,400,{erro:'Modo inválido.'});
  const u=await contaDe(req).catch(()=>null),f=u&&vila?await vila.ficha(u.id).catch(()=>null):null;let R=null;
  if(d.modo==='sala'){R=SALAS.get(String(d.codigo||'').toUpperCase().replace(/[^A-Z0-9]/g,''));if(!R)return json(res,404,{erro:'Não achei esse grupo. Confira o código com seu amigo.'});if(R.luta)return json(res,409,{erro:'Esse grupo está no meio de uma fase. Tente daqui a pouco.'});if(R.p.length>=4)return json(res,409,{erro:'Esse grupo já está cheio.'})}
  else if(d.modo==='rapida'){const ep=int(d.ep,0,200)+1;R=[...SALAS.values()].filter(r=>r.aberta&&!r.luta&&r.p.length<4&&r.p[0].res).sort((a,b)=>Math.abs(a.n-ep)-Math.abs(b.n-ep))[0]||null}
  const p={t:crypto.randomBytes(18).toString('base64url'),u:u?String(u.id):null,nome:f?f.n:'',eq:f?f.eq:[],hr:'kael',nv:1,b:{},log:[],base:0,res:null,caiu:Date.now(),ok:false};muda(p,d);
  if(p.u)for(const o of[...P.values()])if(o.u===p.u)sai(o);if(R&&!SALAS.has(R.cod))R=null;
  if(!R){const L='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let cod;do cod=Array.from({length:5},()=>L[crypto.randomInt(L.length)]).join('');while(SALAS.has(cod));R={cod,aberta:d.modo==='rapida',p:[],n:int(d.n,1,200),luta:null,vivo:Date.now()};SALAS.set(cod,R)}
  P.set(p.t,p);p.R=R;R.p.push(p);R.vivo=Date.now();lista(R);return json(res,200,{t:p.t})}
 const p=P.get(String(d.t||'')),R=p&&p.R;if(!R)return json(res,404,{erro:'Esse grupo já acabou.'});R.vivo=Date.now();const k=(R.luta||R.p).indexOf(p),dono=R.p[0]===p;
 if(path==='sair'){sai(p);return json(res,200,{})}
 if(path==='frase'){if(muito('fr'+p.t,6,10000))return json(res,429,{});todos(R,{e:'frase',k,f:int(d.f,0,20)});return json(res,200,{})}
 if(path==='muda'){if(muito('mu'+p.t,40,60000))return json(res,429,{erro:'Espere um pouco.'});if(p.u&&vila){const f=await vila.ficha(p.u).catch(()=>null);if(f){p.nome=f.n;p.eq=f.eq}}muda(p,d);if(dono&&d.aberta!=null)R.aberta=d.aberta===true;/* quem criou voltou da fase: a sala abre de novo */if(dono&&R.luta&&d.hr){R.luta=null;R.foi=0}if(!R.luta)lista(R);return json(res,200,{})}
 if(path==='comecar'){if(!dono)return json(res,409,{erro:'Quem criou o grupo começa a fase.'});if(R.luta)return json(res,409,{erro:'A fase já começou.'});const n=int(d.n,1,200);if(n>await teto())return json(res,403,{erro:'Este episódio ainda não foi liberado.'});R.n=n;R.luta=R.p.slice();R.foi=0;for(const o of R.p)o.ok=false;todos(R,{e:'comeca',n});clearTimeout(R.rel);R.rel=setTimeout(()=>vai(R),T.espera);return json(res,200,{})}
 if(path==='pronto'){p.ok=true;prontos(R);return json(res,200,{})}
 if(path==='ja'){if(dono&&R.luta)vai(R);return json(res,200,{})}
 if(path==='manda'){if(!R.luta||!d.d||typeof d.d!=='object')return json(res,409,{});if(muito('ma'+p.t,240,10000))return json(res,429,{});if(dono){for(const o of R.p)if(o!==p)manda(o,{e:'h',d:d.d})}else{const a={a:String(d.d.a||'').slice(0,10),al:int(d.d.al,-1,9)};manda(R.p[0],{e:'g',k,d:a})}return json(res,200,{})}
 return json(res,404,{erro:'Não encontrado'})}catch(e){console.error('Grupo:',e.code||e.message);if(!res.headersSent)json(res,500,{erro:'Não deu agora. Tente de novo.'});else res.end()}}
module.exports={paths:/^\/api\/grupo\//,handle,liga:(v,f,t)=>{vila=v;contaDe=f;teto=t},existe:c=>SALAS.has(c),online:()=>P.size};
