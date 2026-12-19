'use strict';
// Each language has a narrowly scoped worker and its own offline shell.
const scope=new URL(self.registration.scope);
const allowedPages=new Set(['/forja-de-cristal','/en/crystal-forge','/fr/forge-de-cristal','/es/forja-de-cristal']);
const page=scope.pathname.replace(/\/$/,'');
const namespace='murilo-crystal-offline:'+page+':';
const cacheName=namespace+'v3';
const staticPath=/^\/cartas\/crystal-(?:engine|game|3d|music)\.js$|^\/cartas\/crystal\.css$|^\/cartas\/crystal-cover\.svg$/;
function asset(u){return u.origin===scope.origin&&staticPath.test(u.pathname)&&(!u.search||/^\?v=[a-z0-9]+$/i.test(u.search));}
function allAssets(html){
 const expr=/(?:src|href)=(["'])(\/cartas\/crystal[^"']+)\1/g;
 const found=new Set();
 for(const x of html.matchAll(expr)){const url=new URL(x[2],scope.origin);if(asset(url))found.add(url.href);}
 found.add(new URL('/cartas/crystal-cover.svg',scope.origin).href);
 return [...found];
}
async function remember(cache,r){
 if(!r.ok||!r.headers.get('Content-Type')?.includes('text/html'))throw Error('offline-html');
 const value=await r.clone().text(),urls=allAssets(value);
 if(!urls.some(x=>x.includes('/crystal-engine.js'))||!urls.some(x=>x.includes('/crystal-music.js'))||!urls.some(x=>x.includes('/crystal-game.js')))throw Error('offline-assets');
 await Promise.all(urls.map(async x=>{
  const prior=await cache.match(x);if(prior&&new URL(x).search)return;
  const file=await fetch(x,{cache:'no-cache',credentials:'omit'});
  if(!file.ok)throw Error('offline-asset');
  await cache.put(x,file);
 }));
 await cache.put(new URL(page,scope.origin),r);
 const old=await cache.keys();
 await Promise.all(old.filter(k=>asset(new URL(k.url))&&!urls.includes(k.url)).map(k=>cache.delete(k)));
}
self.addEventListener('install',event=>{
 if(!allowedPages.has(page))return;
 event.waitUntil((async()=>{const cache=await caches.open(cacheName);const r=await fetch(new URL(page,scope.origin),{cache:'no-store',credentials:'omit'});await remember(cache,r);await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
 if(!allowedPages.has(page))return;
 event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(namespace)&&key!==cacheName)await caches.delete(key);await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
 if(!allowedPages.has(page)||event.request.method!=='GET')return;
 const u=new URL(event.request.url);if(u.origin!==scope.origin)return;
 if(event.request.mode==='navigate'&&u.pathname.replace(/\/$/,'')===page){
  const work=(async()=>{
   const cache=await caches.open(cacheName);
   let online;
   try{online=await fetch(event.request);if(online.ok){const save=remember(cache,online.clone()).catch(()=>{});return {response:online,save};}}catch{}
   const local=await cache.match(new URL(page,scope.origin));
   return {response:local||online||Response.error(),save:Promise.resolve()};
  })();
  event.respondWith(work.then(x=>x.response));event.waitUntil(work.then(x=>x.save));return;
 }
 if(asset(u))event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  return await cache.match(event.request.url)||await fetch(event.request);
 })());
});

