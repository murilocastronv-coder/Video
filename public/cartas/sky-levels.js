(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.SKY_LEVELS=v;})(globalThis,function(){
'use strict';
const themes=[
 ['#172451','#447fb0','#ffcf99','#68e6bc','#257c85','#ffc156'],
 ['#102e48','#4d90a6','#a8f7ea','#7ad2a7','#34708c','#ecf995'],
 ['#302253','#966bb0','#ffc2aa','#c192fb','#674374','#ffb46f'],
 ['#293356','#6294ae','#c8ebf3','#aeeff3','#518aa6','#ffcb71'],
 ['#38233d','#b16c80','#ffd78a','#ffc086','#9e5e70','#ffe17a'],
 ['#192247','#64609d','#cbaaf3','#afd5fa','#51486f','#ffb7ab'],
 ['#143239','#58927c','#cef0c1','#88edb0','#367c65','#e6fb86'],
 ['#372132','#ae556c','#fcae89','#ffd496','#a75b57','#fef1a7'],
 ['#1b2045','#544f9b','#9bc8ff','#b3ccff','#473a76','#8dfdfa'],
 ['#192b49','#527db4','#ffcbab','#8affdb','#43699e','#ffe59f']
];
const A='KLMNPQRSTUVXYZ23456789';
function rng(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function getStage(ch){
 if(!Number.isInteger(ch)||ch<1||ch>200)throw RangeError('chapter');
 const world=Math.floor((ch-1)/20),beat=(ch-1)%20,r=rng(ch*27817+1231);
 const count=11+Math.min(4,Math.floor(world/2))+(beat===19?2:0);
 let px=0,py=469;
 const platforms=[],items=[],hazards=[],hooks=[];
 const cellsIdx=[2,Math.floor(count/2),count-3];
 for(let i=0;i<count;i++){
  const phase=(i+beat)%5;
  const w=i===0?300:i===count-1?258:Math.round(144+r()*95);
  if(i){
   const rise=(phase===0?-33:phase===1?-19:phase===2?28:phase===3?18:0)+Math.floor(r()*14)-7;
   py=Math.max(377,Math.min(497,py+rise));
  }
  platforms.push({x:px,y:py,w,seed:Math.round(r()*65535),check:i===Math.floor(count/2),end:i===count-1});
  if(cellsIdx.includes(i))items.push({id:items.length,cell:true,x:px+w*.55,y:py-42});
  if(i>0&&i<count-1&&i%2===1){
   items.push({id:items.length,cell:false,x:px+w*.24,y:py-52});
   items.push({id:items.length,cell:false,x:px+w*.57,y:py-97});
  }
  if(i>2&&i<count-1&&(i+beat)%4===0)hazards.push({x:px+w*.63,y:py-28,span:w*.24,seed:r()*15});
  if(i>0&&i<count-1&&(phase===1||phase===4))hooks.push({x:px+w*.58,y:py-137});
  if(i===count-1&&beat===19)hazards.push({x:px+92,y:py-33,span:44,seed:r()*15,boss:true});
  px+=w+Math.round(37+world*3+beat*.55+r()*29);
 }
 const goal=platforms.at(-1),check=platforms.find(p=>p.check);
 return {ch,world,beat,theme:themes[world],platforms,items,hazards,hooks,goal:{x:goal.x+goal.w-80,y:goal.y},checkpoint:{x:check.x+38,y:check.y},length:goal.x+goal.w};
}
return {themes,rng,getStage};
});
