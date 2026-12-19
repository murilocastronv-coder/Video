'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {renderCalls,renderCallSubmit,paths,copy}=require('../studio_calls');
const {renderCatalog}=require('../studio_catalog');
const id='c'.repeat(32);
test('localized public tabs use only native audio/video, safely escape metadata, and never autoplay',()=>{
 for(const lang of Object.keys(paths)){
  const html=renderCalls(lang,[
   {title:'<script>bad</script>',description:'<img onerror=alert(1)>',path:'/midia/'+id,mime:'audio/mpeg'},
   {title:'Second',description:'Line two',path:'/midia/'+id,mime:'video/mp4'},
   {title:'Not in catalog',path:'https://example.net/'+id,mime:'video/mp4'}
  ]);
  assert.match(html,/<audio controls preload="none"/);
  assert.match(html,/<video controls playsinline preload="none"/);
  assert.doesNotMatch(html,/<script>|<img onerror|autoplay|Not in catalog/);
  assert.ok(html.includes(copy[lang].title));
  assert.ok(html.includes('?tipo=call'));
 }
});
test('upload requires permission and file; category form displays disabled state',()=>{
 for(const locale of Object.keys(paths)){
  const args={locale,loc:{producer:'/produtor',submit:'/enviar'},nonce:'mint',page:(_title,content)=>content};
  const page=renderCallSubmit({...args,enabled:true});
  assert.match(page,/name="confirm" value="yes" required/);
  assert.match(page,/type="file".+required/);
  assert.match(page,/studio-call-upload\.js/);
  assert.doesNotMatch(page,/type="url"|name="madeWithAI"/);
  assert.doesNotMatch(renderCallSubmit({...args,enabled:false}),/<form/);
 }
});
test('Calls use stable public creator URLs, render localized relationship controls, and keep edits owner-only',()=>{
 const videoPaths={pt:'/videos',en:'/en/videos',fr:'/fr/videos',es:'/es/videos'};
 const other='9'.repeat(32);
 const call={title:'Call',description:'About',path:'/midia/'+id,mime:'audio/mpeg',
  author:{id,customName:'Luz <img>',handle:'luz.cria',hasAvatar:true}};
 for(const [locale,base] of Object.entries(videoPaths)){
  const html=renderCalls(locale,[call],{relationships:true,ownKey:other});
  assert.ok(html.includes('href="'+base+'?perfil='+id+'"'));
  assert.ok(html.includes('href="'+base+'?aba=perfil"'));
  assert.match(html,/@luz\.cria|\/perfil-video/);
  assert.match(html,/Luz &lt;img&gt;/);
  assert.match(html,new RegExp('data-rel-user="'+id+'"'));
  assert.ok(html.includes('/perfil-video/'+id+'.jpg'));
  assert.match(html,/video-relations\.js/);
  assert.match(html,/catalog-account-dialog/);
  assert.doesNotMatch(html,/<img>|owner_id|authorKey/);
  const own=renderCalls(locale,[call],{relationships:true,ownKey:id});
  assert.doesNotMatch(own,/data-rel-user=/);
  assert.doesNotMatch(renderCalls(locale,[call]),/data-rel-user=/);
  const form=renderCallSubmit({locale,loc:{producer:'/produtor',submit:'/enviar'},enabled:true,nonce:'mint',page:(_title,content)=>content});
  assert.ok(form.includes('href="'+base+'?aba=perfil" target="_blank" rel="noopener noreferrer"'));
 }
});
test('Calls filters viewer blocks before profile lookups and never exposes private fields',async()=>{
 const {resolveAuthors}=require('../studio_calls');
 const blocked='d'.repeat(32);
 const lookedUp=[];
 const rows=await resolveAuthors([{title:'ok',authorKey:id},{title:'again',authorKey:id},{title:'blocked',authorKey:blocked},{title:'old',authorKey:null}],{blocked:new Set([blocked])},async key=>{
  lookedUp.push(key);
  return {customName:'Luz',handle:'luz',hasAvatar:true,bio:'Public via profile',email:'private@example.com',owner:123};
 });
 assert.deepEqual(lookedUp,[id]);
 assert.deepEqual(rows.map(row=>row.title),['ok','again','old']);
 assert.deepEqual(rows[0].author,{id,customName:'Luz',handle:'luz',hasAvatar:true});
 assert.equal(rows[2].author,null);
});
test('approved Calls service never returns raw IDs or unready media and reuses the publisher public identity',async()=>{
 const create=require('../community');
 const creators=[];
 const native='https://muriloarts.art/midia/'+id;
 const pool={query:async({text})=>{
  assert.match(text,/w\.status='approved' AND w\.rights_confirmed AND w\.published_at IS NOT NULL AND m\.state='ready'/);
  return {rows:[
   {title:'One',description:'text',owner_id:'424242',work_url:native,mime:'audio/mpeg'},
   {title:'Two',description:'text',owner_id:'424242',work_url:native,mime:'audio/mpeg'},
   {title:'External',owner_id:'111111',work_url:'https://example.com/media',mime:'audio/mpeg'}
  ]};
 }};
 const service=create({pool,media:()=>({enabled:true,init:async()=>{}}),authorIdentity:async account=>{creators.push(account);return {id};}});
 const rows=await service.approvedCalls();
 assert.deepEqual(creators,['424242']);
 assert.equal(rows.length,2);
 assert.ok(rows.every(row=>row.authorKey===id));
 assert.doesNotMatch(JSON.stringify(rows),/424242|111111|External/);
});
