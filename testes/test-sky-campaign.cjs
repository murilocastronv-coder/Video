'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const {getStage}=require('../public/cartas/sky-levels.js');
require('../public/cartas/sky-story.js');
const {paths,title,render}=require('../studio_sky_page');
test('200 distinct seeded chapters: three reachable objectives, safe standard jumps, checkpoint and end',()=>{
 const layouts=new Set();
 for(let ch=1;ch<=200;ch++){
  const a=getStage(ch);const {platforms,items,goal,checkpoint}=a;layouts.add(JSON.stringify(platforms));
  assert.equal(items.filter(x=>x.cell).length,3);
  assert.equal(new Set(items.map(x=>x.id)).size,items.length);
  assert.ok(items.every(i=>i.id>=0&&i.id<=31));
  assert.equal(platforms.filter(p=>p.check).length,1);assert.ok(checkpoint.x>0&&goal.x>checkpoint.x);
  for(let i=1;i<platforms.length;i++){
   const p=platforms[i-1],q=platforms[i];
   // Pull back from departure lip 21 units and land 15 units into the target.
   const jumpDistance=q.x+15-(p.x+p.w-21);
   const rise=p.y-q.y;
   const runway=570*570-2*1500*rise;
   assert.ok(runway>0&&jumpDistance<270*(570+Math.sqrt(runway))/1500);
  }
  for(const item of items.filter(x=>x.cell))assert.ok(platforms.some(p=>item.x>p.x+20&&item.x<p.x+p.w-20&&p.y-item.y<80));
  assert.deepEqual(getStage(ch),a);
 }
 assert.equal(layouts.size,200);
 for(let l=0;l<4;l++){
  const titles=Array.from({length:200},(_,i)=>SKY_STORY.worlds[Math.floor(i/20)].name[l]+' — '+SKY_STORY.beats[i%20].title[l]);
  assert.equal(new Set(titles).size,200);
 }
});
test('four complete pages, game controls and actual local assets',()=>{
 for(const [locale,route] of Object.entries(paths)){
  const doc=render(locale);
  assert.ok(doc.includes(title[locale])&&doc.includes('https://muriloarts.art'+route));
  for(const id of ['solo','join-room','create-room','worlds','stages','sky'])assert.ok(doc.includes('id="'+id+'"'));
  for(const m of doc.matchAll(/(?:src|href)="(\/cartas\/[^"?]+)(?:[^"]*)"/g))assert.ok(fs.existsSync('public'+m[1]));
  assert.match(doc,/200/);assert.doesNotMatch(doc,/https?:\/\/[^/" ]+\/(?:[^" ]+\.js)/);
 }
});
