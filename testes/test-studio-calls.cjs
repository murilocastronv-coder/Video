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
