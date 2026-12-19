'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
test('offline worker warms only game assets and keeps each language scoped',async()=>{
 const root=require('node:path').resolve(__dirname,'..'),page=require(root+'/studio_crystal_page.js'),body=page.render('fr');
 const origin='https://muriloarts.art',url=origin+'/fr/forge-de-cristal',map=new Map(),events={},files=new Map();let offline=false,claimed=false,skipped=false;
 const asURL=x=>typeof x==='string'?new URL(x,origin):new URL(x.url??x.href);
 const mockFetch=async x=>{
  const u=asURL(x);
  assert.equal(u.origin,origin);
  if(offline)throw Error('offline');
  if(u.href===url)return new Response(body,{status:200,headers:{'Content-Type':'text/html'}});
  if(/^\/cartas\/crystal-?(?:engine|game|3d|music|cover)?\.(?:css|js|svg)$/.test(u.pathname)){
   files.set(u.pathname,true);return new Response('asset:'+u.pathname,{status:200});
  }
  throw Error('unexpected network URL '+u.href);
 };
 const mockCache={match:async x=>map.get(asURL(x).href)?.clone(),put:async(x,r)=>{map.set(asURL(x).href,r.clone());},keys:async()=>[...map.keys()].map(x=>({url:x})),delete:async x=>map.delete(asURL(x).href)};
 const self={registration:{scope:url},addEventListener:(n,f)=>events[n]=f,clients:{claim:async()=>{claimed=true;}},skipWaiting:async()=>{skipped=true;}};
 vm.runInNewContext(fs.readFileSync(root+'/public/cartas/crystal-offline.js','utf8'),{self,URL,Response,fetch:mockFetch,caches:{open:async()=>mockCache,keys:async()=>[],delete:async()=>{}},Set});
 async function life(name){let p;events[name]({waitUntil:x=>p=x});await p;}
 await life('install');await life('activate');assert.ok(claimed&&skipped);
 for(const p of ['crystal.css','crystal-3d.js','crystal-game.js','crystal-cover.svg','crystal-music.js','crystal-engine.js'])assert.ok(files.has('/cartas/'+p),p);
 assert.equal(files.has('/cartas/crystal-offline.js'),false);
 offline=true;
 async function handle(request){let answer,keep;events.fetch({request,respondWith:p=>answer=p,waitUntil:p=>keep=p});await keep;return answer?await answer:null;}
 assert.ok((await (await handle({method:'GET',mode:'navigate',url})).text()).includes('Forge de Cristal'));
 const music=[...map.keys()].find(x=>x.includes('/crystal-music.js'));assert.ok((await (await handle({method:'GET',mode:'cors',url:music})).text()).includes('crystal-music.js'));
 assert.equal(await handle({method:'GET',mode:'navigate',url:origin+'/fr'}),null);
 assert.equal(await handle({method:'GET',mode:'cors',url:origin+'/api/game-reminders'}),null);
});
