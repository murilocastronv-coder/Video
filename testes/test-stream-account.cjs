'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {renderProfile,profilePaths,profileByPath,renderLibraryBar}=require('../studio_stream_account');
const {renderStreamNav,STREAM_ROUTES,STREAM_NAV_ASSETS}=require('../studio_stream_nav');
const {renderCatalog}=require('../studio_catalog');
const {renderPrivacy}=require('../studio_privacy');

for(const [locale,route] of Object.entries(profilePaths))test('Guest/account & library navigation in '+locale,()=>{
 const routes=STREAM_ROUTES[locale],nav=renderStreamNav({locale,active:'profile'});
 const guest=renderProfile({locale,routes,nav,navAssets:STREAM_NAV_ASSETS,balance:'999'});
 assert.equal(profileByPath.get(route),locale);
 assert.equal(routes.profile,route);
 assert.match(guest,/data-account-open="login"/);
 assert.match(guest,/data-account-open="signup"/);
 assert.match(guest,/id="catalog-account-dialog"/);
 assert.doesNotMatch(guest,/999|ma-profile-balance|data-account-logout/);
 assert.ok(guest.includes('href="'+routes.rewards+'"'));
 const own=renderProfile({locale,user:{name:'<Test>',email:'private@example.invalid'},balance:'10',routes,nav,navAssets:STREAM_NAV_ASSETS});
 assert.doesNotMatch(own,/<Test>|private@example.invalid|data-account-open="signup"/);
 assert.match(own,/&lt;Test&gt;|data-account-logout/);
 assert.match(own,/<b>10<\/b>/);
 assert.match(own,/data-stream-tab="profile" aria-current="page"/);
 const library=renderCatalog({locale,dashboard:{user:null,keys:[]}});
 assert.match(library,/data-library-view="history"/);
 assert.match(library,/class="ma-library-history"/);
 assert.match(library,/data-stream-tab="list" aria-current="page"/);
});
test('History uses only known official episode paths and local images',()=>{
 const html=renderLibraryBar('fr',[
  {url:'/series/official/t1/e1',title:'<Title>',image:'/cartas/capa.webp',language:'pt'},
  {url:'//other.example/a',title:'Not in history'},
  {url:'/series/official/t1/e2',title:'Unsupported URL',image:'//example.invalid/a.png',language:'pt'}
 ]);
 assert.match(html,/data-history-href="\/series\/official\/t1\/e1\?ui=fr"/);
 assert.match(html,/&lt;Title&gt;/);
 assert.doesNotMatch(html,/Not in history|example.invalid/);
});
test('Rewards retention and device-only history are disclosed',()=>{
 assert.match(renderPrivacy(false),/datas e quantidades de moedas/);
 assert.match(renderPrivacy(true),/saved only in the browser/);
});
