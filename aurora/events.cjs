'use strict'
const week=604800
const monday=Date.UTC(2026,0,5)/1000
const definitions=Object.freeze([
 Object.freeze({id:'guardians',goal:5,gold:55,xp:75,crystals:3,type:'win'}),
 Object.freeze({id:'bonds',goal:3,gold:45,xp:65,crystals:5,type:'capture'}),
 Object.freeze({id:'patrol',goal:8,gold:85,xp:100,crystals:4,type:'win'}),
])
function current(t){
 const number=Math.floor((t-monday)/week)
 const starts=monday+number*week
 return {...definitions[((number%definitions.length)+definitions.length)%definitions.length],number,starts,ends:starts+week}
}
function progress(p,event){
 const data=p.weeklyEvent
 return data?.week===event.number ? {count:data.count,done:data.count>=event.goal} : {count:0,done:false}
}
function record(p,t,type,reward){
 const event=current(t)
 if(type!==event.type)return null
 const {count,done}=progress(p,event)
 if(done)return null
 p.weeklyEvent={week:event.number,count:count+1}
 if(count+1!==event.goal)return null
 reward(p,event.xp,event.gold)
 p.crystals+=event.crystals
 return event
}
module.exports={current,progress,record}
