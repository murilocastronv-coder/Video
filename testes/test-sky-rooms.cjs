'use strict';

const {createServer}=require('node:http');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createSkyRooms}=require('../studio_sky_rooms');

async function fixture(t){
 let time=1_000_000;
 const origin='https://muriloarts.art';
 const rooms=createSkyRooms({origin,now:()=>time});
 const server=createServer((req,res)=>rooms.handle(req,res,new URL(req.url,origin)));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 async function post(name,data,headers={}){
  const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/sky/'+name,{method:'POST',
   headers:{'content-type':'application/json',origin,...headers},body:JSON.stringify(data)});
  assert.equal(res.headers.get('cache-control'),'no-store');
  return {status:res.status,data:await res.json()};
 }
 return {post,tick:ms=>{time+=ms;}};
}

test('two peers sync their movement, collectibles and completion; rooms never disclose the other token',async t=>{
 const {post}=await fixture(t);
 const made=await post('create',{level:43});assert.equal(made.status,201);
 const a=made.data;assert.equal(a.host,true);assert.match(a.code,/^[A-Z2-9]{6}$/);
 const joined=await post('join',{code:a.code.toLowerCase()});assert.equal(joined.status,200);
 const b=joined.data;assert.equal(b.host,false);assert.equal(b.level,43);
 assert.notEqual(a.id,a.token);assert.notEqual(a.id,b.id);assert.notEqual(b.id,b.token);assert.notEqual(b.token,a.token);
 assert.ok(!JSON.stringify(b).includes(a.token));
 assert.equal((await post('join',{code:a.code})).status,409);
 const move=(p,level,x,hero,done,items)=>post('sync',{code:p.code,token:p.token,level,x,y:5,face:1,hero,done,items});
 const hostMove=await move(a,43,20,'lina',false,[1,1,3]);assert.equal(hostMove.status,200);
 assert.deepEqual(hostMove.data.items,[1,3]);
 const joinMove=await move(b,43,27,'pipo',true,[2]);assert.equal(joinMove.status,200);
 assert.equal(joinMove.data.cleared,true);
 assert.deepEqual(joinMove.data.items,[1,2,3]);
 assert.ok(!Object.hasOwn(joinMove.data,'token'));
 assert.deepEqual(joinMove.data.players.map(x=>[x.id,x.x,x.hero,x.done]),[[a.id,20,0,false],[b.id,27,1,true]]);
 const next=await move(a,44,2,0,false,[]);assert.equal(next.data.level,44);assert.equal(next.data.cleared,false);
 const stale=await move(b,43,400,1,true,[15]);assert.equal(stale.data.level,44);assert.deepEqual(stale.data.items,[]);
 assert.equal(stale.data.players.find(x=>x.id===b.id).ready,false);
 assert.equal((await post('leave',{code:a.code,token:a.token})).status,200);
 const resumed=await move(b,44,27,1,false,[15]);assert.equal(resumed.data.host,true);
 assert.deepEqual(resumed.data.players.map(x=>x.id),[b.id]);
 assert.equal((await post('leave',{code:b.code,token:b.token})).status,200);
 assert.equal((await post('join',{code:b.code})).status,404);
});

test('same-origin JSON, valid chapter and item IDs, and idle expiry are enforced',async t=>{
 const {post,tick}=await fixture(t);
 assert.equal((await post('create',{level:1},{origin:'https://example.net'})).status,403);
 assert.equal((await post('create',{level:201})).status,400);
 assert.equal((await post('create',{level:1},{'content-type':'text/plain'})).status,415);
 const {data:a}=await post('create',{level:200});
 const base={code:a.code,token:a.token,level:200,x:10,y:15,face:-1,hero:1,done:false};
 assert.equal((await post('sync',{...base,items:[32]})).status,400);
 assert.equal((await post('sync',{...base,items:[31]})).status,200);
 tick(13*60_000);
 assert.equal((await post('join',{code:a.code})).status,404);
});
