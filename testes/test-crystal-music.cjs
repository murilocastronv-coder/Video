'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {arrangement,create}=require('../public/cartas/crystal-music.js');
test('72 unique deterministic scores across three modes and 24 worlds',()=>{
 const seen=new Set(),modes=['campaign','endless','daily'];
 for(const mode of modes)for(let world=0;world<24;world++){
  const p=arrangement(mode,world),key=JSON.stringify([p.bpm,p.notes]);
  assert.equal(p.notes.length,128);assert.equal(p.world,world);assert.equal(p.mode,mode);assert.ok(p.bpm>=50&&p.bpm<=90);
  assert.ok(p.notes.flat().length>=33);
  for(const n of p.notes.flat()){
   assert.ok(n.n>24&&n.n<106);assert.ok(n.dur>0&&n.dur<16);assert.ok(n.volume>=.01&&n.volume<=.10);assert.ok(Math.abs(n.pan)<=1);
  }
  assert.ok(!seen.has(key),mode+':'+world);seen.add(key);
 }
 assert.equal(seen.size,72);
 assert.deepEqual(arrangement('daily',7),arrangement('daily',7));
 assert.equal(arrangement('bad-mode',600).key,'campaign:23');
});
test('same arrangement idempotent, stop clears the one timer and every old oscillator',()=>{
 const timers=new Map(),notes=[],fades=[],disconnected=[],cleanup=[];
 let id=0;
 const audioParam=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){fades.push(v)},cancelScheduledValues(){}});
 const makeNode=()=>({connect(){},disconnect(){disconnected.push(this);}});
 const ac={state:'running',currentTime:0,destination:{},createGain:()=>({...makeNode(),gain:audioParam()}),
  createOscillator:()=>{const p={...makeNode(),frequency:audioParam(),start(t){this.at=t;notes.push(this);},stop(t){this.ends=t}};return p;}
 };
 const clock={setInterval(f){timers.set(++id,f);return id},clearInterval(i){timers.delete(i)},setTimeout:f=>cleanup.push(f)};
 const player=create(ac,clock);player.play('campaign',0);const count=notes.length;assert.equal(timers.size,1);assert.ok(count>0);
 player.play('campaign',0);assert.equal(notes.length,count);assert.equal(timers.size,1);
 ac.currentTime=.30;[...timers.values()][0]();assert.ok(notes.length>count);
 const old=notes.length;
 player.play('daily',23);assert.equal(timers.size,1);assert.ok(notes.slice(0,old).every(n=>Math.abs(n.ends-.435)<1e-8));assert.ok(notes.length>old);
 player.stop();player.stop();assert.equal(timers.size,0);assert.ok(fades.includes(0));
 cleanup.forEach(f=>f());notes.forEach(n=>n.onended());assert.ok(disconnected.length>notes.length*2);
});
test('same browser global and no context created by loading the asset',()=>{
 const context=vm.createContext({});
 vm.runInContext(fs.readFileSync(require.resolve('../public/cartas/crystal-music.js'),'utf8'),context);
 assert.equal(typeof context.CRYSTAL_MUSIC.create,'function');
 assert.equal(context.CRYSTAL_MUSIC.arrangement('endless',19).world,19);
});
