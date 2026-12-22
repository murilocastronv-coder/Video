'use strict'
const seasonStart=Date.UTC(2026,0,1)/1000
const weatherWindow=720
const climates=['clear','mist','rain','golden','night']
const boutique=Object.freeze({
 aurora:Object.freeze({label:'Aura da Aurora',price:250}),
 tides:Object.freeze({label:'Insígnia das Marés',price:500})
})
function weather(t){
 const window=Math.floor((t-seasonStart)/weatherWindow)
 const index=((window%climates.length)+climates.length)%climates.length
 return {id:climates[index],until:seasonStart+(window+1)*weatherWindow}
}
function welcome(t){return {until:t+172800,points:500,items:[],equipped:null}}
// Temporary starter set: PvE only. Duels and invasions use fixed server values.
const starter=Object.freeze({name:'Conjunto da Aurora',attack:6,bonus:.25})
const kit=(p,t)=>!!p.welcome&&p.welcome.until>t
function starterTick(p,t,note){
 const w=p.welcome
 if(!w)return
 if(kit(p,t)){w.kit=true;return}
 if(!w.kit||w.ended)return
 w.ended=true
 note(p,'Seu Conjunto da Aurora terminou · Seus itens e pontos continuam. As asas estão na Loja por ouro.')
}
function profile(p,t){
 const w=p.welcome
 return {vip:!!w&&w.until>t,vipUntil:w?.until??null,points:w?.points??0,items:w?.items??[],equipped:w?.equipped??null,kit:kit(p,t)?{...starter,until:w.until}:null}
}
function cosmetic(p,id,note){
 if(typeof id!=='string'||!Object.hasOwn(boutique,id)||!p.welcome)return
 const w=p.welcome,product=boutique[id]
 if(!w.items.includes(id)){
  if(w.points<product.price)return
  w.points-=product.price
  w.items.push(id)
 }
 w.equipped=w.equipped===id?null:id
 note(p,w.equipped?product.label+' equipada.':'Visual removido.')
}
const releases=[
 {title:'O Sino das Marés',text:'História jogável de 30 capítulos. Abra o livro da vila para acompanhar seu objetivo.'},
 {title:'Desafio semanal',text:'Batalhas e capturas contam conforme a missão da semana. O prêmio é virtual.'}
]
function bulletin(){return releases}
module.exports={starter,kit,starterTick,weather,welcome,profile,cosmetic,boutique,bulletin}
