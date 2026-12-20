'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const {Readable}=require('node:stream');
const {createSocial}=require('../studio_social');
const key='a'.repeat(32);
const secondKey='b'.repeat(32);
const NOW='2026-12-18T15:00:00Z';

function setup(){
 const comments=[];
 const votes=new Map();
 const used=new Map(),reports=new Set(),blocks=new Set();
 const calls=[];
 let nextID=0;
 const pool={query:async({text,values})=>{
  calls.push({text,values});
  if(/CREATE TABLE/.test(text))return {rows:[],rowCount:0};
  if(/SELECT c.work_key AS key/.test(text)){
   const grouped=new Map();
   for(const c of comments)if(values[0].includes(c.key)&&(c.status==='pending'||c.status==='approved'&&[...reports].some(r=>r.startsWith(c.id+':'))))grouped.set(c.key,(grouped.get(c.key)||0)+1);
   return {rows:[...grouped].map(([key,count])=>({key,count}))};
  }
  if(/SELECT reaction/.test(text)){
   const [k,v]=values;
   return {rows:['like','dislike','smile'].map(reaction=>({reaction,count:[...votes].filter(([a,b])=>a.startsWith(k)&&b===reaction).length,mine:votes.get(k+v)===reaction}))};
  }
  if(/SELECT id,body,created_at,status,mine,/.test(text)){
   // Include private records intentionally in this mock to test the JS fallback.
   return {rows:comments.filter(c=>c.key===values[0]&&(!blocks.has(values[1]+':'+c.owner)||values[2]&&[...reports].some(r=>r.startsWith(c.id+':')))).reverse().map(c=>({...c,mine:c.owner===values[1],reported:reports.has(c.id+':'+values[1]),reports:values[2]?[...reports].filter(r=>r.startsWith(c.id+':')).length:null}))};
  }
  if(/INSERT INTO sol_catalog_reactions/.test(text)){
   const [k,v,r]=values;votes.set(k+v,r);return {rowCount:1};
  }
  if(/DELETE FROM sol_catalog_reactions/.test(text)){
   const [k,v]=values;votes.delete(k+v);return {rowCount:1};
  }
  if(/INSERT INTO sol_catalog_comments/.test(text)){
   const [k,v,body]=values, count=used.get(v)||0;
   if(count===5)return {rowCount:0};
   used.set(v,count+1);
   const id=String(++nextID);
   comments.push({id,key:k,owner:v,body,status:'pending',created_at:NOW});
   return {rowCount:1,rows:[{id}]};
  }
  if(/INSERT INTO sol_catalog_comment_reports/.test(text)){
   const [id,k,viewer]=values;
   const hit=comments.find(c=>c.id===id&&c.key===k&&c.status==='approved'&&c.owner!==viewer);
   if(hit)reports.add(id+':'+viewer);
   return {rows:[{found:!!hit}]};
  }
  if(/INSERT INTO sol_catalog_comment_blocks/.test(text)){
   const [id,k,viewer]=values;
   const hit=comments.find(c=>c.id===id&&c.key===k&&c.status==='approved'&&c.owner!==viewer);
   if(hit)blocks.add(viewer+':'+hit.owner);
   return {rows:[{found:!!hit}]};
  }
  if(/DELETE FROM sol_catalog_comment_blocks/.test(text)){
   const [id,k,viewer]=values;
   const hit=comments.find(c=>c.id===id&&c.key===k);
   if(hit)blocks.delete(viewer+':'+hit.owner);
   return {rowCount:hit?1:0};
  }
  if(/DELETE FROM sol_catalog_comments/.test(text)){
   const [id,k,v,a]=values, i=comments.findIndex(c=>c.id===id&&c.key===k&&(a||c.owner===v));
   if(i!==-1)comments.splice(i,1);
   return {rowCount:i===-1?0:1};
  }
  if(/UPDATE sol_catalog_comments/.test(text)){
   const [id,k,state]=values, c=comments.find(c=>c.id===id&&c.key===k&&c.status!=='hidden'&&(state!=='approved'||c.status==='pending'));
   if(c)c.status=state;
   return {rowCount:c?1:0};
  }
  throw Error('unhandled mock query');
 }};
 const social=createSocial({pool,ensureUsersSchema:async()=>{},currentUser:req=>req.userId?{id:req.userId,email:'never_show@example.com',name:'Private name'}:null,availableKeys:()=>new Set([key,secondKey]),isAdmin:req=>req.ownerAuth});
 async function req(method,{viewer,moderator,body,origin='https://muriloarts.art',k=key,headers={}}={}){
  const input=Readable.from(body===undefined?[]:[typeof body==='string'?body:JSON.stringify(body)]);
  input.method=method;input.userId=viewer;input.ownerAuth=moderator;
  input.headers={origin,'content-type':'application/json',...headers};
  let code,result,outputHeaders;
  const output={writeHead(c,h){code=c;outputHeaders=h;},end(v){result=JSON.parse(v);}};
  await social.handle(input,output,new URL('https://muriloarts.art/api/catalogo/social?key='+k));
  return {code,result,headers:outputHeaders};
 }
 return {req,calls,pendingKeys:ownerAuth=>social.pendingKeys({ownerAuth})};
}

test('reactions and comments require signed-in account; origins are locked',async()=>{
 const {req,calls}=setup();
 assert.equal((await req('POST',{body:{key,action:'react',reaction:'like'}})).code,401);
 assert.equal((await req('POST',{body:{key,action:'comment',accepted:true,body:'Oi'}})).code,401);
 assert.equal((await req('POST',{viewer:'1',origin:'https://other.invalid',body:{key,action:'react',reaction:'smile'}})).code,403);
 assert.equal((await req('POST',{viewer:'1',headers:{'sec-fetch-site':'cross-site'},body:{key,action:'react',reaction:'smile'}})).code,403);
 assert.equal((await req('GET',{k:'0'.repeat(32)})).code,404);
 assert.equal((await req('GET',{k:'x'.repeat(32)})).code,400);
 assert.equal(calls.length,0);
});

test('one reaction per account, public counts, no exposed private identity',async()=>{
 const {req}=setup();
 let r=await req('POST',{viewer:'1',body:{key,action:'react',reaction:'like'}});
 assert.equal(r.result.myReaction,'like');
 assert.equal(r.result.signedIn,true);
 r=await req('POST',{viewer:'1',body:{key,action:'react',reaction:'smile'}});
 assert.deepEqual(r.result.counts,{like:0,dislike:0,smile:1,love:0,laugh:0,wow:0,fire:0,clap:0});
 r=await req('GET');
 assert.equal(r.result.myReaction,null);assert.equal(r.result.signedIn,false);
 assert.equal(r.result.counts.smile,1);assert.equal(r.headers['Cache-Control'],'private, no-store');
 assert.equal(JSON.stringify(r.result).includes('never_show'),false);
 r=await req('POST',{viewer:'1',body:{key,action:'react',reaction:null}});
 assert.equal(r.result.counts.smile,0);
});

test('pending comment private; only owner-admin approves, own deletion allowed',async()=>{
 const {req}=setup();
 let r=await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body:'Legal! 😄'}});
 assert.deepEqual(r.result.comments,[{id:'1',body:'Legal! 😄',createdAt:NOW,mine:true,status:'pending',reported:false,canBlock:false}]);
 assert.deepEqual((await req('GET',{viewer:'2'})).result.comments,[]);
 assert.deepEqual((await req('GET')).result.comments,[]);
 assert.equal((await req('POST',{viewer:'2',body:{key,action:'review',id:'1',decision:'approve'}})).code,403);
 assert.equal((await req('POST',{viewer:'2',body:{key,action:'delete',id:'1'}})).code,404);
 assert.equal((await req('GET',{moderator:true})).result.comments[0].status,'pending');
 r=await req('POST',{moderator:true,body:{key,action:'review',id:'1',decision:'approve'}});
 assert.equal(r.result.comments[0].status,'approved');
 assert.equal((await req('GET')).result.comments[0].body,'Legal! 😄');
 r=await req('POST',{viewer:'1',body:{key,action:'delete',id:'1'}});
 assert.equal(r.code,200);assert.deepEqual(r.result.comments,[]);
});

test('links and contact data rejected; comments capped; invalid payload bounded',async()=>{
 const {req}=setup();
 for(const body of ['https://example.com','teste@exemplo.com','www.site.test','me chama +33 (0)1 22 33 44 55','a'.repeat(401)]){
  assert.equal((await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body}})).code,400,body);
 }
 assert.equal((await req('POST',{viewer:'1',body:'x'.repeat(2049)})).code,413);
 assert.equal((await req('POST',{viewer:'1',headers:{'content-type':'text/plain'},body:'hi'})).code,415);
 for(let i=0;i<5;i++)assert.equal((await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body:'Comentário '+i}})).code,200);
 const hit=await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body:'Comentário teste'}});
 assert.equal(hit.code,429);assert.equal(hit.headers['Retry-After'],'900');
});


test('moderation queue totals require the verified administrator',async()=>{
 const {req,pendingKeys}=setup();
 await assert.rejects(pendingKeys(false),{status:403});
 await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body:'Oi, gostei muito'}});
 assert.deepEqual(await pendingKeys(true),[{key,count:1}]);
 await req('POST',{moderator:true,body:{key,action:'review',id:'1',decision:'approve'}});
 assert.deepEqual(await pendingKeys(true),[]);
});


test('rules acceptance is strict and required before submitting comment',async()=>{
 const {req}=setup();
 for(const accepted of [undefined,false,'true',1]){
  const r=await req('POST',{viewer:'1',body:{key,action:'comment',accepted,body:'Legal'}});
  assert.equal(r.code,400);
  assert.equal(r.result.error,'acceptance');
 }
 assert.equal((await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body:'Legal'}})).code,200);
});

test('reports are signed-in, idempotent and private; owner hide resolves queue',async()=>{
 const {req,pendingKeys}=setup();
 await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body:'Texto do comentário'}});
 const action={key,action:'report',id:'1'};
 assert.equal((await req('POST',{viewer:'2',body:action})).code,404);
 await req('POST',{moderator:true,body:{key,action:'review',id:'1',decision:'approve'}});
 assert.equal((await req('POST',{body:action})).code,401);
 assert.equal((await req('POST',{viewer:'1',body:action})).code,404);
 for(let i=0;i<2;i++){
  const r=await req('POST',{viewer:'2',body:action});
  assert.equal(r.code,200);assert.equal(r.result.comments[0].reported,true);
  assert.equal(Object.hasOwn(r.result.comments[0],'reports'),false);
 }
 assert.equal((await req('GET',{viewer:'3'})).result.comments[0].reported,false);
 assert.equal((await req('GET',{moderator:true})).result.comments[0].reports,1);
 assert.deepEqual(await pendingKeys(true),[{key,count:1}]);
 await req('POST',{moderator:true,body:{key,action:'review',id:'1',decision:'hide'}});
 assert.deepEqual((await req('GET')).result.comments,[]);
 assert.deepEqual(await pendingKeys(true),[]);
});

test('blocking applies across works for only the acting account and supports undo',async()=>{
 const {req}=setup();
 await req('POST',{viewer:'1',body:{key,action:'comment',accepted:true,body:'Comentário da primeira obra'}});
 await req('POST',{moderator:true,body:{key,action:'review',id:'1',decision:'approve'}});
 await req('POST',{viewer:'1',body:{key:secondKey,action:'comment',accepted:true,body:'Comentário da outra obra'}});
 await req('POST',{moderator:true,body:{key:secondKey,action:'review',id:'2',decision:'approve'}});
 assert.equal((await req('POST',{body:{key,action:'block',id:'1'}})).code,401);
 const r=await req('POST',{viewer:'2',body:{key,action:'block',id:'1'}});
 assert.equal(r.code,200);assert.deepEqual(r.result.comments,[]);
 assert.deepEqual((await req('GET',{viewer:'2',k:secondKey})).result.comments,[]);
 assert.equal((await req('GET',{k:secondKey})).result.comments.length,1);
 assert.equal((await req('GET',{viewer:'3',k:secondKey})).result.comments[0].canBlock,true);
 const undo=await req('POST',{viewer:'2',body:{key,action:'unblock',id:'1'}});
 assert.equal(undo.result.comments[0].body,'Comentário da primeira obra');
 assert.equal((await req('GET',{viewer:'2',k:secondKey})).result.comments.length,1);
 assert.doesNotMatch(JSON.stringify(undo.result.comments),/owner|user_id|blocked_id|reporter/i);
});
