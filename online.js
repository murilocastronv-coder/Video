'use strict';
/* Duelo online: salas na memória do servidor, resultado calculado aqui, sem dados pessoais. */
const crypto=require('crypto');
// ataque, defesa, energia de cada carta, sem nível: online todo mundo luta com a força base
const C=[[8,5,4],[5,8,4],[4,5,8],[6,6,6],[7,4,6],[4,5,3],[5,3,4],[4,3,5],[4,7,7],[7,5,6]];
const CENAS=['arena','dia','noite','templo','fogo'];
const P=new Map(),SALAS=new Map(),freio=new Map();let fila=[];
const T=globalThis.SOL_TEMPOS||{rodada:22000,pronto:40000,queda:20000,espera:600000};
const rnd=n=>crypto.randomInt(n),vivo=p=>P.has(p.t);
function manda(p,d){p.log.push(d);if(p.log.length>200)p.log.shift(),p.base++;if(p.res)p.res.write('id: '+(p.base+p.log.length)+'\ndata: '+JSON.stringify(d)+'\n\n')}
function fora(p){P.delete(p.t);fila=fila.filter(q=>q!==p);if(p.cod&&SALAS.get(p.cod)===p)SALAS.delete(p.cod);if(p.res){try{p.res.end()}catch{}p.res=null}}
function fecha(D){clearTimeout(D.rel);D.fim=true;for(const p of D.p)setTimeout(()=>{if(p.duelo===D)fora(p)},60000).unref()}
function desiste(p,motivo){const D=p.duelo;if(!D){fora(p);return}if(!D.fim){const o=D.p[1-p.lado];manda(o,{e:'fim',win:1,motivo});manda(p,{e:'fim',win:-1,motivo});fecha(D)}if(motivo==='saiu')fora(p)}
function casa(a,b){fila=fila.filter(q=>q!==a&&q!==b);for(const p of[a,b])if(p.cod){SALAS.delete(p.cod);p.cod=null}
 const D={p:[a,b],hp:[100,100],r:0,m:[-1,-1],falta:[0,0],ok:[false,false],fim:false,rel:null};const cena=CENAS[rnd(CENAS.length)];
 [a,b].forEach((p,k)=>{p.duelo=D;p.lado=k;manda(p,{e:'inicio',eu:p.i,ele:[a,b][1-k].i,cena})});D.rel=setTimeout(()=>rodada(D),T.pronto)}
function rodada(D){if(D.fim)return;clearTimeout(D.rel);D.r++;D.m=[-1,-1];for(const p of D.p)manda(p,{e:'rodada',r:D.r,ms:T.rodada});D.rel=setTimeout(()=>resolve(D),T.rodada+1500)}
function resolve(D){if(D.fim)return;clearTimeout(D.rel);for(const k of[0,1]){if(D.m[k]<0){D.m[k]=rnd(3);if(++D.falta[k]>=2){desiste(D.p[k],'ausente');return}}else D.falta[k]=0}
 const[a,b]=D.m,pa=C[D.p[0].i][a],pb=C[D.p[1].i][b],res=a===b?Math.sign(pa-pb):(a+2)%3===b?1:-1,d=a===b?.55:1;let da=0,db=0;if(res>0)db=Math.round((14+pa*3)*d);else if(res<0)da=Math.round((14+pb*3)*d);else da=db=10;
 D.hp[0]=Math.max(0,D.hp[0]-da);D.hp[1]=Math.max(0,D.hp[1]-db);if(!D.hp[0]&&!D.hp[1])D.hp=[1,1];const win=!D.hp[1]?1:!D.hp[0]?-1:0;
 manda(D.p[0],{e:'res',r:D.r,m:a,n:b,res,win,la:D.hp[0],lb:D.hp[1],da,db});manda(D.p[1],{e:'res',r:D.r,m:b,n:a,res:-res||0,win:-win||0,la:D.hp[1],lb:D.hp[0],da:db,db:da});
 if(win)fecha(D);else{/* espera a animação do golpe antes de abrir a próxima rodada */D.rel=setTimeout(()=>rodada(D),Math.min(2500,T.rodada/4))}}
setInterval(()=>{const t=Date.now();for(const p of[...P.values()]){if(p.res)p.res.write(': oi\n\n');else if(t-p.caiu>T.queda)desiste(p,p.duelo?'caiu':'saiu');if(!p.duelo&&t-p.nasc>T.espera){manda(p,{e:'expirou'});fora(p)}}for(const[k,v]of freio)if(v.ate<t)freio.delete(k)},Math.min(5000,T.queda)).unref();
const corpo=req=>new Promise((ok,no)=>{let s='';req.on('data',d=>{s+=d;if(s.length>2000){no(new Error('grande'));req.destroy()}});req.on('end',()=>{try{ok(JSON.parse(s||'{}'))}catch(e){no(e)}});req.on('error',no)});
function json(res,c,o){if(res.en&&o.erro)o={...o,erro:require('./i18n').t(o.erro)};res.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(o))}
async function handle(req,res,url){const path=url.pathname.slice('/api/online/'.length);
 if(path==='eventos'&&req.method==='GET'){const p=P.get(url.searchParams.get('t')||'');if(!p)return json(res,404,{erro:'Sala encerrada.'});if(p.res){const v=p.res;p.res=null;try{v.end()}catch{}}
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no',Connection:'keep-alive'});res.write('retry: 1500\n\n');p.res=res;const ja=Math.max(0,(Number(req.headers['last-event-id'])||0)-p.base);p.log.slice(ja).forEach((d,k)=>res.write('id: '+(p.base+ja+k+1)+'\ndata: '+JSON.stringify(d)+'\n\n'));
  const cai=()=>{if(p.res===res){p.res=null;p.caiu=Date.now()}};req.on('close',cai);res.on('error',cai);return}
 if(path==='agora'&&req.method==='GET')return json(res,200,{jogando:[...P.values()].filter(p=>p.res).length,esperando:fila.filter(p=>p.res).length});
 if(req.method!=='POST')return json(res,405,{erro:'Método inválido.'});
 let o=null;try{o=new URL(req.headers.origin||'').host}catch{}if(o!==req.headers.host)return json(res,403,{erro:'Origem inválida.'});
 let d;try{d=await corpo(req)}catch{return json(res,400,{erro:'Pedido inválido.'})}
 if(path==='entrar'){const ip=String(req.headers['cf-connecting-ip']||req.socket.remoteAddress),t=Date.now(),f=freio.get(ip)||{n:0,ate:t+600000};if(f.ate<t){f.n=0;f.ate=t+600000}f.n++;freio.set(ip,f);if(f.n>60)return json(res,429,{erro:'Muitas partidas seguidas. Espere alguns minutos.'});if(P.size>1000)return json(res,503,{erro:'O online está cheio agora. Tente daqui a pouco.'});
  if(!Number.isInteger(d.i)||!C[d.i])return json(res,400,{erro:'Carta inválida.'});
  let alvo=null;if(d.modo==='sala'){const c=String(d.codigo||'').toUpperCase().replace(/[^A-Z0-9]/g,'');alvo=SALAS.get(c);if(!alvo||!vivo(alvo))return json(res,404,{erro:'Não achei essa sala. Confira o código com seu amigo.'})}else if(!['fila','criar'].includes(d.modo))return json(res,400,{erro:'Modo inválido.'});
  const p={t:crypto.randomBytes(18).toString('base64url'),i:d.i,log:[],base:0,res:null,caiu:t,nasc:t,duelo:null,cod:null};P.set(p.t,p);
  if(alvo)casa(alvo,p);else if(d.modo==='criar'){const L='ABCDEFGHJKMNPQRSTUVWXYZ23456789';do p.cod=Array.from({length:5},()=>L[rnd(L.length)]).join('');while(SALAS.has(p.cod));SALAS.set(p.cod,p);manda(p,{e:'sala',codigo:p.cod})}
  else{const q=fila.find(q=>q.res&&vivo(q));if(q)casa(q,p);else{fila.push(p);manda(p,{e:'fila'})}}
  return json(res,200,{t:p.t})}
 const p=P.get(String(d.t||''));if(!p)return json(res,404,{erro:'Sala encerrada.'});
 if(path==='sair'){desiste(p,'saiu');return json(res,200,{ok:true})}
 const D=p.duelo;if(!D||D.fim)return json(res,409,{erro:'A luta já terminou.'});
 if(path==='pronto'){D.ok[p.lado]=true;if(!D.r&&D.ok[0]&&D.ok[1])rodada(D);return json(res,200,{ok:true})}
 if(path==='jogada'){if(d.r!==D.r||D.m[p.lado]>=0||![0,1,2].includes(d.m))return json(res,409,{erro:'Jogada fora da hora.'});D.m[p.lado]=d.m;if(D.m[1-p.lado]>=0)resolve(D);else manda(D.p[1-p.lado],{e:'escolheu',r:D.r});return json(res,200,{ok:true})}
 json(res,404,{erro:'Não encontrado'})}
module.exports={paths:/^\/api\/online\//,handle};
