'use strict';
(() => {
 const keys=['real','npcs','total'];
 async function refresh(){
  if(document.hidden)return;
  try{
   const res=await fetch('/aurora/presence',{cache:'no-store'});
   if(!res.ok)throw Error('offline');
   const data=await res.json();
   if(!keys.every(k=>Number.isSafeInteger(data[k])&&data[k]>=0)||data.total!==data.real+data.npcs)throw Error('invalid');
   for(const k of keys)document.querySelector('[data-presence="'+k+'"]').textContent=data[k];
  }catch{for(const k of keys)document.querySelector('[data-presence="'+k+'"]').textContent='—';}
 }
 refresh();setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh);
})();
