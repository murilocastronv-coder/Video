'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {paths,creatorByPath,serve}=require('../studio_creator_landing');
const {locales}=require('../community_locale');
const {renderCatalog}=require('../studio_catalog');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');

function response(method,locale){
 const r={writeHead(status,headers){this.status=status;this.headers=headers;},end(body){this.body=body;}};
 serve({method},r,locale);return r;
}

for(const locale of Object.keys(paths))test('Creator landing and navigation in '+locale,()=>{
 const {status,body,headers}=response('GET',locale);
 assert.equal(creatorByPath.get(paths[locale]),locale);
 assert.equal(status,200);
 assert.equal(headers['Content-Language'],locales[locale].tag);
 assert.ok(body.includes('href="'+locales[locale].submit+'"'));
 assert.ok(body.includes('href="'+locales[locale].producer+'"'));
 assert.ok(body.includes('href="https://muriloarts.art'+paths[locale]+'"'));
 assert.equal((body.match(/<details>/g)||[]).length,3);
 assert.equal((body.match(/class="status live"/g)||[]).length,2);
 assert.equal((body.match(/class="status">/g)||[]).length,2);
 assert.ok(renderCatalog({locale}).includes('href="'+paths[locale]+'"'));
});
test('Creator landing is read-only',()=>{
 assert.equal(response('HEAD','pt').body,undefined);
 assert.equal(response('POST','pt').status,405);
 assert.match(response('GET','pt').headers['Content-Security-Policy'],/form-action 'none'/);
});
test('Estimator calculates and rejects invalid input without external calls',()=>{
 const simulate=(v,valid=true)=>({valueAsNumber:v,validity:{valid},addEventListener(e,cb){assert.equal(e,'input');this.input=cb;}});
 const ids={buyers:simulate(100),episodes:simulate(3),price:simulate(.99),gross:{},share:{}};
 const script=readFileSync(require.resolve('../public/cartas/creator-estimator.js'),'utf8');
 runInNewContext(script,{document:{querySelector(){return {dataset:{estimator:'en-IE'}};},getElementById(id){return ids[id];}}});
 assert.equal(ids.gross.textContent,'€297.00');
 assert.equal(ids.share.textContent,'€207.90');
 ids.buyers.valueAsNumber=1; ids.episodes.valueAsNumber=1; ids.price.valueAsNumber=.01; ids.price.input();
 assert.equal(ids.share.textContent,'€0.01');
 ids.price.validity.valid=false; ids.price.input();
 assert.equal(ids.gross.textContent,'—');
 assert.equal(ids.share.textContent,'—');
});
