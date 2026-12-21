'use strict';
const assert=require('node:assert/strict');
const {renderCatalog,byPath,homeByPath}=require('../studio_catalog');
assert.equal(byPath.size,16);
assert.equal(homeByPath.size,4);
for(const [locale,route,title,producer] of [['pt','/','Jogos','/produtor'],['en','/en','Games','/en/producer'],['fr','/fr','Jeux','/fr/producteur'],['es','/es','Juegos','/es/productor']]){
  const h=renderCatalog({locale});assert.ok(h.includes('href="'+producer+'"'));assert.ok(h.includes('>'+title+' '));assert.ok(h.includes('rel="canonical" href="https://muriloarts.art'+route+'"'));for(const lang of ['pt-BR','en','fr','es'])assert.ok(h.includes('hreflang="'+lang+'"'))
}
const rows=[{kind:'film',title:'Bonjour',description:'Détails du film',creatorName:'Test',url:'https://demo.com/fr',language:'fr'},{kind:'film',title:'Hola',description:'Detalles',creatorName:'Test',url:'https://demo.com/es',language:'es'}];
let h=renderCatalog({locale:'fr',kind:'film',workLanguage:'fr',approved:rows});
assert.match(h,/<title>Films avec l’IA/);assert.match(h,/Bonjour/);assert.doesNotMatch(h,/Hola/);
assert.match(h,/href="https:\/\/muriloarts.art\/es\/catalogo\/peliculas"/);assert.match(h,/noindex,follow/);
console.log('All four languages, four hreflangs, category links and work-language filter OK');
const films=['pt','en','fr','es'].map(l=>({kind:'film',title:'Fixture-'+l,description:'Fixture only',creatorName:'Test',url:'https://demo.com/'+l,language:l}));
for(const locale of ['pt','en','fr','es']){
 const out=renderCatalog({locale,kind:'film',approved:films});
 for(const l of ['pt','en','fr','es'])assert.equal(out.includes('Fixture-'+l),l===locale);
}
for(const locale of ['fr','es']){
 const out=renderCatalog({locale});
 assert.doesNotMatch(out,/<a[^>]+href="\/en\/series\//);
 assert.match(out,/class="stream-hero" id="inicio"/);
 assert.match(renderCatalog({locale,kind:'series',workLanguage:'en'}),/The Flame Awakens/);
}
const all=renderCatalog({locale:'fr',kind:'series',workLanguage:'all'});
assert.match(all,/The Flame Awakens/);
assert.match(all,/Os Generais de Vorak/);
assert.match(renderCatalog({locale:'pt'}),/Os Generais de Vorak/);
assert.doesNotMatch(renderCatalog({locale:'en'}),/<h3>Os Generais de Vorak<\/h3>/);
console.log('Automatic film and series filters, no EN fallback, explicit override passed');

assert.match(renderCatalog({locale:"pt"}),/Streaming de séries feitas com IA/);

assert.match(renderCatalog({locale:'pt',kind:'series'}),/data-permalink="\/series\/cronicas-do-sol-partido\/temporada-1\/episodio-4"/);
for(const locale of ['en','fr','es']){
 assert.doesNotMatch(renderCatalog({locale,kind:'series'}),/O Rei que Voltou/);
 assert.match(renderCatalog({locale,kind:'series',workLanguage:'all'}),/O Rei que Voltou/);
}
