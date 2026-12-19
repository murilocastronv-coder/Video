'use strict';
const links=new Set(['/','/en','/fr','/es','/catalogo/jogos','/en/catalog/games','/fr/catalogue/jeux','/es/catalogo/juegos','/jogo','/en/game','/guardioes-do-ceu-quebrado','/en/guardians-of-the-broken-sky','/fr/gardiens-du-ciel-brise','/es/guardianes-del-cielo-roto']);
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('push',event=>{
 let msg;try{msg=event.data?.json();}catch{return;}
 if(!msg||!links.has(msg.path)||typeof msg.title!=='string'||typeof msg.body!=='string')return;
 const options=Array.isArray(msg.options)?msg.options.filter(o=>o&&links.has(o.path)&&typeof o.title==='string').slice(0,2):[];
 event.waitUntil(self.registration.showNotification(msg.title,{body:msg.body,tag:msg.bonus?'murilo-daily-bonus':'murilo-arts-game',data:{path:msg.path,paths:options.map(o=>o.path)},actions:options.map((o,i)=>({action:String(i),title:o.title}))}));
});
self.addEventListener('notificationclick',event=>{
 const path=(['0','1'].includes(event.action)?event.notification.data?.paths?.[Number(event.action)]:null)||event.notification.data?.path;event.notification.close();if(!links.has(path))return;
 const target=new URL(path,self.location.origin).href;
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{
  const exact=windows.find(w=>w.url===target);if(exact)return exact.focus();return clients.openWindow(target);
 }));
});
