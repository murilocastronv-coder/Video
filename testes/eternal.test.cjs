'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {create,internals,WILDS,PHASE}=require('../studio_eternal_api');

test('aliases expose no email; normalize and enforce character restrictions',()=>{
 assert.equal(internals.alias('   Élio  da Luz '),'Élio da Luz');
 for(const name of ['x','x@test.example','a😬b','A\u202eB','B\nCA','a'.repeat(25),null])assert.equal(internals.alias(name),null);
 assert.equal(internals.alias('Éloïse-7'),'Éloïse-7');
});
test('move validates finite bounds, sequence and a replenishing server speed budget',()=>{
 let p={x:0,z:12,seq:0,move_at:1000,move_credit:2};
 assert.throws(()=>internals.movement(p,{x:5,z:12,seq:1},1001),/move_too_soon/);
 assert.throws(()=>internals.movement(p,{x:5,z:12,seq:8},2600),/move_sequence/);
 assert.throws(()=>internals.movement(p,{x:44,z:44,seq:1},60000),/move_too_far/);
 assert.throws(()=>internals.movement(p,{x:Infinity,z:44,seq:1},60000),/invalid_move/);
 assert.throws(()=>internals.movement(p,{x:46,z:12,seq:1},1001),/invalid_move/);
 const m=internals.movement(p,{x:10,z:12,seq:1},2000);
 assert.equal(m.seq,1);assert.equal(m.x,10);assert.ok(m.credit<PHASE.initialCredit);
 p={...p,...m,move_credit:m.credit,move_at:2000};
 assert.throws(()=>internals.movement(p,{x:19,z:12,seq:2},2200),/move_too_far/);
 assert.equal(internals.movement(p,{x:19,z:12,seq:2},3000).x,19);
});
test('bond prompts are earned in chronological order and expire',()=>{
 const e={id:'proof',species:'braseiro',status:'active',bond:0,turn:0,expires_at:40000};
 for(const [turn,bond,want] of [[0,0,'observe'],[1,26,'calm'],[2,63,'offer'],[3,100,'capture']]){
  assert.equal(internals.publicEncounter({...e,bond,turn},2000).prompt,want);
 }
 assert.equal(internals.publicEncounter(e,40000),null);
 assert.equal(WILDS.brasEiro,undefined);
});
test('origin guard handles same-origin reads and Render TLS, rejects missing POST and sibling sites',()=>{
 const request=(origin,site,forwarded)=>({socket:{encrypted:false},headers:{host:'game.example',origin,'sec-fetch-site':site,'x-forwarded-proto':forwarded}});
 assert.equal(internals.sameOrigin(request(undefined,'same-origin'),undefined,false),true);
 assert.equal(internals.sameOrigin(request(undefined,'same-origin'),undefined,true),false);
 assert.equal(internals.sameOrigin(request('https://game.example','same-origin','https'),undefined,true),true);
 assert.equal(internals.sameOrigin(request('https://foo.game.example','same-site','https'),undefined,true),false);
 assert.equal(internals.sameOrigin(request('http://game.example','same-origin','https'),'https://game.example',true),false);
});

let PGlite;
for(const name of ['@electric-sql/pglite'])try{PGlite=require(name).PGlite;break;}catch{}

function litePool(db){
 let queue=Promise.resolve();
 return {connect:async()=>{
  let release;
  const previous=queue;
  queue=new Promise(resolve=>{release=resolve;});
  await previous;
  return {query:(sql, params)=>params?db.query(sql,params):db.exec(sql).then(r=>r[0]||{rows:[]}),release};
 }};
}
async function host(t,pool,clock){
 const handler=create({pool,currentUser:async req=>{
  // Test fixtures only. Production is wired to auth.quem.
  const key=req.headers.cookie?.match(/^test_session=example-(1|2)$/)?.[1];
  return key?{id:key,name:'Private website name',email:'private@example.invalid'}:null;
 },now:clock});
 const server=http.createServer(async(req,res)=>{
  if(!await handler(req,res,new URL(req.url,'http://127.0.0.1'))) {res.writeHead(404);res.end('existing server fallback');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const call=async(who,op,body,more={})=>{
  const response=await fetch(origin+'/api/eternal/'+op,{method:body===undefined?'GET':'POST',
   headers:{origin,'content-type':'application/json',...(who?{cookie:'test_session=example-'+who}:{}),...more},
   body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json();
  assert.match(response.headers.get('cache-control')||'',/no-store/);
  assert(!JSON.stringify(data).includes('Private website name'));
  assert(!JSON.stringify(data).includes('private@example.invalid'));
  assert(!JSON.stringify(data).includes('user_id'));
  return {status:response.status,...data};
 };
 const close=()=>new Promise(resolve=>server.close(resolve));
 return {call,close};
}
test('real PostgreSQL via PGlite + two HTTP clients: movement, one capture, online presence, persistence and cascade', {skip:!PGlite&&'Install test-only @electric-sql/pglite.'},async t=>{
 const dir=await mkdtemp(join(tmpdir(),'eternal-api-test-'));
 let db=new PGlite(dir),h;
 t.after(async()=>{if(h)await h.close();if(db)await db.close();await rm(dir,{recursive:true,force:true});});
 await db.exec("CREATE TABLE sol_users (id bigint PRIMARY KEY); INSERT INTO sol_users(id) VALUES(1),(2);");
 let ts=100000;
 h=await host(t,litePool(db),()=>ts);
 const call=(...a)=>h.call(...a);
 assert.equal((await call(null,'state')).status,401);
 assert.equal((await call(1,'state')).profile,null);
 assert.equal((await call(1,'profile',{name:'Élio teste',starter:'pyrax'},{origin:'https://evil.invalid'})).status,403);
 assert.equal((await call(1,'profile',{name:'real@example.com',starter:'pyrax'})).error,'invalid_profile');
 const p1=await call(1,'profile',{name:'Élio teste',starter:'pyrax'});
 assert.equal(p1.status,200);assert.equal(p1.profile.z,12);assert.equal(p1.profile.seq,0);
 assert.deepEqual(p1.profile.creatures,[{species:'pyrax',quantity:1}]);
 assert.equal((await call(1,'profile',{name:'Different',starter:'pyrax'})).error,'profile_exists');
 const p2=await call(2,'profile',{name:'Orquídea',starter:'aquaryn'});assert.equal(p2.status,200);
 assert.equal((await call(1,'presence')).count,0);
 const in1=await call(1,'presence',{active:true});assert.equal(in1.count,1);assert.equal(in1.active,true);
 assert.deepEqual((await call(2,'presence')).peers,[]);
 const in2=await call(2,'presence',{active:true});assert.equal(in2.count,2);assert.equal(in2.peers[0].name,'Élio teste');
 assert.match(in2.peers[0].id,/^[a-f0-9-]{36}$/);
 assert.equal((await call(1,'encounter',{seq:0,target:'braseiro'})).error,'too_far');
 ts+=1000;
 assert.equal((await call(1,'move',{seq:1,x:-27,z:-40})).error,'move_too_far');
 for(const [i,[x,z]] of [[-5,5],[-10,-2],[-15,-9],[-20,-15]].entries()){
  ts+=1200;
  const step=await call(1,'move',{x,z,seq:i+1});
  assert.equal(step.status,200,JSON.stringify(step));assert.equal(step.profile.seq,i+1);
 }
 const enc=(await call(1,'encounter',{target:'braseiro',seq:4})).encounter;
 assert.equal(enc.prompt,'observe');
 assert.equal((await call(1,'move',{x:-20,z:-14,seq:5})).error,'encounter_active');
 assert.equal((await call(2,'bond',{id:enc.id,turn:0,action:'observe'})).error,'encounter_missing');
 assert.equal((await call(1,'bond',{id:enc.id,turn:0,action:'capture'})).error,'bond_incomplete');
 let e=enc;
 for(const next of ['observe','calm','offer']){
  ts+=500;
  const result=await call(1,'bond',{id:e.id,turn:e.turn,action:next});
  assert.equal(result.status,200,JSON.stringify(result));e=result.encounter;
 }
 assert.equal(e.bond,100);
 ts+=500;
 const capture={id:e.id,turn:e.turn,action:'capture'};
 const [first,replay]=await Promise.all([call(1,'bond',capture),call(1,'bond',capture)]);
 assert.equal(first.status,200,JSON.stringify(first));assert.equal(replay.status,200);
 assert.equal(first.captured,'braseiro');assert.equal(replay.captured,'braseiro');
 assert.deepEqual(first.profile.creatures.find(x=>x.species==='braseiro'),{species:'braseiro',quantity:1});
 assert.deepEqual((await call(2,'state')).profile.creatures,[{species:'aquaryn',quantity:1}]);
 assert.equal((await call(1,'presence',{active:false})).count,1);
 ts+=15000;
 assert.equal((await call(2,'presence')).count,0);
 await h.close();h=null;await db.close();db=null;
 db=new PGlite(dir);h=await host(t,litePool(db),()=>ts);
 const durable=await call(1,'state');
 assert.equal(durable.profile.seq,4);assert.equal(durable.profile.x,-20);
 assert.deepEqual(durable.profile.creatures.find(x=>x.species==='braseiro'),{species:'braseiro',quantity:1});
 await db.query('DELETE FROM sol_users WHERE id=$1',[1]);
 for(const table of ['eternal_profiles','eternal_creatures','eternal_encounters']){
  assert.equal((await db.query('SELECT count(*)::int AS n FROM '+table+' WHERE user_id=$1',[1])).rows[0].n,0);
 }
});

test('idle routes use complete five-minute blocks, are bounded, and differ',()=>{
 const {STEP,LIMIT,report}=require('../studio_eternal_idle');
 assert.equal(report('meadow',100,0).steps,0);
 assert.equal(report('ridge',100,100+STEP-1).xp,0);
 assert.equal(report('ridge',100,100+STEP).xp,8);
 assert.equal(report('meadow',100,100+LIMIT*10).duration,LIMIT);
 assert.equal(report('river',100,100+LIMIT*10).materials,96);
});

test('Idle integration: durable server time, one active expedition, one credit, player isolation', {skip:!PGlite&&'Install test-only @electric-sql/pglite.'},async t=>{
 const db=new PGlite();
 await db.exec("CREATE TABLE sol_users (id bigint PRIMARY KEY); INSERT INTO sol_users(id) VALUES(1),(2);");
 let ts=Date.UTC(2026,11,19);
 const h=await host(t,litePool(db),()=>ts);
 t.after(async()=>{await h.close();await db.close();});
 const {LIMIT}=require('../studio_eternal_idle');
 await h.call(1,'profile',{name:'Trainer Ada',starter:'pyrax'});
 await h.call(2,'profile',{name:'Trainer Bo',starter:'sylvor'});
 assert.equal((await h.call(null,'idle')).status,401);
 assert.equal((await h.call(1,'idle-start',{route:'__proto__'})).status,400);
 assert.equal((await h.call(1,'idle-start',{route:'meadow'},{origin:'https://invalid.example'})).status,403);
 const [first,again]=await Promise.all([h.call(1,'idle-start',{route:'river',startedAt:0}),h.call(1,'idle-start',{route:'ridge'})]);
 assert.equal(first.status,200);assert.equal(again.status,200);
 const id=first.expedition.id;
 assert.equal(id,again.expedition.id);
 assert.equal(first.expedition.startedAt,ts);
 assert.equal(first.expedition.estimate.steps,0);
 assert.equal((await h.call(1,'idle-claim',{id,xp:99999,end:ts+LIMIT})).error,'idle_too_soon');
 assert.equal((await h.call(2,'idle-claim',{id})).status,404);
 ts+=LIMIT*2;
 const [claim,retry]=await Promise.all([h.call(1,'idle-claim',{id}),h.call(1,'idle-claim',{id})]);
 assert.equal(claim.status,200);assert.equal(retry.status,200);
 assert.deepEqual(claim.report,retry.report);
 assert.equal(claim.report.duration,LIMIT);assert.equal(claim.report.steps,288);
 assert.equal(claim.inventory.gold,claim.report.gold);
 const state=await h.call(1,'idle');
 assert.deepEqual(state.inventory,claim.inventory);assert.equal(state.expedition,null);
 assert.equal((await h.call(2,'idle')).inventory.gold,0);
 const fresh=await h.call(1,'idle-start',{route:'meadow'});
 assert.notEqual(fresh.expedition.id,id);
 assert.equal((await h.call(1,'idle-claim',{id})).expedition.id,fresh.expedition.id);
 assert.equal((await h.call(1,'idle')).inventory.gold,claim.inventory.gold);
 await db.exec('DELETE FROM sol_users WHERE id=1');
 assert.equal((await db.query('SELECT * FROM eternal_idle_dispatch')).rows.length,0);
 assert.equal((await db.query('SELECT * FROM eternal_idle_inventory')).rows.length,0);
});
