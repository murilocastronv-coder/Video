(()=>{
 'use strict';
 const get=id=>document.getElementById(id);
 const dialog=get('catalog-player');
 if(!dialog)return;
 const title=get('catalog-player-title'), frame=get('catalog-player-frame'), failure=get('catalog-player-error'), kicker=get('catalog-player-kicker'), detail=get('catalog-player-details'), summary=get('catalog-player-summary'), nav=get('catalog-player-episodes'), prev=get('catalog-episode-prev'), next=get('catalog-episode-next');
 let trigger=null, entries=[], index=-1;
 const buttons=()=>[...document.querySelectorAll('button[data-kind=series][data-player=video],button[data-kind=series][data-player=native-video]')];
 function openPlayer(button,fresh){
  const p=button.dataset;
  if(p.player!=='video'&&p.player!=='widget'&&p.player!=='audio'&&p.player!=='game'&&p.player!=='native-video')return;
  document.dispatchEvent(new Event('catalog:video-opening'));
  if(fresh){
   trigger=button;
   const candidate=(p.player==='video'||p.player==='native-video')?buttons().find(b=>b.dataset.source===p.source):null;
   entries=candidate?buttons().filter(b=>b.dataset.language===candidate.dataset.language):[];
   index=entries.findIndex(b=>b.dataset.source===p.source);
  }
  title.textContent=p.title;
  kicker.textContent=p.eyebrow||'';
  summary.textContent=p.description||'';
  failure.hidden=true;
  nav.hidden=entries.length<2;
  detail.hidden=!summary.textContent&&nav.hidden;
  prev.disabled=index<1; next.disabled=index<0||index>=entries.length-1;
  let el;
  if(p.player==='audio'){
   el=document.createElement('audio');el.controls=true;el.preload='metadata';el.setAttribute('aria-label',p.title);el.addEventListener('error',()=>{failure.hidden=false});
  }else if(p.player==='native-video'){
   el=document.createElement('video');el.controls=true;el.playsInline=true;el.preload='metadata';el.setAttribute('aria-label',p.title);el.style.cssText='display:block;width:100%;max-height:62dvh;background:#101014';el.addEventListener('error',()=>{failure.hidden=false});
  }else{
   el=document.createElement('iframe');el.title=p.title;el.referrerPolicy='strict-origin-when-cross-origin';el.allow='encrypted-media; picture-in-picture; fullscreen';el.allowFullscreen=true;
   if(p.player==='widget')el.className='music-widget';
   if(p.player==='game'){el.className='game-frame';el.setAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock');el.allow='fullscreen';}
  }
  if(p.player==='native-video'&&p.kind==='series')el.dataset.activityKind='series';
  el.src=p.source;frame.replaceChildren(el);
  if(!dialog.open)dialog.showModal();
  if(p.player==='audio')el.play().catch(()=>{});
 }
 document.addEventListener('click',event=>{const button=event.target.closest('button[data-player]');if(button&&!dialog.open)openPlayer(button,true);});
 prev.addEventListener('click',()=>{if(index>0)openPlayer(entries[--index],false);});
 next.addEventListener('click',()=>{if(index<entries.length-1)openPlayer(entries[++index],false);});
 dialog.addEventListener('close',()=>{frame.replaceChildren();if(trigger)trigger.focus();entries=[];index=-1;trigger=null;});
 dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
})();
