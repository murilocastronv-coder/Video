'use strict'
const village=require('./village.cjs')
const checkout=require('./checkout.cjs')
const catalog=Object.freeze({
 crystals3:Object.freeze({name:'Bolsa de vínculo',detail:'3 cristais para tentar capturar criaturas.',type:'supply',currency:'gold',price:10,quantity:3}),
 crystals10:Object.freeze({name:'Baú de vínculo',detail:'10 cristais com desconto em relação à bolsa.',type:'supply',currency:'gold',price:30,quantity:10}),
 tideRing:Object.freeze({name:'Aura das Marés',detail:'Círculo azul aos pés do guardião. Sem bônus de combate.',type:'cosmetic',currency:'gold',price:150}),
 sunRing:Object.freeze({name:'Aura Solar',detail:'Círculo dourado aos pés do guardião. Sem bônus de combate.',type:'cosmetic',currency:'gold',price:250}),
 auroraWings:Object.freeze({name:'Asas da Aurora',detail:'Asas douradas nas costas do guardião. Sem bônus de combate.',type:'cosmetic',currency:'gold',price:900}),
 tideWings:Object.freeze({name:'Asas das Marés',detail:'Asas azuis nas costas do guardião. Sem bônus de combate.',type:'cosmetic',currency:'gold',price:1200}),
 aurora:Object.freeze({name:village.boutique.aurora.label,detail:'Círculo verde aos pés do guardião.',type:'cosmetic',currency:'points',price:village.boutique.aurora.price}),
 tides:Object.freeze({name:village.boutique.tides.label,detail:'Insígnia no nome do guardião.',type:'cosmetic',currency:'points',price:village.boutique.tides.price}),
 moonRing:Object.freeze({name:'Aura Lunar',detail:'Círculo violeta ao redor do guardião.',type:'cosmetic',currency:'stripe'}),
 emberRing:Object.freeze({name:'Aura Brasa',detail:'Círculo vermelho ao redor do guardião.',type:'cosmetic',currency:'stripe'})
})
function profile(p,paid=[]){
 const selected=p.shop?.equipped??p.welcome?.equipped??null
 const equipped=selected&&checkout.items.includes(selected)&&!paid.includes(selected)?null:selected
 return {items:[...(p.shop?.items??[]),...(p.welcome?.items??[]),...paid],equipped,lastOrder:p.shop?.lastOrder??null}
}
function action(p,value,note,paid=[]){
 if(!value||typeof value!=='object'||!['buy','equip'].includes(value.op)||typeof value.id!=='string'||
    !Object.hasOwn(catalog,value.id)||typeof value.order!=='string'||!/^[a-f0-9-]{36}$/.test(value.order))return
 const id=value.id,product=catalog[id]
 const s=p.shop??={items:[],equipped:null,orders:[],lastOrder:null}
 if(s.orders.includes(value.order))return
 function finish(ok,message){
  s.orders.push(value.order);if(s.orders.length>32)s.orders.shift()
  s.lastOrder={id:value.order,ok,message}
  note(p,message)
 }
 const points=product.currency==='points',account=points?p.welcome:p
 const key=points?'points':'gold'
 const owned=product.type==='cosmetic'&&(product.currency==='stripe'?paid.includes(id):points?!!p.welcome?.items.includes(id):s.items.includes(id))
 if(value.op==='equip'){
  if(!owned)return finish(false,'Esse visual ainda não está no seu inventário.')
  const previous=profile(p,paid).equipped
  s.equipped=null;if(p.welcome)p.welcome.equipped=null
  if(previous!==id){if(points)p.welcome.equipped=id;else s.equipped=id}
  return finish(true,previous===id?'Visual removido.':product.name+' equipado.')
 }
 if(owned)return finish(false,'Você já tem esse visual. Use Equipar.')
 if(product.currency==='stripe')return finish(false,'Disponível somente no pacote pela Stripe.')
 if(!account||!Number.isSafeInteger(account[key])||account[key]<product.price)
  return finish(false,points?'Pontos insuficientes.':'Ouro insuficiente.')
 account[key]-=product.price
 if(product.type==='supply')p.crystals+=product.quantity
 else (points?p.welcome.items:s.items).push(id)
 return finish(true,product.type==='supply'?'Compra concluída · +'+product.quantity+' cristais.':product.name+' adicionado aos seus visuais.')
}
module.exports={catalog,profile,action}
