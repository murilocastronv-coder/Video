'use strict'
const {chapters,bosses}=require('./campaign.cjs')
const current=p=>chapters[p.story.index]
function complete(p,note){
 const s=p.story
 if(s.done)return
 s.done=true;p.auto=false
 note(p,'✦ Objetivo concluído · Abra a história')
}
function init(p){
 p.story??={index:0,done:false,picks:{}}
}
function action(p,d,t,positions,note,reward){
 const s=p.story,c=current(p)
 if(!c||s.index!==d.chapter)return
 if(p.battle)return note(p,'Termine o combate para continuar')
 p.auto=false
 if(s.done){
  const final=s.index===chapters.length-1
  reward(p,c.xp,c.gold);p.crystals+=c.kind==='boss'?5:2
  s.index++;s.done=false
  if(final){s.ending=s.picks[27];p.hp=p.energy=100}
  return note(p,(final?'Fim da campanha':'Capítulo concluído')+' · +'+c.gold+' ouro · +'+c.xp+' XP')
 }
 if(c.kind==='choice'||c.kind==='riddle'){
  if(!Number.isInteger(d.value)||!c.options[d.value])return
  if(c.kind==='riddle'&&c.target!==d.value)return note(p,'O mecanismo travou. Leia a pista e tente de novo.')
  if(c.kind==='choice')s.picks[s.index]=d.value
  return complete(p,note)
 }
 if(c.kind==='visit'){
  const [x,z]=c.target
  // Leave the last stretch for the player, with a second tap for assisted travel.
  if(Math.hypot(p.x-x,p.z-z)>4){
   p.x=x;p.z=z+(z>0?-3:3)
   return note(p,'Entre no círculo dourado ou use Chegar')
  }
  p.x=x;p.z=z
  return complete(p,note)
 }
 if(c.kind==='bond'&&p.owned.includes(c.target))return complete(p,note)
 const i=c.target,boss=c.kind==='boss'
 p.x=positions[i][0];p.z=positions[i][1]+2.6;p.respawn[i]=0
 p.hp=100;p.energy=100
 if(c.kind==='bond'&&p.crystals===0)p.crystals=3
 const hp=boss?100+6*s.index:46+i*8
 p.battle={i,hp,max:hp,next:t+2,enemy:0,chapter:s.index,boss,name:boss?bosses[c.act]:null}
 note(p,boss?'Chefe · '+p.battle.name:'Encontro da campanha')
}
function victory(p,b,caught,note){
 const c=current(p)
 if(!c||p.story.done||p.story.index!==b.chapter)return
 if(c.kind==='bond'&&!caught)return note(p,'Tente o vínculo outra vez na história')
 complete(p,note)
}
module.exports={action,init,complete,victory,current}
