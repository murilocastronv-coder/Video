'use strict';
(() => {
 const counter=document.querySelector('[data-presence="total"]');if(!counter)return;
 async function refresh(){
  if(document.hidden)return;
  try{
   const res=await fetch('/aurora/presence',{cache:'no-store'});
   if(!res.ok)throw Error('offline');
   const data=await res.json();
   if(!Number.isSafeInteger(data.total)||data.total<0)throw Error('invalid');
   counter.textContent=data.total;
  }catch{counter.textContent='—';}
 }
 refresh();setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh);
})();
