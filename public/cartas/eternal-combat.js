(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.EternalCombat=api;
})(typeof window==='undefined'?null:window,function(){
 'use strict';
 const MAX_ENERGY=100,POWER_COST=36,HEAL_COST=32,ROUND_LIMIT=40;
 const ACTIONS=Object.freeze(['attack','power','guard','heal']);
 const MOVES=Object.freeze({
  strike:Object.freeze({factor:1,id:'strike',labelKey:'strike'}),
  heavy:Object.freeze({factor:1.55,id:'heavy',labelKey:'heavy'}),
  brace:Object.freeze({factor:0,id:'brace',labelKey:'brace'}),
  recover:Object.freeze({factor:0,id:'recover',labelKey:'recover'})
 });
 const STRONG=Object.freeze({ember:'grove',grove:'tide',tide:'ember',storm:'umbra',umbra:'storm'});
 const SPECIES=Object.freeze(Object.fromEntries(Object.entries({
  pyrax:{hp:102,attack:18,defense:6,element:'ember',power:1.71},
  aquaryn:{hp:110,attack:16,defense:7,element:'tide',power:1.66},
  sylvor:{hp:116,attack:15,defense:8,element:'grove',power:1.69},
  voltari:{hp:96,attack:19,defense:5,element:'storm',power:1.71},
  nocthyr:{hp:104,attack:17,defense:6,element:'umbra',power:1.78},
  braseiro:{hp:74,attack:13,defense:4,element:'ember',power:1.72},
  marujo:{hp:79,attack:12,defense:6,element:'tide',power:1.65},
  ramal:{hp:83,attack:11,defense:7,element:'grove',power:1.62},
  centelha:{hp:69,attack:15,defense:4,element:'storm',power:1.70},
  sussurro:{hp:75,attack:14,defense:5,element:'umbra',power:1.73}
 }).map(([id,s])=>[id,Object.freeze({id,...s})])));
 const STARTERS=Object.freeze(['pyrax','aquaryn','sylvor','voltari','nocthyr']);
 const WILDS=Object.freeze(['braseiro','marujo','ramal','centelha','sussurro']);
 const n=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 function multiplier(a,b){
  if(a===b||!Object.hasOwn(STRONG,a)||!Object.hasOwn(STRONG,b))return 1;
  if(STRONG[a]===b)return 1.35;
  if(STRONG[b]===a)return 0.77;
  return 1;
 }
 function seedValue(input){
  if(typeof input==='number'&&Number.isFinite(input))return (Math.trunc(input)>>>0)||0x7f4a7c15;
  if(typeof input!=='string')return 0x7f4a7c15;
  let hash=2166136261;
  for(let i=0;i<Math.min(128,input.length);i++)hash=Math.imul(hash^input.charCodeAt(i),16777619);
  return (hash>>>0)||0x7f4a7c15;
 }
 function rng(x){
  x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;
 }
 function freeze(state,events){
  state.events=Object.freeze(events.map(e=>Object.freeze(e)));
  return Object.freeze(state);
 }
 function chooseTelegraph(s,roll,previous){
  let id='strike';
  if(s.round>1){
   if(s.enemyHeals>0&&s.enemyHp<=Math.round(s.enemyMaxHp*.37)&&previous!=='recover'&&(roll<.36||s.enemyHp<=5))id='recover';
   else if(previous!=='heavy'&&(s.round%4===0||roll<.29))id='heavy';
   else if(previous!=='brace'&&roll>.78)id='brace';
  }
  return Object.freeze({...MOVES[id],power:id==='strike'||id==='heavy'?Math.round(s.enemyAttack*MOVES[id].factor):0,element:s.enemyElement});
 }
 function newBattle({starter,target,region,seed}={}){
  if(!Object.hasOwn(SPECIES,starter))starter='pyrax';
  if(!WILDS.includes(target))target='braseiro';
  region=Number.isFinite(region)?Math.trunc(n(region,0,29)):0;
  const a=SPECIES[starter],b=SPECIES[target],random=seedValue(seed);
  const playerMaxHp=a.hp+Math.round(region*1.6),enemyMaxHp=b.hp+region*3;
  const state={starter,target,region,seed:random,rng:random,
   playerHp:playerMaxHp,playerMaxHp,enemyHp:enemyMaxHp,enemyMaxHp,playerElement:a.element,enemyElement:b.element,
   playerAttack:a.attack+Math.round(region*.46),playerDefense:a.defense+Math.floor(region*.16),playerPower:a.power,
   enemyAttack:b.attack+Math.round(region*.64),enemyDefense:b.defense+Math.floor(region*.18),
   maxEnergy:MAX_ENERGY,energy:32,heals:2,enemyHeals:region>=18?2:1,round:1,status:'active',telegraph:null,lastAction:null,abandonReason:null};
  state.telegraph=chooseTelegraph(state,0,null);
  return freeze(state,[{kind:'start',actor:'player',move:'engage'}]);
 }
 function damage(atk,def,bonus,type,block,jitter){
  return Math.max(1,Math.round((atk*bonus*type-def*.56)*block*jitter));
 }
 const clampHp=(hp,max)=>n(Math.round(hp),0,max);
 const roll=x=>x/4294967296;
 function canAct(s,action){
  return !!s&&s.status==='active'&&ACTIONS.includes(action)&&
   (action!=='power'||s.energy>=POWER_COST)&&
   (action!=='heal'||(s.energy>=HEAL_COST&&s.heals>0&&s.playerHp<s.playerMaxHp));
 }
 function step(s,action){
  if(!canAct(s,action))return s;
  const next={...s},events=[];
  const log=(kind,actor,move,amount,result)=>{
   const e={kind,actor,move};
   if(amount!==undefined)e.amount=amount;if(result!==undefined)e.result=result;
   events.push(e);
  };
  const t=s.telegraph.id,heavy=t==='heavy',brace=t==='brace';
  let random=s.rng;
  function pick(){random=rng(random);return roll(random);}
  const pJitter=.93+pick()*.14, eJitter=.93+pick()*.14;
  function changeEnergy(delta){
   const before=next.energy;
   next.energy=n(before+delta,0,MAX_ENERGY);
   if(next.energy!==before)log('energy','player',action,next.energy-before);
  }
  function hit(who,amount,move){
   const key=who==='player'?'enemyHp':'playerHp',before=next[key];
   next[key]=clampHp(before-amount,who==='player'?next.enemyMaxHp:next.playerMaxHp);
   log('damage',who,move,before-next[key]);
  }
  if(action==='attack'||action==='power'){
   if(action==='power')changeEnergy(-POWER_COST);else changeEnergy(17);
   hit('player',damage(s.playerAttack,s.enemyDefense,action==='power'?s.playerPower:1,multiplier(s.playerElement,s.enemyElement),brace ? .46 : 1,pJitter),action);
  }else if(action==='heal'){
   changeEnergy(-HEAL_COST);next.heals--;
   const heal=Math.min(s.playerMaxHp-s.playerHp,Math.round(s.playerMaxHp*.29));
   next.playerHp+=heal;log('heal','player','heal',heal);
  }else{
   changeEnergy(heavy?29:22);log('guard','player','guard');
  }
  if(next.enemyHp>0){
   if(t==='brace')log('guard','enemy','brace');
   else if(t==='recover'){
    next.enemyHeals--;
    if(action==='power')log('interrupt','player','power');
    else{
     const heal=Math.min(s.enemyMaxHp-next.enemyHp,Math.round(s.enemyMaxHp*.16));
     next.enemyHp+=heal;log('heal','enemy','recover',heal);
    }
   }else{
    hit('enemy',damage(s.enemyAttack,s.playerDefense,MOVES[t].factor,multiplier(s.enemyElement,s.playerElement),action==='guard'?(heavy ? .23 : .39):1,eJitter),t);
    if(heavy&&action==='guard'&&next.playerHp>0)hit('player',Math.max(3,Math.round(s.playerAttack*.36*multiplier(s.playerElement,s.enemyElement))),'counter');
   }
  }
  next.lastAction=action;
  if(next.enemyHp<=0)next.status='won';
  else if(next.playerHp<=0)next.status='lost';
  else if(s.round>=ROUND_LIMIT){next.status='lost';next.abandonReason='round_limit';}
  if(next.status!=='active'){
   next.telegraph=null;log('outcome','player',action,undefined,next.status);
  }else{
   next.round=s.round+1;next.telegraph=chooseTelegraph(next,pick(),t);
  }
  next.rng=random;
  return freeze(next,events);
 }
 function autoAction(s){
  if(!s||s.status!=='active')return null;
  const t=s.telegraph.id;
  const type=multiplier(s.playerElement,s.enemyElement),minNormal=damage(s.playerAttack,s.enemyDefense,1,type,t==='brace' ? .46 : 1,.93);
  const minPower=damage(s.playerAttack,s.enemyDefense,s.playerPower,type,t==='brace' ? .46 : 1,.93);
  if(s.enemyHp<=minNormal)return 'attack';
  if(s.enemyHp<=minPower&&canAct(s,'power'))return 'power';
  if(t==='heavy'||t==='brace'){
   if(t==='brace'&&s.playerHp<=s.playerMaxHp*.65&&canAct(s,'heal'))return 'heal';
   return 'guard';
  }
  if(t==='recover'&&canAct(s,'power'))return 'power';
  const enemyType=multiplier(s.enemyElement,s.playerElement),dangerous=damage(s.enemyAttack,s.playerDefense,1,enemyType,1,1.07);
  if(s.playerHp<=Math.max(s.playerMaxHp*.42,dangerous+2)&&canAct(s,'heal'))return 'heal';
  if(s.playerHp<=dangerous+1&&s.energy<HEAL_COST&&s.heals>0)return 'guard';
  return canAct(s,'power')?'power':'attack';
 }
 return Object.freeze({newBattle,step,autoAction,canAct,multiplier,SPECIES,STARTERS,WILDS,ACTIONS,MOVES,POWER_COST,HEAL_COST,ROUND_LIMIT});
});
