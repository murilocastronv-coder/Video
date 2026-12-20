'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {randomUUID}=require('node:crypto');
const {createRewards,parisDay,toState,schedule}=require('../studio_rewards');
const {renderRewards,paths,byPath}=require('../studio_rewards_page');
const row=(last_day=null,last_slot=null,balance='0')=>({last_day,last_slot,balance});
test('Paris calendar, daylight saving, skipped days, and seven-day rollover are deterministic',()=>{
 assert.deepEqual(schedule,[10,10,20,20,30,40,55]);
 for(const [stamp,day] of [['2026-03-29T22:00:00Z','2026-03-30'],['2026-03-29T21:59:59Z','2026-03-29'],['2026-10-25T23:00:00Z','2026-10-26'],['2026-10-25T22:59:59Z','2026-10-25'],['2026-12-31T23:00:00Z','2027-01-01']]){
  assert.equal(parisDay(new Date(stamp)),day);
 }
 assert.equal(toState('2027-01-01',row('2026-12-31',4,'60')).cycleDay,5);
 assert.equal(toState('2026-12-21',row('2026-12-20',7,'185')).cycleDay,1);
 assert.equal(toState('2026-12-23',row('2026-12-20',7,'185')).balance,'185');
 assert.equal(toState('2026-12-23',row('2026-12-20',2,'20')).cycleDay,1);
 assert.equal(toState('2026-12-21',row('2026-12-21',7,'185')).claimedToday,true);
 assert.equal(toState('2026-12-21',row()).claimedToday,false);
});
test('all four page routes show the seven real amounts and do not display a guest balance',()=>{
 for(const [locale,profile] of [['pt','/perfil'],['en','/en/profile'],['fr','/fr/profil'],['es','/es/perfil']]){
  assert.equal(byPath.get(paths[locale]),locale);
  const html=renderRewards({locale,inApp:true,bottomNav:'<nav>TEST NAV</nav>',bottomNavAssets:'<meta name="test-nav">'});
  const data=html.match(/<script id="rewards-config" type="application\/json">(.*?)<\/script>/s)[1];
  assert.ok(JSON.parse(data).copy.notice.length>20);
  assert.match(html,/data-balance hidden/);
  assert.equal((html.match(/data-slot="/g)||[]).length,7);
  assert.ok(html.includes('href="'+profile+'" data-login'));
  assert.ok(html.includes('<nav>TEST NAV</nav>'));
  assert.match(html,/data-app-view/);
  assert.doesNotMatch(html,/data-balance[^>]*>\s*\d/);
 }
});
test('HTTP + PostgreSQL: strict origin, session isolation, deduplication, rollover and deletion',async t=>{
 if(!process.env.REWARDS_TEST_DATABASE_URL)return t.skip('set REWARDS_TEST_DATABASE_URL to use a disposable PostgreSQL cluster');
 const {Pool}=require('pg');
 const {once}=require('node:events');
 const schema='rewards_'+randomUUID().replace(/-/g,'');
 const url=process.env.REWARDS_TEST_DATABASE_URL;
 const root=new Pool({connectionString:url,max:2});
 await root.query('CREATE SCHEMA '+schema);
 const pool=new Pool({connectionString:url,options:'-c search_path='+schema,max:10});
 t.after(async()=>{await pool.end();await root.query('DROP SCHEMA '+schema+' CASCADE');await root.end();});
 await pool.query('CREATE TABLE sol_users(id bigint PRIMARY KEY); INSERT INTO sol_users(id) VALUES(1),(2)');
 let time=new Date('2026-12-20T22:00:00Z');
 const expected='https://muriloarts.art';
 const handlers={pool,currentUser:async req=>req.headers.cookie?.match(/^test=(1|2)$/)?{id:req.headers.cookie.slice(5)}:null,ensureUsersSchema:()=>Promise.resolve(),origin:expected,now:()=>time};
 const r=createRewards(handlers);
 const server=http.createServer((req,res)=>r.handle(req,res));
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);}));
 const base='http://127.0.0.1:'+server.address().port+r.apiPath;
 const get=async(user)=>{const a=await fetch(base,{headers:user?{Cookie:'test='+user}:{}});return [a.status,await a.json(),a.headers];};
 const post=async(day,{user=1,origin=expected,type='application/json',site='same-origin',body}={})=>{
  const headers={'Content-Type':type};if(user)headers.Cookie='test='+user;if(origin)headers.Origin=origin;if(site)headers['Sec-Fetch-Site']=site;
  const a=await fetch(base,{method:'POST',headers,body:body??JSON.stringify({day})});return [a.status,await a.json(),a.headers];};
 assert.deepEqual((await get(null)).slice(0,2),[401,{error:'auth'}]);
 assert.deepEqual((await post('2026-12-20',{user:null})).slice(0,2),[401,{error:'auth'}]);
 assert.equal((await post('2026-12-20',{origin:null}))[0],403);
 assert.equal((await post('2026-12-20',{origin:'https://muriloarts.art.evil.example'}))[0],403);
 assert.equal((await post('2026-12-20',{site:'cross-site'}))[0],403);
 assert.equal((await post('2026-12-20',{type:'text/plain'}))[0],415);
 assert.equal((await post('2026-12-20',{body:'x'.repeat(257)}))[0],413);
 assert.equal((await post('2026-12-20',{body:'{"day":"2026-12-20","coins":9999}'}))[0],400);
 assert.equal((await post('2026-02-31'))[0],400);
 const pre=await get(1);
 assert.equal(pre[2].get('Cache-Control'),'private, no-store');
 assert.equal(pre[2].get('vary'),'Cookie');
 assert.deepEqual(pre[1],{state:{day:'2026-12-20',timezone:'Europe/Paris',balance:'0',cycleDay:1,claimedToday:false,amount:10}});
 const jobs=await Promise.all(Array.from({length:12},()=>post('2026-12-20')));
 assert.ok(jobs.every(([status,{state}])=>status===200&&state.balance==='10'&&state.claimedToday));
 assert.equal(jobs.filter(([,a])=>a.awarded>0).length,1);
 assert.equal((await get(2))[1].state.balance,'0');
 assert.equal(await r.getBalance('1'),'10');
 assert.equal(await r.getBalance('1 OR 1=1'),null);
 // Persist across independent factory instances and requests at a calendar boundary.
 const other=createRewards(handlers);
 assert.equal(await other.getBalance('1'),'10');
 time=new Date('2026-12-20T23:00:00Z');
 const stale=await post('2026-12-20');
 assert.equal(stale[0],409);
 assert.equal(stale[1].state.day,'2026-12-21');
 assert.equal(stale[1].state.claimedToday,false);
 assert.equal((await post('2026-12-22'))[0],409);
 let sum=10;
 for(let i=1;i<=7;i++){
  time=new Date(Date.UTC(2026,11,20+i,12,0,0));
  const day=parisDay(time), item=await post(day);
  sum+=schedule[i%7];
  assert.equal(item[1].state.cycleDay,i%7+1);assert.equal(item[1].state.balance,String(sum));
 }
 time=new Date('2026-12-29T12:00:00Z');
 const missed=await post('2026-12-29');
 assert.equal(missed[1].state.cycleDay,1);
 assert.equal(missed[1].state.balance,String(sum+10));
 await pool.query('DELETE FROM sol_users WHERE id=1');
 assert.equal((await post('2026-12-29'))[0],401);
 assert.equal((await pool.query('SELECT COUNT(*)::text AS count FROM sol_studio_reward_claims')).rows[0].count,'0');
});
