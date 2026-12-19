'use strict';
const links=new Set(['/','/en','/fr','/es','/jogo','/en/game','/guardioes-do-ceu-quebrado','/en/guardians-of-the-broken-sky','/fr/gardiens-du-ciel-brise','/es/guardianes-del-cielo-roto']);
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('push',event=>{
 let msg;try{msg=event.data?.json();}catch{return;}
 if(!msg||!links.has(msg.path)||typeof msg.title!=='string'||typeof msg.body!=='string')return;
 event.waitUntil(self.registration.showNotification(msg.title,{body:msg.body,tag:'murilo-arts-game',data:{path:msg.path}}));
});
self.addEventListener('notificationclick',event=>{
 const path=event.notification.data?.path;event.notification.close();if(!links.has(path))return;
 const target=new URL(path,self.location.origin).href;
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{
  const exact=windows.find(w=>w.url===target);if(exact)return exact.focus();return clients.openWindow(target);
 }));
});
