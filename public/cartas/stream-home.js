(()=>{
 'use strict';
 const $=s=>document.querySelector(s);
 const search=$('#stream-search'), empty=$('#stream-no-results'), form=$('#stream-search-form');
 if(search&&empty){
  const cards=[...document.querySelectorAll('[data-stream-card]')];
  const rows=[...document.querySelectorAll('[data-stream-row]')];
  const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const index=cards.map(card=>[card,fold(card.querySelector('h3')?.textContent)]);
  const filter=()=>{
   const q=fold(search.value.trim());
   document.body.classList.toggle('stream-searching',!!q);
   let found=0;
   for(const [card,title] of index){card.hidden=!title.includes(q);if(!card.hidden)found++;}
   for(const row of rows)row.hidden=!row.querySelector('[data-stream-card]:not([hidden])');
   empty.hidden=found>0||!q;
  };
  search.addEventListener('input',filter);
  form?.addEventListener('submit',e=>{e.preventDefault();filter();if(search.value.trim())$('#series')?.scrollIntoView({block:'start'});});
  if(search.value)filter();
 }
 const shelf=$('#stream-continue'), name=$('#stream-continue-name'), link=$('#stream-continue-link'), progress=$('#stream-continue-progress');
 if(!shelf||!name||!link||!progress)return;
 const published=new Map([...shelf.querySelectorAll('[data-stream-resume-path]')].map(e=>[e.dataset.streamResumePath,[e.dataset.streamResumeTitle,e.dataset.streamResumeHref]]));
 const key='muriloarts:watch-progress:v1';
 const refresh=()=>{
  let raw;
  try{raw=JSON.parse(localStorage.getItem(key)||'[]');}catch{raw=[];}
  const entry=Array.isArray(raw)&&raw.find(x=>x&&published.has(x.url)&&x.completed===false&&Number.isFinite(x.time)&&Number.isFinite(x.duration)&&x.time>=3&&x.duration>x.time);
  shelf.hidden=!entry;
  if(!entry)return;
  const [title,href]=published.get(entry.url);
  link.href=href;
  name.textContent=title;
  progress.value=Math.floor(100*entry.time/entry.duration);
 };
 refresh();addEventListener('pageshow',refresh);
 addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh();});
})();
