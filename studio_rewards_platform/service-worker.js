'use strict';
const version='murilo-rewards-assets-v2';
const assets=['/rewards/ui/app.css?v=2','/rewards/ui/app.js','/rewards/ui/icon-192.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(assets))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('murilo-rewards-assets-')&&k!==version).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=='GET'||u.origin!==location.origin||!assets.includes(u.pathname+u.search))return;
 event.respondWith(fetch(event.request).then(resp=>{
  if(resp.ok){const copy=resp.clone();event.waitUntil(caches.open(version).then(c=>c.put(event.request,copy)));}
  return resp;
 }).catch(()=>caches.match(event.request).then(result=>result||new Response(null,{status:503}))));
});
