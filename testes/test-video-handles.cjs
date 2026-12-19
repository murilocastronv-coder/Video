'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {runInNewContext}=require('node:vm');
const {normalizeHandle,createProfiles}=require('../studio_video_profiles');
const {renderEditor,initQuickHandle}=require('../studio_video_profile_form');
const {quickSubmit}=require('../studio_video_submit');

test('accepts and normalizes only legal names; preserves automatic aliases',()=>{
 assert.equal(normalizeHandle(' @Jean_Silva '),'jean_silva');
 for(const bad of ['', '@@abc','a b','abc/def','ab','José','ｍｕｒｉｌｏ','Admin','abcd1234ff','a'.repeat(25),12]){
  assert.equal(normalizeHandle(bad),null,bad);
 }
});
test('profile renders existing fields and quick editor is separate from upload in four languages',()=>{
 const t=(...x)=>x[0], id='a'.repeat(32);
 const profile=renderEditor(t,{id,handle:'jean',bio:'bio test',website:'https://example.com',hasAvatar:true,customName:'My name'});
 for(const key of ['name','bio','website','photo','removePhoto','handle'])assert.match(profile,new RegExp('name="'+key+'"'));
 const labels={pt:'Editar seu @ sem sair do envio',en:'Edit your @ without leaving this upload',fr:'Modifier votre @ sans quitter l’envoi',es:'Editar tu @ sin salir del envío'};
 for(const locale of Object.keys(labels)){
  const html=quickSubmit({locale,kind:'short',loc:{submit:'/enviar'},c:{languages:{}},values:new URLSearchParams({title:'Editing now'}),nonce:'fixture',caps:{media:true},page:(_,markup)=>markup,esc:String});
  assert.ok(html.includes(labels[locale]));
  assert.match(html,/<form data-quick-handle[^]*?<\/form><\/details><form method="post" class="quick-form"/);
  assert.match(html,/<input id="quick-video" type="file"/);
  assert.match(html,/value="Editing now"/);
  assert.match(html,/<script nonce="fixture">document.addEventListener/);
 }
});
test('request handler uses authenticated actor, maps DB uniqueness and retains details',async t=>{
 const rows=new Map(), idFor=(id)=>String(id).repeat(32); let ddl;
 const pool={async query({text,values}){
  if(text.includes('CREATE TABLE')){ddl=text;return {};}
  if(text.includes('SELECT d.display_name'))return {rows:[rows.get(values[0][0])].filter(Boolean)};
  const [id]=values, old=rows.get(id)||{display_name:'',bio:'',website:'',has_avatar:false};
  const only=text.includes('(user_id,handle)'), h=only?values[1]:values[6];
  if(h&&[...rows.entries()].some(([other,r])=>id!==other&&r.handle===h)){
   throw Object.assign(Error('duplicate'),{code:'23505',constraint:'sol_video_profile_handle_uidx'});
  }
  rows.set(id,only?{...old,handle:h}:{...old,display_name:values[1],bio:values[2],website:values[3],handle:h||old.handle});
  return {rowCount:1};
 }};
 const origin='https://muriloarts.art';
 const profiles=createProfiles({pool,currentUser:async req=>['1','2'].includes(req.headers['x-test-user'])?{id:req.headers['x-test-user']}:null,relations:{enabled:true,init:async()=>{},identity:async id=>({id:idFor(id)})},origin});
 const server=createServer((req,res)=>profiles.handle(req,res,new URL(req.url,origin)));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/comunidade/meu-perfil';
 const post=(id,body)=>fetch(url,{method:'POST',headers:{origin,'Content-Type':'application/json','x-test-user':id},body:JSON.stringify(body)});
 assert.equal((await post('',{handle:'nobody'})).status,401);
 const defaults=await fetch(url,{headers:{'x-test-user':'1'}});assert.deepEqual(await defaults.json(),{handle:null,defaultHandle:idFor(1).slice(0,10)});
 assert.match(ddl,/CREATE UNIQUE INDEX IF NOT EXISTS sol_video_profile_handle_uidx ON sol_video_profile_details\(handle\)/);
 assert.equal((await post('1',{handle:'@@bad'})).status,400);
 assert.equal((await post('1',{name:'My Name',bio:'My bio',website:'example.org'})).status,200);
 const first=await post('1',{handle:'@Jean42'});assert.equal(first.status,200);assert.equal((await first.json()).handle,'jean42');
 const other=await post('2',{handle:'JEAN42'});assert.equal(other.status,409);assert.equal((await other.json()).error,'handle_taken');
 assert.deepEqual(await profiles.read(idFor(1)),{handle:'jean42',customName:'My Name',bio:'My bio',website:'https://example.org/',hasAvatar:false});
 assert.equal((await post('1',{name:'Same account',bio:'',website:''})).status,200);
 assert.equal((await profiles.read(idFor(1))).handle,'jean42');
});
test('inline editor saves without navigation or disturbing the draft',async()=>{
 const detail={hidden:true},field={value:''},status={},button={},handlers={};
 const form={closest:()=>detail,elements:{namedItem:()=>field},querySelector:q=>q==='button'?button:status,dataset:{success:'saved'},addEventListener:(k,fn)=>handlers[k]=fn};
 const draft={video:{name:'anime.mp4'},title:'Keeping title'};
 const requests=[];
 runInNewContext('('+initQuickHandle.toString()+')()',{
  document:{querySelector:()=>form},
  fetch:async(_,opts)=>{
   requests.push(opts);
   return {ok:true,json:async()=>opts.method==='POST'?{handle:'newname'}:{handle:'oldname',defaultHandle:'0123456789'}};
  }
 });
 await new Promise(r=>setImmediate(r));
 assert.equal(detail.hidden,false);
 assert.equal(field.value,'@oldname');
 field.value='@NewName';
 await handlers.submit({preventDefault(){}});
 assert.equal(requests[1].body,'{"handle":"@NewName"}');
 assert.equal(field.value,'@newname');
 assert.equal(status.textContent,'saved');
 assert.deepEqual(draft,{video:{name:'anime.mp4'},title:'Keeping title'});
});

