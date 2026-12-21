'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {homes,localeOf,render,play,cover}=require('../studio_aurora_landing');
const {names,campaign}=require('../aurora/server.cjs').world;
const {languages}=require('../studio_discovery');
const base='https://muriloarts.art';

for(const [locale,path] of Object.entries(homes))test('Aurora landing: '+locale,()=>{
 const html=render({base,locale,verification:'<meta name="google-site-verification" content="test-only">'});
 assert.equal(localeOf(path),locale);
 assert.match(html,new RegExp('<html lang="'+languages[locale]+'"'));
 assert.ok(html.includes('rel="canonical" href="'+base+path+'"'));
 assert.ok(html.includes('google-site-verification'));
 assert.ok(html.includes('href="'+play+'" data-game-entry'));
 assert.ok(html.includes('id="roadmap"')&&html.includes('id="como-jogar"'));
 assert.ok(html.includes('src="'+cover+'"'));
 assert.equal((html.match(/<\/article>/g)||[]).length,6);
 assert.ok(!html.includes('/aurora/client.js')&&!html.includes('play.google.com'));
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
 assert.equal(schema['@graph'].find(x=>x['@type']==='VideoGame').inLanguage,'pt-BR');
});

test('public facts and cover match the current campaign',()=>{
 const html=render({base,locale:'pt'});
 assert.ok(html.includes('<strong>'+campaign.chapters.length+'</strong>'));
 assert.ok(html.includes('<strong>'+names.length+'</strong>'));
 assert.ok(fs.statSync(require('node:path').join(__dirname,'../public',cover)).size < 210000);
});
