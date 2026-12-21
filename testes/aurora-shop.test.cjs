const test=require('node:test')
const assert=require('node:assert/strict')
const shop=require('../aurora/shop.cjs')
const payment=require('../aurora/checkout.cjs')
const {guest}=require('../aurora/server.cjs')
const {PGlite}=require('@electric-sql/pglite')
const token='a'.repeat(48),other='b'.repeat(48),owner=payment.guardian(token)
const sid='cs_test_auroraabc123456',pi='pi_aurora123456'
const order=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
test('gold purchases debit official price, preserve old saves, and ignore duplicate clicks',()=>{
 const p=guest(100);delete p.welcome
 const buy={id:'crystals3',op:'buy',order:order(1),price:0}
 shop.action(p,buy,()=>{});shop.action(p,buy,()=>assert.fail())
 assert.equal(p.gold,15);assert.equal(p.crystals,11)
 shop.action(p,{id:'crystals10',op:'buy',order:order(2)},()=>{})
 assert.equal(p.gold,15);assert.equal(p.shop.lastOrder.ok,false)
 assert.equal(shop.profile(p).items.length,0)
})
test('real-money items cannot be granted by an ordinary shop request',()=>{
 const p=guest(100)
 shop.action(p,{id:'moonRing',op:'buy',order:order(1)},()=>{})
 assert.equal(shop.profile(p).items.length,0)
 shop.action(p,{id:'moonRing',op:'equip',order:order(2)},()=>{})
 assert.equal(shop.profile(p).equipped,null)
 shop.action(p,{id:'moonRing',op:'equip',order:order(3)},()=>{},payment.items)
 assert.equal(shop.profile(p,payment.items).equipped,'moonRing')
 assert.equal(shop.profile(p).equipped,null)
})
test('Stripe sandbox-shaped checkout verifies BRL 30, correct guardião, replay and full refund',async()=>{
 const db=new PGlite()
 try{
  await db.exec('CREATE TABLE aurora_guardians(id text PRIMARY KEY, state jsonb NOT NULL)')
  await db.query('INSERT INTO aurora_guardians VALUES($1,$2)',[owner,'{}'])
  const base={livemode:false,id:sid,payment_intent:pi,amount_total:3000,currency:'brl',mode:'payment',
   metadata:{aurora_sku:payment.sku,aurora_guardian:owner},url:'https://checkout.stripe.com/c/pay/aurora'}
  let original={...base,status:'open',payment_status:'unpaid'},posts=0
  const mock=async (url,options)=>{
   if(options.method==='POST'){
    posts++;assert.equal(options.body.get('line_items[0][price_data][unit_amount]'),'3000')
    assert.equal(options.body.get('metadata[aurora_guardian]'),owner)
    assert.equal(options.body.get('line_items[0][price_data][currency]'),'brl')
    assert.equal(options.body.get('mode'),'payment');assert(options.headers['Idempotency-Key'])
   }
   return {ok:true,json:async()=>original}
  }
  const p=payment.create({pool:db,request:mock,live:false,configured:()=>true,key:()=>['sk','test','placeholder'].join('_')})
  assert.equal((await p.start(owner)).url,base.url)
  assert.equal((await p.start(owner)).url,base.url);assert.equal(posts,1)
  assert.deepEqual(await p.owned(owner),[])
  original={...base,status:'complete',payment_status:'paid',amount_total:2999}
  assert.equal(await p.grant(original),false)
  original={...original,amount_total:3000}
  assert((await p.confirm(payment.guardian(other),sid)).error)
  assert.equal((await p.confirm(owner,sid)).ok,true)
  await p.event({type:'checkout.session.completed',livemode:false,data:{object:original}})
  assert.equal((await db.query('SELECT count(*)::int AS n FROM aurora_stripe_purchases')).rows[0].n,1)
  assert.deepEqual(await p.owned(owner),payment.items)
  assert((await p.start(owner)).error)
  await p.event({type:'charge.refunded',livemode:false,data:{object:{payment_intent:pi,refunded:true}}})
  assert.deepEqual(await p.owned(owner),[])
 }finally{await db.close()}
})
