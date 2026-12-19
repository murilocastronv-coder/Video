'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {spawn}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs/promises');
const {createActivity,addBrowserControls,games}=require('../studio_activity');
const origin='https://muriloarts.art';
test('activity permissions, exact event schema, history aggregates, and expiry',async t=>{
 let ms=100000;
 const stored=new Map();
 const pool={query:async(sql,values)=>{
  if(sql.startsWith('INSERT')){const k=values.join('|');stored.set(k,(stored.get(k)||0)+1);}
  if(sql.startsWith('SELECT kind'))return {rows:[...stored].map(([k,n])=>{const [kind,game]=k.split('|');return {kind,game,today:n,week:n};})};
  return {rows:[]};
 }};
 const listener=createActivity({pool,isAdmin:r=>r.headers.cookie==='sol_admin=local',origin,now:()=>ms});
 const s=http.createServer((req,res)=>listener.handle(req,res,new URL(req.url,origin)).catch(()=>res.writeHead(500).end()));
 await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>s.close(r)));
 const base='http://127.0.0.1:'+s.address().port,cookie='sol_admin=local';
 const pulse=(kind='site',game='',event='pulse',id='a'.repeat(32))=>({id,kind,game,event,consent:true});
 const post=(b,h={})=>fetch(base+'/api/atividade/sinal',{method:'POST',headers:{origin,'content-type':'application/json',...h},body:JSON.stringify(b)});
 const admin=(u='/api/atividade')=>fetch(base+u,{headers:{cookie}});
 const snapshot=async()=>await(await admin()).json();
 const initial=await snapshot();
 assert.equal(initial.live.site,0);assert.equal(initial.history.series.week,0);
 assert.equal((await fetch(base+'/api/atividade')).status,401);
 const deny=await fetch(base+'/painel/atividade',{redirect:'manual'});assert.equal(deny.status,303);assert.equal(deny.headers.get('location'),'/admin');
 assert.equal((await admin('/painel/atividade')).status,200);
 for(const [b,h,status] of [[{...pulse(),consent:false},{},400],[pulse(),{'sec-gpc':'1'},204],[pulse(),{origin:'https://other.muriloarts.art'},403],[{...pulse(),email:'never'}, {},400],[pulse('game','https://bad.example'),{},400],[pulse('music','eternal'),{},400]])assert.equal((await post(b,h)).status,status);
 assert.deepEqual((await snapshot()).live,initial.live);
 assert.equal((await post(pulse())).status,204);
 assert.equal((await snapshot()).live.site,1);
 ms+=3000;
 assert.equal((await post(pulse('game','eternal'))).status,204);
 assert.equal((await snapshot()).live.game,1);
 assert.equal((await snapshot()).live.site,0);
 assert.equal((await post(pulse('game','eternal','qualified'))).status,204);
 assert.equal((await snapshot()).byGame.find(x=>x.id==='eternal').today,0);
 ms+=9000;
 await post(pulse('game','eternal','qualified'));await post(pulse('game','eternal','qualified'));
 assert.equal((await snapshot()).byGame.find(x=>x.id==='eternal').today,1);
 const id2='b'.repeat(32);
 await post(pulse('series','','pulse',id2));ms+=10500;
 await post(pulse('series','','qualified',id2));
 assert.equal((await snapshot()).history.series.today,1);
 assert.equal((await snapshot()).live.series,1);
 await post({id:id2,event:'leave'});
 assert.equal((await snapshot()).live.series,0);
 ms+=60000;
 const report=JSON.stringify(await snapshot());assert.doesNotMatch(report,/a{32}|b{32}|email|cookie|owner_id/);
 assert.equal((await snapshot()).live.game,0);assert.equal((await snapshot()).history.series.today,1);
});
test('existing server entry point serves instrumented catalog and four games, confirms auth and no database backfill',async t=>{
 const socket=http.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const base='http://127.0.0.1:'+port, password='only-for-local-dashboard-test';
 const child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'..'),env:{...process.env,DATABASE_URL:'',PORT:String(port),PUBLIC_SITE_URL:base,ADMIN_PASSWORD:password},stdio:['ignore','pipe','pipe']});
 t.after(()=>child.kill());
 let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 let ok=false;
 for(let i=0;i<80;i++){try{ok=(await fetch(base+'/')).ok;if(ok)break;}catch{}await new Promise(r=>setTimeout(r,150));}
 assert.ok(ok,logs);
 for(const u of ['/','/videos','/jogo','/eternal-monsters-online','/guardioes-do-ceu-quebrado','/forja-de-cristal','/fr/gardiens-du-ciel-brise','/es/guardianes-del-cielo-roto','/en/guardians-of-the-broken-sky']){
  const r=await fetch(base+u), body=await r.text();
  assert.equal(r.status,200,u);assert.match(body,/data-activity-controls/,u);
  if(games[u])assert.ok(body.includes('data-game="'+games[u]+'"'),u);
 }
 assert.match(await(await fetch(base+'/privacidade')).text(),/Medição opcional de atividade/);
 assert.equal((await fetch(base+'/api/atividade')).status,401);
 const gate=await fetch(base+'/painel/atividade',{redirect:'manual'});assert.equal(gate.headers.get('location'),'/admin');
 const expires=String(Date.now()+60000), crypto=require('node:crypto');
 // Sign a fixture-only cookie using the test server's synthetic secret. The
 // production sign-in itself requires its database and is not changed here.
 const localKey=crypto.createHash('sha256').update('sol-admin|'+password+'|').digest();
 const cookie='sol_admin='+expires+'.'+crypto.createHmac('sha256',localKey).update(expires).digest('hex');
 assert.match(await(await fetch(base+'/painel/atividade',{headers:{cookie}})).text(),/Atividade do Murilo Arts/);
 const stats=await (await fetch(base+'/api/atividade',{headers:{cookie}})).json();
 assert.equal(stats.available,false);
 assert.equal(Object.values(stats.live).reduce((a,b)=>a+b),0);
 assert.equal(stats.byGame.length,4);
 if(process.env.STUDIO_ACTIVITY_BROWSER){
  const pkgs=process.env.STUDIO_ACTIVITY_BROWSER;
  const {chromium}=require(pkgs+'/playwright-core');
  const runtime=await import(pkgs+'/@sparticuz/chromium/build/index.js');
  const bin=runtime.default||runtime;
  const browser=await chromium.launch({executablePath:await bin.executablePath(),headless:true,args:bin.args});
  try{
   const page=await browser.newPage();
   const sent=[];page.on('request',req=>{if(req.url().endsWith('/api/atividade/sinal'))sent.push(JSON.parse(req.postData()));});
   await page.goto(base+'/',{waitUntil:'domcontentloaded'});
   const controls=page.locator('.studio-activity-preferences');
   await controls.waitFor();await page.waitForTimeout(100);
   const notificationInvite=page.getByRole('button',{name:'Agora não',exact:true});
   if(await notificationInvite.isVisible())await notificationInvite.click();
   assert.deepEqual(sent,[]);
   await controls.locator('summary').click();
   const received=page.waitForResponse(r=>r.url().endsWith('/api/atividade/sinal'));
   await controls.getByRole('button',{name:'Permitir medição',exact:true}).click();
   const signal=await received;
   assert.equal(signal.status(),204,JSON.stringify(await signal.request().allHeaders()));
   assert.ok(sent.some(e=>e.kind==='site'&&e.event==='pulse'));
   assert.ok((await (await fetch(base+'/api/atividade',{headers:{cookie}})).json()).live.site>=1);
   await page.addInitScript(()=>localStorage.setItem('eternal-monsters-preview-1',JSON.stringify({profile:{name:'Teste',starter:'voltari',x:0,z:12,cores:5,creatures:[{species:'voltari',quantity:1}]},progress:{}})));
   await page.goto(base+'/eternal-monsters-online',{waitUntil:'domcontentloaded'});
   const autoplay=page.locator('#em-adventure-tools > button:nth-child(2)');
   await autoplay.waitFor({timeout:15000});
   await autoplay.click();
   assert.equal(await autoplay.getAttribute('aria-pressed'),'true');
   await page.waitForTimeout(12000);
   assert.ok(sent.some(e=>e.kind==='game'&&e.game==='eternal'&&e.event==='qualified'));
   await controls.locator('summary').click();
   await controls.getByRole('button',{name:'Não permitir',exact:true}).click();
   await page.waitForTimeout(200);
   assert.ok(sent.some(e=>e.event==='leave'));
   assert.equal((await (await fetch(base+'/api/atividade',{headers:{cookie}})).json()).live.game,0);
   const count=sent.length;await page.reload({waitUntil:'domcontentloaded'});await controls.waitFor();
   assert.equal(sent.length,count);
  }finally{await browser.close();}
 }
});
test('script injection only uses static allowlisted classification',()=>{
 const html='<html><head></head><body></body></html>';
 assert.equal(addBrowserControls(html,{game:'<fake-game>'}),html);
 const x=addBrowserControls(html,{game:'eternal',series:true});
 assert.match(x,/data-game="eternal" data-series="1"/);
 assert.equal(addBrowserControls(x),x);
});
