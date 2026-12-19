'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const c=require('../public/cartas/eternal-combat');

test('five starters and five wilds have original finite stats; captured species can fight',()=>{
 const ids=Object.keys(c.SPECIES);
 assert.equal(ids.length,10);
 assert.equal(c.STARTERS.length,5);assert.equal(c.WILDS.length,5);
 for(const starter of ids){
  const s=c.newBattle({starter,target:'centelha',region:12,seed:907});
  assert.equal(s.starter,starter);assert.equal(s.target,'centelha');
  assert.equal(s.playerElement,c.SPECIES[starter].element);
  assert.equal(c.SPECIES[starter].hp>0,true);
  assert.equal(s.status,'active');
 }
 assert.equal(c.newBattle({starter:'constructor',target:'__proto__',region:300}).region,29);
 assert.equal(c.newBattle({starter:'constructor',target:'__proto__'}).starter,'pyrax');
 assert.equal(c.newBattle({region:-20}).region,0);
});
test('attack, power, heal, guard consume resources precisely and leave old state untouched',()=>{
 const start=c.newBattle({starter:'pyrax',target:'ramal',seed:123});
 assert.equal(start.energy,32);
 assert.equal(c.step(start,'power'),start);
 assert.equal(c.step(start,'heal'),start);
 const first=c.step(start,'attack');
 assert.equal(first.energy,49);
 assert.equal(start.energy,32);assert.equal(start.round,1);
 assert.equal(first.round,2);
 assert(Object.isFrozen(first)&&Object.isFrozen(first.events)&&Object.isFrozen(first.telegraph));
 assert(start.enemyHp>first.enemyHp);assert(start.playerHp>first.playerHp);
 const powered=c.step(first,'power');
 assert.equal(powered.energy,49-c.POWER_COST);
 assert(powered.events.some(x=>x.kind==='damage'&&x.actor==='player'&&x.move==='power'));
 const healing=c.step(first,'heal');
 assert.equal(healing.energy,49-c.HEAL_COST);assert.equal(healing.heals,1);
 assert(healing.events.some(x=>x.kind==='heal'&&x.actor==='player'));
 const guarding=c.step(start,'guard');
 assert.equal(guarding.energy,54);assert(guarding.playerHp>first.playerHp);
 assert.equal(c.step(start,'unknown'),start);
});
test('type advantage affects damage both ways, with same and neutral types unchanged',()=>{
 assert.equal(c.multiplier('ember','grove'),1.35);
 assert.equal(c.multiplier('grove','ember'),.77);
 assert.equal(c.multiplier('tide','tide'),1);
 assert.equal(c.multiplier('storm','tide'),1);
 assert.equal(c.multiplier('storm','umbra'),1.35);
 assert.equal(c.multiplier('umbra','storm'),1.35);
});
test('telegraphed heavy attack gives a precise guard counter and interrupted recover cannot heal',()=>{
 let s=c.newBattle({starter:'aquaryn',target:'braseiro',region:11,seed:914});
 while(s.status==='active'&&s.telegraph.id!=='heavy')s=c.step(s,'guard');
 assert.equal(s.telegraph.id,'heavy');
 const guarded=c.step(s,'guard'),exposed=c.step(s,'attack');
 assert(guarded.events.some(x=>x.kind==='damage'&&x.move==='counter'));
 assert(guarded.playerHp>exposed.playerHp);
 assert(guarded.energy>=s.energy);
 // Reach an actual enemy recover telegraph rather than forging state.
 let restored;
 outer:for(let seed=1;seed<200;seed++){
  let b=c.newBattle({starter:'aquaryn',target:'marujo',region:19,seed});
  while(b.status==='active'){
   if(b.telegraph.id==='recover'&&c.canAct(b,'power')&&c.step(b,'power').enemyHp>0){restored=b;break outer;}
   b=c.step(b,b.telegraph.id==='heavy'?'guard':'attack');
  }
 }
 assert(restored,'expected a seeded recover scenario');
 assert(c.step(restored,'power').events.some(x=>x.kind==='interrupt'));
 assert(!c.step(restored,'power').events.some(x=>x.kind==='heal'&&x.actor==='enemy'));
});
test('same seed and actions fully replay; scaling is monotonic and autoplay completes',()=>{
 const plays=['attack','guard','power','heal','attack','power','guard'];
 const play=(seed)=>plays.reduce((b,a)=>c.step(b,a),c.newBattle({starter:'voltari',target:'sussurro',region:11,seed}));
 assert.deepEqual(play('key'),play('key'));assert.notDeepEqual(play('key'),play('other'));
 const campaign=(region)=>{
  let seen=0,total=0;
  for(const starter of c.STARTERS)for(const target of c.WILDS)for(let seed=1;seed<=7;seed++){
   let s=c.newBattle({starter,target,region,seed}),steps=0;
   while(s.status==='active'){
    const a=c.autoAction(s);assert(c.canAct(s,a));
    s=c.step(s,a);assert(++steps<=c.ROUND_LIMIT);
    assert(s.energy>=0&&s.energy<=100&&s.playerHp>=0&&s.enemyHp>=0);
   }
   assert(['won','lost'].includes(s.status)); assert.equal(c.autoAction(s),null);
   assert.equal(c.step(s,'attack'),s); assert.equal(s.telegraph,null);
   total+=steps;seen+=s.status==='won'?1:0;
  }
  return {avg:total/175,wins:seen};
 };
 for(let i=1;i<=29;i++){
  const a=c.newBattle({region:i-1}),b=c.newBattle({region:i});
  assert(b.enemyMaxHp>a.enemyMaxHp);assert(b.enemyAttack>=a.enemyAttack);
 }
 const opening=campaign(0),final=campaign(29);
 assert(opening.avg<final.avg);assert(opening.wins>final.wins);assert(final.wins>100);
});
