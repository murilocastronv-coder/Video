'use strict';
(()=>{
 const cards=[...document.querySelectorAll('.spot-card')];
 const feed=document.querySelector('.spot-feed');
 if(!feed)return;
 let active=null;
 const stop=(focus=false)=>{
  if(!active)return;
  const old=active;active=null;
  old.frame.remove();
  old.close.hidden=true;
  old.play.hidden=false;
  old.poster.hidden=false;
  if(focus)old.play.focus();
 };
 const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  if(active&&entries.some(e=>e.target===active.screen&&!e.isIntersecting))stop();
 },{root:null,threshold:0}):null;
 for(const card of cards){
  const screen=card.querySelector('.spot-screen'),poster=screen.querySelector('img'),close=screen.querySelector('button'),play=card.querySelector('.spot-play');
  if(!play||!/^[-\w]{11}$/.test(play.dataset.video||''))continue;
  observer?.observe(screen);
  play.hidden=false;
  play.addEventListener('click',()=>{
   stop();
   const frame=document.createElement('iframe');
   frame.title=play.dataset.title;
   frame.src='https://www.youtube-nocookie.com/embed/'+play.dataset.video+'?playsinline=1&rel=0&autoplay=1';
   frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   frame.allowFullscreen=true;
   frame.referrerPolicy='strict-origin-when-cross-origin';
   poster.hidden=true;
   play.hidden=true;
   close.hidden=false;
   screen.insertBefore(frame,close);
   active={screen,frame,close,play,poster};
   close.focus({preventScroll:true});
  });
  close.addEventListener('click',()=>stop(true));
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){stop(true);e.preventDefault();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
