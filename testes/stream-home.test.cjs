'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {renderCatalog}=require('../studio_catalog');

const data=[
 ['pt','/',3,'/series/cronicas-do-sol-partido/temporada-1/episodio-1','/estreias'],
 ['en','/en',2,'/en/series/chronicles-of-the-broken-sun/season-1/episode-1','/en/spotlight'],
 ['fr','/fr',0,'/series/cronicas-do-sol-partido/temporada-1/episodio-1?ui=fr','/fr/a-la-une'],
 ['es','/es',0,'/series/cronicas-do-sol-partido/temporada-1/episodio-1?ui=es','/es/destacados']
];
for(const [locale,route,cards,hero,spotlight] of data)test('Streaming homepage and canonical links: '+locale,()=>{
 const html=renderCatalog({locale});
 assert.match(html,/class="streaming-home"/);
 assert.ok(html.includes('rel="canonical" href="https://muriloarts.art'+route+'"'));
 assert.equal((html.match(/data-stream-card>/g)||[]).length,cards);
 assert.ok(html.includes('class="cta stream-play" href="'+hero+'"'));
 assert.ok(html.includes('class="stream-spotlight" href="'+spotlight+'"'));
 assert.match(html,/id="stream-continue"[^>]+ hidden/);
 assert.equal((html.match(/data-stream-resume-path=/g)||[]).length,5);
 assert.match(html,/class="stream-other"/);
 assert.doesNotMatch(html,/class="shelf" id="(?:jogo|musicas)"/);
});

test('Language filters never advertise non-existent dubs',()=>{
 const fallback=renderCatalog({locale:'fr'});
 assert.ok(fallback.includes('Audio: Portugais'));
 assert.ok(fallback.includes('Aucune série n’a encore été publiée dans cette langue.'));
 const all=renderCatalog({locale:'fr',workLanguage:'all'});
 assert.equal((all.match(/data-stream-card>/g)||[]).length,5);
 assert.ok(all.includes('href="/series/cronicas-do-sol-partido/temporada-1/episodio-2?ui=fr"'));
 assert.ok(all.includes('href="/en/series/chronicles-of-the-broken-sun/season-1/episode-2?ui=fr"'));
});

test('Existing catalog types and wrapper install affordance retain their scopes',()=>{
 for(const kind of ['series','film','music','game']){
  const html=renderCatalog({locale:'pt',kind});
  assert.doesNotMatch(html,/class="streaming-home"/);
  assert.match(html,new RegExp('class="shelf" id="'+({series:'series',film:'filmes',music:'musicas',game:'jogo'})[kind]+'"'));
 }
 assert.match(renderCatalog({locale:'pt'}),/play\.google\.com\/store\/apps\/details/);
 assert.doesNotMatch(renderCatalog({locale:'pt',inApp:true}),/play\.google\.com\/store\/apps\/details/);
 assert.match(renderCatalog({locale:'pt',inApp:true}),/catalog-account-dialog/);
});

test('Curated community entries require an in-site player on the streaming home',()=>{
 const approved=[
  {kind:'series',title:'Approved & playable',language:'pt',url:'https://youtu.be/iRZBmXY1234'},
  {kind:'series',title:'Approved elsewhere',language:'pt',url:'https://example.test/series'}
 ];
 const h=renderCatalog({locale:'pt',approved});
 assert.match(h,/data-player="video" data-source="https:\/\/www\.youtube-nocookie\.com\/embed\/iRZBmXY1234[^"]*" data-title="Approved &amp; playable"/);
 assert.doesNotMatch(h,/data-stream-card>[^]*?<h3>Approved elsewhere<\/h3>/);
});
