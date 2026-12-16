/* A Chama Desperta: RPG idle que segue, cena por cena, o episódio 1 de Crônicas do Sol Partido. */
const MODELO=(()=>{
 const UP={soco:[10,1.13],vida:[12,1.13],ritmo:[60,1.34,25],doran:[90,1.17],naia:[110,1.18],cent:[9000,1.19]};
 const custo=(k,l)=>Math.ceil(UP[k][0]*Math.pow(UP[k][1],l)),max=k=>UP[k][2]||Infinity;
 const dobra=l=>Math.pow(2,Math.floor(l/25));
 const dano=s=>(2+2*s.up.soco)*dobra(s.up.soco)*(1+.12*s.up.doran)*(1+.2*s.up.cent)*(1+.5*s.pr.m);
 const vida=s=>(60+15*s.up.vida)*dobra(s.up.vida)*(1+.5*s.pr.t);
 const ritmo=s=>1.1*(1+.06*s.up.ritmo);
 const ganho=s=>(1+.12*s.up.naia)*(1+.5*s.pr.n);
 /* w: onda contada do começo do ataque (1 a 20 robôs, 21 a 50 a grande luta) */
 const chefe=w=>w<=20?w%10===0:(w-20)%10===0;
 const hp=(w,v)=>(chefe(w)?2:1)*30*Math.pow(1.215,w)*Math.pow(5,v-1);
 const ouro=(w,v)=>(chefe(w)?3:1)*7*Math.pow(1.185,w)*Math.pow(2.4,v-1);
 const atk=(w,v)=>(chefe(w)?1.2:1)*3.6*Math.pow(1.142,w)*Math.pow(2.5,v-1);
 const porOnda=w=>chefe(w)?1:6;
 const taxa=(s,w)=>{const d=dano(s)*ritmo(s);return ouro(w,s.volta)*ganho(s)/(hp(w,s.volta)/d+1.1)/(chefe(w)?2:1)};
 return{UP,custo,max,dano,vida,ritmo,ganho,chefe,hp,ouro,atk,porOnda,taxa,promessas:v=>3+v};
})();
if(typeof module!=='undefined')module.exports=MODELO;else(()=>{'use strict';
const $=i=>document.getElementById(i),S3=window.Sol3D,M=MODELO,U=S3?S3.U:null;
const K=0,V=1,CE=3,RO=5,DO=8,NA=10,NAR=-1;
const NOME={[K]:'Kael',[V]:'Vorak',[CE]:'Centelha',[RO]:'Robô Sentinela',[DO]:'Doran',[NA]:'Naia',[NAR]:'Narrador'};
const COR={[K]:'#62d8ff',[V]:'#ff3355',[CE]:'#9ff2ff',[RO]:'#ff6b4a',[DO]:'#ffe27a',[NA]:'#ff9ad0',[NAR]:'#e9bc65'};
const IMG={[K]:'kael',[V]:'vorak',[CE]:'centelha',[RO]:'robo',[DO]:'doran',[NA]:'naia'};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),C3=Object.fromEntries(Object.entries(COR).map(([k,v])=>[k,rgb(v)]));
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),eo=x=>1-(1-cl(x))**3,rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- história: falas do roteiro do episódio ---------- */
/* trecho: cena, quem aparece, falas [quem, texto, olhar, pose] */
const H={
 prologo:{th:'vazio',el:[CE],f:[[NAR,'Há mil anos, o Sol de Zenth se partiu em dois.'],[NAR,'Dele caíram as Centelhas: fragmentos de energia pura, mais antigos que as estrelas.'],[NAR,'Quem despertava uma Centelha podia proteger um mundo inteiro… ou destruí-lo.'],[NAR,'Uma a uma, todas se apagaram.'],[NAR,'Todas… menos uma.']]},
 pedra:{th:'dia',el:[K,NA],f:[[K,'Nada. De novo, nada.',0,'scratch'],[NA,'Parabéns, Kael! Você assustou uma pedra.',3,'hips'],[K,'Muito engraçado, Naia. Um dia eu acendo a minha chama. Você vai ver.',0,'fistup'],[NA,'Você diz isso há três anos. Vem, o mestre Doran está chamando.',3,'open'],[K,'O mestre? O que foi que eu fiz agora?',0,'scratch'],[NA,'Dessa vez? Por incrível que pareça, nada.',3,'shrug']]},
 aviso:{th:'tempestade',el:[K,DO],f:[[DO,'Está sentindo o vento, Kael? Ele mudou de direção.'],[K,'É só uma tempestade de areia, mestre.',0,'shrug'],[DO,'Não. É ele. Vorak encontrou a gente.',1],[K,'Aqui? Na aldeia? Onde?',0,'open'],[DO,'Eu também queria que fosse. Ele caça a última Centelha. E ela está aqui.'],[DO,'Ela caiu do céu na noite em que eu te encontrei, garoto. Ela está dentro de você.'],[K,'Dentro… de mim?',0,'open']]},
 lenda:{th:'tempestade',el:[NA,DO],f:[[NA,'Vorak? O Devorador de Mundos? Isso é só uma lenda!',0,'open'],[DO,'Eu também queria que fosse. Ele caça a última Centelha. E ela está aqui.',1]]},
 aviso2:{th:'tempestade',el:[K,DO],f:[[K,'Aqui? Na aldeia? Onde?',0,'open'],[DO,'Ela caiu do céu na noite em que eu te encontrei, garoto. Ela está dentro de você.'],[K,'Dentro… de mim?',0,'open']]},
 ataque:{th:'fogo',el:[NA,DO],f:[[NA,'O que é aquilo?!',0,'point'],[DO,'Naia, leve todo mundo para o cânion! Agora!',1],[NA,'E vocês dois?',0,'open']]},
 ataque2:{th:'fogo',el:[K,RO],f:[[K,'A gente segura eles! Corre!',1,'point']]},
 chega:{th:'fogo',el:[V,DO],f:[[V,'Tanta fumaça… por uma faísca tão pequena.'],[DO,'Vorak. Você não vai tocar nele.',1],[V,'Doran. Você envelheceu. Eu, não.',1]]},
 licao:{th:'fogo',el:[K,DO],caido:DO,f:[[K,'Mestre!',2,'open'],[DO,'Kael… a chama não nasce da raiva. Ela nasce… do que você quer proteger.',2],[K,'Mestre… aguenta firme.',2,'open'],[K,'Vorak!',1,'fistup']]},
 naia:{th:'fogo',el:[NA,V],f:[[V,'Entregue a Centelha, garoto. E eu prometo que vai ser rápido.',1],[NA,'Deixa ele em paz!',1,'protect'],[V,'Que corajosa. Que inútil.',1]]},
 desmaio:{th:'fogo',el:[K],caido:K,f:[[K,'Naia… não…',2]]},
 dentro:{th:'vazio',el:[K,CE],f:[[K,'Onde eu estou?',0,'open'],[CE,'Onde você sempre esteve. Comigo.'],[K,'Você é a Centelha…',0,'open']]},
 resposta:{th:'vazio',el:[K,CE],f:[[K,'Pela Naia. Pelo mestre. Por todos eles!',1,'fistup'],[CE,'Então… acenda.']]},
 desperta:{th:'fogo',el:[K,V],chama:1,f:[[V,'Impossível…',0],[K,'Acabou, Vorak! Você não passa daqui!',1,'point'],[K,'Aaaaaah!',1,'power'],[V,'Enfim! Mostre o seu poder, garoto!',3,'vcharge']]},
 partida:{th:'noite',el:[K,V],f:[[V,'Nada mal… garoto.',0],[V,'Fique forte, Kael. Quando a sua chama crescer… eu volto para devorá-la.',1]]},
 fim:{th:'noite',el:[K,NA],f:[[NA,'Kael! Você conseguiu!',3,'open']]},
 fim2:{th:'noite',el:[K,DO],f:[[DO,'Não. Ele só começou.',0],[K,'Eu vou ficar mais forte. Eu prometo.',1,'fistup']]},
 fim3:{th:'vazio',el:[CE],f:[[NAR,'Naquela noite, a última Centelha acordou. E, em algum lugar do universo… outras também.']]}};
H.aviso.f=H.aviso.f.slice(0,3);
const CENAS=[
 {n:'O treino na aldeia',d:'Kael dá cem socos por dia para acender a chama.',tipo:'pedra',th:'dia',ini:['prologo'],fim:['pedra','aviso','lenda','aviso2']},
 {n:'O ataque',d:'Os robôs de Vorak incendeiam a aldeia. Kael e Doran seguram.',tipo:'ondas',th:'fogo',de:1,ate:20,ini:['ataque','ataque2'],fim:[]},
 {n:'O Devorador de Mundos',d:'Doran enfrenta Vorak com tudo o que tem.',tipo:'doran',th:'fogo',ini:['chega'],fim:['licao']},
 {n:'A derrota',d:'Kael ataca com raiva. Não é o bastante.',tipo:'derrota',th:'fogo',ini:[],fim:['naia','desmaio']},
 {n:'Dentro da Centelha',d:'Uma chama azul faz a pergunta mais importante.',tipo:'chama',th:'vazio',ini:['dentro'],fim:['resposta','desperta']},
 {n:'A grande luta',d:'Chama Celeste contra Ruína Carmesim.',tipo:'ondas',th:'arena',de:21,ate:50,ini:[],fim:['partida','fim','fim2','fim3']},
 {n:'A promessa',d:'Vorak vai voltar. Kael promete ficar mais forte.',tipo:'promessa',th:'noite',ini:[],fim:[]}];
const UPS=[
 ['soco','Cem socos','Dano de cada golpe de Kael',0],['vida','Fôlego','Quanto Kael aguenta',1],['ritmo','Ritmo do treino','Golpes mais rápidos',1],
 ['doran','Lição de Doran','+12% de dano por nível',1],['naia','Coragem da Naia','+12% de chama ganha por nível',1],['cent','Poder da Centelha','+20% de dano por nível',5]];
const GOLPES=[
 {k:'cem',n:'Cem Socos',i:K,cd:18,de:0},{k:'luz',n:'Luz do Sol Nascente',i:DO,cd:30,de:1,so:[1]},
 {k:'vai',n:'Vai, Kael!',i:NA,cd:45,de:5,so:[5]},{k:'celeste',n:'Chama Celeste',i:K,cd:26,de:5,so:[5]}];

/* ---------- progresso salvo ---------- */
const novo=()=>({v:1,ch:0,up:{soco:0,vida:0,ritmo:0,doran:0,naia:0,cent:0},pr:{n:0,m:0,t:0},pts:0,volta:1,cena:0,onda:0,ini:0,tot:0,auto:1,mus:1,som:1,last:Date.now(),max:0,fala:''});
const limpa=o=>{const b=novo();if(!o||typeof o!=='object'||o.v!==1)return null;const n=(x,a,z)=>Number.isFinite(+x)?cl(+x,a,z):a;
 for(const k in b.up)b.up[k]=Math.floor(n(o.up&&o.up[k],0,M.max(k)===Infinity?5000:M.max(k)));for(const k in b.pr)b.pr[k]=Math.floor(n(o.pr&&o.pr[k],0,9999));
 b.ch=n(o.ch,0,1e300);b.pts=Math.floor(n(o.pts,0,9999));b.volta=Math.floor(n(o.volta,1,99));b.cena=Math.floor(n(o.cena,0,6));b.onda=Math.floor(n(o.onda,0,50));b.ini=o.ini?1:0;b.tot=n(o.tot,0,1e12);b.max=Math.floor(n(o.max,0,6));b.last=n(o.last,0,Date.now());for(const k of['auto','mus','som'])b[k]=o[k]===0?0:1;
 const c=CENAS[b.cena];if(c.tipo==='ondas')b.onda=cl(b.onda,c.de,c.ate);else b.onda=0;return b};
let s=null;try{s=limpa(JSON.parse(localStorage.getItem('sol-idle')||'null'))}catch{}
const temSave=!!s&&s.tot>5;s=s||novo();
let logado=false,nuvemT=0;
function salvar(nuvem){s.last=Date.now();try{localStorage.setItem('sol-idle',JSON.stringify(s))}catch{}if(nuvem&&logado){nuvemT=0;fetch('/api/idle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(s),keepalive:true}).catch(()=>{})}}
const nuvem=fetch('/api/idle').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;logado=!!d.conta;const r=limpa(d.save);if(r&&!ligado&&r.tot>s.tot){s=r;abertura()}}).catch(()=>{});

/* ---------- números e textos ---------- */
const SUF=['','K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc'];
const num=x=>{if(x<1000)return String(Math.floor(x));let i=Math.min(SUF.length-1,Math.floor(Math.log10(x)/3)),y=x/10**(i*3);if(y>=1000)return x.toExponential(1).replace('+','');return (Math.floor(y*(y<100?10:1))/(y<100?10:1)).toLocaleString('pt-BR')+SUF[i]};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tempo=t=>{const h=Math.floor(t/3600),m=Math.floor(t%3600/60);return h?h+' h '+m+' min':Math.max(1,m)+' min'};

/* ---------- som ---------- */
let ac=null,ruido=null,ultimo={};const mus=new Audio;mus.loop=true;mus.volume=.28;let musN='';
function audio(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext);ruido=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{}}
function musica(n){musN=n;if(!s.mus||!ligado||document.hidden){mus.pause();return}const u='/cartas/musica-'+n+'.mp3?v=1';if(!mus.src.endsWith(u))mus.src=u;mus.play().catch(()=>{})}
function toca(n){if(!s.som||!ac||document.hidden)return;const t=ac.currentTime;if(t-(ultimo[n]||0)<.06)return;ultimo[n]=t;if(ac.state==='suspended')ac.resume();
 const osc=(f,g,d,v,ty='sine')=>{const o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,g),t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)};
 const nz=(f,d,v,q=.8)=>{const b=ac.createBufferSource(),l=ac.createBiquadFilter(),a=ac.createGain();b.buffer=ruido;b.playbackRate.value=rnd(.8,1.2);l.type='bandpass';l.frequency.value=f;l.Q.value=q;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);b.connect(l).connect(a).connect(ac.destination);b.start(t,Math.random()*.5,d)};
 if(n==='soco'){osc(170,55,.11,.16);nz(1100,.07,.12)}else if(n==='dor'){osc(120,45,.16,.14);nz(500,.1,.1)}else if(n==='boom'){osc(110,28,.5,.28);nz(320,.5,.26,.5)}else if(n==='compra'){osc(520,880,.09,.07,'triangle')}else if(n==='carga'){osc(120,900,.7,.06,'sawtooth')}else if(n==='raio'){osc(300,90,.9,.1,'sawtooth');nz(1500,.9,.16,.4)}else if(n==='sobe'){osc(440,880,.3,.09,'triangle')}}

/* ---------- cena 3D ---------- */
const cv=$('rCv');let tem3=false,q=1.6,lento=0,tema='dia',atores=[],fala=null,luta=null,ligado=false,pedra=null,camK=null,relogio=0,foco=0,tremor=0;
if(S3)try{tem3=S3.init(cv)}catch{tem3=false}
if(!tem3){cv.hidden=true;$('rChapa').hidden=false}
const ator=(i,x,yaw)=>{if(tem3){const a=S3.actor(i,x,yaw);a.c=C3[i];return a}return{i,pos:[x,0,0],yaw,h:{},J:[],sc:1,on:true}};
const arma=(ids,th)=>tem3&&S3.ok?Promise.race([S3.need(ids,th).catch(()=>{}),new Promise(r=>setTimeout(r,25000))]):Promise.resolve();
const asp=()=>Math.max(.4,cv.clientWidth/Math.max(1,cv.clientHeight));
function camera(id,eye,at,fov,dt,k=4){const c=S3.cam;if(camK!==id){camK=id;c.eye=eye;c.at=at;c.fov=fov;c.roll=0;return}const u=1-Math.exp(-dt*k);c.eye=U.mixv(c.eye,eye,u);c.at=U.mixv(c.at,at,u);c.fov+=(fov-c.fov)*u}
const humano=a=>a.h.r,vivo=a=>tem3&&a&&a.J.length;
const gesto=(a,n,r=14)=>{if(tem3)S3.setAct(a,n,r)};
const meio=a=>vivo(a)?S3.mid(a):[a.pos[0],1.2,0];
const perto=p=>{if(!tem3||!S3.cam.F)return[p[0]>0?.7:.3,.45];const r=S3.proj(p);return[cl(r.x,.08,.92),cl(r.y,.14,.86)]};

/* números que sobem */
const soltos=$('rNum');let nSolto=0;
function solta(txt,p,cor,g){if(nSolto>14&&!g)return;const[x,y]=perto(p),e=document.createElement('b');e.textContent=txt;e.style.cssText='left:'+(x*100+rnd(-4,4))+'%;top:'+(y*100+rnd(-3,3))+'%;color:'+cor;if(g)e.className='g';nSolto++;e.addEventListener('animationend',()=>{e.remove();nSolto--});soltos.append(e)}
let baT=0;function grito(q,t){$('rBa').innerHTML='<b style="color:'+COR[q]+'">'+esc(NOME[q])+'</b> '+esc(t);$('rBa').hidden=false;baT=3.2}

/* ---------- falas ---------- */
async function contar(nomes){for(const n of nomes){if(fala&&fala.pula)break;await trecho(H[n]);}$('rFala').hidden=true;$('rApp').classList.remove('cena');if(fala){fala=null}}
function trecho(h){return new Promise(async ok=>{const el=h.el;$('rVeu').hidden=false;await arma(el,h.th);$('rVeu').hidden=true;if(tem3)S3.clear();tema=h.th;pedra=null;camK=null;$('rBa').hidden=true;$('rDica').hidden=true;
  atores=el.map((i,k)=>{const d=k===0?-1:1,solo=el.length===1,a=ator(i,solo?0:d*(i===CE||i===RO?1.25:.95),solo?10:d*-52);if(h.caido===i)a.caido=1;if(h.chama&&i===K)a.aura=.9;if(i===CE)a.aura=.5;return a});
  fala={h,n:0,t:0,pula:fala&&fala.pula,ok:()=>{ok()}};$('rApp').classList.add('cena');$('rFala').hidden=false;mostra()})}
function mostra(){const[q2,t]=fala.h.f[fala.n];fala.t=0;fala.dur=1.5+t.length*.062;$('rQuem').textContent=NOME[q2];$('rQuem').style.color=COR[q2];$('rTxt').textContent=t;if(t==='Aaaaaah!')toca('carga')}
function segue(){if(!fala)return;fala.n++;if(fala.n>=fala.h.f.length){const f=fala;f.ok();return}mostra()}
$('rFala').addEventListener('click',e=>{if(e.target.id==='rPula'){if(fala)fala.pula=true,fala.ok();return}if(fala&&fala.t>.25)segue()});
function desenhaFala(dt){const f=fala,l=f.h.f[f.n],quem=l[0];f.t+=dt;if(f.t>f.dur)segue();if(!tem3)return;
 for(const a of atores){const sp=a.i===quem;a.talk=sp&&f.t<f.dur-.9;a.eye=sp?(l[2]||0):a.i===V?1:a.caido?2:0;a.mth=sp&&l[2]===3?7:0;if(a.caido){gesto(a,'lie',12);a.tilt=-86;a.pos[1]=-.8*a.h.S;a.eye=a.talk?2:4}else if(humano(a)){const p=sp&&l[3];if(p==='power'||p==='vcharge'){gesto(a,p,9);a.aura=1.3;if(Math.random()<.4)S3.quake(calm?0:.03)}else{a.ta=p||null;gesto(a,'talk',7)}}else gesto(a,'talk',7)}
 const a=atores.find(x=>x.i===quem)||atores[0];if(!a.J.length){camera('w',[0,1.3,6],[0,1.1,0],36,dt);return}
 const hd=S3.head(a),r=humano(a)?1:1.9;if(quem===NAR){const u=f.t*.05;camera('n'+f.n,[Math.sin(u+f.n)*4.6,1.5,Math.cos(u+f.n)*4.6],[0,1.25,0],36,dt,0);return}
 if(a.caido){camera('c'+f.n,[a.pos[0]+.2,1.7,3.0],[a.pos[0],.35,-.5],40,dt);return}
 const lado=a.pos[0]<0?1:-1,an=(a.yaw-lado*20)*Math.PI/180,d=(f.n%3===2?2.7:2.0)*r*(asp()<.9?1.2:1);
 camera('f'+f.n,[hd[0]+Math.sin(an)*d,hd[1]-.02,hd[2]+Math.cos(an)*d],[hd[0]+lado*.06,hd[1]-.26*r,hd[2]],36,dt,0)}

/* ---------- fluxo das cenas ---------- */
let ocupado=false,nomeCena=-1;
async function entra(){if(ocupado)return;ocupado=true;const c=CENAS[s.cena];luta=null;barras();if(!s.ini){s.ini=1;await contar(c.ini);if(c.tipo==='ondas')s.onda=c.de}s.max=Math.max(s.max,s.cena);await monta();ocupado=false;painel();salvar(true)}
async function sai(){if(ocupado)return;ocupado=true;const c=CENAS[s.cena],fim=c.fim;luta=null;barras();s.cena++;s.ini=0;s.onda=0;salvar();nomeCena=s.cena-1;await contar(fim);nomeCena=-1;if(CENAS[s.cena].tipo==='promessa'){s.ini=1;s.pts+=M.promessas(s.volta)}ocupado=false;await entra()}
async function monta(){const c=CENAS[s.cena];$('rVeu').hidden=false;const ids={pedra:[K],ondas:s.cena===1?[K,RO,DO]:[K,V,RO,NA],doran:[DO,V],derrota:[K,V],chama:[K,CE],promessa:[K]}[c.tipo];await arma(ids,c.th);$('rVeu').hidden=true;if(tem3)S3.clear();tema=c.th;camK=null;pedra=null;$('rBa').hidden=true;
 const L=luta={tipo:c.tipo,t:0,g:{},ev:[],buff:0};
 if(c.tipo==='pedra'){L.a=ator(K,-.72,90);L.n=0;pedra={x:.72,k:0};atores=[L.a]}
 else if(c.tipo==='ondas'){L.a=ator(K,-.95,90);L.a.aura=s.cena===5?.75:0;L.ap=s.cena===1?ator(DO,-1.95,70):ator(NA,-1.95,62);L.ap.pos[2]=-.9;atores=[L.a,L.ap];L.hp=L.mx=M.vida(s);L.caido=0;onda()}
 else if(c.tipo==='doran'){L.a=ator(DO,-.95,90);L.b=ator(V,1.0,-90);L.b.aura=.5;atores=[L.a,L.b];L.hp=L.mx=100;L.vh=100;L.luz=0}
 else if(c.tipo==='derrota'){L.a=ator(K,-.95,90);L.b=ator(V,1.0,-90);L.b.aura=.7;atores=[L.a,L.b];L.hp=L.mx=100}
 else if(c.tipo==='chama'){L.a=ator(K,-1.15,60);L.b=ator(CE,.85,-35);L.b.aura=.3;atores=[L.a,L.b];L.f=0;L.perg=0}
 else{L.a=ator(K,0,14);L.a.aura=.5;atores=[L.a];aba('promessa')}
 musica(c.tipo==='ondas'?(s.cena===5?'chefe':'duelo'):c.tipo==='doran'||c.tipo==='derrota'?'chefe':'historia');barras();golpes()}
const raid=()=>s.onda<=20||!(s.onda>20&&(s.onda-20)%5===0);
function onda(){const L=luta,w=s.onda;L.resta=M.porOnda(w);inimigo()}
function inimigo(){const L=luta,w=s.onda,ch=M.chefe(w),vk=s.cena===5&&(ch||(w-20)%5===0);const b=ator(vk?V:RO,1.0,-90);b.vk=vk;b.ch=ch;b.sc=ch&&!vk?1.18:1;b.cai=1;b.aura=vk?.75:0;L.b=b;atores=[L.a,L.ap,b].filter(Boolean);L.vh=L.vm=M.hp(w,s.volta)/(M.porOnda(w));L.bt=1.6;L.morre=0;L.ruina=0;L.rc=7;if(vk&&L.t>1)grito(V,['Nada mal… garoto.','Isso foi um soco? Eu chamo de carinho.','Enfim! Mostre o seu poder, garoto!'][Math.floor(w/5)%3]);barras()}

/* golpes */
function bate(mult,tipo){const L=luta;if(!L||!L.b&&L.tipo!=='pedra')return;const p=L.b?meio(L.b):[.72,1.0,.2];
 if(L.tipo==='pedra'){L.n++;s.ch+=1*M.ganho(s);pedra.k=1;solta(String(L.n),[.72,1.35,0],'#ffe9c0');toca('soco');if(tem3){S3.dust([.5,.7,.2],3,[.8,.66,.5],1.2,.14)}
  if(L.n===97)grito(K,'Noventa e sete! Noventa e oito! Noventa e nove!');if(L.n===100){grito(K,'Cem! Vai… agora!');L.fim=1.8}return}
 if(L.tipo==='derrota'){solta('0',p,'#b9b9c4');toca('soco');if(tem3)S3.shield(L.b,C3[V],.8,relogio);return}
 if(L.tipo==='doran'){L.vh=Math.max(86,L.vh-.6);solta(num(M.dano(s)*3),p,COR[DO]);toca('soco');fx(p,C3[DO]);L.b.hit=.5;barras();return}
 if(L.tipo!=='ondas'||L.morre||L.b.cai>0||L.choque)return;
 const cr=Math.random()<.12,d=M.dano(s)*mult*(cr?2:1)*(L.buff>0?2:1)*rnd(.92,1.08);L.vh-=d;L.b.hit=tipo?.9:.6;L.b.emp=tipo?.4:.16;solta(num(d),p,tipo?'#fff3b0':cr?'#ffd04d':'#fff',!!tipo||cr);toca('soco');fx(p,s.cena===5?C3[K]:[1,.85,.5],tipo);
 if(L.vh<=0){if(L.b.vk&&s.onda===50&&!L.venceu){L.vh=1;choque();return}morre()}}
function fx(p,c,g){if(!tem3)return;S3.burst(p,c,g?34:12,g?6:4,g?.045:.03);S3.ring(p,g?1.6:.6,c,g?.5:.25);S3.flashL(p,c,g?2.2:1.2,g?1.9:1.2,.25);S3.quake(calm?0:g?.12:.03)}
function morre(){const L=luta,b=L.b,w=s.onda;L.morre=b.vk?1.1:.7;const g=M.ouro(w,s.volta)*M.ganho(s)/(M.chefe(w)?1:M.porOnda(w))*(M.chefe(w)?1:1.0);s.ch+=g;solta('+'+num(g),[b.pos[0],1.8,0],'#ffcf5e',1);toca('boom');if(tem3){const p=meio(b);S3.burst(p,C3[b.i],50,6,.05);S3.ring(p,2,C3[b.i],.6);S3.dust([b.pos[0],.1,0],6,[.4,.3,.35],2,.22);S3.flashL(p,[1,.6,.3],1.8,1.7,.4)}L.hp=Math.min(L.mx,L.hp+L.mx*.12)}
function depois(){const L=luta;L.resta--;if(L.resta>0){inimigo();return}const w=s.onda,c=CENAS[s.cena];if(w>=c.ate){sai();return}s.onda++;L.hp=Math.min(L.mx,L.hp+L.mx*.4);
 if(s.cena===1&&w===7)grito(DO,'Para trás!');if(s.cena===1&&w===10)grito(K,'O senhor ainda luta assim?');if(s.cena===1&&w===11)grito(DO,'Eu era muito pior quando jovem.');if(s.cena===5&&w===24)grito(NA,'Vai, Kael!');
 onda();salvar();painel()}
function apanha(m){const L=luta;if(L.caido||L.choque)return;const d=M.atk(s.onda,s.volta)*m*rnd(.9,1.1);L.hp-=d;L.a.hit=.5;L.a.dor=.25;solta('-'+num(d),meio(L.a),'#ff8a8a');toca('dor');if(tem3){S3.burst(meio(L.a),C3[L.b.i],10,3.5);S3.quake(calm?0:.04)}
 if(L.hp<=0){L.hp=0;L.caido=3.2;grito(K,s.cena===5?'Eu não vou perder!':'Nada. De novo, nada.')}barras()}
function levanta(){const L=luta,c=CENAS[s.cena];L.caido=0;L.hp=L.mx=M.vida(s);s.onda=Math.max(c.de,s.onda-(M.chefe(s.onda)?1:0));L.recuo=1;onda();avisa('Kael recuou uma onda para respirar. Treine Fôlego e Cem socos.')}
/* golpes especiais */
function usa(k,mao){const L=luta;if(!L||fala||ocupado||L.caido||L.choque)return false;const g=GOLPES.find(x=>x.k===k);if((s.cd&&0)||(L.cd&&L.cd[k]>0)||!pode(g))return false;if(L.esp)return false;
 if(L.tipo==='ondas'&&(L.morre||L.b.cai>0))return false;cds[k]=g.cd;
 if(k==='cem')L.esp={k,t:0,n:0,d:1.5};else if(k==='luz'){L.esp={k,t:0,d:1.7};grito(DO,'Luz do Sol Nascente!');toca('carga')}else if(k==='vai'){L.buff=12;grito(NA,'Vai, Kael!');toca('sobe');if(tem3)S3.ring(meio(L.a),2,C3[NA],.7)}else{L.esp={k,t:0,d:2.0,cho:L.ruina>0};grito(K,'Chama… Celeste!');toca('carga')}
 golpes();return true}
const cds={cem:0,luz:0,vai:0,celeste:0};
const pode=g=>luta&&(luta.tipo==='ondas'||luta.tipo==='pedra'&&g.k==='cem')&&Math.max(s.max,s.cena)>=g.de&&(!g.so||g.so.includes(s.cena))&&!(cds[g.k]>0);
function choque(){const L=luta;L.choque={t:0,f:.35};L.esp=null;L.ruina=0;grito(V,'Ruína… Carmesim!');toca('raio')}

/* toque na arena: golpe extra */
let toques=[];
function toque(){if(fala||ocupado||!luta||$('rModal').open)return;const t=performance.now();toques=toques.filter(x=>t-x<1000);if(toques.length>=8)return;toques.push(t);const L=luta;
 if(L.tipo==='pedra'&&!L.fim){soca();bate(1)}else if(L.tipo==='ondas'){if(L.choque)L.choque.f+=.022;else if(!L.caido){soca();bate(.5)}}else if(L.tipo==='doran')L.luz+=3;else if(L.tipo==='derrota'){soca();bate(1)}else if(L.tipo==='chama'){if(L.perg!==1){L.f+=1.6;toca('compra');if(tem3)S3.burst(meio(L.b),C3[CE],8,3)}}}
$('rArena').addEventListener('pointerdown',e=>{if(e.target.closest('button,a,.r-fala'))return;toque()});
addEventListener('keydown',e=>{if(e.code!=='Space'&&e.code!=='Enter')return;if(fala&&!e.repeat){if(e.target.closest&&e.target.closest('button'))return;e.preventDefault();segue();return}if(ligado&&!e.repeat&&!(e.target.closest&&e.target.closest('button,a,dialog'))){e.preventDefault();toque()}});

const GO=['jabR','jabL','kick','punch'],GD=['staffdn','staffup','staffdn','palm'];let gi=0;
function soca(){const L=luta;if(!L||!L.a)return;gi++;L.a.atk={t:0,n:L.a.i===DO?GD[gi%4]:GO[gi%4]}}

/* ---------- passo do jogo ---------- */
function passo(dt){const L=luta;if(baT>0&&(baT-=dt)<=0)$('rBa').hidden=true;s.tot+=dt;for(const k in cds)if(cds[k]>0&&!fala)cds[k]-=dt;if(!L||ocupado)return;L.t+=dt;if(L.buff>0)L.buff-=dt;
 if(L.tipo==='pedra'){if(L.fim){L.fim-=dt;if(L.fim<=0){L.fim=0;L.tipo='-';sai()}return}L.ev.a=(L.ev.a||0)+dt;if(L.ev.a>.42){L.ev.a=0;soca();L.ev.h=.09}if(L.ev.h>0&&(L.ev.h-=dt)<=0)bate(1);especial(dt);barras();return}
 if(L.tipo==='chama'){if(L.perg!==1){L.f+=dt*3.4}L.b.aura=.3+L.f*.012;if(L.f>=50&&!L.perg){L.perg=1;L.f=50;pergunta()}if(L.f>=100&&L.perg===2){L.tipo='-';toca('boom');if(tem3)S3.flashL([0,1.4,0],[.6,.95,1],9,9,1);sai()}barras();return}
 if(L.tipo==='doran'){L.luz+=dt*6.5;L.ev.a=(L.ev.a||0)+dt;if(!L.sol){if(L.ev.a>.8){L.ev.a=0;soca();L.ev.h=.1}if(L.ev.h>0&&(L.ev.h-=dt)<=0)bate(1);if(L.luz>=100){L.sol=.01;grito(DO,'Luz do Sol Nascente!');toca('carga')}}
  else{L.sol+=dt;if(L.sol>.8&&!L.r1){L.r1=1;toca('raio')}if(L.sol>2.2&&!L.r2){L.r2=1;grito(V,'Era só isso?')}if(L.sol>4&&!L.r3){L.r3=1;L.hp=0;L.a.hit=1;toca('boom');fx(meio(L.a),C3[V],1)}if(L.sol>5.6){L.tipo='-';sai()}}barras();return}
 if(L.tipo==='derrota'){L.ev.a=(L.ev.a||0)+dt;L.ev.b=(L.ev.b||0)+dt;if(L.hp>0){if(L.ev.a>.55){L.ev.a=0;soca();L.ev.h=.09}if(L.ev.h>0&&(L.ev.h-=dt)<=0)bate(1);if(L.ev.b>1.5&&L.t>3){L.ev.b=0;L.b.atk={t:0,n:'punch'};L.hp-=17;L.a.hit=.8;L.a.dor=.35;solta('-17',meio(L.a),'#ff8a8a',1);toca('dor');fx(meio(L.a),C3[V])}if(L.t>2&&!L.r1){L.r1=1;grito(V,'Isso foi um soco? Eu chamo de carinho.')}if(L.hp<=0){L.hp=0;L.fim=1.8;toca('boom')}}else if((L.fim-=dt)<=0){L.tipo='-';sai()}barras();return}
 if(L.tipo!=='ondas')return;
 const nv=M.vida(s);if(nv!==L.mx){L.hp*=nv/L.mx;L.mx=nv}
 if(L.choque){const c=L.choque;c.t+=dt;c.f+=dt*.05;if(c.t>2.6&&!c.a){c.a=1;grito(NA,'Vai, Kael!')}if(c.t>5.4&&!c.b){c.b=1;grito(K,'Eu não vou perder!')}if(c.f>=1&&c.t>6.2){L.choque=null;L.venceu=1;L.vh=0;if(tem3)S3.flashL([1,1.3,0],[.6,.9,1],9,9,1.1);morre()}barras();return}
 if(L.caido){if((L.caido-=dt)<=0)levanta();return}
 if(L.b.cai>0){L.b.cai-=dt*2.6;if(L.b.cai<=0){L.b.cai=0;toca('dor');if(tem3){S3.dust([1,.05,0],6,[.8,.66,.5],2,.16);S3.quake(calm?0:.05)}}return}
 if(L.morre){if((L.morre-=dt)<=0){L.morre=0;depois()}barras();return}
 L.hp=Math.min(L.mx,L.hp+L.mx*.012*dt);
 const r=M.ritmo(s);L.ev.a=(L.ev.a||0)+dt*r;if(!L.esp&&L.ev.a>=1){L.ev.a-=1;soca();L.ev.h=.09}if(L.ev.h>0&&(L.ev.h-=dt)<=0)bate(1);if(L.morre||L.choque){barras();return}
 if(s.cena===1){L.ev.d=(L.ev.d||0)+dt;if(L.ev.d>2.4){L.ev.d=0;L.ap.atk={t:0,n:'staffup',raio:1};L.ev.dh=.25}if(L.ev.dh>0&&(L.ev.dh-=dt)<=0)bate(.8)}
 if(L.morre||L.choque)return;
 if(L.b.vk){if(L.ruina>0){L.ruina-=dt;if(L.ruina<=0&&!(L.esp&&L.esp.k==='celeste')){L.rf=.8;toca('raio');apanha(3.2)}}else if((L.rc-=dt)<=0){L.rc=10;L.ruina=1.7;grito(V,'Ruína… Carmesim!');toca('carga')}}if(L.rf>0)L.rf-=dt;
 if(!(L.ruina>0)){L.bt-=dt;if(L.bt<=0){L.bt=1.5;L.b.atk={t:0,n:'punch'};L.ev.bh=.14}}if(L.ev.bh>0&&(L.ev.bh-=dt)<=0)apanha(1);
 especial(dt);if(s.auto&&!L.esp)for(const g of GOLPES)if(pode(g)&&(g.k!=='celeste'||!L.b.vk||L.ruina>0||L.vh<L.vm*.3)&&usa(g.k))break;barras()}
function especial(dt){const L=luta,e=L.esp;if(!e)return;e.t+=dt;if(e.k==='cem'){const n=Math.floor(e.t/.13);if(n>e.n&&e.n<10){e.n++;soca();bate(L.tipo==='pedra'?1:1.1)}}else if(e.k==='luz'){if(e.t>.75&&!e.b){e.b=1;toca('raio');bate(12,1)}}else if(e.t>.85&&!e.b){e.b=1;toca('raio');const c=L.ruina>0||e.cho;if(c){L.ruina=0;L.rc=9}bate(c?44:26,1);if(c)avisa('Você venceu a Ruína Carmesim: dano maior!')}if(e.t>=e.d||L.morre)L.esp=null}
function pergunta(){modal('<p class="r-ey">'+esc('Centelha')+'</p><h2>'+esc('Eu sou o que você protege. Diga, Kael: por quem você luta?')+'</h2><div class="r-op"><button data-p="n"><b>'+esc('Pela Naia')+'</b><span>'+esc('+50% de chama ganha, para sempre')+'</span></button><button data-p="m"><b>'+esc('Pelo mestre')+'</b><span>'+esc('+50% de dano, para sempre')+'</span></button><button data-p="t"><b>'+esc('Por todos eles')+'</b><span>'+esc('+50% de vida, para sempre')+'</span></button></div>',m=>{for(const b of m.querySelectorAll('[data-p]'))b.onclick=()=>{s.pr[b.dataset.p]++;m.close();if(luta){luta.perg=2}toca('sobe');salvar();painel()}},true)}

/* ---------- desenho da luta ---------- */
function movimenta(a,base,lado,dt){const L=luta,k=1-Math.exp(-dt*16);let x=base,act='guard',rate=14,y=0;a.hit=Math.max(0,(a.hit||0)-dt*5);a.mth=a.i===V?1:0;a.eye=a.i===CE?0:1;
 if(a.atk){a.atk.t+=dt;const u=a.atk.t;act=a.atk.n;rate=34;x=base+lado*(a.atk.raio?0:.28)*Math.sin(cl(u/.26)*Math.PI);if(u>(a.atk.raio?.5:.24))a.atk=null}
 if(a.dor>0){a.dor-=dt;act='hurt';rate=26;x-=lado*.14;a.eye=2;a.mth=3}if(a.emp>0){a.emp-=dt;x-=lado*a.emp*.7;if(!a.atk)act=humano(a)?'back':'back'}
 a.pos[0]+=(x-a.pos[0])*k;a.pos[1]+=(y-a.pos[1])*Math.min(1,dt*12);a.tilt+=(0-a.tilt)*Math.min(1,dt*10);return[act,rate]}
const deita=(a,dt,x)=>{gesto(a,'lie',12);a.tilt+=(-86-a.tilt)*Math.min(1,dt*9);a.pos[1]+=((humano(a)?-.8*a.h.S:-.3)-a.pos[1])*Math.min(1,dt*8);if(x!=null)a.pos[0]+=(x-a.pos[0])*Math.min(1,dt*6);a.eye=4;a.mth=2};
function desenhaLuta(dt){const L=luta,t=relogio;if(!tem3){chapa();return}
 let hw=L.ap?2.3:pedra?1.45:1.75;const A=asp();if(A>1.5)hw=Math.max(hw,1.62*A);const fv=34,d=hw/(Math.tan(fv*Math.PI/360)*A),al=L.b&&L.b.i===RO?.2:0;
 const cx=L.ap?-.38:0;if(L.tipo==='promessa')camera('p',[.5,1.35,A<.9?4.3:3.4],[0,1.0,0],36,dt);else camera('l',[cx+Math.sin(t*.25)*.35,1.35+al,Math.max(3.9,d)],[cx,1.28+al*.3,0],fv,dt,5);
 const a=L.a,b=L.b;if(L.tipo==='promessa'){gesto(a,'hips',8);a.eye=3;a.mth=7;return}if(L.tipo==='-'&&!b&&!pedra)return;
 const e=L.esp;
 if(a){if(L.caido||L.tipo==='derrota'&&L.hp<=0||L.tipo==='doran'&&L.r3||L.tipo==='-'&&s.cena===3)deita(a,dt,-1.0);else if(L.tipo==='chama'){gesto(a,'talk',6);a.ta='open';a.eye=0}else{let[n,r]=movimenta(a,L.tipo==='pedra'?-.62:L.choque?-1.3:-.8,1,dt);if(e&&e.k==='celeste'){n=e.t<.85?'charge':'beam';r=12;a.pos[0]+=(-1.5-a.pos[0])*Math.min(1,dt*9)}if(L.choque){n='beam';r=12}if(L.tipo==='doran'&&L.sol)n=L.sol<2.6?'staffup':'staffdn';gesto(a,n,r);a.aura=s.cena===5?(L.buff>0||L.choque?1.3:.75):L.buff>0?.6:0}}
 if(L.ap){const p=L.ap;if(s.cena===5){gesto(p,L.buff>9||L.choque?'fistup':'guard',9);p.eye=L.buff>0?3:0;p.mth=L.buff>0?7:0}else{p.eye=1;const r=p.atk;if(r){r.t+=dt;if(r.t>.5)p.atk=null}gesto(p,e&&e.k==='luz'||r?'staffup':'idle',12)}}
 if(b&&L.tipo!=='chama'){if(b.cai>0){b.pos[1]=b.cai*b.cai*7;gesto(b,'guard')}else if(L.morre){if(b.vk)deita(b,dt,2.6);else{b.tilt-=dt*160;b.pos[0]+=dt*3;b.sc=Math.max(.02,b.sc-dt*1.7);gesto(b,'lie')}}else{let[n,r]=movimenta(b,L.choque?1.25:L.tipo==='ondas'&&!b.vk?.95:.85,-1,dt);if(L.ruina>0&&b.vk){n='vcharge';r=10;b.pos[0]+=(1.6-b.pos[0])*Math.min(1,dt*8)}if(L.rf>0&&b.vk||L.choque){n='vbeam';r=14}if(L.tipo==='doran'&&L.sol>.7&&L.sol<3.6)n='palm';if(L.tipo==='doran'&&L.sol>3.8)n='punch';gesto(b,n,r)}}
 if(b&&L.tipo==='chama'){gesto(b,'talk',5);b.pos[1]=.1*Math.sin(t*1.6)}}
function efeitos(t){const L=luta;if(!L||fala)return;const a=L.a,b=L.b,e=L.esp;
 const bola=(p,c,k)=>{S3.glow(p,.2+.5*k,c,1.2);S3.glow(p,.1+.18*k,[1,1,1],1);S3.light(p,c,k,1.2)};
 if(L.tipo==='doran'&&L.sol&&vivo(a)&&vivo(b)){const p=S3.hand(a,1),q1=U.add(p,[0,.85,0]);if(L.sol<.8)bola(q1,C3[DO],L.sol/.8);else if(L.sol<2.2){const h=S3.hand(b);S3.beam(q1,U.mixv(q1,h,eo((L.sol-.8)/.2)),.16,C3[DO],t);S3.shield(b,C3[V],1,t)}return}
 if(L.choque&&vivo(a)&&vivo(b)){const f=L.choque.f,ha=S3.hand(a),hb=S3.hand(b),p=[-.7+1.4*cl(f)+Math.sin(t*6)*.08,1.35,(ha[2]+hb[2])/2];S3.beam(ha,p,.17,C3[K],t);S3.beam(hb,p,.17,C3[V],t+1);S3.glow(p,1.2+.2*Math.sin(t*40),[1,1,1],1);S3.burst(p,Math.random()<.5?C3[K]:C3[V],3,6,.04);S3.light(p,[1,1,1],1,2.4);S3.quake(calm?0:.02);return}
 if(e&&vivo(a)&&vivo(b)){if(e.k==='celeste'){const h=S3.hand(a);if(e.t<.85)bola(h,C3[K],e.t/.85);else if(e.t<1.8){const z=U.mixv(h,meio(b),eo((e.t-.85)/.15));S3.beam(h,z,.22*(1-cl((e.t-1.55)/.25)),C3[K],t);if(e.t>1)S3.burst(z,C3[K],3,5.5,.04)}}else if(e.k==='luz'&&vivo(L.ap)){const h=U.add(S3.hand(L.ap),[0,.85,0]);if(e.t<.75)bola(h,C3[DO],e.t/.75);else if(e.t<1.5){const z=U.mixv(h,meio(b),eo((e.t-.75)/.15));S3.beam(h,z,.17*(1-cl((e.t-1.3)/.2)),C3[DO],t);S3.burst(z,C3[DO],3,5,.04)}}}
 if(L.ap&&L.ap.atk&&L.ap.atk.raio&&vivo(L.ap)&&vivo(b)&&L.ap.atk.t>.18){const h=U.add(S3.hand(L.ap),[0,.85,0]);S3.strip(h,meio(b),.05,C3[DO],.9,6);S3.glow(h,.35,C3[DO],1)}
 if(b&&b.vk&&vivo(b)&&vivo(a)){const h=S3.hand(b);if(L.ruina>0)bola(h,C3[V],1-L.ruina/1.7);if(L.rf>0){const z=U.mixv(h,meio(a),eo((.8-L.rf)/.15));S3.beam(h,z,.18,C3[V],t)}}
 if(L.tipo==='chama'&&vivo(b)){const p=meio(b);S3.glow(p,.8+L.f*.02,C3[CE],.5+L.f*.006);if(Math.random()<.3)S3.burst(p,C3[CE],1,2,.03,{g:-1})}}
/* sem 3D: figuras recortadas dos mesmos personagens */
function chapa(){const L=luta||{},v=(fala?atores:[L.a,L.b]).filter(Boolean),e=[$('rF1'),$('rF2')];$('rChapa').className='r-chapa t-'+tema;e.forEach((x,k)=>{const a=v[k];if(!a){if(pedra&&k&&!fala){x.hidden=true}else x.hidden=true;return}x.hidden=false;const u='/cartas/'+IMG[a.i]+'.webp?v=1';if(x.getAttribute('src')!==u)x.src=u;const lado=k?1:-1;x.style.transform='translate('+(a.atk?-lado*26:a.emp>0?lado*14:0)+'px,'+(a.cai>0?-a.cai*200:0)+'px) rotate('+(L.morre&&k?50:L.caido&&!k?-70:0)+'deg) scale('+(a.sc||1)+')';x.style.opacity=L.morre&&k?.3:1;if(a.atk&&(a.atk.t+=.016)>.16)a.atk=null;if(a.emp>0)a.emp-=.016});$('rPed').toggleAttribute('hidden',!(pedra&&!fala))}

/* ---------- quadro ---------- */
let ant=0,acum=0;
function quadro(now){if(!ligado)return;requestAnimationFrame(quadro);const dt=Math.min(.05,(now-ant)/1000||.016);const real=Math.min(1,(now-ant)/1000||0);ant=now;pinta(dt,real)}
function pinta(dt,real){relogio+=dt;if(!fala){let r=real==null?dt:real;while(r>0){const p=Math.min(.05,r);passo(p);r-=p}}
 if(fala){if(tem3)desenhaFala(dt);else{desenhaFala(dt);chapa()}}else if(luta)desenhaLuta(dt);
 if(tem3){if(dt>.034)lento++;else if(lento>0)lento-=.25;if(lento>40&&q>.8){q=Math.max(.8,q*.8);lento=0}const k=Math.min(q,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;S3.size(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)));if(atores.length){if(pedra)pedra.k=Math.max(0,pedra.k-dt*7);if(S3.ready(atores.map(a=>a.i),tema))S3.render({theme:tema,actors:atores,low:q<=1,rock:pedra&&!fala?{p:[pedra.x+pedra.k*.05*Math.sin(relogio*90),0,0],s:.8-.03*pedra.k}:null,fx:efeitos},dt)}}
 uiT+=dt;if(uiT>.2){uiT=0;pinturaUI()}svT+=real||dt;nuvemT+=real||dt;if(svT>10){svT=0;salvar(nuvemT>60)}}
let uiT=0,svT=0;

/* ---------- tela ---------- */
const largura=(id,x)=>{$(id).style.transform='scaleX('+cl(x)+')'};
function barras(){const L=luta,on=!!L&&L.tipo!=='promessa'&&L.tipo!=='-';$('rHud').hidden=!on||!!fala;if(!on)return;let nA='Kael',nB='',a=1,b=1,tA='',tB='';
 if(L.tipo==='ondas'){a=L.hp/L.mx;b=L.vh/L.vm;tA=num(Math.max(0,L.hp));tB=num(Math.max(0,L.vh));nB=L.b.vk?'Vorak':L.b.ch?'Robô capitão':'Robô Sentinela';if(L.choque){nB='Vorak';b=1-L.choque.f;a=L.choque.f;tA='Toque rápido!';tB=''}}
 else if(L.tipo==='pedra'){nB='Pedra de treino';b=1;tB=Math.min(100,L.n)+'/100';a=Math.min(1,L.n/100);tA='Socos'}
 else if(L.tipo==='doran'){nA='Doran';a=L.hp/100;nB='Vorak';b=L.vh/100;tA='Luz'+' '+Math.min(100,Math.floor(L.luz))+'%'}
 else if(L.tipo==='derrota'){a=L.hp/100;nB='Vorak';b=1;tA=String(Math.max(0,L.hp))}
 else if(L.tipo==='chama'){nA='Chama de Kael';a=L.f/100;tA=Math.min(100,Math.floor(L.f))+'%';nB='Centelha';b=L.f/100}
 $('rNa').textContent=nA;$('rNb').textContent=nB;$('rTa').textContent=tA;$('rTb').textContent=tB;largura('rBa1',a);largura('rBb1',b)}
let dicaT=0;function avisa(t){$('rDica').textContent=t;$('rDica').hidden=false;clearTimeout(dicaT);dicaT=setTimeout(()=>$('rDica').hidden=true,4200)}
let abaA='treino',qtd=1;
function aba(n){abaA=n;for(const b of document.querySelectorAll('[data-aba]'))b.setAttribute('aria-selected',b.dataset.aba===n);for(const p of document.querySelectorAll('[data-pag]'))p.hidden=p.dataset.pag!==n;painel()}
for(const b of document.querySelectorAll('[data-aba]'))b.onclick=()=>aba(b.dataset.aba);
const preco=(k,n)=>{let l=s.up[k],t=0,c=0,ch=s.ch;while((n==='max'||c<n)&&l<M.max(k)&&c<500){const p=M.custo(k,l);if(n==='max'&&t+p>ch)break;t+=p;l++;c++}if(!c&&l<M.max(k))return[M.custo(k,l),1];return[t,c]};
const prox=k=>25-s.up[k]%25;
function painel(){const at=Math.max(s.max,s.cena);
 if(abaA==='treino'){const box=$('rUps');const v=UPS.filter(u=>at>=u[3]);if(box.childElementCount!==v.length){box.innerHTML=v.map(u=>'<button type="button" class="r-up" data-up="'+u[0]+'"><span><b>'+esc(u[1])+'</b><em></em><small>'+esc(u[2])+'</small><i></i></span><strong></strong></button>').join('');for(const b of box.children)b.onclick=()=>compra(b.dataset.up)}
  for(const b of box.children){const k=b.dataset.up,l=s.up[k],mx=l>=M.max(k),[p,n]=preco(k,qtd),ok=!mx&&s.ch>=p;b.querySelector('em').textContent='Nv.'+' '+l;b.querySelector('strong').innerHTML=mx?esc('Máximo'):'<u>'+num(p)+'</u><small>+'+n+'</small>';b.disabled=!ok;b.querySelector('i').textContent=k==='soco'?'Dano'+' '+num(M.dano(s))+' · '+'dobra em'+' '+prox(k):k==='vida'?'Vida'+' '+num(M.vida(s))+' · '+'dobra em'+' '+prox(k):k==='ritmo'?M.ritmo(s).toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+'golpes por segundo':k==='doran'?'+'+Math.round(12*l)+'%':k==='naia'?'+'+Math.round(12*l)+'%':'+'+Math.round(20*l)+'%'}
 }else if(abaA==='historia'){$('rCenas').innerHTML=CENAS.map((c,i)=>{const ok=i<s.cena||s.volta>1,ag=i===s.cena,ls=[...c.ini,...c.fim];return'<li class="'+(ag?'ag':ok?'ok':'no')+'"><div><b>'+(i+1)+'. '+(ok||ag?esc(c.n):'???')+'</b><span>'+(ok||ag?esc(c.d):esc('Continue a história para descobrir.'))+'</span></div>'+(ok&&ls.length?'<button type="button" data-rev="'+i+'">'+esc('Rever')+'</button>':ag?'<em>'+esc('Agora')+'</em>':'')+'</li>'}).join('');for(const b of $('rCenas').querySelectorAll('[data-rev]'))b.onclick=()=>rever(+b.dataset.rev)}
 else{const fim=CENAS[s.cena].tipo==='promessa';$('rPts').textContent=s.pts;const n={n:['Pela Naia','+50% de chama ganha'],m:['Pelo mestre','+50% de dano'],t:['Por todos eles','+50% de vida']};$('rPrs').innerHTML=Object.keys(n).map(k=>'<button type="button" class="r-up" data-pr="'+k+'"'+(s.pts<1?' disabled':'')+'><span><b>'+esc(n[k][0])+'</b><em>'+s.pr[k]+'</em><small>'+esc(n[k][1])+'</small></span><strong>'+esc('1 promessa')+'</strong></button>').join('');for(const b of $('rPrs').children)b.onclick=()=>{if(s.pts<1)return;s.pts--;s.pr[b.dataset.pr]++;toca('compra');painel();salvar()};$('rVolta').hidden=!fim;$('rPrT').textContent=fim?'Você terminou o episódio! Vorak vai voltar mais forte. Gaste as promessas e recomece: o treino volta do zero, as promessas ficam.':'Termine o episódio para ganhar promessas. Elas deixam Kael mais forte para sempre.'}
 pinturaUI()}
function compra(k){const[p,n]=preco(k,qtd);if(s.up[k]>=M.max(k)||s.ch<p)return;s.ch-=p;s.up[k]+=n;toca('compra');painel()}
function segura(){let t=0;$('rUps').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-up]');if(!b)return;clearInterval(t);const i=performance.now();t=setInterval(()=>{if(performance.now()-i>450)compra(b.dataset.up)},110)});for(const n of['pointerup','pointercancel','pointerleave'])addEventListener(n,()=>clearInterval(t),true)}segura();
for(const b of document.querySelectorAll('[data-q]'))b.onclick=()=>{qtd=b.dataset.q==='max'?'max':+b.dataset.q;for(const x of document.querySelectorAll('[data-q]'))x.setAttribute('aria-pressed',x===b);painel()};
let uCh='';function pinturaUI(){const c=num(s.ch);if(c!==uCh){uCh=c;$('rCh').textContent=c}const cn=CENAS[nomeCena<0?s.cena:nomeCena];$('rCena').textContent=(s.volta>1?'Volta'+' '+s.volta+' · ':'')+cn.n;$('rOnda').textContent=cn.tipo==='ondas'&&s.onda&&nomeCena<0?'Onda'+' '+(s.onda-cn.de+1)+'/'+(cn.ate-cn.de+1):'';
 $('rTx').textContent=cn.tipo==='ondas'&&s.onda&&nomeCena<0?'+'+num(M.taxa(s,s.onda))+'/s':'';
 if(abaA==='treino')for(const b of $('rUps').children){const k=b.dataset.up,[p,n]=preco(k,qtd),mx=s.up[k]>=M.max(k);b.disabled=mx||s.ch<p;if(!mx&&qtd==='max')b.querySelector('strong').innerHTML='<u>'+num(p)+'</u><small>+'+n+'</small>'}
 const pt=$('rPtB');pt.hidden=!s.pts;pt.textContent=s.pts;golpes()}
function golpes(){const at=Math.max(s.max,s.cena),box=$('rGol'),v=GOLPES.filter(g=>at>=g.de&&(!g.so||g.so.includes(s.cena))&&s.cena<6);const sg=v.map(g=>g.k).join();if(box.dataset.s!==sg){box.dataset.s=sg;box.innerHTML=v.map(g=>'<button type="button" data-g="'+g.k+'" style="--c:'+COR[g.i]+'"><span>'+esc(g.n)+'</span><small></small><i></i></button>').join('');for(const b of box.children)b.onclick=()=>usa(b.dataset.g,1)}
 for(const b of box.children){const g=GOLPES.find(x=>x.k===b.dataset.g),c=cds[g.k];b.disabled=!pode(g)||!!fala;b.querySelector('small').textContent=c>0?Math.ceil(c)+' s':'Pronto';b.querySelector('i').style.transform='scaleX('+cl(c/g.cd)+')'}$('rAuto').setAttribute('aria-pressed',!!s.auto)}
$('rAuto').onclick=()=>{s.auto=s.auto?0:1;golpes();salvar()};
async function rever(i){if(ocupado||fala)return;const c=CENAS[i];ocupado=true;const g=luta;luta=null;barras();nomeCena=i;await contar([...c.ini,...c.fim]);nomeCena=-1;luta=g;ocupado=false;await monta2()}
async function monta2(){ocupado=true;await monta();ocupado=false;painel()}
$('rRecomeca').onclick=()=>modal('<h2>'+esc('Eu vou ficar mais forte. Eu prometo.')+'</h2><p>'+esc('O episódio recomeça, com Vorak e os robôs mais fortes. A chama e os treinos voltam do zero. As promessas ficam.')+'</p><div class="r-op"><button data-ok><b>'+esc('Recomeçar mais forte')+'</b></button><button data-no class="s">'+esc('Ainda não')+'</button></div>',m=>{m.querySelector('[data-no]').onclick=()=>m.close();m.querySelector('[data-ok]').onclick=()=>{m.close();s.volta++;s.ch=0;for(const k in s.up)s.up[k]=0;s.cena=0;s.onda=0;s.ini=0;s.max=0;aba('treino');salvar(true);entra()}});
function modal(h,f,preso){const m=$('rModal');m.innerHTML=h;m.oncancel=e=>{if(preso)e.preventDefault()};m.showModal();f(m)}

/* ---------- tela cheia, som e abertura ---------- */
const raiz=document.documentElement,podeCheia=!!(raiz.requestFullscreen||raiz.webkitRequestFullscreen),cheia=()=>document.fullscreenElement||document.webkitFullscreenElement;
function entraCheia(){try{const r=raiz.requestFullscreen?raiz.requestFullscreen({navigationUI:'hide'}):raiz.webkitRequestFullscreen();if(r&&r.catch)r.catch(()=>{})}catch{}}
function icones(){for(const[i,k]of[['rMus','mus'],['rSom','som']])$(i).setAttribute('aria-pressed',!!s[k]);$('rCheia').setAttribute('aria-pressed',!!cheia())}
if(!podeCheia){$('rCheia').hidden=true;$('rIr2').hidden=true;$('rIr').querySelector('span').textContent='Jogar agora'}
$('rCheia').onclick=()=>{if(cheia())(document.exitFullscreen||document.webkitExitFullscreen).call(document);else entraCheia()};
for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,icones);
$('rMus').onclick=()=>{s.mus=s.mus?0:1;musica(musN||'historia');icones();salvar()};$('rSom').onclick=()=>{s.som=s.som?0:1;icones();salvar()};
$('rSo').onclick=()=>{const c=$('rApp').classList.toggle('so');$('rSo').setAttribute('aria-pressed',c);camK=null};
function abertura(){if(!s.tot||s.tot<=5)return;$('rCont').hidden=false;$('rCont').textContent=(s.volta>1?'Volta'+' '+s.volta+' · ':'')+CENAS[s.cena].n}
if(temSave)abertura();
function ausente(seg){const c=CENAS[s.cena];if(seg<60||c.tipo!=='ondas'||!s.onda)return;const t=Math.min(seg,8*3600),g=M.taxa(s,Math.max(c.de,s.onda-1))*t*.6;if(!(g>0))return;s.ch+=g;modal('<p class="r-ey">'+esc('Enquanto você estava fora')+'</p><h2>'+esc('Kael continuou treinando')+'</h2><p class="r-gan">+'+num(g)+'</p><p>'+esc('Tempo de treino:')+' '+tempo(t)+' '+(seg>8*3600?esc('(máximo de 8 horas)'):'')+'</p><div class="r-op"><button data-ok><b>'+esc('Continuar a luta')+'</b></button></div>',m=>{m.querySelector('[data-ok]').onclick=()=>m.close()})}
function comeca(tc){if(ligado)return;audio();if(tc&&podeCheia)entraCheia();ligado=true;$('rIni').hidden=true;$('rApp').hidden=false;const seg=(Date.now()-s.last)/1000;icones();aba('treino');ant=performance.now();if(!teste)requestAnimationFrame(quadro);entra().then(()=>ausente(seg))}
$('rIr').onclick=()=>comeca(true);$('rIr2').onclick=()=>comeca(false);
let saiu=0;document.addEventListener('visibilitychange',()=>{if(!ligado)return;if(document.hidden){saiu=Date.now();salvar(true);mus.pause()}else{ant=performance.now();musica(musN||'historia');if(saiu&&!$('rModal').open&&!fala)ausente((Date.now()-saiu)/1000)}});
addEventListener('pagehide',()=>{if(ligado)salvar(true)});
const teste=document.body.dataset.test==='1';
if(teste)window.__r={get s(){return s},set s(v){s=limpa(v)},get luta(){return luta},get fala(){return fala},get ocupado(){return ocupado},get tem3(){return tem3},pinta,passo,segue,toque,usa,comeca,contar,entra,sai,H,CENAS,painel,aba,compra,ausente,choque};
})();
