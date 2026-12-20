'use strict';
(()=>{
 const tabs=document.querySelector('[data-library-tabs]'), history=document.querySelector('[data-history]'), saved=document.getElementById('catalogo');
 if(!tabs||!history||!saved)return;
 const key='muriloarts:watch-progress:v1', items=history.querySelector('[data-history-items]'),empty=history.querySelector('[data-history-empty]'),clear=history.querySelector('[data-history-clear]'),status=history.querySelector('[data-history-status]');
 const official=new Map([...history.querySelectorAll('[data-history-key]')].map(e=>[e.dataset.historyKey,e.dataset]));
 const show=view=>{
  const selected=view==='history';
  history.hidden=!selected;saved.hidden=selected;
  tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.libraryView===view)));
  if(selected)refresh();
 };
 function refresh(){
  let records=[];
  try{const parsed=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(parsed))records=parsed.slice(0,40);}catch{}
  const seen=new Set(), fragment=document.createDocumentFragment();
  for(const record of records){
   if(!record||!official.has(record.url)||seen.has(record.url)||!Number.isFinite(record.time)||!Number.isFinite(record.duration)||record.time<5||record.duration<=0)continue;
   seen.add(record.url);
   const meta=official.get(record.url),completed=record.completed===true,progress=Math.min(100,Math.max(0,Math.round(record.time/record.duration*100)));
   const li=document.createElement('li'), a=document.createElement('a'), body=document.createElement('span'), title=document.createElement('b'), state=document.createElement('small'), bar=document.createElement('progress');
   a.href=meta.historyHref;if(meta.historyImage){const pic=document.createElement('img');pic.src=meta.historyImage;pic.alt='';pic.loading='lazy';a.append(pic);}
   title.textContent=meta.historyTitle;state.textContent=completed?history.dataset.done+' · '+history.dataset.replay:history.dataset.resume+' · '+progress+'%';
   bar.max=100;bar.value=completed?100:progress;bar.setAttribute('aria-label',state.textContent);
   body.append(title,state,bar);a.append(body);li.append(a);fragment.append(li);
  }
  items.replaceChildren(fragment);empty.hidden=seen.size>0;clear.hidden=seen.size===0;
 }
 tabs.hidden=false;tabs.addEventListener('click',event=>{const b=event.target.closest('button[data-library-view]');if(!b)return;const view=b.dataset.libraryView;const url=new URL(location.href);url.hash=view==='history'?'historico':'';window.history.replaceState(null,'',url);show(view);});
 clear.addEventListener('click',()=>{try{localStorage.removeItem(key);status.hidden=true;refresh();}catch{status.textContent=history.dataset.error;status.hidden=false;}});
 window.addEventListener('hashchange',()=>show(location.hash==='#historico'?'history':'saved'));
 show(location.hash==='#historico'?'history':'saved');
})();
