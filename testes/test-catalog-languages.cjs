'use strict';
const assert=require('node:assert/strict');
const {renderCatalog,byPath,homeByPath}=require('../studio_catalog');
assert.equal(byPath.size,16);
assert.equal(homeByPath.size,4);
for(const [locale,route,title,producer] of [['pt','/','Jogos','/produtor'],['en','/en','Games','/en/producer'],['fr','/fr','Jeux','/fr/producteur'],['es','/es','Juegos','/es/productor']]){
  const h=renderCatalog({locale});assert.ok(h.includes('href="'+producer+'"'));assert.ok(h.includes('>'+title+'<'));assert.ok(h.includes('rel="canonical" href="https://muriloarts.art'+route+'"'));for(const lang of ['pt-BR','en','fr','es'])assert.ok(h.includes('hreflang="'+lang+'"'))
}
const rows=[{kind:'film',title:'Bonjour',description:'Détails du film',creatorName:'Test',url:'https://demo.com/fr',language:'fr'},{kind:'film',title:'Hola',description:'Detalles',creatorName:'Test',url:'https://demo.com/es',language:'es'}];
let h=renderCatalog({locale:'fr',kind:'film',workLanguage:'fr',approved:rows});
assert.match(h,/<title>Films avec l’IA/);assert.match(h,/Bonjour/);assert.doesNotMatch(h,/Hola/);
assert.match(h,/href="https:\/\/muriloarts.art\/es\/catalogo\/peliculas"/);assert.match(h,/noindex,follow/);
console.log('All four languages, four hreflangs, category links and work-language filter OK');
