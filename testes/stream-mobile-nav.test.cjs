'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {renderCatalog}=require('../studio_catalog');
const {STREAM_ROUTES,STREAM_NAV_ASSETS,renderStreamNav}=require('../studio_stream_nav');

for(const locale of ['pt','en','fr','es'])test('Top search and five mobile destinations in '+locale,()=>{
 const html=renderCatalog({locale,workLanguage:'all',inApp:true});
 const masthead=html.indexOf('class="stream-masthead"');
 const hero=html.indexOf('class="stream-hero"');
 assert.ok(masthead>0&&masthead<hero);
 assert.match(html,/id="stream-search" type="search"/);
 const tabs=html.match(/<nav class="stream-tabs"[^>]*>[^]*?<\/nav>/)?.[0];
 assert.ok(tabs?.includes(STREAM_ROUTES[locale].spotlight));
 assert.ok(tabs?.includes('?idioma=all'));
 const bottom=html.match(/<nav class="stream-bottom-nav"[^>]*>[^]*?<\/nav>/)?.[0];
 assert.match(bottom,/data-stream-tab="home" aria-current="page"/);
 for(const [key,route] of Object.entries(STREAM_ROUTES[locale]))
  assert.ok(bottom?.includes('href="'+route+'" data-stream-tab="'+key+'"'));
 assert.match(html,/class="stream-continue"/);
 assert.ok(html.includes('id="studio"')&&html.includes('id="jogo"')&&html.includes('id="musicas"'));
 assert.doesNotMatch(html,/store-download"/);
});

test('Shared nav marks one real active path and gracefully defaults',()=>{
 assert.match(STREAM_NAV_ASSETS,/\/cartas\/stream-nav\.css/);
 assert.match(renderStreamNav({locale:'fr',active:'rewards'}),/href="\/fr\/recompenses" data-stream-tab="rewards" aria-current="page"/);
 assert.match(renderStreamNav({locale:'unknown',active:'profile'}),/href="\/perfil" data-stream-tab="profile" aria-current="page"/);
 assert.doesNotMatch(renderStreamNav({locale:'en'}),/aria-current=/);
});

test('Selecting English media on a French home keeps English audio and French UI',()=>{
 const html=renderCatalog({locale:'fr',workLanguage:'en'});
 assert.match(html,/Audio: Anglais/);
 assert.match(html,/class="cta stream-play" href="\/en\/series\/chronicles-of-the-broken-sun\/season-1\/episode-1\?ui=fr"/);
 assert.equal((html.match(/data-stream-card>/g)||[]).length,2);
});

test('Selecting Portuguese media on an English home retains English player controls',()=>{
 const html=renderCatalog({locale:'en',workLanguage:'pt'});
 assert.match(html,/Audio: Portuguese/);
 assert.match(html,/class="cta stream-play" href="\/series\/cronicas-do-sol-partido\/temporada-1\/episodio-1\?ui=en"/);
 assert.equal((html.match(/data-stream-card>/g)||[]).length,3);
});
