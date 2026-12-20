'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {byPath,renderSpotlight}=require('../studio_stream_spotlight');
const pt={id:'p9Naufmc3dU',slug:'/series/cronicas-do-sol-partido/temporada-1/episodio-1',poster:'/cartas/capa.webp',title:'A Chama Desperta',series:'Crônicas do Sol Partido',audio:'pt',number:1,description:'Descrição em português',duration:'7 min'};
const en={...pt,id:'FC3VUO363oo',slug:'/en/series/chronicles-of-the-broken-sun/season-1/episode-1',audio:'en',title:'The Flame Awakens',description:'Original synopsis'};
test('four localized routes use real audio metadata without translation claims',()=>{
 assert.equal(byPath.size,4);
 for(const [route,locale] of byPath){
  const out=renderSpotlight(locale,[pt,en]); assert.ok(out.includes('https://muriloarts.art'+route+'"'));
  assert.ok(out.includes((locale==='en'?en:pt).slug));
  assert.ok(!out.includes((locale==='en'?pt:en).slug));
  assert.ok(!out.includes('<iframe'));
  if(locale==='fr'||locale==='es'){assert.ok(out.includes('?idioma=all'));assert.ok(!out.includes(pt.description));}
 }
});
test('deduplication and sanitization avoid inactive or unsafe sources',()=>{
 const suspicious={...pt,title:'<script>alert(1)</script>'};
 const out=renderSpotlight('pt',[{...pt,id:'bad"/onclick='},{...pt,slug:'//external.test/video'},{...pt,poster:'/cartas/x.svg'},suspicious,pt]);
 assert.equal((out.match(/data-video=/g)||[]).length,1);
 assert.ok(out.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
 assert.ok(!out.includes('<script>alert(1)</script>'));
 assert.ok(!out.includes('//external.test/video'));
});
