(() => {
 'use strict';
 const script=document.currentScript, game=script.dataset.game||'', series=script.dataset.series==='1';
 const key='murilo-activity-choice-v1', endpoint='/api/atividade/sinal';
 const texts={
 pt:['Medição de uso','Medição opcional','Se você aceitar, o site conta abas ativas e reproduções aqui. Não usa seu nome, e-mail ou um identificador persistente.','Permitir medição','Não permitir','Privacidade'],
 en:['Usage measurement','Optional measurement','If you accept, the site counts active tabs and plays here. It does not use your name, email or a persistent identifier.','Allow measurement','Do not allow','Privacy'],
 fr:['Mesure d’audience','Mesure facultative','Si vous acceptez, le site compte les onglets actifs et les lectures. Il n’utilise ni votre nom, ni votre e-mail, ni un identifiant persistant.','Autoriser la mesure','Ne pas autoriser','Confidentialité'],
 es:['Medición de uso','Medición opcional','Si aceptas, el sitio cuenta pestañas activas y reproducciones. No usa tu nombre, correo ni un identificador persistente.','Permitir medición','No permitir','Privacidad'],
 };
 const language=(document.documentElement.lang||'pt').split('-')[0];
 const [title,heading,text,accept,decline,privacy]=texts[language]||texts.pt;
 const preferred=()=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
 const prohibited=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
 const allowed=()=>preferred()&&!prohibited();
 const main=document.createElement('details'); main.className='studio-activity-preferences'+(game?' studio-activity-game':'');
 const label=document.createElement('summary');label.textContent=title;
 const body=document.createElement('div'), head=document.createElement('strong'), copy=document.createElement('p');
 head.textContent=heading;copy.textContent=text;
 const grant=document.createElement('button'), deny=document.createElement('button'), policy=document.createElement('a');
 grant.type=deny.type='button';grant.textContent=accept;deny.textContent=decline;
 policy.textContent=privacy;policy.href=language==='pt'?'/privacidade':'/en/privacy';
 body.append(head,copy,grant,deny,policy);main.append(label,body);(document.querySelector('footer')||document.body).append(main);
 let tab=null, timer=null, lastSeen=0, gameInput=0, active=null, lastPayload='', navAt=0, gameRunAt=null, countedGame=false;
 let progress=new WeakMap();
 const tracked=()=>!!tab&&allowed();
 const valid=()=> document.visibilityState==='visible';
 const send=(b)=>{fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',keepalive:true,referrerPolicy:'origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).catch(()=>{})};
 function leave(){
  if(tab&&lastPayload)send({id:tab,event:'leave'});
  tab=null;if(timer)clearInterval(timer);timer=null;
  active=null;lastPayload='';lastSeen=0;gameInput=0;gameRunAt=null;countedGame=false;progress=new WeakMap();
 }
 function mode(){
  if(active?.isConnected&&!active.paused&&!active.ended&&active.readyState>=2){
   if(active.tagName==='AUDIO')return {kind:'music',game:''};
   return {kind:series||active.dataset.activityKind==='series'?'series':'video',game:''};
  }
  const auto=game==='eternal'&&document.querySelector('#em-adventure-tools:not([hidden]) > button:nth-child(2)[aria-pressed="true"]')&&!document.querySelector('#em-adventure-dialog[open]');
  if(game&&(auto||(gameInput&&performance.now()-gameInput<35000)))return {kind:'game',game};
  return {kind:'site',game:''};
 }
 function pulse(force=false){
  if(!tracked()||!valid())return;
  // A tab left open without interaction eventually disappears, even in foreground.
  if(!force&&performance.now()-lastSeen>90000&&mode().kind==='site')return;
  const m=mode(), value=m.kind+'|'+m.game;
  if(force||lastPayload!==value||performance.now()-navAt>=17000){
   lastPayload=value;navAt=performance.now();send({id:tab,event:'pulse',consent:true,...m});
  }
 }
 function qualify(m){
  if(!tracked()||!valid())return;
  send({id:tab,event:'qualified',consent:true,...m});
 }
 function start(){
  grant.disabled=prohibited()||allowed();deny.disabled=!preferred();
  if(!allowed()||!valid()){leave();return;}
  if(tab)return;
  if(!globalThis.crypto?.getRandomValues)return;
  tab=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  lastSeen=performance.now();pulse(true);
  timer=setInterval(()=>{
   if(!allowed()){leave();return;}
   const m=mode();pulse();
   if(m.kind!=='game'){
    if(gameRunAt!==null){gameRunAt=null;countedGame=false;}
   }else{
    if(gameRunAt===null)gameRunAt=performance.now();
    if(!countedGame&&performance.now()-gameRunAt>=10500){countedGame=true;qualify(m);}
   }
  },1500);
 }
 function chose(v){try{localStorage.setItem(key,v)}catch{}main.open=false;start();}
 grant.addEventListener('click',()=>chose('yes'));deny.addEventListener('click',()=>chose('no'));
 addEventListener('storage',e=>{if(e.key===key)start()});
 document.addEventListener('visibilitychange',()=>{if(valid())start();else leave();});
 addEventListener('pagehide',leave);addEventListener('pageshow',start);
 function gameMeaningful(e){
  if(!game)return false;
  const el=e.target instanceof Element?e.target:null;
  if(!el||el.closest('.studio-activity-preferences'))return false;
  if(e.type==='keydown'){
   return !e.repeat&&!el.closest('input,textarea,select,[contenteditable]')&&
    ['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','w','a','s','d','W','A','S','D',' ','Enter'].includes(e.key);
  }
  return !!el.closest('#em-adventure-tools > button:nth-child(2),#em-battle-dialog button,#em-jump,#em-interact,canvas,[data-game-action],[id*="battle"],[id*="joy"],[id*="control"],[id*="world"],[id*="map"],[id*="arena"]')&&!el.closest('a,select,input');
 }
 function input(e){
  if(!tracked()||!valid()||!e.isTrusted)return;
  lastSeen=performance.now();
  if(gameMeaningful(e)){
   if(!gameInput||lastSeen-gameInput>=35000){gameRunAt=lastSeen;countedGame=false;}
   gameInput=lastSeen;
  }
  pulse();
 }
 for(const type of ['pointerdown','keydown','wheel'])document.addEventListener(type,input,{capture:true,passive:true});
 function native(el){
  if(!(el instanceof HTMLMediaElement)||!['AUDIO','VIDEO'].includes(el.tagName))return false;
  if(game&&el.tagName==='AUDIO')return false;
  const raw=el.currentSrc||el.src;if(!raw)return false;
  try{
   const url=new URL(raw,location.href);
   return url.origin===location.origin&&(/^\/midia\/[a-f0-9]{32}$/.test(url.pathname)||/^\/cartas\/[a-z0-9_.-]+\.(?:mp3|mp4|webm)$/i.test(url.pathname)||/^\/(?:series|en\/series)\/.+\.(?:mp4|webm)$/i.test(url.pathname));
  }catch{return false}
 }
 function playback(e){
  if(!tracked()||!e.isTrusted||!valid()||!native(e.target)||e.target.readyState<2)return;
  const el=e.target;
  active=el;lastSeen=performance.now();pulse();
 }
 function mediaTime(e){
  const el=e.target;
  if(!tracked()||!e.isTrusted||!valid()||el!==active||!native(el)||el.paused||el.ended||el.seeking||el.readyState<2)return;
  const at=performance.now(), pos=el.currentTime, src=el.currentSrc||el.src;
  let p=progress.get(el);
  if(!p||p.src!==src){p={at,pos,src,seconds:0,done:false};progress.set(el,p);return;}
  const actual=(at-p.at)/1000, moved=pos-p.pos;
  p.at=at;p.pos=pos;
  if(!p.done&&actual>0&&actual<=2&&moved>0&&moved<=actual*Math.max(1,el.playbackRate)+.3){
   p.seconds+=actual;
   if(p.seconds>=10){p.done=true;qualify(mode());}
  }
 }
 document.addEventListener('playing',playback,true);document.addEventListener('seeked',playback,true);document.addEventListener('timeupdate',mediaTime,true);
 for(const type of ['pause','ended','emptied','waiting','seeking','error'])document.addEventListener(type,e=>{
  if(e.target!==active)return;
  const p=progress.get(active);if(p){p.at=0;p.pos=active.currentTime;}
  active=null;pulse();
 },true);
 start();
})();
