'use strict';
const assert=require('node:assert/strict');
const {renderCatalog,embeddedPlayer}=require('../studio_catalog');
const publicFixture=[
 {kind:'game',title:'Sample Game',url:'https://itch.io/embed-upload/321',language:'pt'},
 {kind:'film',title:'Sample Movie',url:'https://youtu.be/FC3VUO363oo',language:'en'}
];
const options={locale:'pt',approved:publicFixture,workLanguage:'all'};
const index=renderCatalog({...options,indexOnly:true}), map=renderCatalog({...options,indexOnly:'map'});
const key=[...map].find(([,title])=>title==='Sample Movie')[0];
assert.ok(index.has(key));assert.equal(key.length,32);
assert.match(renderCatalog({locale:'pt',dashboard:{user:null,keys:[key]},approved:publicFixture}),/Criar conta/);
assert.doesNotMatch(renderCatalog({locale:'pt',dashboard:{user:null,keys:[key]},approved:publicFixture}),/Sample Movie/);
const own=renderCatalog({locale:'fr',dashboard:{user:{name:'<Test>',email:'private@example.invalid'},keys:[key,'z'.repeat(32)]},approved:publicFixture});
assert.match(own,/Sample Movie/);assert.match(own,/private@example.invalid/);assert.match(own,/noindex,nofollow/);assert.doesNotMatch(own,/<Test>|Sample Game/);
const page=renderCatalog(options);assert.doesNotMatch(page,/private@example.invalid/);
assert.match(page,/data-social-key/);assert.doesNotMatch(page,/Sample Game|Sample Movie/);assert.match(renderCatalog({...options,kind:'game'}),/data-player="game" data-source="https:\/\/itch.io\/embed-upload\/321"/);
assert.equal(embeddedPlayer('https://bad.example/game','game'),null);
assert.equal(embeddedPlayer('https://html-classic.itch.zone/html/42/a.html','game'),null);
assert.equal(embeddedPlayer('https://itch.io/game/abc','game'),null);
assert.equal(embeddedPlayer('https://itch.io/embed-upload/321?next=https://evil.example/','game').src,'https://itch.io/embed-upload/321');
console.log('Guest/private dashboard, cross-language saved item, unlisted work exclusion and safe game embed passed');
