(() => {
 'use strict';
 const labels={
  pt:['Player de música','Faixa anterior','Próxima faixa','Reproduzir','Pausar','Posição da faixa','Fechar player','Não foi possível tocar esta faixa. Tente novamente.','Tocando agora'],
  en:['Music player','Previous track','Next track','Play','Pause','Track position','Close player','This track could not play. Try again.','Now playing'],
  fr:['Lecteur de musique','Titre précédent','Titre suivant','Lire','Mettre en pause','Position dans le titre','Fermer le lecteur','Impossible de lire ce titre. Réessayez.','En cours de lecture'],
  es:['Reproductor de música','Pista anterior','Pista siguiente','Reproducir','Pausar','Posición de la pista','Cerrar reproductor','No se pudo reproducir esta pista. Inténtalo de nuevo.','En reproducción']
 };
 const [name,prevLabel,nextLabel,playLabel,pauseLabel,positionLabel,closeLabel,errorLabel,playingLabel]=labels[document.documentElement.lang.split('-')[0]]||labels.pt;
 const glyph={
  back:'<path d="M5 5v14"/><path d="m19 5-11 7 11 7z" fill="currentColor"/>',
  next:'<path d="M19 5v14"/><path d="m5 5 11 7-11 7z" fill="currentColor"/>',
  play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',
  pause:'<path d="M9 5v14M15 5v14" stroke-width="3"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
 };
 const icon=key=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+glyph[key]+'</svg>';
 const button=(key,label,extra='')=>{
  const result=document.createElement('button');
  result.type='button'; result.className='music-icon'+extra;
  result.title=label; result.setAttribute('aria-label',label); result.innerHTML=icon(key);
  return result;
 };
 const selector='button[data-player="audio"]';
 function track(button){
  const {source,title,artist}=button.dataset;
  if(!/^(?:\/cartas\/[a-z\d][a-z\d-]*\.mp3|\/midia\/[a-f0-9]{32})$/i.test(source||'')||!title)return null;
  return {source,title,artist:artist||''};
 }
 function queue(){
  const unique=new Map();
  document.querySelectorAll(selector).forEach(b=>{const t=track(b);if(t&&!unique.has(t.source))unique.set(t.source,t);});
  return [...unique.values()];
 }
 const root=document.createElement('section');
 root.id='music-transport'; root.className='music-transport'; root.hidden=true; root.style.display='none';
 root.setAttribute('aria-label',name);
 const meta=document.createElement('div');meta.className='music-trackmeta';
 const cue=document.createElement('span'); cue.className='music-eyebrow'; cue.textContent=playingLabel;
 const title=document.createElement('strong');title.className='music-title';
 const artist=document.createElement('span');artist.className='music-artist';
 meta.append(cue,title,artist);
 const controls=document.createElement('div'); controls.className='music-controls';
 const prev=button('back',prevLabel,' music-prev'), toggle=button('play',playLabel,' music-toggle'), next=button('next',nextLabel,' music-next');
 controls.append(prev,toggle,next);
 const progress=document.createElement('div');progress.className='music-progress';
 const elapsed=document.createElement('span');elapsed.className='music-elapsed';elapsed.setAttribute('aria-hidden','true');
 const duration=document.createElement('span');duration.className='music-duration';duration.setAttribute('aria-hidden','true');
 const range=document.createElement('input');range.type='range';range.min='0';range.max='0';range.step='1';range.value='0'; range.disabled=true;range.setAttribute('aria-label',positionLabel);
 progress.append(elapsed,range,duration);
 const close=button('close',closeLabel,' music-close');
 const status=document.createElement('p');status.className='music-status';status.setAttribute('role','status');status.hidden=true;
 const audio=document.createElement('audio');audio.preload='metadata';audio.hidden=true;
 root.append(meta,controls,progress,close,status,audio);
 let current=null, caller=null, pending=0;
 const display=seconds=>Number.isFinite(seconds)&&seconds>=0?Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0'):'0:00';
 function times(){
  const total=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:0;
  range.disabled=!total;
  range.max=String(Math.ceil(total));range.value=String(Math.floor(audio.currentTime||0));
  elapsed.textContent=display(audio.currentTime); duration.textContent=display(total);
  range.setAttribute('aria-valuetext',elapsed.textContent+' / '+duration.textContent);
  range.style.setProperty('--music-progress',total?100*audio.currentTime/total+'%':'0%');
 }
 function state(){
  const isPlaying=Boolean(current&&!audio.paused&&!audio.ended);
  root.dataset.playing=String(isPlaying);
  toggle.title=isPlaying?pauseLabel:playLabel; toggle.setAttribute('aria-label',toggle.title);
  toggle.innerHTML=icon(isPlaying?'pause':'play');
  document.querySelectorAll(selector).forEach(b=>b.setAttribute('aria-pressed',String(isPlaying&&b.dataset.source===current.source)));
  const tracks=queue(), i=tracks.findIndex(t=>t.source===current?.source);
  prev.disabled=i<=0; next.disabled=i<0||i>=tracks.length-1;
 }
 function show(t,b){
  if(b)caller=b;
  current=t; title.textContent=t.title; artist.textContent=t.artist; artist.hidden=!t.artist;
  if(!root.isConnected)document.body.append(root);
  root.hidden=false;root.style.display='';document.body.classList.add('music-open');
  times();state();
 }
 function fail(){if(!current)return;status.hidden=false;status.textContent=errorLabel;state();}
 function start(options={}){
  const attempt=++pending;
  status.hidden=true;status.textContent='';
  if(audio.error&&current)audio.load();
  const promise=audio.play();
  if(promise&&typeof promise.catch==='function')promise.catch(error=>{
   if(attempt!==pending||!current||error?.name==='AbortError')return;
   fail();
  });
  if(options.refresh!==false)state();
 }
 function pause(){pending++;audio.pause();state();}
 function choose(t,b){
  let fresh=current?.source!==t.source;
  show(t,b);
  if(fresh){audio.src=t.source;times();start();}
  else if(audio.paused||audio.ended){if(audio.ended)audio.currentTime=0;start();}
  else pause();
 }
 function move(offset){
  if(!current)return;
  const tracks=queue();
  const index=tracks.findIndex(t=>t.source===current.source)+offset;
  if(index>=0&&index<tracks.length)choose(tracks[index]);
 }
 const videoModalOpen=()=>document.getElementById('catalog-player')?.open===true;
 document.addEventListener('click',event=>{
  if(!(event.target instanceof Element))return;
  const target=event.target.closest(selector+',button[data-play-first]');
  if(!target||target.disabled||videoModalOpen())return;
  const first=target.hasAttribute('data-play-first');
  const tracks=first?queue():null;
  const t=first?(tracks.find(t=>t.source===target.dataset.playFirst)||tracks[0]):track(target);
  if(!t)return;
  event.preventDefault();event.stopPropagation();choose(t,target);
 },true);
 document.addEventListener('catalog:video-opening',()=>{if(current&&!audio.paused)pause();});
 prev.addEventListener('click',()=>move(-1)); next.addEventListener('click',()=>move(1));
 toggle.addEventListener('click',()=>{if(current)choose(current);});
 range.addEventListener('input',()=>{
  if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=Math.max(0,Math.min(audio.duration,Number(range.value)));
  times();
 });
 close.addEventListener('click',()=>{
  pause();current=null;audio.removeAttribute('src');audio.load();
  root.hidden=true;root.style.display='none';document.body.classList.remove('music-open');status.hidden=true;state();
  if(caller?.isConnected)caller.focus();caller=null;
 });
 for(const event of ['timeupdate','durationchange','loadedmetadata','emptied'])audio.addEventListener(event,times);
 for(const event of ['playing','play','pause'])audio.addEventListener(event,state);
 audio.addEventListener('ended',()=>{state();move(1);});
 audio.addEventListener('error',fail);
})();
