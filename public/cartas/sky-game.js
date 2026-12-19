(()=>{
'use strict';
const $=id=>document.getElementById(id);
const locale=document.documentElement.dataset.language;
const L=['pt','en','fr','es'].indexOf(locale);
const tr=(a,b,c,d)=>[a,b,c,d][L]||a;
const copy={
 chapter:tr('Capítulo','Chapter','Chapitre','Capítulo'),
 pieces:tr('células','cells','cellules','células'),
 spark:tr('faíscas','sparks','étincelles','chispas'),
 active:tr('Motor reativado!','Engine restarted!','Moteur rallumé !','¡Motor reactivado!'),
 final:tr('O céu voltou a brilhar!','The sky shines again!','Le ciel brille de nouveau !','¡El cielo vuelve a brillar!'),
 ending:tr('As dez ilhas voltaram a flutuar. Lina e Pipo têm um céu inteiro para explorar.','All ten islands are floating again. Lina and Pipo have a whole sky to explore.','Les dix îles flottent à nouveau. Lina et Pipo ont tout un ciel à explorer.','Las diez islas vuelven a flotar. Lina y Pipo tienen todo un cielo por explorar.'),
 next:tr('Próximo capítulo','Next chapter','Chapitre suivant','Siguiente capítulo'),
 replay:tr('Jogar de novo','Play again','Rejouer','Jugar de nuevo'),
 wait:tr('Só o anfitrião avança o capítulo.','Only the host can advance.','Seul l’hôte peut avancer.','Solo el anfitrión puede avanzar.'),
 advancing:tr('Próxima fase em instantes…','Next stage in a moment…','Prochain niveau dans un instant…','Siguiente fase en un momento…'),
 hook:tr('Lina • gancho','Lina • grappling hook','Lina • grappin','Lina • gancho'),
 dash:tr('Pipo • impulso aéreo','Pipo • air dash','Pipo • impulsion aérienne','Pipo • impulso aéreo'),
 checkpoint:tr('Ponto de retorno ativado','Checkpoint reached','Point de contrôle atteint','Punto de control alcanzado'),
 keys:tr('Arraste no gancho com ⚡ ou troque para o Pipo com ⇄.','Use ⚡ to grapple or ⇄ to switch to Pipo.','Utilisez ⚡ pour le grappin ou ⇄ pour passer à Pipo.','Usa ⚡ para el gancho o ⇄ para cambiar a Pipo.'),
 one:tr('Esperando o segundo jogador…','Waiting for a second player…','En attente du deuxième joueur…','Esperando al segundo jugador…'),
 two:tr('2 jogadores conectados','2 players connected','2 joueurs connectés','2 jugadores conectados'),
 share:tr('Convite copiado','Invite copied','Invitation copiée','Invitación copiada'),
 shareFallback:tr('Mande este código a um amigo:','Send this code to a friend:','Envoyez ce code à un ami :','Envía este código a un amigo:'),
 busy:tr('Conectando…','Connecting…','Connexion…','Conectando…'),
 fail:tr('Não deu para conectar. Confira o código, a internet e se há vaga.','Could not connect. Check the code, your internet and whether the room is full.','Connexion impossible. Vérifiez le code, votre connexion et les places disponibles.','No se pudo conectar. Comprueba el código, la conexión y si hay espacio.'),
 ended:tr('Sala encerrada ou expirada.','Room closed or expired.','Salon fermé ou expiré.','Sala cerrada o caducada.'),
 progress:tr('capítulos concluídos','chapters finished','chapitres terminés','capítulos completados'),
 score:tr('melhor tempo','best time','meilleur temps','mejor tiempo'),
 resume:tr('Continuar campanha','Continue campaign','Continuer la campagne','Continuar campaña'),
 boot:tr('Para começar, toque ▶. Use as setas ou os botões na tela.','Tap ▶ to begin. Use arrow keys or touch controls.','Appuyez sur ▶. Utilisez les flèches ou les commandes tactiles.','Pulsa ▶. Usa las flechas o los controles táctiles.')
};
const story=SKY_STORY;
let save={open:1,lang:locale,done:{}};
try{
 const s=JSON.parse(localStorage.getItem('murilo-sky-v1')||'null');
 if(s&&Number.isInteger(s.open)&&s.open>=1&&s.open<=200&&s.done&&typeof s.done==='object'){
  save.open=s.open;
  for(let i=1;i<=200;i++){const a=s.done[i];if(a&&Number.isInteger(a.stars)&&a.stars>=1&&a.stars<=3&&Number.isFinite(a.time)&&a.time>0&&a.time<100000)save.done[i]={stars:a.stars,time:a.time};}
 }
}catch{}
const rewards=globalThis.SKY_REWARDS?.mount({done:save.done,locale,onOpen:keysClear});
const sendSave=()=>{try{localStorage.setItem('murilo-sky-v1',JSON.stringify(save));}catch{}};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas=$('sky'),g=canvas.getContext('2d',{alpha:false});
let renderer3D,attempted3D=false;
const state={stage:SKY_LEVELS.getStage(1),me:null,peer:null,cam:0,items:new Set(),particles:[],reduced};
let room=null,netBusy=false,netAt=0,netErrors=0,playing=false,ended=false,roomBusy=false,worldIdx=Math.floor((save.open-1)/20),time=0,elapsed=0,falls=0,cp=null,last=0,raf=0,toastTimer=0,advanceTimer=0,chapterPlayed=false;
let width=780,height=600,pixel=1,buffers=0;
const held=new Set(),tapped=new Set(),sound=$('sound');
let audioOn=false,ac,chapterMusic;
function musicForChapter(){
 if(!playing||!audioOn||document.hidden){chapterMusic?.stop();return;}
 if(!globalThis.SKY_MUSIC)return;
 try{
  ac??=new (window.AudioContext||window.webkitAudioContext)();
  chapterMusic??=globalThis.SKY_MUSIC.create(ac);
  chapterMusic.play(state.stage.ch);
 }catch{}
}
const beep=(freq,duration=.11,volume=.07,type='sine')=>{
 if(!audioOn||document.hidden)return;
 try{
  ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});
  const t=ac.currentTime,n=ac.createOscillator(),gain=ac.createGain();n.type=type;n.frequency.setValueAtTime(freq,t);n.frequency.exponentialRampToValueAtTime(Math.max(45,freq*.72),t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);n.connect(gain);gain.connect(ac.destination);n.start();n.stop(t+duration+.01);
 }catch{}
};
const activeChapter=()=>state.stage.ch;
const set=(id,txt)=>{$(id).textContent=txt;};
const scrollToEl=id=>$(id).scrollIntoView({block:'start',behavior:'auto'});
function notice(text){set('toast',text);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').hidden=true;},2500);}
function ftime(sec){const n=Math.max(0,Math.floor(sec));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function mapRefresh(){
 const worlds=$('worlds'),stages=$('stages');worlds.replaceChildren();stages.replaceChildren();
 for(let i=0;i<story.worlds.length;i++){
  const w=story.worlds[i],b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(i===worldIdx));
  b.textContent=w.name[L];const s=document.createElement('small');s.textContent=(i*20+1)+'–'+(i*20+20);b.append(s);
  b.addEventListener('click',()=>{worldIdx=i;mapRefresh();});worlds.append(b);
 }
 for(let j=1;j<=20;j++){
  const ch=worldIdx*20+j,done=save.done[ch],b=document.createElement('button');b.type='button';
  b.textContent=String(ch)+(done?' ★':'');b.disabled=ch>save.open||Boolean(room&&!room.host);
  b.setAttribute('aria-label',copy.chapter+' '+ch+' · '+story.worlds[worldIdx].name[L]+' — '+story.beats[j-1].title[L]);
  if(done){b.classList.add('done');b.title=copy.score+': '+ftime(done.time);}
  b.addEventListener('click',()=>start(ch));stages.append(b);
 }
 set('completion',Object.keys(save.done).length+' / 200 '+copy.progress);
 if(save.open>1)set('solo','▶ '+copy.resume+' · '+save.open);
}
function defaultMe(x=52,y=469){
 return {x,y,vx:0,vy:0,face:1,hero:0,inv:0,ground:true,coyote:.12,canDash:true,dash:0,dashMul:0,rope:null};
}
function fit(){
 if($('game').hidden)return;
 const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
 // 600 logical units height across devices. Preserve a little more horizontal view on narrow screens.
 width=clamp(600*box.width/box.height,510,1450);
 height=600;
 const mul=Math.min(2,window.devicePixelRatio||1);const pw=Math.round(box.width*mul),ph=Math.round(box.height*mul);
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 pixel=canvas.width/width;buffers=canvas.height/height;
 }
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function keysClear(){held.clear();tapped.clear();document.querySelectorAll('.is-down').forEach(b=>b.classList.remove('is-down'));}
function start(ch,remote=false){
 if(room&&!room.host&&!remote&&ch!==room.level){notice(copy.wait);return;}
 clearTimeout(advanceTimer);advanceTimer=0;chapterPlayed=false;rewards?.clearFeedback();
 state.stage=SKY_LEVELS.getStage(ch);const p=state.stage.platforms[0];
 state.items=new Set();state.particles=[];state.cam=0;state.peer=null;state.me=defaultMe(p.x+52,p.y);if(room&&!room.host)state.me.hero=1;
 elapsed=0;falls=0;cp={x:p.x+52,y:p.y};ended=false;playing=true;last=0;keysClear();
 $('cover').hidden=true;$('game').hidden=false;$('overlay').hidden=true;$('chapter-map').hidden=true;
 $('room-panel').hidden=!room;
 set('hud-chapter',copy.chapter+' '+ch+' / 200');
 const w=story.worlds[state.stage.world],beat=story.beats[state.stage.beat];
 set('storyline',w.name[L]+' · '+beat.title[L]+' — '+(state.stage.beat===0?w.intro[L]:beat.line[L]));
 if(room&&room.host&&!remote){room.level=ch;room.requestLevel=ch;room.atEnd=false;}
 if(remote&&room)room.atEnd=false;
 netAt=0;if(!raf)raf=requestAnimationFrame(loop);fit();scrollToEl('game');canvas.focus({preventScroll:true});notice(ch===1?copy.keys:(state.me.hero?copy.dash:copy.hook));
 musicForChapter();
}
function menu(){
 clearTimeout(advanceTimer);advanceTimer=0;rewards?.clearFeedback();
 playing=false;musicForChapter();keysClear();$('cover').hidden=false;$('game').hidden=true;$('chapter-map').hidden=false;$('overlay').hidden=true;$('room-panel').hidden=!room;
 worldIdx=Math.floor((Math.min(save.open,200)-1)/20);mapRefresh();scrollToEl('cover');
}
function sparks(x,y,col,n=11){
 if(reduced)return;
 for(let i=0;i<n;i++)state.particles.push({x,y,vx:(Math.random()-.5)*140,vy:(Math.random()-.75)*155,r:1+Math.random()*2,life:.34+Math.random()*.35,color:col});
 if(state.particles.length>150)state.particles.splice(0,state.particles.length-150);
}
function cells(){return [...state.items].filter(i=>state.stage.items[i]?.cell).length;}
function respawn(){
 const p=state.me;falls++;sparks(p.x,p.y-17,'#f98cae');state.me=defaultMe(cp.x,cp.y);state.me.hero=p.hero;state.me.inv=1.5;beep(185,.16);
}
function queueAdvance(delay=1600){
 if(advanceTimer||!playing||!ended||activeChapter()===200||room&&!room.host)return;
 const stage=state.stage;
 advanceTimer=setTimeout(()=>{
  advanceTimer=0;
  if(stage!==state.stage||!playing||!ended||room&&!room.host)return;
  if(room&&netBusy){queueAdvance(150);return;}
  start(stage.ch+1);
 },delay);
}
function completed(fromPeer=false){
 if(ended)return;
 const ch=activeChapter(),max=state.stage.items.filter(v=>!v.cell).length,extra=state.items.size-cells(),stars=extra>=Math.ceil(max*.72)&&falls===0?3:extra>=Math.ceil(max*.32)?2:1;
 ended=true;
 const old=save.done[ch];save.done[ch]={stars:Math.max(old?.stars||0,stars),time:Math.min(old?.time||86400,Math.max(elapsed,.1))};
 if(ch>=save.open)save.open=Math.min(ch+1,200);sendSave();
 if(!fromPeer||chapterPlayed)rewards?.claim(ch,{stars,cells:cells(),sparks:extra});
 if(room&&!fromPeer)room.atEnd=true;
 sparks(state.stage.goal.x,state.stage.goal.y-64,state.stage.theme[5],32);beep(650,.35);
 set('result-stars','★'.repeat(stars)+'☆'.repeat(3-stars)+' · '+ftime(elapsed));
 set('result-title',ch===200?copy.final:copy.active);
 set('result-text',ch===200?copy.ending:copy.advancing);
 set('result-next',ch===200?copy.replay:copy.next);$('result-next').disabled=Boolean(room&&!room.host);
 $('overlay').hidden=false;queueAdvance();
}
function tick(dt){
 const p=state.me,s=state.stage;
 if(!ended&&playing&&(!rewards?.isOpen()||room)){
  elapsed+=dt;
  if(!reduced&&(Math.abs(p.vx)>80||p.dash>0)){
   p.trailAt=(p.trailAt||0)-dt;
   if(p.trailAt<0){p.trailAt=.11;const color=rewards?.trail(p.trailFrame=(p.trailFrame||0)+1);if(color)sparks(p.x-p.face*8,p.y-17,color,2);}
  }
  const dir=Number(held.has('right'))-Number(held.has('left'));
  const prev=p.y,prevX=p.x;p.inv=Math.max(0,p.inv-dt);p.coyote=p.ground ? .10 : Math.max(0,p.coyote-dt);
  if(dir)p.face=dir;
  if(tapped.has('swap')){p.hero=1-p.hero;notice(p.hero?copy.dash:copy.hook);sparks(p.x,p.y-25,'#c7e9ff',7);beep(420);}
  if(tapped.has('jump')&&p.coyote>0){p.vy=-570;p.ground=false;p.coyote=0;beep(310);sparks(p.x,p.y,'#e3f0ff',5);}
  if(tapped.has('ability')&&p.canDash){
   p.canDash=false;
   const targets=s.hooks.filter(h=>Math.abs(h.x-p.x)<300&&(h.x-p.x)*p.face>-38&&h.y<p.y-20);
   p.rope=p.hero?null:targets.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]||null;
   p.dash=p.hero ? .245 : p.rope ? .32 : .23;p.dashMul=p.hero?590:p.rope?555:465;
   p.vy=p.hero?-145:p.rope?-470:-265;sparks(p.x,p.y-27,p.hero?'#a8ffe3':'#fcce7c',12);beep(p.hero?630:510,.17);
  }
  p.dash=Math.max(0,p.dash-dt);
  if(p.dash){p.vx=p.face*p.dashMul;if(!p.rope)p.vy+=380*dt;}
  else {p.rope=null;const want=dir*(p.hero?300:315);p.vx+=(want-p.vx)*clamp(dt*(p.ground?17:8),0,1);p.vy=Math.min(950,p.vy+1500*dt);}
  p.x=clamp(p.x+p.vx*dt,16,s.length-12);p.y+=p.vy*dt;p.ground=false;
  for(const a of s.platforms)if(p.x+11>a.x&&p.x-11<a.x+a.w&&((prev<=a.y+.15&&p.y>=a.y&&p.vy>=0)||
    (Math.abs(prev-a.y)<.2&&p.vy>=0&&prevX>=a.x&&prevX<=a.x+a.w))){
   if(p.vy>410)sparks(p.x,a.y,'#e0e6f4',5);
   p.y=a.y;p.vy=0;p.ground=true;if(p.dash<=.01)p.canDash=true;
   if(a.check&&cp.x<a.x){cp={x:a.x+42,y:a.y};notice(copy.checkpoint);beep(470,.18);}
   break;
  }
  for(const i of s.items){
   if(!state.items.has(i.id)&&Math.abs(i.x-p.x)<26&&Math.abs(i.y-(p.y-27))<33){
    state.items.add(i.id);sparks(i.x,i.y,i.cell?s.theme[5]:'#adfff0',i.cell?15:7);beep(i.cell?725:530,i.cell ? .25 : .08);
   }
  }
  if(p.inv===0&&p.dash===0){for(const o of s.hazards){
   if(Math.abs(o.x+Math.sin(time*1.52+o.seed)*o.span-p.x)<(o.boss?28:20)&&Math.abs(o.y+Math.sin(time*4+o.seed)*4-(p.y-27))<21){
    p.inv=1;p.vy=-375;p.vx=-p.face*270;p.x=clamp(p.x-p.face*19,16,s.length-12);sparks(p.x,p.y-26,'#ffb0ca');beep(113,.22,.07,'triangle');falls++;break;
   }
  }}
  if(p.y>690)respawn();
  // Treat the whole area after the final portal as the exit, including a landing beyond it.
  if(state.me.x>=s.goal.x-27&&state.me.y>=s.goal.y-105&&state.me.y<=s.goal.y+10)completed();
  const c=clamp(state.me.x-width*.36,0,Math.max(0,s.length-width+10));state.cam+=(c-state.cam)*clamp(dt*5,0,1);
 }
 for(const q of state.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=210*dt;}
 state.particles=state.particles.filter(q=>q.life>0);tapped.clear();
}
function loop(ms){
 raf=0;if(!playing)return;if(!last)last=ms;
 const d=Math.min(.042,Math.max(0,(ms-last)/1000));last=ms;time+=d;
 for(let remain=d;remain>0;){const dt=Math.min(.012,remain);tick(dt);remain-=dt;}
 if(!attempted3D&&globalThis.SKY_3D){attempted3D=true;try{renderer3D=SKY_3D.create(canvas);}catch{renderer3D=null;}if(!renderer3D)canvas.parentElement.dataset.renderer='2d';}
 if(pixel&&buffers&&(!renderer3D||!renderer3D.draw(width,height,state,time))){g.setTransform(pixel,0,0,buffers,0,0);SKY_ART.draw(g,width,height,canvas,state,time);}
 const t='⚡ '+cells()+'/3 '+copy.pieces+' · ✦ '+Math.max(0,state.items.size-cells())+' · '+ftime(elapsed)+(room?' · ◎ '+(state.peer?.ready?'2':'1')+'/2':'');
 if($('meter').textContent!==t)set('meter',t);
 raf=requestAnimationFrame(loop);
}
const keymap={ArrowLeft:'left',KeyA:'left',KeyQ:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',KeyZ:'jump',Space:'jump',KeyX:'ability',ShiftLeft:'ability',KeyC:'swap',KeyR:'reset'};
let gameplaySignaled=false;
function press(k){
 if(!playing||ended||rewards?.isOpen())return;
 if(k==='reset'){start(activeChapter(),true);return;}
 chapterPlayed=true;
 if(!gameplaySignaled){gameplaySignaled=true;window.dispatchEvent(new Event('murilo:played'));}
 if(!held.has(k))tapped.add(k);held.add(k);
}
window.addEventListener('keydown',e=>{if(rewards?.isOpen()||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName)||((e.target?.tagName==='BUTTON'||e.target?.tagName==='A')&&e.code==='Space'))return;const k=keymap[e.code];if(k&&playing){e.preventDefault();if(!e.repeat)press(k);}});
window.addEventListener('keyup',e=>{const k=keymap[e.code];if(k)held.delete(k);});
window.addEventListener('blur',keysClear);
document.querySelectorAll('[data-key]').forEach(b=>{
 const k=b.dataset.key;
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);press(k);b.classList.add('is-down');});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>{held.delete(k);b.classList.remove('is-down');});
});
new ResizeObserver(fit).observe($('game'));
$('lang').addEventListener('change',e=>{const u=new URL(e.target.value,location.origin);if(room)u.searchParams.set('sala',room.code);location.href=u.pathname+u.search;});
$('solo').addEventListener('click',()=>start(save.open));$('open-room').addEventListener('click',()=>{$('room-panel').hidden=false;scrollToEl('room-panel');});
$('map').addEventListener('click',menu);$('result-map').addEventListener('click',menu);
$('reset').addEventListener('click',()=>start(activeChapter(),true));$('result-next').addEventListener('click',()=>start(activeChapter()===200?1:activeChapter()+1));
$('full').addEventListener('click',()=>{const el=$('game');try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else el.requestFullscreen?.().catch(()=>{});}catch{}});
sound.title=tr('Música e efeitos sonoros','Music and sound effects','Musique et effets sonores','Música y efectos de sonido');
sound.setAttribute('aria-pressed','false');
sound.addEventListener('click',()=>{audioOn=!audioOn;sound.setAttribute('aria-pressed',String(audioOn));if(audioOn)beep(550);musicForChapter();});
document.addEventListener?.('visibilitychange',musicForChapter);
window.addEventListener('pagehide',()=>chapterMusic?.stop());
window.addEventListener('pageshow',musicForChapter);
const api=async(action,body)=>{
 const response=await fetch('/api/sky/'+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(6000)});
 if(!response.ok){const e=new Error('room');e.status=response.status;throw e;}return response.json();
};
const validCode=code=>/^[A-HJ-NP-Z2-9]{6}$/.test(code);
function displayRoom(){
 $('room-joined').hidden=!room;
 $('create-room').disabled=roomBusy||!!room;$('join-room').disabled=roomBusy||!!room;
 $('leave-room').disabled=roomBusy;
 if(room){set('active-code',room.code);set('room-status',room.players>1?copy.two:copy.one);}
}
async function connect(create){
 if(room||roomBusy)return;
 const code=$('room-code').value.trim().toUpperCase();
 if(!create&&!validCode(code)){set('room-status',copy.fail);return;}
 roomBusy=true;displayRoom();set('room-status',copy.busy);
 try{
  const a=await api(create?'create':'join',create?{level:save.open}:{code});
  if(!validCode(a.code)||!a.token||!a.id||!Number.isInteger(a.level)||a.level<1||a.level>200)throw Error('response');
  room={code:a.code,token:a.token,id:a.id,host:a.host,level:a.level,players:a.players.length,atEnd:false,requestLevel:null};
  netErrors=0;start(room.level,true);if(a.cleared)completed(true);mapRefresh();
 }catch{set('room-status',copy.fail);}
 finally{roomBusy=false;displayRoom();}
}
async function sync(){
 if(!room||netBusy)return;
 netBusy=true;const r=room,s=state.me||defaultMe();
 try{
  const requested=r.requestLevel;
  const a=await api('sync',{code:r.code,token:r.token,level:requested||r.level,x:Math.round(s.x),y:Math.round(s.y),face:s.face,hero:s.hero,done:r.atEnd,items:[...state.items]});
  if(room!==r)return;
  r.host=a.host;r.players=a.players.length;netErrors=0;
  if(r.host&&r.requestLevel!==requested)return;
  r.requestLevel=null;r.level=a.level;
  if(a.level!==activeChapter()&&playing)start(a.level,true);
  if(a.level===activeChapter()){
   for(const i of a.items)if(state.stage.items[i])state.items.add(i);
   const p=a.players.find(x=>x.id!==room.id);
   if(p&&p.ready){const prev=state.peer;state.peer={...p,ground:true,vx:prev&&Math.abs(prev.x-p.x)>1?100:0};}else state.peer=null;
   if(a.cleared&&!ended&&playing)completed(true);
  }
  displayRoom();if(ended){$('result-next').disabled=!r.host;queueAdvance();}
 }catch(e){if(room===r&&([401,403,404,410].includes(e.status)||++netErrors>8)){room=null;state.peer=null;displayRoom();set('room-status',copy.ended);$('result-next').disabled=false;queueAdvance();mapRefresh();}}
 finally{netBusy=false;}
}
setInterval(()=>{if(room&&!netBusy){const now=Date.now();if(now-netAt>=(playing?130:900)){netAt=now;sync();}}},65);
$('create-room').addEventListener('click',()=>connect(true));$('join-room').addEventListener('click',()=>connect(false));
$('room-code').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();connect(false);}});
$('resume-room').addEventListener('click',()=>room&&(playing?scrollToEl('game'):start(room.level,true)));
$('leave-room').addEventListener('click',()=>{const r=room;if(!r)return;room=null;state.peer=null;$('result-next').disabled=false;displayRoom();set('room-status','');queueAdvance();mapRefresh();api('leave',{code:r.code,token:r.token}).catch(()=>{});});
$('copy-code').addEventListener('click',async()=>{if(!room)return;const u=new URL(location.pathname,location.origin);u.searchParams.set('sala',room.code);try{await navigator.clipboard.writeText(u.href);set('room-status',copy.share);}catch{set('room-status',copy.shareFallback+' '+room.code);}});
const invite=new URL(location.href).searchParams.get('sala');
if(invite&&validCode(invite.toUpperCase())){$('room-code').value=invite.toUpperCase();$('room-panel').hidden=false;scrollToEl('room-panel');}
mapRefresh();
})();
