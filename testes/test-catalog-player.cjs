'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {renderCatalog,embeddedPlayer}=require('../studio_catalog');
const rows=[
 {kind:'film',language:'pt',title:'Filme de teste',url:'https://youtu.be/FC3VUO363oo'},
 {kind:'film',language:'pt',title:'Link sem player',url:'https://example.com/film'},
 {kind:'music',title:'Música de teste',url:'https://soundcloud.com/artist/track'},
 {kind:'game',title:'Jogo da comunidade',url:'https://example.com/game'},
];
for(const locale of ['pt','en','fr','es']){
 const out=['film','music','game'].map(kind=>renderCatalog({locale,kind,approved:rows,workLanguage:'all'})).join('');
 assert.equal([...out.matchAll(/data-player="audio" data-source="(.*?)"/g)].length,8);
 for(const [,src] of out.matchAll(/data-player="audio" data-source="(.*?)"/g))assert.ok(fs.statSync(__dirname+'/../public'+src).size>10000);
 assert.match(out,/aria-haspopup="dialog"/);
 assert.match(out,/<dialog id="catalog-player"/);
 assert.match(out,/FC3VUO363oo/);
 assert.match(out,/w\.soundcloud\.com\/player/);
 assert.doesNotMatch(out,/href="https:\/\/example\.com/);
 assert.match(out,/href="\/(?:en\/game|jogo)"/);
}
for(const v of ['https://youtube.com.evil.example/watch?v=FC3VUO363oo','https://youtube.com:8080/watch?v=FC3VUO363oo','https://youtube.com/watch?v=FC3VUO363ooX','https://yt.test@youtube.com/watch?v=FC3VUO363oo','https://example.com/movie.mp4'])assert.equal(embeddedPlayer(v,'film'),null);
assert.equal(embeddedPlayer('https://youtu.be/FC3VUO363oo','game'),null);
assert.match(embeddedPlayer('https://www.youtube.com/watch?v=FC3VUO363oo&foo=evil','film').src,/youtu.*FC3VUO363oo\?playsinline=1&rel=0$/);
assert.equal(embeddedPlayer('https://soundcloud.com/artist/track','film'),null);
console.log('Eight real audio sources and safe in-page players available in four locales');
