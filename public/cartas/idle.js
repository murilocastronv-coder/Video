/* A Chama Desperta: RPG idle que segue, cena por cena, o episódio 1 de Crônicas do Sol Partido. */
const MODELO=(()=>{
 const UP={soco:[10,1.13],vida:[12,1.13],ritmo:[60,1.34,25],doran:[90,1.17],naia:[110,1.18],cent:[9000,1.19]};
 const custo=(k,l)=>Math.ceil(UP[k][0]*Math.pow(UP[k][1],l)),max=k=>UP[k][2]||Infinity;
 const tem=(s,i)=>!!s.ct&&s.ct.includes(i); /* carta digital da loja */
 /* itens da cidade: peça 1 golpes especiais, 2 vida, 3 ritmo, 4 chama, 5 dano */
 const BON={a:.04,b:.08,c:.12,d:.18,e:.25},it=(s,n)=>1+(s.eq||[]).reduce((t,c)=>t+(c[1]==n?BON[c[0]]*(n===3?.5:1):0),0);
 const dobra=l=>Math.pow(2,Math.floor(l/25));
 const dano=s=>(2+2*s.up.soco)*dobra(s.up.soco)*(1+.12*s.up.doran)*(1+.2*s.up.cent)*(1+.5*s.pr.m)*(tem(s,0)?1.3:1)*(tem(s,6)?1.1:1)*(s.hr===0?1.1:1)*it(s,5);
 const vida=s=>(60+15*s.up.vida)*dobra(s.up.vida)*(1+.5*s.pr.t)*(tem(s,2)?1.3:1)*(s.hr===8?1.2:1)*it(s,2);
 const ritmo=s=>1.1*(1+.06*s.up.ritmo)*(tem(s,7)?1.1:1)*(s.hr===3?1.1:1)*it(s,3);
 const ganho=s=>(1+.12*s.up.naia)*(1+.5*s.pr.n)*(tem(s,3)?1.2:1)*(tem(s,5)?1.1:1)*(s.hr===10?1.15:1)*it(s,4);
 /* w: onda contada do começo do ataque (1 a 20 robôs, 21 a 50 a grande luta) */
 const chefe=w=>w<=20?w%10===0:(w-20)%10===0;
 const hp=(w,v)=>(chefe(w)?2:1)*30*Math.pow(1.215,w)*Math.pow(5,v-1);
 const ouro=(w,v)=>(chefe(w)?3:1)*7*Math.pow(1.185,w)*Math.pow(2.4,v-1);
 const atk=(w,v)=>(chefe(w)?1.2:1)*3.6*Math.pow(1.142,w)*Math.pow(2.5,v-1);
 const porOnda=w=>chefe(w)?1:6;
 const taxa=(s,w)=>{const d=dano(s)*ritmo(s);return ouro(w,s.volta)*ganho(s)/(hp(w,s.volta)/d+1.1)/(chefe(w)?2:1)};
 return{UP,BON,it,tem,custo,max,dano,vida,ritmo,ganho,chefe,hp,ouro,atk,porOnda,taxa,promessas:v=>3+v};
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

const CARTAS=[['Kael','Lendária','+30% de dano'],['Vorak','Épica','+30% de dano em chefes'],['Guardião do Templo','Épica','+30% de vida'],['Centelha do Sol','Rara','+20% de chama ganha'],['Sol Partido','Especial','Golpes especiais 30% mais fortes'],['Robô Sentinela','Comum','+10% de chama ganha'],['Escorpião de Cristal','Comum','+10% de dano'],['Falcão de Zenth','Comum','Golpes 10% mais rápidos'],['Mestre Doran','Épica','Golpes especiais voltam 20% antes'],['Sombra de Kael','Especial','+50% de chama com o jogo fechado']];
const HER={[K]:['Chama Celeste','Dano alto'],[DO]:['Luz do Sol Nascente','Dano e atrasa Vorak'],[NA]:['Vai, Kael!','Todos batem 50% mais forte'],[CE]:['Luz Viva','Recupera a vida do grupo']};
const LUTA={[K]:'+10% de dano',[DO]:'+20% de vida',[NA]:'+15% de chama ganha',[CE]:'Golpes 10% mais rápidos'};
/* ---------- progresso salvo ---------- */
const novo=()=>({v:1,ch:0,up:{soco:0,vida:0,ritmo:0,doran:0,naia:0,cent:0},pr:{n:0,m:0,t:0},pts:0,volta:1,cena:0,onda:0,ini:0,tot:0,auto:1,mus:1,som:1,last:Date.now(),max:0,dia:'',hr:0});
const limpa=o=>{const b=novo();if(!o||typeof o!=='object'||o.v!==1)return null;const n=(x,a,z)=>Number.isFinite(+x)?cl(+x,a,z):a;
 for(const k in b.up)b.up[k]=Math.floor(n(o.up&&o.up[k],0,M.max(k)===Infinity?5000:M.max(k)));for(const k in b.pr)b.pr[k]=Math.floor(n(o.pr&&o.pr[k],0,9999));
 b.ch=n(o.ch,0,1e300);b.pts=Math.floor(n(o.pts,0,9999));b.volta=Math.floor(n(o.volta,1,99));b.cena=Math.floor(n(o.cena,0,6));b.onda=Math.floor(n(o.onda,0,50));b.ini=o.ini?1:0;b.tot=n(o.tot,0,1e12);b.max=Math.floor(n(o.max,0,6));b.hr=[0,8,10,3].includes(o.hr)?o.hr:0;b.dia=/^\d{4}-\d\d-\d\d$/.test(o.dia)?o.dia:'';b.last=n(o.last,0,Date.now());for(const k of['auto','mus','som'])b[k]=o[k]===0?0:1;
 const c=CENAS[b.cena];if(c.tipo==='ondas')b.onda=cl(b.onda,c.de,c.ate);else b.onda=0;return b};
let s=null;try{s=limpa(JSON.parse(localStorage.getItem('sol-idle')||'null'))}catch{}
const temSave=!!s&&s.tot>5;s=s||novo();
const semCt=(k,v)=>k==='ct'||k==='eq'?undefined:v;
/* cartas digitais: as compradas neste navegador e as da conta */
let logado=false,nuvemT=0,cartas=[],meuEq=[];const cartasOk=v=>Array.isArray(v)?v.filter(x=>Number.isInteger(x)&&x>=0&&x<10):[];try{cartas=cartasOk(JSON.parse(localStorage.getItem('sol-idle-cartas')||'[]'))}catch{}s.ct=cartas;s.eq=meuEq;
fetch('/api/loja/minhas').then(r=>r.ok?r.json():null).then(d=>{if(d){cartas=[...new Set([...cartas,...cartasOk(d.cartas)])];s.ct=cartas;s.eq=meuEq;if(ligado)painel()}}).catch(()=>{});
function salvar(nuvem){s.last=Date.now();try{localStorage.setItem('sol-idle',JSON.stringify(s,semCt))}catch{}if(nuvem&&logado){nuvemT=0;fetch('/api/idle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(s,semCt),keepalive:true}).catch(()=>{})}}
const nuvem=fetch('/api/idle').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;logado=!!d.conta;const r=limpa(d.save);if(r&&!ligado&&r.tot>s.tot){s=r;s.ct=cartas;s.eq=meuEq;abertura()}}).catch(()=>{});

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
async function sai(){if(ocupado)return;ocupado=true;if(window.solUso)solUso('capitulo');const c=CENAS[s.cena],fim=c.fim;luta=null;barras();s.cena++;s.ini=0;s.onda=0;salvar();nomeCena=s.cena-1;await contar(fim);nomeCena=-1;if(CENAS[s.cena].tipo==='promessa'){s.ini=1;s.pts+=M.promessas(s.volta)}ocupado=false;await entra()}
async function monta(){const c=CENAS[s.cena];$('rVeu').hidden=false;const ids={pedra:[K],ondas:s.cena===1?[K,RO,DO,s.hr]:[K,V,RO,NA,s.hr],doran:[DO,V],derrota:[K,V],chama:[K,CE],promessa:[K]}[c.tipo];await arma(ids,c.th);$('rVeu').hidden=true;if(tem3)S3.clear();tema=c.th;camK=null;pedra=null;$('rBa').hidden=true;
 const L=luta={tipo:c.tipo,t:0,g:{},ev:[],buff:0};
 if(c.tipo==='pedra'){L.a=ator(K,-.72,90);L.n=0;pedra={x:.72,k:0};atores=[L.a]}
 else if(c.tipo==='ondas'){const ou=s.cena===1?DO:NA,ids=[s.hr,K,ou].filter((x,k,v)=>v.indexOf(x)===k);L.a=ator(s.hr,-.95,90);if(s.hr===CE)L.a.sc=.78;L.ps=ids.slice(1).map((x,k)=>{const a=ator(x,[-1.9,-2.45][k],70);a.pos[2]=[-.9,.55][k];return a});const de=x=>L.a.i===x?L.a:L.ps.find(a=>a.i===x);L.k=de(K);L.pa=de(ou);atores=[L.a,...L.ps];L.hp=L.mx=M.vida(s);L.caido=0;onda()}
 else if(c.tipo==='doran'){L.a=ator(DO,-.95,90);L.b=ator(V,1.0,-90);L.b.aura=.5;atores=[L.a,L.b];L.hp=L.mx=100;L.vh=100;L.luz=0}
 else if(c.tipo==='derrota'){L.a=ator(K,-.95,90);L.b=ator(V,1.0,-90);L.b.aura=.7;atores=[L.a,L.b];L.hp=L.mx=100}
 else if(c.tipo==='chama'){L.a=ator(K,-1.15,60);L.b=ator(CE,.85,-35);L.b.aura=.3;atores=[L.a,L.b];L.f=0;L.perg=0}
 else{L.a=ator(K,0,14);L.a.aura=.5;atores=[L.a];aba('promessa')}
 musica(c.tipo==='ondas'?(s.cena===5?'chefe':'duelo'):c.tipo==='doran'||c.tipo==='derrota'?'chefe':'historia');veste();barras();golpes()}
function onda(){const L=luta,w=s.onda;L.resta=M.porOnda(w);inimigo()}
function inimigo(){const L=luta,w=s.onda,ch=M.chefe(w),vk=s.cena===5&&(ch||(w-20)%5===0);const b=ator(vk?V:RO,1.0,-90);b.vk=vk;b.ch=ch;b.sc=ch&&!vk?1.18:1;b.cai=1;b.aura=vk?.75:0;L.b=b;atores=[L.a,...L.ps,b];L.vh=L.vm=M.hp(w,s.volta)/(M.porOnda(w));L.bt=1.6;L.morre=0;L.ruina=0;L.rc=7;if(vk&&L.t>1)grito(V,['Nada mal… garoto.','Isso foi um soco? Eu chamo de carinho.','Enfim! Mostre o seu poder, garoto!'][Math.floor(w/5)%3]);barras()}

/* golpes */
function bate(mult,tipo){const L=luta;if(!L||!L.b&&L.tipo!=='pedra')return;const p=L.b?meio(L.b):[.72,1.0,.2];
 if(L.tipo==='pedra'){L.n++;s.ch+=1*M.ganho(s);pedra.k=1;solta(String(L.n),[.72,1.35,0],'#ffe9c0');toca('soco');if(tem3){S3.dust([.5,.7,.2],3,[.8,.66,.5],1.2,.14)}
  if(L.n===97)grito(K,'Noventa e sete! Noventa e oito! Noventa e nove!');if(L.n===100){grito(K,'Cem! Vai… agora!');L.fim=1.8}return}
 if(L.tipo==='derrota'){solta('0',p,'#b9b9c4');toca('soco');if(tem3)S3.shield(L.b,C3[V],.8,relogio);return}
 if(L.tipo==='doran'){L.vh=Math.max(86,L.vh-.6);solta(num(M.dano(s)*3),p,COR[DO]);toca('soco');fx(p,C3[DO]);L.b.hit=.5;barras();return}
 if(L.tipo!=='ondas'||L.morre||L.b.cai>0||L.choque)return;
 const cr=Math.random()<.12,d=M.dano(s)*mult*(cr?2:1)*((L.b.ch||L.b.vk)&&M.tem(s,1)?1.3:1)*((tipo||L.esp)?M.it(s,1)*(M.tem(s,4)?1.3:1):1)*(L.buff>0?2:1)*rnd(.92,1.08);L.vh-=d;L.b.hit=tipo?.9:.6;L.b.emp=tipo?.4:.16;solta(num(d),p,tipo?'#fff3b0':cr?'#ffd04d':'#fff',!!tipo||cr);toca('soco');fx(p,s.cena===5?C3[K]:[1,.85,.5],tipo);
 if(L.vh<=0){if(L.b.vk&&s.onda===50&&!L.venceu){L.vh=1;choque();return}morre()}}
function fx(p,c,g){if(!tem3)return;S3.burst(p,c,g?34:12,g?6:4,g?.045:.03);S3.ring(p,g?1.6:.6,c,g?.5:.25);S3.flashL(p,c,g?2.2:1.2,g?1.9:1.2,.25);S3.quake(calm?0:g?.12:.03)}
function morre(){const L=luta,b=L.b,w=s.onda;L.morre=b.vk?1.1:.7;const g=M.ouro(w,s.volta)*M.ganho(s)/(M.chefe(w)?1:M.porOnda(w))*(M.chefe(w)?1:1.0);s.ch+=g;solta('+'+num(g),[b.pos[0],1.8,0],'#ffcf5e',1);toca('boom');if(tem3){const p=meio(b);S3.burst(p,C3[b.i],50,6,.05);S3.ring(p,2,C3[b.i],.6);S3.dust([b.pos[0],.1,0],6,[.4,.3,.35],2,.22);S3.flashL(p,[1,.6,.3],1.8,1.7,.4)}L.hp=Math.min(L.mx,L.hp+L.mx*.12)}
function depois(){const L=luta;L.resta--;if(L.resta>0){inimigo();return}const w=s.onda,c=CENAS[s.cena];if(w>=c.ate){sai();return}s.onda++;L.hp=Math.min(L.mx,L.hp+L.mx*.4);
 if(s.cena===1&&w===7)grito(DO,'Para trás!');if(s.cena===1&&w===10)grito(K,'O senhor ainda luta assim?');if(s.cena===1&&w===11)grito(DO,'Eu era muito pior quando jovem.');if(s.cena===5&&w===24)grito(NA,'Vai, Kael!');
 onda();salvar();painel()}
function apanha(m){const L=luta;if(L.caido||L.choque)return;const d=M.atk(s.onda,s.volta)*m*rnd(.9,1.1);L.hp-=d;L.a.hit=.5;L.a.dor=.25;solta('-'+num(d),meio(L.a),'#ff8a8a');toca('dor');if(tem3){S3.burst(meio(L.a),C3[L.b.i],10,3.5);S3.quake(calm?0:.04)}
 if(L.hp<=0){L.hp=0;L.caido=3.2;if(L.a.i===K)grito(K,s.cena===5?'Eu não vou perder!':'Nada. De novo, nada.')}barras()}
function levanta(){const L=luta,c=CENAS[s.cena];L.caido=0;L.hp=L.mx=M.vida(s);s.onda=Math.max(c.de,s.onda-(M.chefe(s.onda)?1:0));L.recuo=1;onda();avisa('Recuou uma onda para respirar. Treine Fôlego e Cem socos.')}
/* golpes especiais */
function usa(k,mao){const L=luta;if(!L||fala||ocupado||L.caido||L.choque)return false;const g=GOLPES.find(x=>x.k===k);if((s.cd&&0)||(L.cd&&L.cd[k]>0)||!pode(g))return false;if(L.esp)return false;
 if(L.tipo==='ondas'&&(L.morre||L.b.cai>0))return false;cds[k]=g.cd*(M.tem(s,8)?.8:1);
 if(k==='cem')L.esp={k,t:0,n:0,d:1.5};else if(k==='luz'){L.esp={k,t:0,d:1.7};grito(DO,'Luz do Sol Nascente!');toca('carga')}else if(k==='vai'){L.buff=12;grito(NA,'Vai, Kael!');toca('sobe');if(tem3)S3.ring(meio(L.a),2,C3[NA],.7)}else{L.esp={k,t:0,d:2.0,cho:L.ruina>0};grito(K,'Chama… Celeste!');toca('carga')}
 golpes();return true}
const cds={cem:0,luz:0,vai:0,celeste:0};
const pode=g=>!raid&&luta&&(luta.tipo==='ondas'||luta.tipo==='pedra'&&g.k==='cem')&&Math.max(s.max,s.cena)>=g.de&&(!g.so||g.so.includes(s.cena))&&!(cds[g.k]>0);
function choque(){const L=luta;L.choque={t:0,f:.35};L.esp=null;L.ruina=0;grito(V,'Ruína… Carmesim!');toca('raio')}

/* toque na arena: golpe extra */
let toques=[];
function toque(e){if(vila){if(e&&!$('rModal').open)vilaToque(e);return}if(raid){raidToque();return}if(fala||ocupado||!luta||$('rModal').open)return;const t=performance.now();toques=toques.filter(x=>t-x<1000);if(toques.length>=8)return;toques.push(t);const L=luta;
 if(L.tipo==='pedra'&&!L.fim){soca();bate(1)}else if(L.tipo==='ondas'){if(L.choque)L.choque.f+=.022;else if(!L.caido){soca();bate(.5)}}else if(L.tipo==='doran')L.luz+=3;else if(L.tipo==='derrota'){soca();bate(1)}else if(L.tipo==='chama'){if(L.perg!==1){L.f+=1.6;toca('compra');if(tem3)S3.burst(meio(L.b),C3[CE],8,3)}}}
$('rArena').addEventListener('pointerdown',e=>{if(e.target.closest('button,a,.r-fala'))return;toque(e)});
addEventListener('keydown',e=>{if(e.code!=='Space'&&e.code!=='Enter')return;if(fala&&!e.repeat){if(e.target.closest&&e.target.closest('button'))return;e.preventDefault();segue();return}if(ligado&&!e.repeat&&!(e.target.closest&&e.target.closest('button,a,dialog,input'))){e.preventDefault();toque()}});

const GO=['jabR','jabL','kick','punch'],GD=['staffdn','staffup','staffdn','palm'];let gi=0;
function soca(){const L=luta;if(!L||!L.a)return;gi++;L.a.atk={t:0,n:L.a.i===DO?GD[gi%4]:GO[gi%4]}}

/* ---------- passo do jogo ---------- */
function passo(dt){const L=luta;if(vila){vilaPasso(dt);return}if(raid){raidPasso(dt);return}if(baT>0&&(baT-=dt)<=0)$('rBa').hidden=true;s.tot+=dt;for(const k in cds)if(cds[k]>0&&!fala)cds[k]-=dt;if(!L||ocupado)return;L.t+=dt;if(L.buff>0)L.buff-=dt;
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
 if(s.cena===1){L.ev.d=(L.ev.d||0)+dt;if(L.ev.d>2.4){L.ev.d=0;if(L.pa!==L.a)L.pa.atk={t:0,n:'staffup',raio:1};L.ev.dh=.25}if(L.ev.dh>0&&(L.ev.dh-=dt)<=0)bate(.8)}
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
function desenhaLuta(dt){const L=luta,t=relogio;if(!tem3){chapa();return}if(L.tipo==='vila'){if(vila)vilaDesenha(dt);return}if(L.tipo==='raid'){raidDesenha(dt);return}
 const dois=L.ps&&L.ps.length>1;let hw=dois?2.6:L.ps?2.3:pedra?1.45:1.75;const A=asp();if(A>1.5)hw=Math.max(hw,1.62*A);const fv=34,d=hw/(Math.tan(fv*Math.PI/360)*A),al=L.b&&L.b.i===RO?.2:0;
 const cx=dois?-.55:L.ps?-.38:0;if(L.tipo==='promessa')camera('p',[.5,1.35,A<.9?4.3:3.4],[0,1.0,0],36,dt);else camera('l',[cx+Math.sin(t*.25)*.35,1.35+al,Math.max(3.9,d)],[cx,1.28+al*.3,0],fv,dt,5);
 const a=L.a,b=L.b;if(L.tipo==='promessa'){gesto(a,'hips',8);a.eye=3;a.mth=7;return}if(L.tipo==='-'&&!b&&!pedra)return;
 const e=L.esp;
 if(a){if(L.caido||L.tipo==='derrota'&&L.hp<=0||L.tipo==='doran'&&L.r3||L.tipo==='-'&&s.cena===3)deita(a,dt,-1.0);else if(L.tipo==='chama'){gesto(a,'talk',6);a.ta='open';a.eye=0}else{let[n,r]=movimenta(a,L.tipo==='pedra'?-.62:L.choque?-1.3:-.8,1,dt);if(e&&e.k==='celeste'&&L.k===a){n=e.t<.85?'charge':'beam';r=12;a.pos[0]+=(-1.5-a.pos[0])*Math.min(1,dt*9)}if(L.choque&&L.k===a){n='beam';r=12}if(L.tipo==='doran'&&L.sol)n=L.sol<2.6?'staffup':'staffdn';gesto(a,n,r);a.aura=s.cena===5&&a.i===K?(L.buff>0||L.choque?1.3:.75):L.buff>0?.6:a.i===CE?.35:0}}
 if(L.ps)for(const p of L.ps){p.eye=p.i===CE?0:1;p.mth=0;const r=p.atk;if(r){r.t+=dt;if(r.t>.5)p.atk=null}if(p.i===K){const ce=e&&e.k==='celeste';gesto(p,ce?(e.t<.85?'charge':'beam'):L.choque?'beam':'guard',12);p.aura=s.cena===5?(L.choque?1.3:.6):0}else if(p.i===NA){gesto(p,L.buff>9||L.choque?'fistup':'guard',9);p.eye=L.buff>0?3:0;p.mth=L.buff>0?7:0}else gesto(p,e&&e.k==='luz'||r?'staffup':'idle',12)}
 if(b&&L.tipo!=='chama'){if(b.cai>0){b.pos[1]=b.cai*b.cai*7;gesto(b,'guard')}else if(L.morre){if(b.vk)deita(b,dt,2.6);else{b.tilt-=dt*160;b.pos[0]+=dt*3;b.sc=Math.max(.02,b.sc-dt*1.7);gesto(b,'lie')}}else{let[n,r]=movimenta(b,L.choque?1.25:L.tipo==='ondas'&&!b.vk?.95:.85,-1,dt);if(L.ruina>0&&b.vk){n='vcharge';r=10;b.pos[0]+=(1.6-b.pos[0])*Math.min(1,dt*8)}if(L.rf>0&&b.vk||L.choque){n='vbeam';r=14}if(L.tipo==='doran'&&L.sol>.7&&L.sol<3.6)n='palm';if(L.tipo==='doran'&&L.sol>3.8)n='punch';gesto(b,n,r)}}
 if(b&&L.tipo==='chama'){gesto(b,'talk',5);b.pos[1]=.1*Math.sin(t*1.6)}}
function efeitos(t){const L=luta;if(!L||fala||L.tipo==='vila')return;if(L.tipo==='raid'){raidEfeitos(t);return}const a=L.a,b=L.b,e=L.esp;
 const bola=(p,c,k)=>{S3.glow(p,.2+.5*k,c,1.2);S3.glow(p,.1+.18*k,[1,1,1],1);S3.light(p,c,k,1.2)};
 if(L.tipo==='doran'&&L.sol&&vivo(a)&&vivo(b)){const p=S3.hand(a,1),q1=U.add(p,[0,.85,0]);if(L.sol<.8)bola(q1,C3[DO],L.sol/.8);else if(L.sol<2.2){const h=S3.hand(b);S3.beam(q1,U.mixv(q1,h,eo((L.sol-.8)/.2)),.16,C3[DO],t);S3.shield(b,C3[V],1,t)}return}
 if(L.choque&&vivo(L.k)&&vivo(b)){const f=L.choque.f,ha=S3.hand(L.k),hb=S3.hand(b),p=[-.7+1.4*cl(f)+Math.sin(t*6)*.08,1.35,(ha[2]+hb[2])/2];S3.beam(ha,p,.17,C3[K],t);S3.beam(hb,p,.17,C3[V],t+1);S3.glow(p,1.2+.2*Math.sin(t*40),[1,1,1],1);S3.burst(p,Math.random()<.5?C3[K]:C3[V],3,6,.04);S3.light(p,[1,1,1],1,2.4);S3.quake(calm?0:.02);return}
 if(e&&vivo(a)&&vivo(b)){if(e.k==='celeste'&&vivo(L.k)){const h=S3.hand(L.k);if(e.t<.85)bola(h,C3[K],e.t/.85);else if(e.t<1.8){const z=U.mixv(h,meio(b),eo((e.t-.85)/.15));S3.beam(h,z,.22*(1-cl((e.t-1.55)/.25)),C3[K],t);if(e.t>1)S3.burst(z,C3[K],3,5.5,.04)}}else if(e.k==='luz'&&vivo(L.pa)){const h=U.add(S3.hand(L.pa),[0,.85,0]);if(e.t<.75)bola(h,C3[DO],e.t/.75);else if(e.t<1.5){const z=U.mixv(h,meio(b),eo((e.t-.75)/.15));S3.beam(h,z,.17*(1-cl((e.t-1.3)/.2)),C3[DO],t);S3.burst(z,C3[DO],3,5,.04)}}}
 if(L.pa&&L.pa.atk&&L.pa.atk.raio&&vivo(L.pa)&&vivo(b)&&L.pa.atk.t>.18){const h=U.add(S3.hand(L.pa),[0,.85,0]);S3.strip(h,meio(b),.05,C3[DO],.9,6);S3.glow(h,.35,C3[DO],1)}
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
function barras(){if(vila){$('rHud').hidden=true;return}if(raid){raidBarras();return}const L=luta,on=!!L&&L.tipo!=='promessa'&&L.tipo!=='-';$('rHud').hidden=!on||!!fala;if(!on)return;let nA='Kael',nB='',a=1,b=1,tA='',tB='';
 if(L.tipo==='ondas'){a=L.hp/L.mx;b=L.vh/L.vm;tA=num(Math.max(0,L.hp));tB=num(Math.max(0,L.vh));nA=NOME[L.a.i];nB=L.b.vk?'Vorak':L.b.ch?'Robô capitão':'Robô Sentinela';if(L.choque){nB='Vorak';b=1-L.choque.f;a=L.choque.f;tA='Toque rápido!';tB=''}}
 else if(L.tipo==='pedra'){nB='Pedra de treino';b=1;tB=Math.min(100,L.n)+'/100';a=Math.min(1,L.n/100);tA='Socos'}
 else if(L.tipo==='doran'){nA='Doran';a=L.hp/100;nB='Vorak';b=L.vh/100;tA='Luz'+' '+Math.min(100,Math.floor(L.luz))+'%'}
 else if(L.tipo==='derrota'){a=L.hp/100;nB='Vorak';b=1;tA=String(Math.max(0,L.hp))}
 else if(L.tipo==='chama'){nA='Chama de Kael';a=L.f/100;tA=Math.min(100,Math.floor(L.f))+'%';nB='Centelha';b=L.f/100}
 $('rNa').textContent=nA;$('rNb').textContent=nB;$('rTa').textContent=tA;$('rTb').textContent=tB;largura('rBa1',a);largura('rBb1',b)}
let dicaT=0;function avisa(t){$('rDica').textContent=t;$('rDica').hidden=false;clearTimeout(dicaT);dicaT=setTimeout(()=>$('rDica').hidden=true,4200)}
let abaA='treino',qtd=1;
function aba(n){abaA=n;document.querySelector('.r-rol').scrollTop=0;for(const b of document.querySelectorAll('[data-aba]')){const on=b.dataset.aba===n;b.setAttribute('aria-selected',on);if(on){const t=b.parentElement;t.scrollLeft=b.offsetLeft-t.offsetLeft-t.clientWidth/2+b.offsetWidth/2}}for(const p of document.querySelectorAll('[data-pag]'))p.hidden=p.dataset.pag!==n;painel()}
for(const b of document.querySelectorAll('[data-aba]'))b.onclick=()=>aba(b.dataset.aba);
const preco=(k,n)=>{let l=s.up[k],t=0,c=0,ch=s.ch;while((n==='max'||c<n)&&l<M.max(k)&&c<500){const p=M.custo(k,l);if(n==='max'&&t+p>ch)break;t+=p;l++;c++}if(!c&&l<M.max(k))return[M.custo(k,l),1];return[t,c]};
const prox=k=>25-s.up[k]%25;
function painel(){const at=Math.max(s.max,s.cena);
 if(abaA==='treino'){const box=$('rUps');const v=UPS.filter(u=>at>=u[3]);if(box.childElementCount!==v.length){box.innerHTML=v.map(u=>'<button type="button" class="r-up" data-up="'+u[0]+'"><span><b>'+esc(u[1])+'</b><em></em><small>'+esc(u[2])+'</small><i></i></span><strong></strong></button>').join('');for(const b of box.children)b.onclick=()=>compra(b.dataset.up)}
  for(const b of box.children){const k=b.dataset.up,l=s.up[k],mx=l>=M.max(k),[p,n]=preco(k,qtd),ok=!mx&&s.ch>=p;b.querySelector('em').textContent='Nv.'+' '+l;b.querySelector('strong').innerHTML=mx?esc('Máximo'):'<u>'+num(p)+'</u><small>+'+n+'</small>';b.disabled=!ok;b.querySelector('i').textContent=k==='soco'?'Dano'+' '+num(M.dano(s))+' · '+'dobra em'+' '+prox(k):k==='vida'?'Vida'+' '+num(M.vida(s))+' · '+'dobra em'+' '+prox(k):k==='ritmo'?M.ritmo(s).toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+'golpes por segundo':k==='doran'?'+'+Math.round(12*l)+'%':k==='naia'?'+'+Math.round(12*l)+'%':'+'+Math.round(20*l)+'%'}
 }else if(abaA==='cartas')pagCartas();else if(abaA==='online')pagOnline();else if(abaA==='cidade')pagCidade();else if(abaA==='itens')pagItens();else if(abaA==='historia'){$('rCenas').innerHTML=CENAS.map((c,i)=>{const ok=i<s.cena||s.volta>1,ag=i===s.cena,ls=[...c.ini,...c.fim];return'<li class="'+(ag?'ag':ok?'ok':'no')+'"><div><b>'+(i+1)+'. '+(ok||ag?esc(c.n):'???')+'</b><span>'+(ok||ag?esc(c.d):esc('Continue a história para descobrir.'))+'</span></div>'+(ok&&ls.length?'<button type="button" data-rev="'+i+'">'+esc('Rever')+'</button>':ag?'<em>'+esc('Agora')+'</em>':'')+'</li>'}).join('');for(const b of $('rCenas').querySelectorAll('[data-rev]'))b.onclick=()=>rever(+b.dataset.rev)}
 else{const fim=CENAS[s.cena].tipo==='promessa';$('rPts').textContent=s.pts;const n={n:['Pela Naia','+50% de chama ganha'],m:['Pelo mestre','+50% de dano'],t:['Por todos eles','+50% de vida']};$('rPrs').innerHTML=Object.keys(n).map(k=>'<button type="button" class="r-up" data-pr="'+k+'"'+(s.pts<1?' disabled':'')+'><span><b>'+esc(n[k][0])+'</b><em>'+s.pr[k]+'</em><small>'+esc(n[k][1])+'</small></span><strong>'+esc('1 promessa')+'</strong></button>').join('');for(const b of $('rPrs').children)b.onclick=()=>{if(s.pts<1)return;s.pts--;s.pr[b.dataset.pr]++;toca('compra');painel();salvar()};$('rVolta').hidden=!fim||!!raid||!!vila;$('rPrT').textContent=fim?'Você terminou o episódio! Vorak vai voltar mais forte. Gaste as promessas e recomece: o treino volta do zero, as promessas ficam.':'Termine o episódio para ganhar promessas. Elas deixam Kael mais forte para sempre.'}
 pinturaUI()}
function compra(k){const[p,n]=preco(k,qtd);if(s.up[k]>=M.max(k)||s.ch<p)return;s.ch-=p;s.up[k]+=n;toca('compra');painel()}
function segura(){let t=0;$('rUps').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-up]');if(!b)return;clearInterval(t);const i=performance.now();t=setInterval(()=>{if(performance.now()-i>450)compra(b.dataset.up)},110)});for(const n of['pointerup','pointercancel','pointerleave'])addEventListener(n,()=>clearInterval(t),true)}segura();
for(const b of document.querySelectorAll('[data-q]'))b.onclick=()=>{qtd=b.dataset.q==='max'?'max':+b.dataset.q;for(const x of document.querySelectorAll('[data-q]'))x.setAttribute('aria-pressed',x===b);painel()};
let uCh='';function pinturaUI(){const c=num(s.ch);if(c!==uCh){uCh=c;$('rCh').textContent=c}const nv=pedidos(),cb=$('rCidB');cb.hidden=!nv;cb.textContent=nv;$('rItB').hidden=!eu.bau;$('rAuto').hidden=!!vila;if(vila){const n=vila.g.size;$('rCena').textContent='Cidade principal';$('rOnda').textContent=n?n+' '+(n===1?'pessoa aqui':'pessoas aqui'):'';$('rTx').textContent=s.onda?'+'+num(M.taxa(s,Math.max(1,s.onda-1))*.6)+'/s':'';vilaGolpes();return}if(raid&&raid.nv){$('rCena').textContent='Todos contra Vorak';$('rOnda').textContent='Nível'+' '+raid.nv;$('rTx').textContent='';raidGolpes();return}const cn=CENAS[nomeCena<0?s.cena:nomeCena];$('rCena').textContent=(s.volta>1?'Volta'+' '+s.volta+' · ':'')+cn.n;$('rOnda').textContent=cn.tipo==='ondas'&&s.onda&&nomeCena<0?'Onda'+' '+(s.onda-cn.de+1)+'/'+(cn.ate-cn.de+1):'';
 $('rTx').textContent=cn.tipo==='ondas'&&s.onda&&nomeCena<0?'+'+num(M.taxa(s,s.onda))+'/s':'';
 if(abaA==='treino')for(const b of $('rUps').children){const k=b.dataset.up,[p,n]=preco(k,qtd),mx=s.up[k]>=M.max(k);b.disabled=mx||s.ch<p;if(!mx&&qtd==='max')b.querySelector('strong').innerHTML='<u>'+num(p)+'</u><small>+'+n+'</small>'}
 const pt=$('rPtB');pt.hidden=!s.pts;pt.textContent=s.pts;const ql=$('rQuemL').querySelector('span');if(ql.textContent!==NOME[s.hr])ql.textContent=NOME[s.hr];golpes()}
function golpes(){if(vila){vilaGolpes();return}if(raid){raidGolpes();return}const at=Math.max(s.max,s.cena),box=$('rGol'),v=GOLPES.filter(g=>at>=g.de&&(!g.so||g.so.includes(s.cena))&&s.cena<6);const sg=v.map(g=>g.k).join();if(box.dataset.s!==sg){box.dataset.s=sg;box.innerHTML=v.map(g=>'<button type="button" data-g="'+g.k+'" style="--c:'+COR[g.i]+'"><span>'+esc(g.n)+'</span><small></small><i></i></button>').join('');for(const b of box.children)b.onclick=()=>usa(b.dataset.g,1)}
 for(const b of box.children){const g=GOLPES.find(x=>x.k===b.dataset.g),c=cds[g.k];b.disabled=!pode(g)||!!fala;b.querySelector('small').textContent=c>0?Math.ceil(c)+' s':'Pronto';b.querySelector('i').style.transform='scaleX('+cl(c/g.cd)+')'}$('rAuto').setAttribute('aria-pressed',!!s.auto)}
addEventListener('pagehide',()=>{if(vila&&vila.t)try{navigator.sendBeacon('/api/vila/sair',new Blob([JSON.stringify({t:vila.t})],{type:'application/json'}))}catch{}if(raid&&raid.t)try{navigator.sendBeacon('/api/raid/sair',new Blob([JSON.stringify({t:raid.t})],{type:'application/json'}))}catch{}});
$('rAuto').onclick=()=>{s.auto=s.auto?0:1;golpes();salvar()};
async function rever(i){if(ocupado||fala||raid)return;if(vila)vilaSai(true);const c=CENAS[i];ocupado=true;const g=luta;luta=null;barras();nomeCena=i;await contar([...c.ini,...c.fim]);nomeCena=-1;if(g)luta=g;ocupado=false;await monta2()}
async function monta2(){ocupado=true;await monta();ocupado=false;painel()}
$('rRecomeca').onclick=()=>modal('<h2>'+esc('Eu vou ficar mais forte. Eu prometo.')+'</h2><p>'+esc('O episódio recomeça, com Vorak e os robôs mais fortes. A chama e os treinos voltam do zero. As promessas ficam.')+'</p><div class="r-op"><button data-ok><b>'+esc('Recomeçar mais forte')+'</b></button><button data-no class="s">'+esc('Ainda não')+'</button></div>',m=>{m.querySelector('[data-no]').onclick=()=>m.close();m.querySelector('[data-ok]').onclick=()=>{m.close();s.volta++;s.ch=0;for(const k in s.up)s.up[k]=0;s.cena=0;s.onda=0;s.ini=0;s.max=0;aba('treino');salvar(true);entra()}});
function modal(h,f,preso){const m=$('rModal');m.innerHTML=h;m.oncancel=e=>{if(preso)e.preventDefault()};if(!m.open)m.showModal();f(m)}

/* ---------- quem luta ---------- */
const liberado=i=>i===K||(i===CE?Math.max(s.max,s.cena)>=5||s.volta>1:Math.max(s.max,s.cena)>=1||s.volta>1);
$('rQuemL').onclick=()=>modal('<h2>'+esc('Escolha quem luta')+'</h2><div class="r-her" role="group">'+[K,DO,NA,CE].map(i=>{const ok=liberado(i);return'<button type="button" data-h="'+i+'" aria-pressed="'+(s.hr===i)+'"'+(ok?'':' disabled')+'><img src="/cartas/'+IMG[i]+'.webp?v=1" alt=""><b>'+esc(NOME[i])+'</b><small>'+esc(ok?LUTA[i]:i===CE?'Libera na grande luta':'Libera no ataque')+'</small></button>'}).join('')+'</div><p class="r-nota">'+esc('Vale nas lutas contra os robôs e na grande luta. As outras cenas seguem o episódio.')+'</p><div class="r-op"><button data-no class="s">'+esc('Fechar')+'</button></div>',m=>{m.querySelector('[data-no]').onclick=()=>m.close();for(const b of m.querySelectorAll('[data-h]'))b.onclick=()=>{s.hr=heroi=+b.dataset.h;m.close();toca('sobe');salvar();painel();if(vila){if(vila.t)api('heroi',{t:vila.t,ch:s.hr===CE?0:s.hr}).catch(()=>{});return}if(!raid&&!fala&&!ocupado&&luta&&luta.tipo==='ondas')monta2()}});

/* ---------- cartas da loja ---------- */
const ingles=document.documentElement.lang==='en';let precos=null;
function pagCartas(){if(!precos){precos={};fetch('/api/loja').then(r=>r.json()).then(d=>{precos=d.itens||{};if(abaA==='cartas')painel()}).catch(()=>{})}
 const din=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});$('rCartas').innerHTML=CARTAS.map((c,i)=>{const meu=cartas.includes(i),p=precos['d'+(i+1)];return'<li class="'+(meu?'meu':'')+'"><img src="'+'/cartas/carta-'+(i+1)+'.webp?v=1" alt="" width="500" height="700" loading="lazy"><div><b>'+esc(c[0])+'</b><span>'+esc(c[1])+'</span><i>'+esc(c[2])+'</i></div>'+(meu?'<em>'+esc('Ativa')+'</em>':'<a href="'+(ingles?'/en':'/')+'?carta=d'+(i+1)+'#cartas">'+esc('Comprar')+(p?'<small>'+din(p.p)+'</small>':'')+'</a>')+'</li>'}).join('')}

/* ---------- online: todos contra Vorak ---------- */
const convite=((new URLSearchParams(location.search).get('sala')||'').toUpperCase().match(/^[A-Z0-9]{5}$/)||[''])[0];
let raid=null,pendente=false,heroi=K,onErro='',onAgora=null,onT=0;
const manda=(c,d)=>fetch('/api/raid/'+c,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.erro||'Não deu para conectar. Tente de novo.');return j});
async function raidEntra(modo,codigo){if(raid||ocupado||fala)return;if(vila)vilaSai(true);onErro='';raid={fase:'ligando'};luta=null;painel();barras();golpes();try{const j=await manda('entrar',{modo,codigo,i:heroi,dano:M.dano(s)});raid.t=j.t}catch(e){raid=null;onErro=e.message;painel();volta();return}
 const es=raid.es=new EventSource('/api/raid/eventos?t='+encodeURIComponent(raid.t));es.onmessage=e=>{if(raid&&raid.es===es)raidOuve(JSON.parse(e.data))};es.onerror=()=>{if(es.readyState===2&&raid&&raid.es===es){raidSai(true);onErro='A conexão caiu. Entre de novo.';painel()}}}
function volta(){if(luta||ocupado)return;if(pendente){pendente=false;entra()}else monta2()}
function raidSai(q,quieto){if(!raid)return;const r=raid;raid=null;if(r.es)r.es.close();if(r.t&&!q)manda('sair',{t:r.t}).catch(()=>{});luta=null;painel();if(!quieto)volta()}
async function raidOuve(d){const r=raid;if(d.e==='item'){if(d.cheia)avisa('Sua bolsa está cheia. Desmonte ou troque alguns itens.');else if(d.c){r.it=d.c;puxa();painel()}return}if(d.e==='sala'){r.fase='espera';r.sala=d;r.ate=d.ate?Date.now()+d.ate:0;painel();return}
 if(d.e==='inicio'){r.fase='luta';r.p=d.p;r.eu=d.eu;r.nv=d.nv;r.v=1;r.h=1;r.n=[0,0,0,0];r.df=[0,0,0,0];r.cd=0;r.so=0;r.ru=0;r.fim=null;r.it=null;r.q=0;r.meu=0;luta=null;ocupado=true;$('rVeu').hidden=false;await arma([V,...d.p.map(p=>p.i)],'arena');$('rVeu').hidden=true;ocupado=false;if(raid!==r)return;if(tem3)S3.clear();tema='arena';camK=null;pedra=null;
  const po=[[-.55,.35],[-1.2,-.75],[-1.95,.45],[-2.5,-.6]],ord=[d.eu,...[0,1,2,3].filter(k=>k!==d.eu)],L=luta={tipo:'raid',t:0,ev:[],h:[],fx:[]};ord.forEach((k,n)=>{const a=ator(d.p[k].i,po[n][0],82);a.pos[2]=po[n][1];a.eq=d.p[k].eq||[];a.bx=po[n][0];a.k=k;a.at=.3*n;a.ef=0;a.aura=0;if(a.i===CE)a.sc=.72;L.h[k]=a});L.a=L.h[d.eu];L.b=ator(V,1.55,-90);L.b.sc=1.22;L.b.aura=.7;L.b.vk=true;atores=[...L.h,L.b];musica('chefe');grito(V,'Enfim! Mostre o seu poder, garoto!');painel();barras();golpes();return}
 const L=luta;if(!L||L.tipo!=='raid')return;
 if(d.e==='s'){const x=meio(L.b);d.n.forEach((n,k)=>{const g=n-(r.n[k]||0);if(g>0&&(k===r.eu||g>40))solta(num(g),x,k===r.eu?'#fff':COR[r.p[k].i],g>90)});r.v=d.v;r.h=d.h;r.n=d.n;r.df=d.df;r.cd=d.cd;r.bf=d.bf;if(d.so>r.so){r.so=d.so;L.b.atk={t:0,n:'punch'};for(const a of L.h)a.hit=.35;toca('dor')}barras();raidGolpes();return}
 if(d.e==='g'){const a=L.h[d.k],i=r.p[d.k].i;a.ef=1.7;grito(i,{[K]:'Chama… Celeste!',[DO]:'Luz do Sol Nascente!',[NA]:'Vai, Kael!',[CE]:'Então… acenda.'}[i]);toca(i===K||i===DO?'raio':'sobe');if(tem3&&i===NA)S3.ring([-1.2,1.1,0],3,C3[NA],.8);return}
 if(d.e==='ruina'){r.ru=d.ms/1000;r.def=false;grito(V,'Ruína… Carmesim!');toca('carga');raidGolpes();return}
 if(d.e==='raio'){r.ru=0;L.rf=.9;L.dn=d.n;toca('boom');for(const a of L.h)a.hit=.8;if(tem3)S3.quake(calm?0:.14);avisa(d.n>=3?'Boa defesa! Quase ninguém sentiu.':d.n?'Defesa parcial. Toque em Defender na hora do raio!':'Ninguém defendeu. Toque em Defender na hora do raio!');raidGolpes();return}
 if(d.e==='saiu'){if(r.p[d.k])r.p[d.k].b=1;painel();return}
 if(d.e==='votos'){r.votos=d;painel();return}
 if(d.e==='expirou'){raidSai(true);return}
 if(d.e==='fim'){r.fase='fim';r.fim=d;r.votei=false;r.votos=null;r.ru=0;const min=d.win?Math.min(30,6+2*d.nv):2,w=s.onda||1,g=Math.max(50,M.taxa(s,Math.max(1,w-1))*60*min);s.ch+=g;r.g=g;const hj=new Date().toLocaleDateString('sv');r.pr=d.win&&s.dia!==hj;if(r.pr){s.dia=hj;s.pts++}if(d.win){r.v=0;grito(V,'Nada mal… garoto.');L.cai=.01;toca('boom');if(tem3){S3.burst(meio(L.b),C3[K],70,7,.05);S3.flashL(meio(L.b),[.6,.9,1],3,3,.7)}}else{L.perde=1;grito(V,'Era só isso?')}salvar(true);aba('online');barras();raidGolpes()}}
function raidToque(){const r=raid;if(r.fase!=='luta'||!luta||ocupado)return;const t=performance.now();toques=toques.filter(x=>t-x<1000);if(toques.length>=8)return;toques.push(t);r.q++;soca();toca('soco');if(tem3)fx(meio(luta.b),C3[r.p[r.eu].i])}
function raidPasso(dt){const r=raid,L=luta;if(baT>0&&(baT-=dt)<=0)$('rBa').hidden=true;s.tot+=dt;if(r.fase==='espera'&&r.ate){const n=Math.max(0,Math.ceil((r.ate-Date.now())/1000));if(n!==r.seg){r.seg=n;const e=$('rOnSeg');if(e)e.textContent=n}}if(!L||r.fase!=='luta')return;L.t+=dt;if(r.ru>0)r.ru-=dt;if(L.rf>0)L.rf-=dt;r.env=(r.env||0)+dt;if(r.env>.45){r.env=0;if(r.q){manda('toque',{t:r.t,n:r.q}).catch(()=>{});r.q=0}}
 for(const a of L.h){if(a.ef>0)a.ef-=dt;a.at-=dt;if(a.at<=0){a.at=1;if(!(a.ef>0)&&!(r.ru>0))a.atk={t:0,n:a.i===DO?'staffdn':GO[(Math.random()*4)|0]}}}}
function raidBarras(){const r=raid,on=r.fase==='luta'||r.fase==='fim';$('rHud').hidden=!on;if(!on)return;$('rNa').textContent='Grupo';$('rNb').textContent='Vorak';$('rTa').textContent=Math.max(0,Math.ceil(r.h*100))+'%';$('rTb').textContent=Math.max(0,Math.ceil(r.v*100))+'%';largura('rBa1',r.h);largura('rBb1',r.v)}
function raidGolpes(){const r=raid,box=$('rGol');if(!r)return;if(r.fase!=='luta'){if(box.dataset.s!=='-'){box.dataset.s='-';box.innerHTML=''}return}const i=r.p[r.eu].i;if(box.dataset.s!=='raid'+i){box.dataset.s='raid'+i;box.innerHTML='<button type="button" id="rEsp" style="--c:'+COR[i]+'"><span>'+esc(HER[i][0])+'</span><small></small><i></i></button><button type="button" id="rDef" style="--c:#ff5468"><span>'+esc('Defender')+'</span><small></small><i></i></button>';$('rEsp').onclick=()=>{if(raid)manda('golpe',{t:raid.t}).catch(()=>{})};$('rDef').onclick=()=>{if(raid&&raid.ru>0&&!raid.def){raid.def=true;manda('defender',{t:raid.t}).catch(()=>{});toca('compra');raidGolpes()}}}
 const e=$('rEsp'),d=$('rDef');e.disabled=r.cd>0;e.querySelector('small').textContent=r.cd>0?r.cd+' s':'Pronto';e.querySelector('i').style.transform='scaleX('+cl(r.cd/20)+')';d.disabled=!(r.ru>0)||r.def;d.classList.toggle('ja',r.ru>0&&!r.def);d.querySelector('small').textContent=r.def&&r.ru>0?'Defendendo':r.ru>0?'Agora!':'Espere o raio'}
const nomeP=(p,k,eu)=>k===eu?'Você':p.b?'Computador':'Jogador'+' '+(k+1);
function pagOnline(){const b=$('rOn'),r=raid;if(!r){b.innerHTML='<p class="r-txt">'+esc('Até 4 pessoas juntas contra Vorak. Se faltar gente, o computador completa o grupo.')+'</p><p class="r-ag" id="rOnAg"></p>'+(onErro?'<p class="r-erro" role="alert">'+esc(onErro)+'</p>':'')+'<div class="r-her" role="group" aria-label="'+esc('Escolha quem você vai ser')+'">'+[K,DO,NA,CE].map(i=>'<button type="button" data-h="'+i+'" aria-pressed="'+(i===heroi)+'"><img src="/cartas/'+IMG[i]+'.webp?v=1" alt=""><b>'+esc(NOME[i])+'</b><small>'+esc(HER[i][1])+'</small></button>').join('')+'</div><button type="button" class="r-go" data-o="rapida">'+esc('Jogar online')+'</button><button type="button" class="r-go s" data-o="criar">'+esc('Criar sala com amigos')+'</button><form class="r-cod"><label>'+esc('Código da sala')+'<input maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><button type="submit">'+esc('Entrar na sala')+'</button></form><p class="r-mini">'+esc('Para suas cartas valerem no online, entre na sua conta no site.')+'</p>';
  for(const x of b.querySelectorAll('[data-h]'))x.onclick=()=>{heroi=+x.dataset.h;painel()};for(const x of b.querySelectorAll('[data-o]'))x.onclick=()=>raidEntra(x.dataset.o);b.querySelector('form').onsubmit=e=>{e.preventDefault();const c=b.querySelector('input').value.trim();if(c)raidEntra('sala',c)};
  const ag=d=>{const e=$('rOnAg');if(e&&d)e.textContent=d.online?'Jogando online agora:'+' '+d.online:''};ag(onAgora);if(Date.now()-onT>8000){onT=Date.now();fetch('/api/raid/agora').then(x=>x.json()).then(d=>{onAgora=d;ag(d)}).catch(()=>{})}return}
 const sair='<button type="button" class="r-go s" data-x="sair">'+esc('Sair do online')+'</button>';
 if(r.fase==='ligando')b.innerHTML='<p class="r-txt">'+esc('Conectando…')+'</p>';
 else if(r.fase==='espera'){const a=r.sala;b.innerHTML=(a.cod?'<p class="r-txt">'+esc('Mande este código para seus amigos:')+'</p><p class="r-code">'+a.cod+'</p>':'<p class="r-txt">'+esc('Procurando pessoas… A luta começa em')+' <b id="rOnSeg">'+Math.max(0,Math.ceil((r.ate-Date.now())/1000))+'</b> s</p>')+'<ul class="r-gr">'+[0,1,2,3].map(k=>a.p[k]==null?'<li class="v">'+esc('Vaga livre')+'</li>':'<li><b style="color:'+COR[a.p[k]]+'">'+esc(NOME[a.p[k]])+'</b><span>'+nomeP({},k,a.eu)+'</span></li>').join('')+'</ul>'+(a.cod?'<button type="button" class="r-go s" data-x="link">'+esc('Compartilhar convite')+'</button>'+(a.dono?'<button type="button" class="r-go" data-x="comecar">'+esc('Começar a luta')+'</button>':'<p class="r-txt">'+esc('Quem criou a sala começa a luta.')+'</p>'):'')+sair}
 else{const f=r.fim;b.innerHTML=(f?'<h3 class="r-fim">'+esc(f.win?'Vorak recuou!':'Vorak venceu desta vez.')+'</h3><p class="r-txt">+'+num(r.g)+' '+esc('de chama')+(r.pr?' · '+esc('+1 promessa (primeira vitória do dia)'):'')+'</p>'+(r.it?'<div class="r-ganho">'+icone(r.it)+'<p><b>'+esc(NI[r.it])+'</b><span style="color:'+CJ[r.it[0]][1]+'">'+esc(CJ[r.it[0]][0])+'</span></p><button type="button" data-x="itens">'+esc('Ver itens')+'</button></div>':f.win&&!eu.conta?'<p class="r-mini">'+esc('Entre na sua conta para ganhar um item a cada vitória.')+'</p>':''):'<p class="r-txt">'+esc('Toque na arena para bater mais. Quando Vorak carregar o raio, toque em Defender.')+'</p>')+'<ul class="r-gr">'+r.p.map((p,k)=>'<li><b style="color:'+COR[p.i]+'">'+esc(NOME[p.i])+'</b><span>'+nomeP(p,k,r.eu)+'</span>'+(f?'<em>'+f.n[k]+'%</em>':'')+'</li>').join('')+'</ul>'+(f?(f?'<p class="r-mini">'+esc('A porcentagem é a parte do dano de cada um.')+'</p>':'')+'<button type="button" class="r-go" data-x="denovo"'+(r.votei?' disabled':'')+'>'+esc(r.votei?'Esperando o grupo…':f.win?'Próximo nível':'Tentar de novo')+(r.votos?' '+r.votos.sim+'/'+r.votos.de:'')+'</button>':'')+sair}
 for(const x of b.querySelectorAll('[data-x]'))x.onclick=()=>{const k=x.dataset.x;if(k==='sair')raidSai();else if(k==='itens')aba('itens');else if(k==='link')compartilha(r.sala.cod);else{if(k==='denovo'){r.votei=true;painel()}manda(k,{t:r.t}).catch(e=>avisa(e.message))}}}
function compartilha(c){const u=location.origin+(ingles?'/en/idle':'/idle')+'?sala='+c,t='Entre na minha sala contra Vorak:';if(navigator.share)navigator.share({text:t,url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>avisa('Link copiado')).catch(()=>avisa(u));else avisa(u)}
function raidDesenha(dt){const L=luta,r=raid||{},A=asp(),fv=34;let hw=2.75;if(A>1.5)hw=Math.max(hw,1.75*A);camera('r',[-.35+Math.sin(relogio*.22)*.4,1.6,Math.max(4.6,hw/(Math.tan(fv*Math.PI/360)*A))],[-.35,1.3,0],fv,dt,5);
 for(const a of L.h){a.hit=Math.max(0,a.hit-dt*5);a.eye=a.i===CE?0:1;a.mth=0;let n=a.i===CE?'idle':'guard',rt=13,x=a.bx;const i=a.i;if(L.perde&&humano(a)){gesto(a,'kneel',8);a.eye=2;continue}if(L.cai){gesto(a,'win',8);if(humano(a)){a.eye=3;a.mth=7}continue}
  if(a.atk){a.atk.t+=dt;n=a.atk.n;rt=32;x+=(a.k===r.eu?.45:.3)*Math.sin(cl(a.atk.t/.28)*Math.PI);if(a.atk.t>.28)a.atk=null}if(a.ef>0){n=i===K?'beam':i===DO?'staffup':i===NA?'fistup':'charge';rt=12}else if(r.ru>0&&r.df&&r.df[a.k]||r.ru>0&&a.k===r.eu&&r.def)n=i===DO?'staffdn':'protect';if(!humano(a)&&(n==='protect'))n='guard';a.aura=r.bf?.42:i===K||i===CE?.22:0;a.pos[0]+=(x-a.pos[0])*(1-Math.exp(-dt*16));gesto(a,n,rt)}
 const b=L.b;b.hit=Math.max(0,b.hit-dt*5);b.eye=1;b.mth=1;if(L.cai){L.cai+=dt;b.pos[0]+=dt*1.2;b.pos[1]+=dt*L.cai*2.2;gesto(b,'guard',8);b.aura=1.2}else if(L.perde)gesto(b,'vstand',6);else{let n='guard',x=1.55,rt=14;if(b.atk){b.atk.t+=dt;n='punch';rt=30;x-=.5*Math.sin(cl(b.atk.t/.35)*Math.PI);if(b.atk.t>.35)b.atk=null}if(r.ru>0){n='vcharge';rt=10;x=1.9}if(L.rf>0){n='vbeam';x=1.9}b.aura=r.ru>0?1.3:.7;b.pos[0]+=(x-b.pos[0])*(1-Math.exp(-dt*12));gesto(b,n,rt)}}
function raidEfeitos(t){const L=luta,r=raid;if(!r||!vivo(L.b))return;const b=L.b;for(const a of L.h){if(!vivo(a))continue;if(a.ef>.3&&(a.i===K||a.i===DO)){const h=a.i===DO?U.add(S3.hand(a),[0,.85,0]):S3.hand(a),z=U.mixv(h,meio(b),eo((1.7-a.ef)/.2));S3.beam(h,z,.17,C3[a.i],t);S3.burst(z,C3[a.i],2,5,.04)}if(a.ef>0&&a.i===CE)for(const o of L.h)if(vivo(o))S3.glow(meio(o),.8,C3[CE],.5*cl(a.ef));if(r.ru>0&&(r.df[a.k]||a.k===r.eu&&r.def))S3.shield(a,C3[a.i],.9,t)}
 const h=S3.hand(b);if(r.ru>0){const k=1-r.ru/3.2;S3.glow(h,.3+.7*k,C3[V],1.2);S3.glow(h,.12+.25*k,[1,1,1],1);S3.light(h,C3[V],k*1.3,1.5)}if(L.rf>0){const z=U.mixv(h,[-1.5,1.1,0],eo((.9-L.rf)/.2));S3.beam(h,z,.28,C3[V],t);S3.burst(z,C3[V],4,6,.05)}}

/* ---------- itens: o servidor guarda, aqui só mostra ---------- */
const PEC=['Cabeça','Armadura','Luvas','Botas','Arma'],CJ={a:['Comum','#b9a284'],b:['Incomum','#ff9d3c'],c:['Raro','#46d3c0'],d:['Épico','#ff5d78'],e:['Lendário','#8fd0ff']};
const NI={a1:'Faixa de treino',a2:'Colete de treino',a3:'Braceletes de treino',a4:'Botas de treino',a5:'Bastão de treino',b1:'Capacete de sucata',b2:'Armadura de sucata',b3:'Luvas de sucata',b4:'Botas de sucata',b5:'Martelo de sucata',c1:'Tiara da Guarda',c2:'Armadura da Guarda',c3:'Braçadeiras da Guarda',c4:'Botas da Guarda',c5:'Lança da Guarda',d1:'Chifres carmesins',d2:'Armadura carmesim',d3:'Garras carmesins',d4:'Botas carmesins',d5:'Espada carmesim',e1:'Coroa da Centelha',e2:'Armadura da Centelha',e3:'Braçadeiras da Centelha',e4:'Botas da Centelha',e5:'Espada da Centelha'};
const EFE=['de força nos golpes especiais','de vida','de velocidade nos golpes','de chama ganha','de dano'];
const efeito=c=>'+'+Math.round(M.BON[c[0]]*(c[1]==='3'?50:100))+'% '+EFE[c[1]-1];
const icone=(c,g)=>'<i class="r-ico'+(g?' '+g:'')+'" style="background-position:'+('abcde'.indexOf(c[0])*25)+'% '+((c[1]-1)*25)+'%;--r:'+CJ[c[0]][1]+'"></i>';
let eu={conta:false,itens:[],amigos:[],bloqueados:[]},euT=0,subV='conversa',vErro='';
const api=(c,d)=>fetch('/api/vila/'+c,d?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}:undefined).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.erro||'Não deu para conectar. Tente de novo.'),{st:r.status,apelido:j.apelido});return j});
function guarda(d){if(!d||!('conta'in d))return;eu={itens:[],amigos:[],bloqueados:[],...d};euT=Date.now();meuEq=eu.itens.filter(x=>x.eq).map(x=>x.c).sort();s.eq=meuEq;veste();if(ligado)painel()}
const puxa=()=>{euT=Date.now();return api('eu').then(guarda).catch(()=>{})};puxa();
function veste(){const L=luta;if(tem3&&L&&L.a&&L.a.i===s.hr&&L.tipo!=='raid'&&L.tipo!=='vila')L.a.eq=meuEq}
const contaLink=t=>'<a class="r-go" href="'+(ingles?'/en':'/')+'#conta">'+esc(t)+'</a>';
function pagItens(){const b=$('rItens');if(Date.now()-euT>15000)puxa();if(!eu.conta){b.innerHTML='<p class="r-txt">'+esc('Ganhe armaduras, armas e botas. Você equipa e seu personagem muda de visual na hora.')+'</p><div class="r-mos">'+['d2','e1','b5','c2','e5'].map(c=>icone(c)).join('')+'</div>'+contaLink('Entrar na conta para ganhar itens');return}
 const at=Object.fromEntries(eu.itens.filter(x=>x.eq).map(x=>[x.c[1],x]));
 b.innerHTML='<div class="r-slots">'+PEC.map((n,k)=>{const i=at[k+1];return'<button type="button"'+(i?' data-i="'+i.id+'"':' disabled')+'>'+(i?icone(i.c):'<i class="r-ico v"></i>')+'<small>'+esc(n)+'</small></button>'}).join('')+'</div>'+(s.hr===CE?'<p class="r-mini">'+esc('A Centelha usa os poderes dos itens, mas não muda de visual.')+'</p>':'')
 +'<button type="button" class="r-go'+(eu.bau?'':' s')+'" data-bau'+(eu.bau?'':' disabled')+'>'+esc(eu.bau?'Abrir o baú grátis de hoje':'Baú de hoje já aberto')+'</button><h3 class="r-h">'+esc('Bolsa')+' <small>'+eu.itens.length+'/60</small></h3>'
 +(eu.itens.length?'<div class="r-bolsa">'+eu.itens.map(i=>'<button type="button" data-i="'+i.id+'"'+(i.eq?' class="eq"':'')+' aria-label="'+esc(NI[i.c])+'">'+icone(i.c)+(i.eq?'<small>'+esc('Em uso')+'</small>':'')+'</button>').join('')+'</div>':'<p class="r-txt">'+esc('Sua bolsa está vazia. Abra o baú de hoje.')+'</p>')
 +'<p class="r-mini">'+esc('Cada vitória online também dá um item, até 12 por dia. Itens não são vendidos por dinheiro.')+'</p><p class="r-mini">'+esc('Chances: comum 45%, incomum 28%, raro 16%, épico 8%, lendário 3%.')+'</p>';
 for(const x of b.querySelectorAll('[data-i]'))x.onclick=()=>verItem(+x.dataset.i);const bb=b.querySelector('[data-bau]');bb.onclick=async()=>{bb.disabled=true;try{const d=await api('bau',{});guarda(d);ganhou(d.c)}catch(e){avisa(e.message);puxa()}}}
function ganhou(c){toca('sobe');modal('<p class="r-ey">'+esc('Você ganhou um item')+'</p><div class="r-grande">'+icone(c,'g')+'</div><h2>'+esc(NI[c])+'</h2><p><b style="color:'+CJ[c[0]][1]+'">'+esc(CJ[c[0]][0])+'</b> · '+esc(efeito(c))+'</p><div class="r-op"><button data-eq><b>'+esc('Equipar agora')+'</b></button><button data-no class="s">'+esc('Guardar')+'</button></div>',m=>{m.querySelector('[data-no]').onclick=()=>m.close();m.querySelector('[data-eq]').onclick=()=>{m.close();const i=eu.itens.find(x=>x.c===c&&!x.eq);if(i)mexe('equipar',i.id);else puxa()}})}
async function mexe(q,id){try{guarda(await api(q,{id}));toca(q==='equipar'?'sobe':'compra');return true}catch(e){avisa(e.message);puxa();return false}}
const sobras={a:4,b:8,c:20,d:45,e:120};
function verItem(id){const i=eu.itens.find(x=>x.id===id);if(!i)return;const g=Math.max(30,M.taxa(s,Math.max(1,s.onda||1))*60*sobras[i.c[0]]);modal('<div class="r-grande">'+icone(i.c,'g')+'</div><h2>'+esc(NI[i.c])+'</h2><p><b style="color:'+CJ[i.c[0]][1]+'">'+esc(CJ[i.c[0]][0])+'</b> · '+esc(PEC[i.c[1]-1])+' · '+esc(efeito(i.c))+'</p><div class="r-op"><button data-eq><b>'+esc(i.eq?'Tirar':'Equipar')+'</b></button>'+(i.eq?'':'<button data-de class="s"><b>'+esc('Desmontar')+'</b><span>+'+num(g)+' '+esc('de chama')+'</span></button>')+'<button data-no class="s">'+esc('Fechar')+'</button></div>',m=>{m.querySelector('[data-no]').onclick=()=>m.close();m.querySelector('[data-eq]').onclick=()=>{m.close();mexe('equipar',id)};const d=m.querySelector('[data-de]');let certo=false;if(d)d.onclick=async()=>{if(!certo&&'cde'.includes(i.c[0])){certo=true;d.querySelector('b').textContent='Toque de novo para desmontar';return}m.close();if(await mexe('desmontar',id)){s.ch+=g;salvar();painel()}}})}

/* ---------- cidade principal: todo mundo se vê ---------- */
let vila=null;const casas=S3&&S3.casas||[];
const nomeV=p=>p.n||'Visitante'+' '+p.v;
async function vilaEntra(de){if(vila||ocupado||fala)return;if(raid)raidSai(false,true);vErro='';const v=vila={fase:'ligando',g:new Map(),log:de&&de.log||[],tent:de?de.tent:0};luta=null;aba('cidade');barras();golpes();$('rVeu').hidden=false;
 try{const j=await api('entrar',{ch:s.hr===CE?0:s.hr});v.t=j.t;await arma([K,DO,NA],'dia')}catch(e){$('rVeu').hidden=true;if(vila===v){vila=null;vErro=e.message;painel();volta()}return}
 $('rVeu').hidden=true;if(vila!==v){api('sair',{t:v.t}).catch(()=>{});return}if(tem3)S3.clear();tema='dia';camK=null;pedra=null;$('rBa').hidden=true;luta={tipo:'vila',t:0,a:null};atores=[];musica('historia');
 const es=v.es=new EventSource('/api/vila/eventos?t='+encodeURIComponent(v.t));es.onmessage=e=>{if(vila&&vila.es===es)vilaOuve(JSON.parse(e.data))};es.onerror=()=>{if(es.readyState===2&&vila&&vila.es===es)vilaCai()};if(!de)puxa()}
function vilaFecha(){const v=vila;vila=null;if(v&&v.es)v.es.close();$('rNomes').innerHTML='';if(v&&v.tr){v.tr=null;$('rModal').close()}luta=null;atores=[];return v}
/* o servidor reiniciou ou a rede caiu: tenta voltar sozinho */
function vilaCai(){const v=vilaFecha();if(v.tent<4){v.tent++;avisa('Reconectando à cidade…');ocupado=true;setTimeout(()=>{ocupado=false;if(!vila&&!raid&&!luta)vilaEntra(v)},900*v.tent*v.tent)}else{vErro='A conexão caiu. Entre de novo.';painel();volta()}}
function vilaSai(quieto){const v=vilaFecha();if(v&&v.t)api('sair',{t:v.t}).catch(()=>{});painel();if(!quieto)volta()}
function poe(p){const v=vila,o=v.g.get(p.s);if(o){const mudou=o.ch!==p.ch;Object.assign(o,{n:p.n,v:p.v,c:p.c,ch:p.ch,eq:p.eq});if(mudou)o.a=null;else if(o.a)o.a.eq=p.eq;return o}const g={...p,X:p.x,Z:p.z,tx:p.x,tz:p.z,yaw:Math.random()*80-40,a:null,par:0};v.g.set(p.s,g);return g}
function vilaOuve(d){const v=vila;if(d.e==='mapa'){v.fase='dentro';v.tent=0;v.eu=d.eu;v.canal=d.canal;const vi=new Set(d.p.map(p=>p.s));for(const k of v.g.keys())if(!vi.has(k))v.g.delete(k);for(const p of d.p){const o=poe(p);if(p.s!==d.eu){o.tx=p.x;o.tz=p.z}}painel();return}
 if(d.e==='l'){let m=false;for(const x of d.m){const o=v.g.get(x.s);if(x.e==='vai'){if(o&&x.s!==v.eu){o.tx=x.x;o.tz=x.z;o.par=0;o.ge=null}}else if(x.e==='entra'||x.e==='muda'){poe(x.p);m=true}else if(x.e==='sai'){if(x.s!==v.eu)v.g.delete(x.s);m=true}else if(x.e==='gesto'){if(o){o.ge=x.k;o.gt=x.k==='senta'?1e9:3.2}}else if(x.e==='fala'){if(o){o.f=x.x;o.ft=3.5+x.x.length*.06}v.log.push([x.s,x.n,x.x]);if(v.log.length>60)v.log.shift();falas()}}if(m&&abaA==='cidade'&&subV==='gente')painel();if(m)conta();return}
 if(d.e==='amigos'){if(d.de)avisa(d.de+' '+'quer ser seu amigo');puxa();return}
 if(d.e==='msg'){toca('compra');if(v.pv&&v.pv.n===d.de&&$('rModal').open){v.pv.m.push({eu:false,txt:d.x});v.pv.pinta();api('mensagens?com='+encodeURIComponent(d.de)).catch(()=>{})}else{avisa(d.de+': '+d.x);puxa()}return}
 if(d.e==='troca'){v.tr=d;d.ate=Date.now()+d.espera;trocaTela();return}
 if(d.e==='trocafim'){v.tr=null;$('rModal').close();avisa(d.msg);if(d.feita)toca('sobe');puxa();return}
 if(d.e==='outro'){vilaFecha();vErro='Você entrou na cidade em outro aparelho.';painel();volta();return}
 if(d.e==='fora'){vilaFecha();vErro='Você ficou muito tempo parado e saiu da cidade.';painel();volta()}}
/* andar */
const anda=(x,z)=>{x=cl(x,-14,14);z=cl(z,-20,8);for(const[a,,b,,e]of casas){const dx=x-a,dz=z-b,d=Math.hypot(dx,dz),r=3.5*e;if(d<r){const k=r/(d||1);x=a+dx*k;z=b+dz*k}}return[x,z]};
function vaiPara(x,z){const v=vila,o=v&&v.g.get(v.eu);if(!o)return;[o.tx,o.tz]=anda(x,z);o.par=0;o.ge=null;v.mv=1;if(tem3)S3.ring([o.tx,.12,o.tz],.5,[.4,.85,1],.4)}
function vilaPasso(dt){const v=vila;s.tot+=dt;if(s.onda)s.ch+=M.taxa(s,Math.max(1,s.onda-1))*.6*dt;v.env=(v.env||0)+dt;const o=v.g.get(v.eu);if(v.mv&&v.env>.25&&o){v.env=0;v.mv=0;api('mover',{t:v.t,x:o.tx,z:o.tz}).catch(()=>{})}
 const tc=v.tc;if(o&&tc&&(tc.x||tc.z)){const n=Math.hypot(tc.x,tc.z);[o.tx,o.tz]=anda(o.X+tc.x/n*1.4,o.Z+tc.z/n*1.4);o.par=0;o.ge=null;v.mv=1}
 for(const p of v.g.values()){if(p.ft>0)p.ft-=dt;if(p.ge&&(p.gt-=dt)<=0)p.ge=null;const dx=p.tx-p.X,dz=p.tz-p.Z,d=Math.hypot(dx,dz);p.and=d>.06;if(!p.and)continue;const ps=Math.min(d,3.6*dt);let x=p.X+dx/d*ps,z=p.Z+dz/d*ps;const[a,b]=anda(x,z);if(Math.hypot(a-x,b-z)>.001){/* contorna a casa */const c=casas.reduce((m,c)=>Math.hypot(a-c[0],b-c[2])/c[4]<Math.hypot(a-m[0],b-m[2])/m[4]?c:m,casas[0]),rx=a-c[0],rz=b-c[2],sg=p.lado||(p.lado=rx*dz-rz*dx>=0?1:-1),n=Math.hypot(rx,rz);[x,z]=anda(a-rz/n*ps*sg,b+rx/n*ps*sg)}else p.lado=0;
  const an=Math.hypot(x-p.X,z-p.Z);p.par=an<ps*.2?p.par+dt:p.par+dt*.12;if(p.par>1.6&&d<1||p.par>3.5){p.X=p.tx;p.Z=p.tz;p.par=0;continue}if(an>1e-4){const y=Math.atan2(x-p.X,z-p.Z)*180/Math.PI;p.ay=y}p.X=x;p.Z=z}}
const etiquetas=new Map();
function vilaDesenha(dt){const v=vila,L=luta,o=v.g.get(v.eu);if(!o){atores=[];return}const A=asp(),k=A<.8?1.25:1;
 const tapa=casas.some(c=>c[2]>o.Z&&c[2]<o.Z+9&&Math.abs(c[0]-o.X)<3.6);camera('v',tapa?[o.X,10.5,o.Z+5.4]:[o.X*.96,5.1*k,o.Z+7.2*k],[o.X,.85,o.Z-(tapa?.6:.9)],42,dt,5);
 const d2=p=>(p.X-o.X)**2+(p.Z-o.Z)**2,perto=[...v.g.values()].filter(p=>p===o||Math.abs(p.X-o.X)<13&&p.Z-o.Z<5.5&&p.Z-o.Z>-17).sort((a,b)=>d2(a)-d2(b)),vis=perto.slice(0,q<1?8:13);atores=vis.map((p,n)=>{const a=p.a||(p.a=Object.assign(ator(p.ch,p.X,p.yaw),{eq:p.eq}));a.longe=n>4;a.pos[0]=p.X;a.pos[2]=p.Z;if(p.ay!=null){let e=((p.ay-p.yaw+540)%360)-180;p.yaw+=e*(1-Math.exp(-dt*11))}a.yaw=p.yaw;a.eye=0;a.mth=0;a.aura=0;a.hit=0;a.tilt=0;let y=0;
  if(p.and){a.passo=10;gesto(a,'walk',16)}else if(p.ge==='danca'){gesto(a,['fistup','hips','open','point'][Math.floor(relogio*2.4)%4],13);y=.1*Math.abs(Math.sin(relogio*7.5));a.yaw=p.yaw+Math.sin(relogio*3.8)*28;a.eye=3;a.mth=7}else if(p.ge==='forca'){gesto(a,'power',10);a.aura=1.2}else if(p.ge==='senta')gesto(a,'kneel',8);else if(p.ge==='oi'){gesto(a,'open',12);a.yaw=p.yaw;a.eye=3;a.mth=7}else gesto(a,p.ft>0?'talk':'idle',7);a.talk=p.ft>1;a.pos[1]+=(y-a.pos[1])*Math.min(1,dt*18);return a});L.a=o.a;
 v.ob=perto;v.nomT=(v.nomT||0)+1;if(tem3&&S3.cam.F)nomes(perto.slice(0,24))}
/* nome e balão de fala em cima da cabeça */
function nomes(ps){const b=$('rNomes'),vi=new Set;for(const p of ps){const r=S3.proj([p.X,(p.ch===NA?1.95:2.12)+(p.eq.some(c=>c[1]==='1')?.18:0),p.Z]);if(r.z<1||r.x<-.05||r.x>1.05||r.y<(p.ft>0?-.1:.12)||r.y>1.02)continue;vi.add(p.s);let e=etiquetas.get(p.s);if(!e||!e.isConnected){e=document.createElement('div');e.innerHTML='<p hidden></p><b></b>';etiquetas.set(p.s,e);b.append(e)}const t=nomeV(p);if(e._n!==t){e._n=t;e.lastChild.textContent=t}const cs=(p.s===vila.eu?'eu ':'')+(eu.amigos.some(f=>f.ok&&f.n===p.n)?'am':'');if(e.className!==cs)e.className=cs;const f=p.ft>0?p.f:'';if(e._f!==f){e._f=f;e.firstChild.hidden=!f;e.firstChild.textContent=f}e.style.transform='translate('+(r.x*cv.clientWidth).toFixed(1)+'px,'+(Math.max(r.y,f?.2:.13)*cv.clientHeight).toFixed(1)+'px) translate(-50%,-100%)';e.style.zIndex=f?99:Math.round(50-r.z)}
 for(const[k,e]of etiquetas)if(!vi.has(k)){e.remove();etiquetas.delete(k)}}
function vilaToque(e){const v=vila;if(!tem3||!v.ob||!S3.cam.F)return;const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,A=asp();let m=null,md=1;for(const p of v.ob){if(p.s===v.eu)continue;const a=S3.proj([p.X,1,p.Z]),h=S3.proj([p.X,2,p.Z]);if(a.z<1)continue;const alt=Math.abs(h.y-a.y),dd=Math.hypot((x-a.x)*A/Math.max(.045,alt*.75),(y-a.y)/Math.max(.07,alt*1.25));if(dd<md){md=dd;m=p}}if(m){menu(m);return}
 const c=S3.cam,n=U.norm(U.sub(c.at,c.eye)),R=U.norm([-n[2],0,n[0]]),up=[R[1]*n[2]-R[2]*n[1],R[2]*n[0]-R[0]*n[2],R[0]*n[1]-R[1]*n[0]],t=Math.tan(c.fov*Math.PI/360),dir=U.add(n,U.add(U.mul(R,(x*2-1)*t*A),U.mul(up,(1-y*2)*t)));if(dir[1]>-.02)return;const k=-c.eye[1]/dir[1];vaiPara(c.eye[0]+dir[0]*k,c.eye[2]+dir[2]*k)}
const TEC={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]},tecs=new Set;
const tecla=()=>{if(vila){let x=0,z=0;for(const t of tecs){x+=TEC[t][0];z+=TEC[t][1]}vila.tc={x,z}}};
addEventListener('keydown',e=>{if(vila&&TEC[e.code]&&!e.target.closest('input,dialog,[role=tab]')){e.preventDefault();tecs.add(e.code);tecla()}});addEventListener('keyup',e=>{if(tecs.delete(e.code))tecla()});addEventListener('blur',()=>{tecs.clear();tecla()});
const GES={oi:'Acenar',danca:'Dançar',forca:'Mostrar a chama',senta:'Ajoelhar'};
function vilaGolpes(){const b=$('rGol');if(b.dataset.s==='vila')return;b.dataset.s='vila';b.innerHTML=Object.keys(GES).map(k=>'<button type="button" data-ge="'+k+'" style="--c:#62d8ff"><span>'+esc(GES[k])+'</span></button>').join('');for(const x of b.children)x.onclick=()=>{if(vila)api('gesto',{t:vila.t,k:x.dataset.ge}).catch(e=>avisa(e.message))}}
/* painel da cidade */
const conta=()=>{const e=$('rGente');if(e&&vila)e.textContent=vila.g.size};
function falas(){const b=$('rLog');if(!b||!vila)return;const fim=b.scrollHeight-b.scrollTop-b.clientHeight<40;b.innerHTML=vila.log.length?vila.log.map(([i,n,x])=>'<li><button type="button" data-s="'+i+'" data-n="'+esc(n)+'">'+esc(n)+'</button> '+esc(x)+'</li>').join(''):'<li class="v">'+esc('Ninguém falou ainda. Diga oi!')+'</li>';for(const x of b.querySelectorAll('[data-s]'))x.onclick=()=>menu(vila.g.get(+x.dataset.s)||{s:0,n:x.dataset.n,c:1,ch:null,eq:[]});if(fim)b.scrollTop=1e6}
const pedidos=()=>eu.amigos.filter(f=>!f.ok&&!f.meu).length+eu.amigos.reduce((n,f)=>n+f.novas,0);
let agoraV=null,agoraT=0;
function pagCidade(){const b=$('rCid'),v=vila;if(v&&v.fase==='dentro'&&b.dataset.s===subV+(eu.perfil?1:0)+(eu.conta?1:0)&&subV==='conversa'){falas();conta();const n=pedidos(),a=b.querySelector('[data-v=amigos]');if(a)a.innerHTML=esc('Amigos')+(n?' <b class="r-nov">'+n+'</b>':'');return}b.dataset.s='';
 if(!v){b.innerHTML='<p class="r-txt">'+esc('Aqui todo mundo se vê. Ande pela aldeia, converse, faça amigos e troque itens.')+'</p><p class="r-ag" id="rCidAg"></p>'+(vErro?'<p class="r-erro" role="alert">'+esc(vErro)+'</p>':'')+'<button type="button" class="r-go" data-c>'+esc('Entrar na cidade')+'</button><p class="r-mini">'+esc(eu.conta?'A luta da história espera você voltar. Você continua ganhando chama.':'Dá para passear sem conta. Para conversar, fazer amigos e trocar, entre na sua conta.')+'</p>';b.querySelector('[data-c]').onclick=()=>vilaEntra();const ag=()=>{const e=$('rCidAg');if(e&&agoraV)e.textContent='Na cidade agora:'+' '+agoraV};ag();if(Date.now()-agoraT>8000){agoraT=Date.now();api('agora').then(d=>{agoraV=d.n;ag()}).catch(()=>{})}return}
 if(v.fase!=='dentro'){b.innerHTML='<p class="r-txt">'+esc('Conectando…')+'</p>';return}
 const ped=pedidos();
 b.innerHTML='<div class="r-q">'+[['conversa','Conversa'],['gente','Pessoas'],['amigos','Amigos']].map(([k,n])=>'<button type="button" data-v="'+k+'" aria-pressed="'+(subV===k)+'">'+esc(n)+(k==='gente'?' <span id="rGente">'+v.g.size+'</span>':k==='amigos'&&ped?' <b class="r-nov">'+ped+'</b>':'')+'</button>').join('')+'</div><div id="rSub"></div><button type="button" class="r-go s" data-sair>'+esc('Sair da cidade')+'</button>';
 for(const x of b.querySelectorAll('[data-v]'))x.onclick=()=>{subV=x.dataset.v;painel()};b.querySelector('[data-sair]').onclick=()=>vilaSai();const c=$('rSub');
 if(subV==='conversa'){b.dataset.s=subV+(eu.perfil?1:0)+(eu.conta?1:0);if(!eu.conta){c.innerHTML='<ul id="rLog" class="r-log"></ul>'+contaLink('Entrar na conta para conversar')}else if(!eu.perfil){c.innerHTML='<form class="r-nick"><label>'+esc('Seu apelido na cidade')+'<input maxlength="14" autocomplete="off" spellcheck="false" required></label><ul class="r-regras"><li>'+esc('Respeite todo mundo. Ofensa e assédio dão bloqueio.')+'</li><li>'+esc('Nunca passe telefone, endereço, escola, senha ou fotos.')+'</li><li>'+esc('As mensagens passam por um filtro e podem ser lidas pela equipe se houver denúncia.')+'</li></ul><label class="r-ck"><input type="checkbox" required> <span>'+esc('Aceito as regras. Tenho 15 anos ou mais, ou meu responsável autorizou.')+'</span></label><button class="r-go">'+esc('Começar a conversar')+'</button></form>';const f=c.querySelector('form');f.onsubmit=async e=>{e.preventDefault();try{guarda(await api('perfil',{t:v.t,nick:f.querySelector('input').value,regras:f.querySelector('[type=checkbox]').checked}));toca('sobe')}catch(x){avisa(x.message)}}}
  else{c.innerHTML='<form class="r-chat"><input maxlength="120" autocomplete="off" enterkeyhint="send" aria-label="'+esc('Mensagem para a cidade')+'" placeholder="'+esc('Fale com todo mundo…')+'"><button>'+esc('Enviar')+'</button></form><ul id="rLog" class="r-log"></ul>';const f=c.querySelector('form'),i=f.querySelector('input');f.onsubmit=async e=>{e.preventDefault();const t=i.value.trim();if(!t||f._o)return;f._o=1;try{await api('falar',{t:v.t,txt:t});i.value=''}catch(x){avisa(x.message)}f._o=0}}falas()}
 else if(subV==='gente'){c.innerHTML='<ul class="r-lista">'+[...v.g.values()].map(p=>'<li><img src="/cartas/'+IMG[p.ch]+'.webp?v=1" alt=""><b>'+esc(nomeV(p))+'</b>'+(p.s===v.eu?'<em>'+esc('Você')+'</em>':p.c?'<button type="button" data-s="'+p.s+'">'+esc('Ver')+'</button>':'<em>'+esc('Sem conta')+'</em>')+'</li>').join('')+'</ul>';for(const x of c.querySelectorAll('[data-s]'))x.onclick=()=>{const p=v.g.get(+x.dataset.s);if(p)menu(p)}}
 else if(!eu.conta)c.innerHTML='<p class="r-txt">'+esc('Amigos e mensagens ficam guardados na sua conta.')+'</p>'+contaLink('Entrar na conta');
 else{c.innerHTML=(eu.amigos.length?'<ul class="r-lista">'+eu.amigos.map((f,k)=>'<li>'+'<b>'+esc(f.n)+'<small class="'+(f.on?'on':'')+'">'+esc(f.ok?(f.on?'Na cidade':'Fora da cidade'):f.meu?'Esperando resposta':'Quer ser seu amigo')+'</small></b>'+(f.ok?'<button type="button" data-m="'+k+'">'+esc('Mensagem')+(f.novas?' <b class="r-nov">'+f.novas+'</b>':'')+'</button>':f.meu?'':'<button type="button" data-a="'+k+'">'+esc('Aceitar')+'</button>')+'<button type="button" class="x" data-x="'+k+'" aria-label="'+esc('Remover')+'">×</button></li>').join('')+'</ul>':'<p class="r-txt">'+esc('Toque em alguém na cidade para adicionar como amigo.')+'</p>')+(eu.bloqueados.length?'<h3 class="r-h">'+esc('Bloqueados')+'</h3><ul class="r-lista">'+eu.bloqueados.map((n,k)=>'<li><b>'+esc(n)+'</b><button type="button" data-d="'+k+'">'+esc('Desbloquear')+'</button></li>').join('')+'</ul>':'');
  const am=k=>eu.amigos[k].n,faz=(q,d)=>api(q,d).then(guarda).catch(e=>avisa(e.message));for(const x of c.querySelectorAll('[data-m]'))x.onclick=()=>privado(am(x.dataset.m));for(const x of c.querySelectorAll('[data-a]'))x.onclick=()=>faz('amigo',{com:am(x.dataset.a),acao:'aceitar'});for(const x of c.querySelectorAll('[data-x]'))x.onclick=()=>{if(x._c)faz('amigo',{com:am(x.dataset.x),acao:'remover'});else{x._c=1;x.textContent='Remover?'}};for(const x of c.querySelectorAll('[data-d]'))x.onclick=()=>faz('bloquear',{com:eu.bloqueados[x.dataset.d],acao:'tirar'})}}
/* outra pessoa */
function menu(p){const v=vila;if(!v||v.tr)return;if(p.s===v.eu)return;const f=eu.amigos.find(x=>x.n===p.n),aqui=v.g.has(p.s),pode=eu.conta&&eu.perfil;modal('<div class="r-quem">'+(p.ch!=null?'<img src="/cartas/'+IMG[p.ch]+'.webp?v=1" alt="">':'')+'<h2>'+esc(nomeV(p))+'</h2></div>'+(p.eq.length?'<div class="r-mos">'+p.eq.map(c=>icone(c)).join('')+'</div>':'')+(!p.c?'<p>'+esc('Está passeando sem conta, então não dá para conversar nem trocar.')+'</p>':!pode?'<p>'+esc(eu.conta?'Escolha seu apelido na aba Conversa para falar, adicionar e trocar.':'Entre na sua conta para falar, adicionar e trocar.')+'</p>':'')+'<div class="r-op">'+(p.c&&pode?(aqui?'<button data-k="troca"><b>'+esc('Trocar itens')+'</b></button>':'')+(f&&f.ok?'<button data-k="msg"'+(aqui?' class="s"':'')+'><b>'+esc('Mandar mensagem')+'</b></button>':f&&f.meu?'<button disabled class="s">'+esc('Pedido de amizade enviado')+'</button>':'<button data-k="amigo" class="s"><b>'+esc(f?'Aceitar amizade':'Adicionar como amigo')+'</b></button>')+'<div class="r-dois"><button data-k="bloq" class="s">'+esc('Bloquear')+'</button><button data-k="den" class="s">'+esc('Denunciar')+'</button></div>':'')+'<button data-no class="s">'+esc('Fechar')+'</button></div>',m=>{m.querySelector('[data-no]').onclick=()=>m.close();for(const x of m.querySelectorAll('[data-k]'))x.onclick=async()=>{const k=x.dataset.k;try{if(k==='msg'){m.close();privado(p.n)}else if(k==='den'){denuncia(p.n)}else if(k==='bloq'&&!x._c){x._c=1;x.textContent='Bloquear mesmo?'}else{m.close();if(k==='troca')await api('troca',{t:v.t,acao:'pedir',s:p.s});else if(k==='amigo'){guarda(await api('amigo',{com:p.n,acao:f?'aceitar':'pedir'}));avisa(f?'Agora vocês são amigos!':'Pedido de amizade enviado')}else{guarda(await api('bloquear',{com:p.n}));avisa('Pessoa bloqueada')}}}catch(e){avisa(e.message)}}})}
function denuncia(n){modal('<h2>'+esc('Denunciar')+' '+esc(n)+'</h2><p>'+esc('As últimas mensagens dessa pessoa vão junto para a equipe ver.')+'</p><div class="r-op">'+[['ofensa','Ofensa ou assédio'],['contato','Pediu dados pessoais ou contato'],['golpe','Golpe ou trapaça'],['outro','Outro motivo']].map(([k,t])=>'<button data-k="'+k+'">'+esc(t)+'</button>').join('')+'<button data-no class="s">'+esc('Cancelar')+'</button></div>',m=>{m.querySelector('[data-no]').onclick=()=>m.close();for(const x of m.querySelectorAll('[data-k]'))x.onclick=async()=>{m.close();try{avisa((await api('denunciar',{com:n,motivo:x.dataset.k})).msg)}catch(e){avisa(e.message)}}})}
async function privado(n){const v=vila;if(!v)return;let d;try{d=await api('mensagens?com='+encodeURIComponent(n))}catch(e){avisa(e.message);return}puxa();modal('<h2>'+esc(n)+'</h2><ul class="r-log pv"></ul><form class="r-chat"><input maxlength="120" autocomplete="off" enterkeyhint="send" aria-label="'+esc('Mensagem')+'" placeholder="'+esc('Mensagem')+'"><button>'+esc('Enviar')+'</button></form><div class="r-dois"><button data-k="den" class="s">'+esc('Denunciar')+'</button><button data-no class="s">'+esc('Fechar')+'</button></div><p class="r-nota" role="status"></p>',m=>{const l=m.querySelector('ul'),f=m.querySelector('form'),i=f.querySelector('input'),pv=v.pv={n,m:d.m,pinta(){l.innerHTML=pv.m.map(x=>'<li class="'+(x.eu?'eu':'')+'"><span>'+esc(x.txt)+'</span></li>').join('')||'<li class="v">'+esc('Nenhuma mensagem ainda.')+'</li>';l.scrollTop=1e6}};pv.pinta();m.querySelector('[data-no]').onclick=()=>{v.pv=null;m.close()};m.querySelector('[data-k]').onclick=()=>denuncia(n);f.onsubmit=async e=>{e.preventDefault();const t=i.value.trim(),no=m.querySelector('[role=status]');if(!t)return;try{const r=await api('mensagem',{com:n,txt:t});i.value='';no.textContent='';pv.m.push({eu:true,txt:r.x});pv.pinta()}catch(x){no.textContent=x.message}}})}
/* troca de itens */
function trocaTela(){const v=vila,T=v.tr,faz=d=>api('troca',{t:v.t,...d}).catch(e=>{const n=$('rModal').querySelector('[role=status]');if(n)n.textContent=e.message;else avisa(e.message)});v.pv=null;
 if(T.fase==='pedido'){modal('<h2>'+(T.pediu?esc('Esperando')+' '+esc(T.com)+'…':esc(T.com)+' '+esc('quer trocar itens com você'))+'</h2><div class="r-op">'+(T.pediu?'':'<button data-ok><b>'+esc('Aceitar')+'</b></button>')+'<button data-no class="s">'+esc(T.pediu?'Cancelar':'Agora não')+'</button></div><p class="r-nota" role="status"></p>',m=>{m.querySelector('[data-no]').onclick=()=>faz({acao:'cancelar'});const o=m.querySelector('[data-ok]');if(o)o.onclick=()=>faz({acao:'aceitar'})},true);if(!T.pediu)toca('sobe');return}
 const meus=T.meus.map(x=>x.id),lado=(t,L,ok)=>'<div class="'+(ok?'ok':'')+'"><small>'+esc(t)+'</small><div>'+(L.map(x=>'<span title="'+esc(NI[x.c])+'">'+icone(x.c)+'<em>'+esc(NI[x.c])+'</em></span>').join('')||'<em>'+esc('Nada ainda')+'</em>')+'</div><b>'+esc(ok?'Confirmado':'Escolhendo')+'</b></div>',livre=eu.itens.filter(x=>!x.eq),rol=$('rModal').querySelector('.r-bolsa');const y=rol?rol.scrollTop:0;
 modal('<h2>'+esc('Troca com')+' '+esc(T.com)+'</h2><div class="r-troca">'+lado('Você dá',T.meus,T.ok)+lado('Você recebe',T.dele,T.okDele)+'</div><h3 class="r-h">'+esc('Sua bolsa')+'</h3>'+(livre.length?'<div class="r-bolsa">'+livre.map(i=>'<button type="button" data-i="'+i.id+'" aria-pressed="'+meus.includes(i.id)+'" aria-label="'+esc(NI[i.c])+'">'+icone(i.c)+'</button>').join('')+'</div>':'<p>'+esc('Você não tem itens livres. Itens em uso precisam ser tirados antes.')+'</p>')+'<div class="r-op"><button data-ok'+(T.ok?' disabled':'')+'><b>'+esc(T.ok?'Esperando a outra pessoa':'Confirmar a troca')+'</b></button><button data-no class="s">'+esc('Cancelar')+'</button></div><p class="r-nota" role="status">'+esc('Se alguém mudar os itens, os dois precisam confirmar de novo.')+'</p>',m=>{const r=m.querySelector('.r-bolsa');if(r)r.scrollTop=y;m.querySelector('[data-no]').onclick=()=>faz({acao:'cancelar'});const o=m.querySelector('[data-ok]');o.onclick=()=>faz({acao:'confirmar'});const f=T.ate-Date.now();if(f>0&&!T.ok){o.disabled=true;setTimeout(()=>{if(o.isConnected)o.disabled=false},f)}for(const x of m.querySelectorAll('[data-i]'))x.onclick=()=>{const id=+x.dataset.i;faz({acao:'itens',ids:meus.includes(id)?meus.filter(z=>z!==id):[...meus,id]})}},true)}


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
if(temSave)abertura();if(convite){$('rCont').hidden=false;$('rCont').textContent='Convite para a sala'+' '+convite}
function ausente(seg){const c=CENAS[s.cena];if(seg<60||c.tipo!=='ondas'||!s.onda)return;const t=Math.min(seg,8*3600),g=M.taxa(s,Math.max(c.de,s.onda-1))*t*.6*(M.tem(s,9)?1.5:1);if(!(g>0))return;s.ch+=g;modal('<p class="r-ey">'+esc('Enquanto você estava fora')+'</p><h2>'+esc('Kael continuou treinando')+'</h2><p class="r-gan">+'+num(g)+'</p><p>'+esc('Tempo de treino:')+' '+tempo(t)+' '+(seg>8*3600?esc('(máximo de 8 horas)'):'')+'</p><div class="r-op"><button data-ok><b>'+esc('Continuar a luta')+'</b></button></div>',m=>{m.querySelector('[data-ok]').onclick=()=>m.close()})}
function comeca(tc,cid){if(ligado)return;heroi=s.hr;audio();if(tc&&podeCheia)entraCheia();ligado=true;$('rIni').hidden=true;$('rApp').hidden=false;const seg=(Date.now()-s.last)/1000;icones();if(window.solUso)solUso('duelo');aba('treino');ant=performance.now();if(!teste)requestAnimationFrame(quadro);if(convite){pendente=true;s.ct=cartas;s.eq=meuEq;aba('online');raidEntra('sala',convite);ausente(seg);return}if(cid){pendente=true;vilaEntra();return}entra().then(()=>ausente(seg))}
$('rIr').onclick=()=>comeca(true);$('rIr2').onclick=()=>comeca(false);$('rIr3').onclick=()=>comeca(true,true);
let saiu=0;document.addEventListener('visibilitychange',()=>{if(!ligado)return;if(document.hidden){saiu=Date.now();salvar(true);mus.pause()}else if(raid||vila){ant=performance.now();musica(musN||'chefe')}else{ant=performance.now();musica(musN||'historia');if(saiu&&!$('rModal').open&&!fala)ausente((Date.now()-saiu)/1000)}});
addEventListener('pagehide',()=>{if(ligado)salvar(true)});
const teste=document.body.dataset.test==='1';
if(teste)window.__r={get s(){return s},set s(v){s=limpa(v)},get luta(){return luta},get fala(){return fala},get ocupado(){return ocupado},get tem3(){return tem3},pinta,passo,segue,toque,usa,comeca,contar,entra,sai,H,CENAS,painel,aba,compra,ausente,choque,raidEntra,raidSai,vilaEntra,vilaSai,vaiPara,menu,privado,get vila(){return vila},get eu(){return eu},get eq(){return meuEq},set eq(v){meuEq=v;s.eq=v;veste()},anda,get raid(){return raid},set heroi(v){heroi=v},set cartas(v){cartas=v;s.ct=v}};
})();
