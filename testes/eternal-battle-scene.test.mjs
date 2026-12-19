import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import Combat from '../public/cartas/eternal-combat.js';
import {createBattleScene} from '../eternal3d/battle-scene.mjs';

const gradient={addColorStop(){}};
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>gradient,fillRect(){}})})};
function fixture(){
 const mesh=new THREE.SphereGeometry(1,8,6);
 const geo={boulder:mesh,ruby:mesh,box:mesh};
 const texture=new THREE.Texture(), actors=[];
 const make=(parent,id)=>{
  const group=new THREE.Group(), rig=new THREE.Group(), head=new THREE.Group();
  parent.add(group);group.add(rig);rig.add(head);
  const glow={emissiveIntensity:0}, model={id,group,rig,head,legs:[],glow};
  actors.push(model);return model;
 };
 const idle=a=>{a.rig.position.y=0;a.head.rotation.x=0;a.glow.emissiveIntensity=.65;};
 return {scene:createBattleScene(geo,make,idle,texture),actors,dispose(){mesh.dispose();texture.dispose();}};
}
test('real combat cues animate attacker, then target, then opponent turn',()=>{
 const f=fixture(),{scene:a}=f,cues=[];
 a.begin('pyrax','braseiro',{});const [player,enemy]=f.actors;
 const s=Combat.newBattle({starter:'pyrax',target:'braseiro',seed:123}),next=Combat.step(s,'attack');
 const t=performance.now(),duration=a.play(next.events,{elements:[s.playerElement,s.enemyElement],onCue:e=>cues.push(e.actor),onDone:()=>cues.push('done')});
 a.tick(t+10,1,.6,false,0);const start=player.group.position.x,enemyStart=enemy.group.position.x;
 a.tick(t+230,1.2,.6,false,0);assert(player.group.position.x>start+1);
 assert.deepEqual(cues,[]);
 a.tick(t+310,1.3,.6,false,0);assert(enemy.group.position.x>enemyStart+.09);
 assert.deepEqual(cues,['player']);
 a.tick(t+720,1.7,.6,false,0);assert(enemy.group.position.x<enemyStart-1);
 a.tick(t+duration+15,2,.6,false,0);assert.deepEqual(cues,['player','enemy','done']);
 a.dispose();f.dispose();
});
test('all five elements render bounded VFX, fight restart is clean, and canceled cues stay canceled',()=>{
 const f=fixture(),a=f.scene;
 for(const starter of Combat.STARTERS){
  a.begin(starter,'braseiro',{fog:0xab6644});
  const t=performance.now(),calls=[];
  a.play([{kind:'damage',actor:'player',move:'power',amount:12}],{elements:[Combat.SPECIES[starter].element,'ember'],onCue:()=>calls.push(1)});
  a.tick(t+360,1.3,.6,true,0);
  assert(a.scene.children.some(x=>x.isGroup&&x.children.filter(c=>c.visible).length>=4));
  for(const p of f.actors.slice(-2)){
   a.camera.updateMatrixWorld();const v=p.group.position.clone();v.y+=.8;v.project(a.camera);
   assert(Math.abs(v.x)<.94&&Math.abs(v.y)<.8);
  }
  assert.deepEqual(calls,[]);
  a.end();a.begin(starter,'braseiro',{});
  a.tick(t+750,2,1.8,true,0);assert.deepEqual(calls,[]);
  a.end();
 }
 a.dispose();f.dispose();
});
test('finishing hit settles opponent before calling the outcome, without changing health rules',()=>{
 const f=fixture(),a=f.scene;
 a.begin('sylvor','braseiro',{});
 const t=performance.now();let called=false;
 const ms=a.play([{kind:'damage',actor:'player',move:'attack',amount:5},{kind:'outcome',result:'won'}],{onDone:()=>{called=true;}});
 a.tick(t+ms-50,1,1,false,2);assert.equal(called,false);assert(f.actors[1].rig.rotation.z>.5);
 a.tick(t+ms+15,1.2,1,false,2);assert.equal(called,true);
 a.tick(t+ms+200,1.3,1,false,2);assert.equal(f.actors[1].rig.rotation.z,.96);
 a.dispose();f.dispose();
});
