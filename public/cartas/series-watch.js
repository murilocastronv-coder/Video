'use strict';
(()=>{
 const root=document.querySelector('[data-series-watch]');if(!root)return;
 const key='muriloarts:watch-progress:v1',by=s=>root.querySelector(s);
 const shell=by('[data-player-shell]'),stage=by('[data-player-stage]'),poster=by('[data-poster]'),controls=by('[data-player-controls]'),play=by('[data-play]'),restart=by('[data-restart]'),screen=by('[data-screen]'),status=by('[data-player-status]'),failure=by('[data-play-error]');
 const completeNext=by('[data-complete-next]');
 const {videoId:id,native,embed,episodePath:url,episodeTitle:title,resumeLabel,exitLabel,screenLabel,nextLabel}=root.dataset;
 if(!native&&!embed)return;
 const clean=r=>!!r&&typeof r.id==='string'&&typeof r.url==='string'&&r.url.startsWith('/')&&Number.isFinite(r.time)&&Number.isFinite(r.duration)&&r.time>=0&&r.duration>0&&Number.isFinite(r.updatedAt);
 function entries(){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(clean).slice(0,39):[]}catch{return []}}
 function clock(n){const whole=Math.max(0,Math.floor(n));return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')}
 const episodeId=id||native;
 const saved=entries().find(r=>r.id===episodeId&&r.url===url&&!r.completed&&r.time>=5&&r.time<r.duration);
 if(saved){play.querySelector('span').textContent=resumeLabel+' '+clock(saved.time);restart.hidden=false}
 play.hidden=false;
 let media=null,started=false,timer=null,adapter=null,mode=null,hasPlayback=false,initial=0,ended=false,exitSink=false;
 function save(complete=false){
  if(!adapter||!hasPlayback)return;
  try {
   const now=adapter.time(),duration=adapter.duration();
   if(!Number.isFinite(now)||!Number.isFinite(duration)||duration<=0||(!complete&&now<5)||(!complete&&ended))return;
   const time=complete?duration:Math.min(duration,Math.max(0,now));
   localStorage.setItem(key,JSON.stringify([{id:episodeId,url,title,time,duration,updatedAt:Date.now(),completed:complete},...entries().filter(r=>r.id!==episodeId||r.url!==url)]));
  }catch{}
 }
 function playback(){hasPlayback=true;ended=false;status.textContent='';if(completeNext)completeNext.hidden=true;clearInterval(timer);timer=setInterval(save,3000);}
 function pause(){clearInterval(timer);timer=null;save();}
 function finish(){clearInterval(timer);timer=null;ended=true;save(true);status.textContent=nextLabel;if(completeNext)completeNext.hidden=false;}
 function reveal(){poster.hidden=true;controls.hidden=false;screen.hidden=false;}
 function failed(){failure.hidden=false;}
 function youtubeApi(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script');const previous=window.onYouTubeIframeAPIReady;
   const onReady=()=>{try{if(typeof previous==='function')previous()}finally{clearTimeout(wait);window.YT?.Player?resolve(window.YT):reject(new Error('YT'))}};
   window.onYouTubeIframeAPIReady=onReady;
   const wait=setTimeout(()=>reject(new Error('YT timeout')),10000);
   script.src='https://www.youtube.com/iframe_api';script.async=true;
   script.addEventListener('error',()=>{clearTimeout(wait);reject(new Error('YT unavailable'))},{once:true});
   document.head.append(script);
  });
 }
 function start(resume) {
  if(started)return;
  started=true;initial=resume&&saved?Math.floor(saved.time):0;
  if(native){
   media=document.createElement('video');media.src=native;media.controls=true;media.playsInline=true;media.preload='metadata';
   adapter={time:()=>media.currentTime,duration:()=>media.duration};
   media.addEventListener('loadedmetadata',()=>{if(initial&&Number.isFinite(media.duration)&&initial<media.duration)media.currentTime=initial},{once:true});
   media.addEventListener('playing',playback);media.addEventListener('pause',pause);media.addEventListener('ended',finish);media.addEventListener('error',failed);
   stage.append(media);reveal();media.play().catch(()=>{});return;
  }
  const u=new URL(embed);
  if(u.origin!=='https://www.youtube-nocookie.com'||!/^\/embed\/[\w-]{11}$/.test(u.pathname))return;
  u.searchParams.set('origin',location.origin);u.searchParams.set('enablejsapi','1');u.searchParams.set('autoplay','1');
  u.searchParams.set('hl',document.documentElement.lang);
  if(initial)u.searchParams.set('start',String(initial));
  media=document.createElement('iframe');media.src=u.href;media.title=title;media.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';media.allowFullscreen=true;media.referrerPolicy='strict-origin-when-cross-origin';
  stage.append(media);reveal();
  youtubeApi().then(YT=>{
   const player=new YT.Player(media,{events:{
    onReady:ev=>{
     const p=ev.target;adapter={time:()=>p.getCurrentTime(),duration:()=>p.getDuration()};
    },
    onError:failed,
    onStateChange:ev=>{const target=ev.target;adapter={time:()=>target.getCurrentTime(),duration:()=>target.getDuration()};if(ev.data===YT.PlayerState.PLAYING){
     // The embed's start parameter can snap to an earlier keyframe.
     if(initial&&target.getDuration()>initial&&Math.abs(target.getCurrentTime()-initial)>1)target.seekTo(initial,true);
     initial=0;playback();
    }else if(ev.data===YT.PlayerState.ENDED)finish();else pause();}
   }});return player;
  }).catch(()=>{/* The plain embed still plays if the API is blocked. */});
 }
 play.addEventListener('click',()=>start(true));restart.addEventListener('click',()=>start(false));
 addEventListener('pagehide',()=>save());document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 function setMode(value){
  mode=value;document.body.classList.toggle('sw-immersive',mode==='overlay');
  screen.textContent=value?exitLabel:screenLabel;screen.setAttribute('aria-pressed',String(!!value));
  if(value==='overlay'){
   exitSink=true;
   for(const node of document.querySelectorAll('.sw-header,.sw-crumb,.sw-meta,.sw-episodes,footer,[data-site-reminders]'))node.inert=true;
  }else if(exitSink){
   for(const node of document.querySelectorAll('.sw-header,.sw-crumb,.sw-meta,.sw-episodes,footer,[data-site-reminders]'))node.inert=false;
   exitSink=false;screen.focus();
  }
 }
 screen.addEventListener('click',async()=>{
  if(mode==='overlay'){setMode(null);return}
  if(document.fullscreenElement===shell){await document.exitFullscreen();return}
  if(typeof shell.requestFullscreen==='function'){
   try{await shell.requestFullscreen();if(document.fullscreenElement===shell){setMode('native');return}}catch{}
  }
  setMode('overlay');
 });
 document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement===shell)setMode('native');else if(mode==='native')setMode(null)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mode==='overlay'){e.preventDefault();setMode(null)}});
})();
