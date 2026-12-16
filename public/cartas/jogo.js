(()=>{'use strict';
const root=document.getElementById('solGame');if(!root)return;
// nome, raridade, cor, arquivo, ataque, defesa, energia, golpe final, cor do poder, altura na arena
const C=[['Kael','Lendária','#e9bc65','kael',8,5,4,'Chama Celeste','#62d8ff',1.02],['Vorak','Épica','#f67e91','vorak',5,8,4,'Ruína Carmesim','#ff3355',1.06],['Guardião do Templo','Épica','#bca7ff','guardiao',4,5,8,'Punho do Templo','#7ff0ff',1.08],['Centelha do Sol','Rara','#76ddeb','centelha',6,6,6,'Luz Viva','#9ff2ff',1.02],['Sol Partido','Especial','#f5c46e','solpartido',7,4,6,'Eclipse Partido','#ffc23d',1.12],['Robô Sentinela','Comum','#c3c7d2','robo',4,5,3,'Raio Rubro','#ff4b3a',.95],['Escorpião de Cristal','Comum','#c3c7d2','escorpiao',5,3,4,'Ferrão de Cristal','#7af5e2',.92],['Falcão de Zenth','Comum','#c3c7d2','falcao',4,3,5,'Mergulho Solar','#ffb03b',.8]];
const RARAS=[0,1,2,3,4],COMUNS=[5,6,7],MAXLV=5,COST={3:30,4:60},MOVES=['Ataque','Defesa','Energia'],KEY='sol-arena-v1';
const el=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const int=(v,max=1e9)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
let S={points:0,wins:0,owned:[0,1,2],lv:{},daily:'',som:true};
function load(){try{const v=JSON.parse(localStorage.getItem(KEY));if(!v)return;const own=Array.isArray(v.owned)?v.owned.filter(i=>int(i,C.length-1)):[];S={points:int(v.points)?v.points:0,wins:int(v.wins)?v.wins:0,owned:[...new Set([0,1,2,...own])],lv:{},daily:typeof v.daily==='string'?v.daily:'',som:v.som!==false};for(const i in v.lv||{})if(C[i]&&int(v.lv[i],MAXLV))S.lv[i]=v.lv[i]}catch{}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};load();
const lv=i=>S.lv[i]||1,stat=(i,m,mine)=>C[i][4+m]+(mine?Math.floor((lv(i)+1-m)/3):0);
const card=i=>'/cartas/carta-'+(i+1)+'.webp?v=1';
const rnd=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do crypto.getRandomValues(a);while(a[0]>=lim);return a[0]%n};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let sel=0,busy=false;

/* ---------- som ---------- */
let ac;const audio=()=>{if(!S.som)return null;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();return ac}catch{return null}};
function snd(f0,f1,d,vol,type,noise){const a=audio();if(!a)return;const t=a.currentTime,g=a.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);g.connect(a.destination);let s;if(noise){s=a.createBufferSource();const b=a.createBuffer(1,Math.ceil(a.sampleRate*d),a.sampleRate),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1;s.buffer=b;const l=a.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(f0,t);l.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(l);l.connect(g)}else{s=a.createOscillator();s.type=type||'sine';s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(g)}s.start(t);s.stop(t+d)}
const hitS=()=>{snd(2600,180,.22,.28,0,1);snd(150,45,.25,.35)},boomS=()=>{snd(1500,60,1,.4,0,1);snd(110,28,.9,.45)},riseS=()=>snd(90,620,.75,.07,'sawtooth'),whooS=()=>snd(700,2600,.28,.12,0,1),beamS=()=>{snd(3200,700,1.3,.12,0,1);snd(240,170,1.3,.06,'sawtooth')},shieldS=()=>snd(420,900,.5,.12,'triangle');

/* ---------- arena ---------- */
const cv=el('sgCanvas'),x=cv.getContext('2d');let W=1066,H=600,bg,dpr=1;
const IM={},loadIm=u=>IM[u]||(IM[u]=new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>{delete IM[u];no()};i.src=u}));
const SP={};
async function sprite(i){if(SP[i])return SP[i];const [im,cd]=await Promise.all([loadIm('/cartas/'+C[i][3]+'.webp?v=1'),loadIm(card(i))]);return SP[i]={im,card:cd}}
function size(){const r=cv.getBoundingClientRect();if(!r.width)return;dpr=Math.min(2,window.devicePixelRatio||1);const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(cv.width===w&&cv.height===h&&bg)return;cv.width=w;cv.height=h;H=600;W=600*r.width/r.height;bg=document.createElement('canvas');bg.width=w;bg.height=h;const g=bg.getContext('2d');g.scale(w/W,h/H);
 const s=g.createLinearGradient(0,0,0,460);s.addColorStop(0,'#1c1440');s.addColorStop(.5,'#7c2c5c');s.addColorStop(1,'#f08a44');g.fillStyle=s;g.fillRect(0,0,W,H);
 let q=7;const R=()=>(q=(q*16807)%2147483647)/2147483647;g.fillStyle='#fff';for(let i=0;i<60;i++){g.globalAlpha=R()*.7;g.fillRect(R()*W,R()*200,2,2)}g.globalAlpha=1;
 const cx=W/2,cy=250,sg=g.createRadialGradient(cx,cy,20,cx,cy,300);sg.addColorStop(0,'#ffe9a8');sg.addColorStop(.28,'#ffc45acc');sg.addColorStop(1,'#ff9a4a00');g.fillStyle=sg;g.fillRect(0,0,W,H);
 for(const d of[-1,1]){g.save();g.translate(cx+d*9,cy+d*5);g.beginPath();g.moveTo(22,-130);g.lineTo(-20,-30);g.lineTo(18,12);g.lineTo(-18,130);g.lineTo(d*200,130);g.lineTo(d*200,-130);g.closePath();g.clip();g.fillStyle='#fff0bd';g.beginPath();g.arc(0,0,92,0,7);g.fill();g.restore()}
 const mesa=(y,hm,c,c2)=>{let X=-40;while(X<W+40){const w=60+R()*120,h=30+R()*hm;if(Math.abs(X+w/2-cx)>70||hm<70){g.fillStyle=c;g.beginPath();g.moveTo(X-14,y);g.lineTo(X+6,y-h);g.lineTo(X+w-8,y-h+R()*10);g.lineTo(X+w+14,y);g.fill();g.fillStyle=c2;g.beginPath();g.moveTo(X+w*.6,y-h+4);g.lineTo(X+w-8,y-h+6);g.lineTo(X+w+14,y);g.lineTo(X+w*.66,y);g.fill()}X+=w+20+R()*60}};
 mesa(425,170,'#a04a48','#7c3346');mesa(452,60,'#6d2d40','#531f36');const f=g.createLinearGradient(0,440,0,600);f.addColorStop(0,'#c56a3c');f.addColorStop(1,'#3c1a2e');g.fillStyle=f;g.fillRect(0,448,W,160);g.strokeStyle='#4a1d2e88';g.lineWidth=3;for(let i=-9;i<10;i++){g.beginPath();g.moveTo(cx+i*55,450);g.lineTo(cx+i*190+R()*30,600);g.stroke()}for(const y of[468,498,545]){g.beginPath();g.moveTo(0,y+R()*6);g.lineTo(W,y+R()*6);g.stroke()}}
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,seg=(t,a,b)=>cl((t-a)/(b-a)),eo=t=>1-(1-t)**3,ei=t=>t*t*t,back=t=>1+2.7*(t-1)**3+1.7*(t-1)**2,mix=(a,b,t)=>a+(b-a)*t;
let parts=[],rings=[],shake=0,flash=0,flashC='#fff',texts=[];
function burst(X,Y,c,n,sp,sz=7){if(calm)n=n/3|0;for(let i=0;i<n;i++){const a=Math.random()*6.283,s=sp*(.25+Math.random());parts.push({x:X,y:Y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-sp*.15,l:1,d:1.3+Math.random()*1.7,s:sz*(.4+Math.random()),c:Math.random()<.35?'#fff':c})}}
const ring=(X,Y,c,r,d=.5)=>rings.push({x:X,y:Y,c,r,t:0,d}),quake=v=>{if(!calm)shake=Math.max(shake,v)},blink=(v,c='#fff')=>{flash=Math.max(flash,calm?v*.25:v);flashC=c},say=(X,Y,s,c,z=40,d=.9)=>texts.push({x:X,y:Y,s,c,z,d,t:0});
function txt(s,X,Y,z,c,a='center',max){x.font='800 '+z+'px "Arial Black",system-ui,sans-serif';x.textAlign=a;x.textBaseline='middle';x.lineJoin='round';x.lineWidth=z*.2;x.strokeStyle='#120b1e';x.strokeText(s,X,Y,max);x.fillStyle=c;x.fillText(s,X,Y,max)}
const T1=document.createElement('canvas'),T2=document.createElement('canvas'),g1=T1.getContext('2d'),g2=T2.getContext('2d');
/* lutador: fatias horizontais dão balanço ao corpo e ao cabelo */
function fighter(f,now){const s=f.s;if(!s||f.a<=0||f.sc<=0)return;const ph=H*.62*C[f.i][9]*f.sc*Math.min(1,W/760+.2),k=ph/s.im.height,pw=s.im.width*k;x.save();x.translate(f.x,f.y);x.rotate(f.r);x.scale(f.dir*f.sx,f.sy*(1+Math.sin(now*2.6+f.ph)*.009));
 const pad=60,q=cv.height/H,tw=Math.ceil((pw+pad*2)*q),th=Math.ceil((ph+4)*q);if(T1.width<tw||T1.height<th){T1.width=T2.width=Math.max(T1.width,tw);T1.height=T2.height=Math.max(T1.height,th)}
 g1.setTransform(1,0,0,1,0,0);g1.clearRect(0,0,T1.width,T1.height);g1.setTransform(q,0,0,q,0,0);const N=22,sh=s.im.height/N;for(let i=0;i<N;i++){const u=1-i/N,sw=(Math.sin(now*2.2+f.ph+u*2.3)*5+f.lean*34)*u*u;g1.drawImage(s.im,0,i*sh,s.im.width,sh+.6,pad+sw,i*sh*k,pw,sh*k+1.2)}
 const tint=c=>{g2.globalCompositeOperation='copy';g2.drawImage(T1,0,0);g2.globalCompositeOperation='source-in';g2.fillStyle=c;g2.fillRect(0,0,T2.width,T2.height)},put=(im,al,op,off=0)=>{x.globalAlpha=al;x.globalCompositeOperation=op;x.drawImage(im,0,0,tw,th,-pw/2-pad-off,-ph-off*1.2,pw+pad*2+off*2,ph+4+off*1.2)};
 if(f.aura>0){tint(C[f.i][8]);for(let i=3;i>0;i--)put(T2,f.aura*f.a*.2,'lighter',i*7+Math.sin(now*22+i)*2.5)}
 put(T1,f.a,'source-over');if(f.hit>0){tint('#fff');put(T2,f.hit*f.a*(calm?.3:.8),'source-over')}x.restore()}
function cardD(im,X,Y,h,sx,a){if(a<=0)return;x.save();x.globalAlpha=a;x.translate(X,Y);x.scale(sx,1);x.shadowColor='#000a';x.shadowBlur=18;x.drawImage(im,-h*5/14,-h/2,h*5/7,h);x.restore()}
function beam(X0,Y0,X1,Y1,w,c,now){const dx=X1-X0,dy=Y1-Y0,l=Math.hypot(dx,dy);x.save();x.translate(X0,Y0);x.rotate(Math.atan2(dy,dx));x.lineCap='round';for(const[q,cc,al]of[[2.6,c,.28],[1.7,c,.6],[1.15,c,1],[.5,'#fff',1]]){x.globalAlpha=al;x.strokeStyle=cc;x.lineWidth=w*q*(1+Math.sin(now*46)*.07);x.beginPath();x.moveTo(0,0);for(let i=1;i<=12;i++)x.lineTo(l*i/12,Math.sin(i*1.7-now*32)*w*.12*Math.min(1,12-i));x.stroke()}x.fillStyle='#fff';x.globalAlpha=.9;x.beginPath();x.arc(0,0,w*.8,0,7);x.fill();x.restore()}
function shield(X,Y,r,c,a,now){if(a<=0)return;x.save();x.translate(X,Y);x.globalCompositeOperation='lighter';const g=x.createRadialGradient(0,0,r*.4,0,0,r);g.addColorStop(0,c+'00');g.addColorStop(1,c+'99');x.globalAlpha=a;x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=4;x.stroke();x.strokeStyle=c;x.lineWidth=3;x.rotate(now*.8);for(const q of[.94,.66]){x.beginPath();for(let i=0;i<=6;i++)x.lineTo(Math.cos(i*1.0472)*r*q,Math.sin(i*1.0472)*r*q);x.stroke()}x.restore()}
function plate(left,i,hp,mine,a){if(a<=0)return;const w=Math.min(330,W/2-26),X=left?16:W-16-w,n=C[i][0]+(mine&&lv(i)>1?' · Nv '+lv(i):'');x.save();x.globalAlpha=a;x.translate(0,(1-a)*-40);const top=W<760?64:18;x.fillStyle='#0b0a17dd';x.beginPath();x.roundRect(X,top,w,56,10);x.fill();x.strokeStyle=C[i][2];x.lineWidth=2;x.stroke();x.fillStyle='#fff';x.font='800 '+(W<760?21:19)+'px system-ui,sans-serif';x.textAlign=left?'left':'right';x.textBaseline='middle';x.fillText(n,left?X+12:X+w-12,top+18,w-24);x.fillStyle='#ffffff2b';x.fillRect(X+12,top+35,w-24,11);x.fillStyle=hp>.5?'#63e08a':hp>.22?'#ffc94d':'#ff5a5a';const b=(w-24)*cl(hp);x.fillRect(left?X+12:X+w-12-b,top+35,b,11);x.restore()}
let fight=null,idle=null;const mk=(i,dir,s)=>({i,dir,s,x:0,y:H+6,sc:1,sx:1,sy:1,r:0,a:1,hit:0,aura:0,lean:0,ph:dir>0?0:2,hp:1,thp:1});
const home=d=>d>0?Math.max(W*.24,120):Math.min(W*.76,W-120);
const T={flip:.75,out:1.25,charge:2.1,clash:2.9,fin:4.75,end:6.1};
function start(i,j,m,n,res,done){size();const A=mk(i,1,SP[i]),B=mk(j,-1,SP[j]);fight={A,B,m,n,res,t:0,done,ev:events(A,B,m,n,res),k:0,back:null};parts=[];rings=[];texts=[];loadIm('/cartas/verso.webp?v=1').then(v=>{if(fight)fight.back=v}).catch(()=>{})}
function strike(f,g,dmg,X,big){const Y=H*.6;g.hit=1;g.thp=Math.max(0,g.thp-dmg);burst(X,Y+(Math.random()-.5)*90,C[f.i][8],big?46:20,big?760:430);ring(X,Y,C[f.i][8],big?260:130);quake(big?20:9);hitS();if(dmg)say(g.x,H*.4,'-'+Math.round(dmg*100),'#ffd84d',big?58:42)}
function events(A,B,m,n,res){const E=[],at=(t,f)=>E.push([t,f]),mid=W/2,w=res>=0?A:B,l=res>=0?B:A,wm=res>=0?m:n,lm=res>=0?n:m;
 at(.02,whooS);at(T.flip,()=>{ring(home(-1),H*.52,C[B.i][2],150)});at(T.out,()=>{riseS();for(const f of[A,B]){burst(f.x,H*.55,C[f.i][8],38,560);ring(f.x,H*.55,C[f.i][8],300,.6)}blink(.45);quake(9)});
 at(T.charge,()=>{riseS();say(A.x,H*.3,MOVES[m].toUpperCase()+'!','#fff',W<760?38:46,1);say(B.x,H*.3,MOVES[n].toUpperCase()+'!','#fff',W<760?38:46,1)});
 const c=T.clash;
 if(m===0&&n===0)for(let i=0;i<5;i++)at(c+.28+i*.27,()=>strike(i%2?A:B,i%2?B:A,.07,mid+(i%2?24:-24)));
 else if(m===2&&n===2){at(c+.1,beamS);for(let i=0;i<5;i++)at(c+.35+i*.25,()=>{burst(mid,H*.6,i%2?C[A.i][8]:C[B.i][8],18,560);quake(8)});at(c+1.6,()=>{A.thp-=.15;B.thp-=.15;A.hit=B.hit=1;hitS()})}
 else if(m===1&&n===1){at(c,shieldS);for(let i=0;i<3;i++)at(c+.4+i*.42,()=>{ring(mid,H*.6,'#fff',200);burst(mid,H*.6,'#fff',16,420);quake(9);hitS();A.thp-=.04;B.thp-=.04})}
 else if(wm===1){at(c,shieldS);for(let i=0;i<3;i++)at(c+.35+i*.42,()=>{const X=w.x+w.dir*115;burst(X,H*.6,C[w.i][8],22,480);ring(X,H*.6,C[w.i][8],130);l.hit=.8;l.thp-=.09;quake(8);hitS()})}
 else if(wm===0){at(c,beamS);at(c+.75,()=>{strike(w,l,.2,l.x-w.dir*-70)});at(c+1.1,()=>strike(w,l,.14,l.x+w.dir*-50))}
 else{at(c,()=>{shieldS();beamS()});at(c+1.0,()=>{ring(l.x,H*.58,'#fff',240);burst(l.x,H*.58,C[l.i][8],60,620,11);strike(w,l,.28,l.x,0);snd(5000,900,.5,.2,0,1)})}
 if(res){at(T.fin-.25,()=>{riseS();say(mid,H*.24,C[w.i][7].toUpperCase()+'!',C[w.i][8],W<760?44:62,1.25)});at(T.fin+.42,()=>{strike(w,l,1,l.x,1);boomS();blink(.8,C[w.i][8]);burst(l.x,H*.6,C[w.i][8],90,900,12);ring(l.x,H*.6,'#fff',420,.8);quake(30)})}
 else at(T.fin+.1,()=>{boomS();blink(.6);burst(mid,H*.6,'#ffd27a',80,820,10);ring(mid,H*.6,'#fff',420,.8);quake(22);A.hit=B.hit=1;A.thp=B.thp=Math.min(A.thp,.4)});
 at(T.end,()=>{if(res>0){snd(523,523,.16,.12,'triangle');setTimeout(()=>snd(659,659,.16,.12,'triangle'),130);setTimeout(()=>snd(1046,1046,.45,.14,'triangle'),260)}else snd(300,150,.6,.1,'triangle')});
 return E.sort((a,b)=>a[0]-b[0])}
function pose(F){const{A,B,m,n,res}=F,t=F.t,mid=W/2,c=T.clash,O=eo(seg(t,T.out,T.out+.5));
 for(const f of[A,B]){f.x=home(f.dir);f.y=H+6;f.r=0;f.sx=f.sy=1;f.lean=0;f.a=1;f.sc=t<T.out?0:mix(.35,1,back(seg(t,T.out,T.out+.45)));f.y=mix(H*.86,H+6,O);f.aura=seg(t,T.charge,T.charge+.4)*(1-seg(t,T.end,T.end+.6)*.6)}
 const dash=(f,to,a,b,d)=>{const u=eo(seg(t,a,b))*(1-eo(seg(t,b+d,b+d+.28)));f.x=mix(f.x,to,u);f.lean=u*1.1*(seg(t,b+d,b+d+.1)<1?1:0);f.r=f.dir*.1*u};
 if(t>c&&t<T.fin-.05){const gap=Math.min(110,W*.14),jab=(f,q)=>{const u=Math.sin(((t-c)*3.7+q)*Math.PI);f.x+=f.dir*u*26;f.sx=1+Math.abs(u)*.05};
  if(m===0&&n===0){dash(A,mid-gap,c,c+.25,1.25);dash(B,mid+gap,c,c+.25,1.25);jab(A,0);jab(B,1)}
  else if(m===1&&n===1){dash(A,mid-gap*1.35,c,c+.35,1.15);dash(B,mid+gap*1.35,c,c+.35,1.15);jab(A,0);jab(B,0)}
  else{const att=m===0?A:n===0?B:null;if(att){const o=att===A?B:A,om=att===A?n:m;if(om===1){dash(att,o.x+o.dir*gap*1.65,c,c+.3,1.1);jab(att,0)}else dash(att,o.x+o.dir*gap*1.15,c+.25,c+.72,.55)}}}
 if(res){const w=res>0?A:B,l=res>0?B:A,a=T.fin;const u=eo(seg(t,a,a+.38))*(1-eo(seg(t,a+.75,a+1.15)));w.x=mix(w.x,l.x-w.dir*Math.min(130,W*.17),u);w.lean+=u*1.3;w.r=w.dir*.13*u;w.sc*=1+.1*u;
  const k=seg(t,a+.42,a+1.35);if(k>0){l.x+=w.dir*eo(k)*W*.2;l.y-=Math.sin(k*Math.PI)*70;l.r=w.dir*k*.75;l.a=1-ei(k);if(k<1&&Math.random()<.8)burst(l.x,H*.65+(Math.random()-.5)*200,C[l.i][8],3,170,8)}
  const v=eo(seg(t,T.end-.15,T.end+.5));w.x=mix(w.x,mid,v*(W<760?1:.75));w.sc*=1+.1*v}
 else{const k=eo(seg(t,T.fin+.1,T.fin+.6))*(1-seg(t,T.end,T.end+.5));A.x-=k*40;B.x+=k*40;A.r=-k*.12;B.r=k*.12}}
function frameFight(F,dt,now){F.t+=dt;pose(F);while(F.k<F.ev.length&&F.ev[F.k][0]<=F.t)F.ev[F.k++][1]();const{A,B,m,n}=F,t=F.t,c=T.clash,Y=H*.58;
 for(const f of[A,B])f.hp+=(f.thp-f.hp)*Math.min(1,dt*9);
 const ch=H*.56*Math.min(1,W/700),fa=1-seg(t,T.out,T.out+.35);if(fa>0){const s=eo(seg(t,0,.5)),g=1+seg(t,T.out-.25,T.out)*.1,sh=t>T.out-.4&&t<T.out&&!calm?Math.sin(t*90)*5:0;cardD(A.s.card,mix(-200,home(1),s)+sh,H*.55,ch*g,1,fa);const p=seg(t,T.flip-.1,T.flip+.25);const im=p<.5?F.back:B.s.card;if(im)cardD(im,mix(W+200,home(-1),s)-sh,H*.55,ch*g,Math.max(.02,Math.abs(Math.cos(p*Math.PI))),fa)}
 const lo=F.res>0?B:A;fighter(lo,now);fighter(lo===A?B:A,now);
 const on=(a,b)=>t>c+a&&t<c+b;
 const hand=f=>[f.x+f.dir*Math.min(95,W*.12),Y];
 if(m===2&&n===2&&on(.05,1.75)){const g=eo(seg(t,c+.05,c+.35)),q=W/2+Math.sin(t*5)*W*.05+(F.res||0)*seg(t,c+1,c+1.7)*W*.08,a=hand(A),b=hand(B);beam(...a,mix(a[0],q,g),Y,24,C[A.i][8],now);beam(...b,mix(b[0],q,g),Y,24,C[B.i][8],now+1);if(g===1){x.save();x.globalCompositeOperation='lighter';x.fillStyle='#fff';x.shadowColor='#fff';x.shadowBlur=40;x.beginPath();x.arc(q,Y,36+Math.sin(now*40)*7,0,7);x.fill();x.restore()}}
 else for(const[f,fm,o,om]of[[A,m,B,n],[B,n,A,m]]){
  if(fm===1&&on(-.1,om===2?1.0:1.65))shield(f.x,Y,Math.min(170,W*.2)*back(seg(t,c-.1,c+.2)),C[f.i][8],.9,now);
  if(fm===2&&on(.05,om===0?.74:1.5)){const g=eo(seg(t,c+.05,c+.35)),a=hand(f),e=om===1&&t<c+1?o.x+o.dir*Math.min(165,W*.19):om===0?o.x+o.dir*60:o.x;beam(...a,mix(a[0],e,g),Y,26,C[f.i][8],now);if(g===1&&Math.random()<.6)burst(e,Y,C[f.i][8],4,360)}}
 const pa=seg(t,T.out+.2,T.out+.6);plate(true,A.i,A.hp,true,pa);plate(false,B.i,B.hp,false,pa);
 if(t>T.end){const u=back(seg(t,T.end,T.end+.35)),s=F.res>0?'VITÓRIA!':F.res<0?'DERROTA':'EMPATE!';txt(s,W/2,H*(W<760?.28:.23),(W<760?76:96)*u,F.res>0?'#ffd54d':F.res<0?'#ff8794':'#dfe6ff');if(F.done&&t>T.end+.5){const d=F.done;F.done=null;d()}}}
function fx(dt){for(const p of parts){p.l-=dt*p.d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-dt*2.4;p.vy=p.vy*(1-dt*2.4)+260*dt}parts=parts.filter(p=>p.l>0).slice(-420);x.save();x.globalCompositeOperation='lighter';for(const p of parts){x.globalAlpha=cl(p.l);x.strokeStyle=p.c;x.lineWidth=p.s*p.l;x.lineCap='round';x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);x.stroke()}
 for(const r of rings){r.t+=dt/r.d;const u=eo(cl(r.t));x.globalAlpha=1-cl(r.t);x.strokeStyle=r.c;x.lineWidth=16*(1-u)+2;x.beginPath();x.ellipse(r.x,r.y,r.r*u,r.r*u*.8,0,0,7);x.stroke()}rings=rings.filter(r=>r.t<1);x.restore();
 for(const s of texts){s.t+=dt/s.d;x.save();x.globalAlpha=1-seg(s.t,.7,1);txt(s.s,cl(s.x,W<760?110:150,W-(W<760?110:150)),s.y-s.t*26,s.z*back(seg(s.t,0,.2)),s.c,'center',W-30);x.restore()}texts=texts.filter(s=>s.t<1)}
let last=0,seen=false,raf=0;
function loop(ms){raf=0;const now=ms/1000,dt=Math.min(.04,now-last||.016);last=now;step(dt,now);if(seen&&!document.hidden)raf=requestAnimationFrame(loop)}
function step(dt,now){size();if(!bg)return;x.setTransform(1,0,0,1,0,0);x.drawImage(bg,0,0);x.setTransform(cv.width/W,0,0,cv.height/H,0,0);shake*=Math.exp(-dt*7);if(shake>.4)x.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
 if(fight){for(const f of[fight.A,fight.B])f.hit=Math.max(0,f.hit-dt*5);frameFight(fight,dt,now)}
 else if(idle&&SP[idle.i]){idle.s=SP[idle.i];idle.x=home(1);idle.y=H+6;idle.aura=.5;idle.sc=Math.min(1,idle.sc+dt*3);fighter(idle,now);const h=H*.5*Math.min(1,W/700);if(idle.back)cardD(idle.back,home(-1),H*.56+Math.sin(now*1.6)*7,h,1,1);txt('VS',W/2,H*.5,W<760?50:70,'#fff')}
 fx(dt);if(flash>.02){x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=Math.min(.75,flash);x.fillStyle=flashC;x.fillRect(0,0,cv.width,cv.height);x.restore();flash*=Math.exp(-dt*6)}}
const kick=()=>{if(seen&&!document.hidden&&!raf)raf=requestAnimationFrame(loop)};
new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen){preload();kick()}},{rootMargin:'200px'}).observe(cv);document.addEventListener('visibilitychange',kick);
let pre=false;function preload(){if(pre)return;pre=true;setIdle()}
function setIdle(){fight=null;const me=idle={...mk(sel,1,null),sc:.8};sprite(sel).catch(()=>{});loadIm('/cartas/verso.webp?v=1').then(v=>me.back=v).catch(()=>{})}

/* ---------- interface ---------- */
const btn=[...root.querySelectorAll('[data-solmove]')];
function refresh(){el('solPoints').textContent=S.points+' centelhas';el('solWins').textContent=S.wins+(S.wins===1?' vitória':' vitórias');
 el('sgDeck').replaceChildren(...C.map((c,i)=>{const own=S.owned.includes(i),b=document.createElement('button'),im=new Image,n=document.createElement('span'),e=document.createElement('em');b.type='button';b.className='sg-card'+(own?'':' locked');b.disabled=busy||!own;b.setAttribute('aria-pressed',String(i===sel));im.src=card(i);im.alt='';im.loading='lazy';n.textContent=c[0];e.textContent=own?'Nível '+lv(i)+(lv(i)>=MAXLV?' (máx.)':''):i in COST?COST[i]+' centelhas ou bônus':'Sai no bônus diário';b.append(im,n,e);b.onclick=()=>{if(busy||i===sel)return;sel=i;if(fight)reset();else setIdle();refresh();kick()};return b}));
 el('solUnlock').replaceChildren(...[3,4].filter(i=>!S.owned.includes(i)).map(i=>{const b=document.createElement('button');b.type='button';b.className='btn alt';b.textContent='Desbloquear '+C[i][0]+' · '+COST[i]+' centelhas';b.disabled=busy||S.points<COST[i];b.onclick=()=>{if(busy||S.owned.includes(i)||S.points<COST[i])return;S.points-=COST[i];S.owned.push(i);save();refresh();reveal(i,'Carta desbloqueada!')};return b}));
 btn.forEach((b,m)=>{b.disabled=busy||!!fight;b.querySelector('small').textContent='Força '+stat(sel,m,true)+' · vence '+MOVES[[2,0,1][m]]});
 const ok=S.daily!==today();el('sgDailyBtn').disabled=!ok||busy;el('sgDailyBtn').textContent=ok?'Abrir carta de hoje':'Volte amanhã';el('sgSom').textContent=S.som?'Som: ligado':'Som: desligado';el('sgSom').setAttribute('aria-pressed',String(S.som))}
function reset(){busy=false;setIdle();el('solResult').textContent='Escolha sua técnica para lutar.';el('solNext').hidden=true;el('sgSkip').hidden=true;refresh();kick()}
btn.forEach(b=>b.onclick=async()=>{if(busy||fight)return;busy=true;audio();refresh();const m=Number(b.dataset.solmove),i=sel;let j=rnd(C.length-1);if(j>=i)j++;const n=rnd(3);el('solResult').textContent='Preparando a luta…';
 try{await Promise.all([sprite(i),sprite(j)])}catch{busy=false;refresh();el('solResult').textContent='Não deu para carregar a luta. Confira sua internet e tente de novo.';return}
 const res=m===n?Math.sign(stat(i,m,true)-stat(j,n)):(m+2)%3===n?1:-1;if(res>0)S.wins++;S.points+=res>0?10:res===0?5:0;save();el('solResult').textContent=C[i][0]+' contra '+C[j][0]+'!';el('sgSkip').hidden=false;
 start(i,j,m,n,res,()=>{busy=false;el('sgSkip').hidden=true;el('solNext').hidden=false;el('solResult').textContent=C[i][0]+' ('+MOVES[m]+') contra '+C[j][0]+' ('+MOVES[n]+'): '+(res>0?'vitória! +10 centelhas.':res===0?'empate! +5 centelhas.':'derrota. Suas cartas continuam com você.');refresh()});kick()});
el('solNext').onclick=reset;el('sgSkip').onclick=()=>{if(!fight||!fight.done)return;const F=fight;F.k=F.ev.length;F.t=T.end;F.A.hp=F.A.thp=F.res<0?0:.5;F.B.hp=F.B.thp=F.res>0?0:.5;parts=[];texts=[];rings=[]};
el('sgSom').onclick=()=>{S.som=!S.som;save();refresh();if(S.som)shieldS()};
const dlg=el('sgOpen');
function reveal(i,msg){const f=el('sgFlip');f.classList.remove('on');el('sgMsg').classList.remove('on');f.style.setProperty('--g',C[i][2]);el('sgFront').src=card(i);el('sgFront').alt='Carta '+C[i][0];el('sgTitle').textContent=C[i][0]+' · '+C[i][1];el('sgText').textContent=msg;if(!dlg.open)dlg.showModal();riseS();requestAnimationFrame(()=>requestAnimationFrame(()=>{f.classList.add('on');el('sgMsg').classList.add('on')}));setTimeout(()=>{if(i<5)boomS();else shieldS()},calm?0:1100)}
function draw(){const rare=rnd(100)===0,pool=rare?RARAS:COMUNS;return pool[rnd(pool.length)]}
el('sgDailyBtn').onclick=()=>{load();if(busy||S.daily===today()){refresh();return}S.daily=today();const i=draw();let msg;if(!S.owned.includes(i)){S.owned.push(i);msg='Carta nova no seu baralho!'}else if(lv(i)<MAXLV){S.lv[i]=lv(i)+1;msg='Carta repetida: ela subiu para o nível '+S.lv[i]+'!'}else{S.points+=20;msg='Nível máximo: você ganhou 20 centelhas.'}save();audio();refresh();reveal(i,msg)};
el('sgClose').onclick=()=>dlg.close();setInterval(refreshDay,60000);let day=today();function refreshDay(){if(day!==today()){day=today();refresh()}}
window.addEventListener('storage',e=>{if(e.key===KEY&&!busy){load();refresh()}});
if(root.dataset.test==='1')window.__sol={start:(i,j,m,n,r)=>Promise.all([sprite(i),sprite(j)]).then(()=>start(i,j,m,n,r,()=>{})),step:(dt,now)=>step(dt,now),stop:()=>{seen=false;cancelAnimationFrame(raf);raf=0},draw};
refresh()})();
