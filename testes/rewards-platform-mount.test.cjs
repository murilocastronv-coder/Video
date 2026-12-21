'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {matches,handle}=require('../studio_rewards_platform/mount.cjs');
test('mount isolates the hosted preview and never intercepts games or old rewards',async()=>{
 for(const route of ['/eternal-monsters-online','/android','/aurora/world','/api/conta','/recompensas','/en/rewards'])assert.equal(matches(route),false);
 for(const route of ['/','/rewards','/en','/fr','/es','/de','/it'])assert.equal(matches(route),true);
 const s=http.createServer((req,res)=>handle(req,res,new URL(req.url,'http://127.0.0.1')));
 await new Promise(r=>s.listen(0,'127.0.0.1',r));
 try{
  const origin='http://127.0.0.1:'+s.address().port;
  const get=(p,options)=>fetch(origin+p,options);
  const title=await (await get('/')).text();
  assert.match(title,/Murilo Rewards/);assert.doesNotMatch(title,/Vila Aurora|aurora\/client/);
  assert.match(title,/Oportunidades em outros sites/);
  assert.match(title,/https:\/\/www\.prolific\.com\/participants-join-us/);
  assert.match(title,/https:\/\/www\.clickworker\.com\/clickworker\//);
  const french=await (await get('/rewards?view=surveys&lang=fr')).text();
  assert.match(french,/Opportunités sur d’autres sites/);
  assert.match(french,/ne créditent pas notre portefeuille/);

  const wallet=await get('/rewards?view=wallet&lang=pt');const walletHtml=await wallet.text();assert.match(walletHtml,/Carteira/);assert.doesNotMatch(walletHtml,/clickworker.com/);
  const status=await (await get('/rewards/api/status')).json();assert.equal(status.realMoneyEnabled,false);assert.equal(status.authenticated,false);
  const offers=await (await get('/rewards/api/offers?country=FR')).json();assert.deepEqual(offers.offers,[]);
  assert.equal((await get('/rewards/api/withdrawals',{method:'POST'})).status,423);
  assert.equal((await get('/rewards/api/admin')).status,423);
  const pwa=await (await get('/rewards/manifest.webmanifest')).json();assert.equal(pwa.scope,'/rewards/');assert.equal(pwa.start_url,pwa.scope);
  const sw=await (await get('/rewards/service-worker.js')).text();assert.doesNotMatch(sw,/\/rewards\/api/);
 }finally{await new Promise(r=>s.close(r));}
});
