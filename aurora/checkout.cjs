'use strict'
const {createHash}=require('node:crypto')
const sku='aurora-duas-auras-v1',price=3000,currency='brl'
const items=Object.freeze(['moonRing','emberRing'])
const cname='Pacote de Auras da Vila Aurora'
const sid=/^cs_(test|live)_[A-Za-z0-9_]{10,250}$/
const pi=/^pi_[A-Za-z0-9]{8,250}$/
const lid=/^[a-f0-9]{64}$/
const present=x=>typeof x==='string'&&lid.test(x)
const pid=s=>typeof s.payment_intent==='string'?s.payment_intent:s.payment_intent?.id
const guardian=token=>typeof token==='string'&&/^[a-f0-9]{48}$/.test(token)?createHash('sha256').update(token).digest('hex'):null
function valid(s,live=true){
 return !!s&&s.livemode===live&&sid.test(s.id??'')&&s.id.startsWith(live?'cs_live_':'cs_test_')&&s.mode==='payment'&&s.status==='complete'&&
  s.payment_status==='paid'&&s.currency===currency&&s.amount_total===price&&s.metadata?.aurora_sku===sku&&
  present(s.metadata?.aurora_guardian)&&pi.test(pid(s)??'')
}
function create({pool,key=()=>String(process.env.STRIPE_SECRET_KEY||'').trim(),configured=()=>process.env.STRIPE_LIVE_READY==='true'&&String(process.env.STRIPE_WEBHOOK_SECRET||'').startsWith('whsec_'),origin='https://muriloarts.art',live=true,request=fetch,identify}){
 let initial
 const cache=new Map(),locks=new Set()
 const ready=()=>!!pool&&configured()&&(live?/^(sk|rk)_live_/:/^(sk|rk)_test_/).test(key())
 const schema=()=>initial??=(async()=>{
  await pool.query('CREATE TABLE IF NOT EXISTS aurora_stripe_purchases (session_id text PRIMARY KEY, payment_id text UNIQUE NOT NULL, guardian_id text NOT NULL, paid_at timestamptz NOT NULL DEFAULT now())')
  await pool.query('CREATE INDEX IF NOT EXISTS aurora_stripe_guardian_idx ON aurora_stripe_purchases (guardian_id)')
  await pool.query('CREATE TABLE IF NOT EXISTS aurora_stripe_block (payment_id text PRIMARY KEY)')
  await pool.query('CREATE TABLE IF NOT EXISTS aurora_stripe_pending (guardian_id text PRIMARY KEY, session_id text NOT NULL)')
 })().catch(e=>{initial=null;throw e})
 async function stripe(path,body,idem){
  if(!ready())throw Error('Stripe indisponível')
  const r=await request('https://api.stripe.com/v1/'+path,{method:body?'POST':'GET',headers:{
   Authorization:'Bearer '+key(),...(body?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idem?{'Idempotency-Key':idem}:{})
  },...(body?{body:new URLSearchParams(body)}:{}),signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error('Stripe indisponível')
  return r.json()
 }
 async function owned(id,{fresh=false}={}){
  if(!pool)return []
  const current=cache.get(id);if(!fresh&&current?.until>Date.now())return current.items
  await schema()
  const res=await pool.query('SELECT 1 FROM aurora_stripe_purchases p WHERE guardian_id=$1 AND NOT EXISTS (SELECT 1 FROM aurora_stripe_block b WHERE b.payment_id=p.payment_id) LIMIT 1',[id])
  const active=res.rows.length?items:[]
  if(cache.size>=3500)cache.clear()
  cache.set(id,{items:active,until:Date.now()+20000})
  return active
 }
 async function block(id){
  if(!pi.test(id??''))return
  await schema();await pool.query('INSERT INTO aurora_stripe_block(payment_id) VALUES($1) ON CONFLICT DO NOTHING',[id]);cache.clear()
 }
 async function grant(session){
  if(!valid(session,live))return false
  await schema()
  const owner=session.metadata.aurora_guardian
  if(session.payment_intent?.latest_charge?.refunded||session.payment_intent?.latest_charge?.disputed)await block(pid(session))
  await pool.query('INSERT INTO aurora_stripe_purchases(session_id,payment_id,guardian_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[session.id,pid(session),owner]);cache.delete(owner)
  return true
 }
 async function event(ev){
  if(!ready()||ev?.livemode!==live)return
  const obj=ev.data?.object
  if(['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(ev.type)&&obj?.metadata?.aurora_sku===sku)await grant(obj)
  if((ev.type==='charge.refunded'&&obj?.refunded===true)||ev.type==='charge.dispute.created'){
   const id=obj?.payment_intent
   if(!pi.test(id??''))return
   await schema()
   const known=obj?.metadata?.aurora_sku===sku||(await pool.query('SELECT 1 FROM aurora_stripe_purchases WHERE payment_id=$1',[id])).rows.length
   if(known)await block(id)
  }
 }
 function verifiedUrl(s,id){
  const u=new URL(s.url)
  if(u.origin!=='https://checkout.stripe.com'||!sid.test(s.id??'')||s.metadata?.aurora_guardian!==id||s.metadata?.aurora_sku!==sku)throw Error('checkout inválido')
  return u.href
 }
 async function start(id){
  if(locks.has(id))return {error:'Já estamos preparando seu checkout. Tente novamente em instantes.'}
  locks.add(id)
  try{
   if((await owned(id,{fresh:true})).length)return {error:'Você já tem esse pacote.'}
   const saved=await pool.query('SELECT 1 FROM aurora_guardians WHERE id=$1',[id]);if(!saved.rows.length)return {error:'Abra a vila e espere seu guardião aparecer.'}
   const row=(await pool.query('SELECT session_id FROM aurora_stripe_pending WHERE guardian_id=$1',[id])).rows[0]
   if(row&&sid.test(row.session_id)){
    const existing=await stripe('checkout/sessions/'+encodeURIComponent(row.session_id)+'?expand[]=payment_intent.latest_charge')
    if(existing.status==='open')return {url:verifiedUrl(existing,id)}
    if(valid(existing,live)){
     await grant(existing)
     if((await owned(id,{fresh:true})).length)return {error:'Você já tem esse pacote.'}
    }
    if(existing.status==='complete'&&existing.payment_status==='unpaid')return {error:'Seu pagamento ainda está em confirmação. Não pague novamente.'}
   }
   const unit='line_items[0][price_data]',window=Math.floor(Date.now()/86400000)
   const params={mode:'payment',locale:'auto','payment_method_types[0]':'card','line_items[0][quantity]':'1',
    [unit+'[currency]']:currency,[unit+'[unit_amount]']:String(price),[unit+'[product_data][name]']:cname,
    [unit+'[product_data][description]']:'Duas auras cosméticas. Entrega no guardião da sua conta. Sem assinatura.',
    'metadata[aurora_sku]':sku,'metadata[aurora_guardian]':id,
    'payment_intent_data[metadata][aurora_sku]':sku,'payment_intent_data[metadata][aurora_guardian]':id,
    success_url:origin+'/eternal-monsters-online?stripe_session={CHECKOUT_SESSION_ID}',cancel_url:origin+'/eternal-monsters-online?loja=1'}
   const s=await stripe('checkout/sessions',params,'aurora-v1-'+id+'-'+(row?.session_id||'first')+'-'+window)
   const url=verifiedUrl(s,id)
   await pool.query('INSERT INTO aurora_stripe_pending(guardian_id,session_id) VALUES($1,$2) ON CONFLICT(guardian_id) DO UPDATE SET session_id=excluded.session_id',[id,s.id])
   return {url}
  }finally{locks.delete(id)}
 }
 async function confirm(id,sidValue){
  if(typeof sidValue!=='string'||!sid.test(sidValue))return {error:'Sessão inválida.'}
  const s=await stripe('checkout/sessions/'+encodeURIComponent(sidValue)+'?expand[]=payment_intent.latest_charge')
  if(s.metadata?.aurora_guardian!==id||s.metadata?.aurora_sku!==sku)return {error:'Entre na mesma conta em que você iniciou a compra.'}
  if(!await grant(s)||!(await owned(id,{fresh:true})).length)return {error:'O pagamento ainda não foi confirmado. Não pague novamente.'}
  return {ok:true}
 }
 async function handle(req,res,path){
  const send=(status,o)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(o))}
  if(!ready())return send(503,{error:'Compras pela Stripe indisponíveis.'})
  if(req.method!=='POST'||req.headers.origin!==origin||!String(req.headers['content-type']||'').startsWith('application/json'))return send(403,{error:'Pedido inválido.'})
  let raw=''
  try{
   for await(const part of req){raw+=part;if(raw.length>1024)return send(413,{error:'Pedido inválido.'})}
   let d;try{d=JSON.parse(raw)}catch{return send(400,{error:'Pedido inválido.'})}
   const id=identify?await identify(req,d):guardian(d?.token);if(!id)return send(401,{error:'Entre na sua conta para comprar.'})
   const result=path.endsWith('/confirmar')?await confirm(id,d.session):await start(id)
   return send(result.error?409:200,result)
  }catch{return send(503,{error:'Não foi possível verificar o pagamento agora. Se já pagou, não pague novamente.'})}
 }
 return {ready,handle,event,owned,start,confirm,grant}
}
module.exports={create,valid,guardian,sku,price,items}
