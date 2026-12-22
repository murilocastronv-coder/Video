'use strict';
/* Compra pela Stripe. O dinheiro entra na conta da galeria; o artista recebe depois, pelo PayPal. */
const {createHmac,timingSafeEqual,randomBytes}=require('node:crypto');
const {sql,tx,schema,Falha,corpo,TAXA,BASE,PAISES,VISIVEL,TOMADAS,dinheiro,pool}=require('./nucleo');
const correio=require('../correio');
const API=process.env.STRIPE_API_BASE||'https://api.stripe.com/v1/';
const chave=()=>(process.env.STRIPE_SECRET_KEY||'').trim(),segredo=()=>(process.env.STRIPE_WEBHOOK_SECRET||'').trim();
const aberta=()=>/^(sk|rk)_live_/.test(chave())&&process.env.STRIPE_LIVE_READY==='true';
const avisos=()=>/^whsec_/.test(segredo());
async function stripe(caminho,dados,unica){const r=await fetch(API+caminho,{method:dados?'POST':'GET',headers:{Authorization:'Bearer '+chave(),...(dados?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(unica?{'Idempotency-Key':unica}:{})},...(dados?{body:new URLSearchParams(dados)}:{}),signal:AbortSignal.timeout(15000)});const j=await r.json();if(!r.ok)throw Error('stripe '+r.status+' '+(j.error?.code||j.error?.type||''));return j}
async function comeca(user,obra,en){
 if(!aberta())throw new Falha(503,'Les achats sont en pause pour le moment. Réessayez plus tard.','Purchases are paused right now. Try again later.');
 const p=await tx(async q=>{
  const w=(await q(`SELECT w.*,a.name artista,a.paypal,${TOMADAS} tomadas FROM gal_works w JOIN gal_artists a ON a.user_id=w.artist_id WHERE w.id=$1 AND ${VISIVEL} FOR UPDATE OF w`,[obra]))[0];
  if(!w)throw new Falha(404,'Cette œuvre n’est plus en vente.','This work is no longer for sale.');
  if(String(w.artist_id)===String(user.id))throw new Falha(400,'Cette œuvre est la vôtre.','This is your own work.');
  const minhas=await q("SELECT * FROM gal_orders WHERE work_id=$1 AND buyer_id=$2 AND (status='paga' OR (status='aberta' AND expires_at>now()+interval '5 minutes')) ORDER BY created_at DESC",[w.id,user.id]);
  const minha=minhas.find(o=>o.status==='aberta'&&o.session_url);if(minha)return{url:minha.session_url};
  if(w.kind==='digital'&&minhas.some(o=>o.status==='paga'))throw new Falha(409,'Vous avez déjà acheté cette œuvre. Le fichier est dans votre compte.','You already bought this work. The file is in your account.');
  if(w.kind==='fisica'&&w.tomadas>=w.stock)throw new Falha(409,'Quelqu’un d’autre achète ou a déjà acheté cette œuvre.','Someone else is buying or already bought this work.');
  const taxa=Math.round(w.price*TAXA/100),frete=w.kind==='fisica'?w.shipping:0,id=randomBytes(12).toString('hex');
  await q("INSERT INTO gal_orders(id,work_id,buyer_id,artist_id,title,artist_name,paypal,kind,currency,price,shipping,fee,due,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,now()+interval '36 minutes')",[id,w.id,user.id,w.artist_id,w.title,w.artista,w.paypal,w.kind,w.currency,w.price,frete,taxa,w.price-taxa+frete]);
  return{id,w,frete};
 });
 if(p.url)return p.url;
 const{id,w,frete}=p,pre=BASE+(en?'/en':'');
 const d={mode:'payment','payment_method_types[0]':'card',locale:en?'en':'fr',customer_email:user.email,client_reference_id:id,'metadata[loja]':'galeria-1','metadata[pedido]':id,'payment_intent_data[metadata][pedido]':id,'payment_intent_data[description]':`Œuvre : ${w.title} (${w.artista})`,expires_at:Math.floor(Date.now()/1000)+31*60,'line_items[0][quantity]':1,'line_items[0][price_data][currency]':w.currency,'line_items[0][price_data][unit_amount]':w.price,'line_items[0][price_data][product_data][name]':w.title,'line_items[0][price_data][product_data][description]':(en?'By ':'Par ')+w.artista,'line_items[0][price_data][product_data][images][0]':`${BASE}/img/${w.file}-o.jpg`,success_url:`${pre}/achat?s={CHECKOUT_SESSION_ID}`,cancel_url:`${pre}/oeuvre/${w.id}`};
 if(w.kind==='fisica'){PAISES[w.ships].forEach((c,i)=>{d[`shipping_address_collection[allowed_countries][${i}]`]=c});d['phone_number_collection[enabled]']='true';
  Object.assign(d,{'shipping_options[0][shipping_rate_data][type]':'fixed_amount','shipping_options[0][shipping_rate_data][fixed_amount][amount]':frete,'shipping_options[0][shipping_rate_data][fixed_amount][currency]':w.currency,'shipping_options[0][shipping_rate_data][display_name]':en?'Shipping by the artist':'Envoi par l’artiste'})}
 try{const s=await stripe('checkout/sessions',d,'gal-'+id);await sql('UPDATE gal_orders SET session_id=$1,session_url=$2 WHERE id=$3',[s.id,s.url,id]);return s.url}
 catch(e){await sql("UPDATE gal_orders SET status='expirada' WHERE id=$1 AND status='aberta'",[id]);console.error('Compra:',e.message);throw new Falha(502,'Le paiement ne s’est pas ouvert. Rien n’a été débité. Réessayez.','Payment did not open. Nothing was charged. Try again.')}
}
async function confirma(s){
 if(!s||s.livemode!==true||s.metadata?.loja!=='galeria-1'||s.payment_status!=='paid')return null;
 const f=s.collected_information?.shipping_details||s.shipping_details,end=f?{nome:f.name,...f.address,telefone:s.customer_details?.phone||null}:null;
 const o=(await sql("UPDATE gal_orders SET status='paga',paid_at=now(),payment=$2,address=$3 WHERE id=$1 AND status IN ('aberta','expirada') AND currency=$4 AND price+shipping=$5 RETURNING *",[String(s.metadata.pedido),typeof s.payment_intent==='string'?s.payment_intent:s.payment_intent?.id||null,end?JSON.stringify(end):null,s.currency,s.amount_total]))[0];
 if(o)avisa(o,s.customer_details?.email).catch(e=>console.error('Aviso:',e.message));
 return o||null;
}
const dono=()=>(process.env.AVISO_EMAIL||'').trim();
async function manda(para,assunto,texto,unica){if(!correio.temChave()||!para)return;if(para!==dono()&&!correio.clientes())return;await correio.manda({para,assunto,texto,unica})}
async function avisa(o,compra){
 const v=dinheiro(o.price+o.shipping,o.currency),a=(await sql('SELECT email FROM sol_users WHERE id=$1',[o.artist_id]))[0]?.email,fis=o.kind==='fisica';
 const t=[[dono(),'Vente dans la galerie : '+v,`« ${o.title} », de ${o.artist_name}, est vendue.\n\nTotal payé : ${v}\nVotre part (${TAXA} %) : ${dinheiro(o.fee,o.currency)}\nÀ verser à l’artiste par PayPal : ${dinheiro(o.due,o.currency)}\n\nTableau de bord : ${BASE}/admin`],
  [a,`Vous avez vendu « ${o.title} »`,`Félicitations ! Votre œuvre « ${o.title} » est vendue.\n\nVous recevez : ${dinheiro(o.due,o.currency)}${fis?' (livraison comprise)':''}, par PayPal.\n\n${fis?'Envoyez maintenant l’œuvre et indiquez le suivi dans votre atelier. L’adresse s’y trouve :':'Les détails sont dans votre atelier :'}\n${BASE}/atelier\n\nMurilo Arts`],
  [compra,`Votre achat : ${o.title}`,`Merci pour l’achat de « ${o.title} », de ${o.artist_name}.\n\n${fis?'L’artiste va préparer l’envoi. Suivez-le ici :':'Téléchargez le fichier ici :'} ${BASE}/compte\n\nMurilo Arts`]];
 for(const[i,x]of t.entries())await manda(x[0],x[1],x[2],`gal-${o.id}-${i}`).catch(e=>console.error('Aviso:',e.message));
}
async function pelaSessao(sid){
 if(!/^cs_(test|live)_[A-Za-z0-9_]{5,250}$/.test(sid))return null;
 let o=(await sql('SELECT id,status,kind,title FROM gal_orders WHERE session_id=$1',[sid]))[0];
 if(o&&o.status==='aberta'&&aberta()){await confirma(await stripe('checkout/sessions/'+sid));o=(await sql('SELECT id,status,kind,title FROM gal_orders WHERE session_id=$1',[sid]))[0]}
 return o||null;
}
async function devolvida(pi,status){if(pi)await sql("UPDATE gal_orders SET status=$2 WHERE payment=$1 AND status IN ('paga','contestada')",[pi,status])}
async function webhook(req,res){
 const fim=(c,t)=>{res.writeHead(c);res.end(t)};
 if(!avisos())return fim(503,'not configured');
 const raw=await corpo(req,262144),f=String(req.headers['stripe-signature']||'').split(','),t=f.find(v=>v.startsWith('t='))?.slice(2),sg=f.filter(v=>v.startsWith('v1=')).map(v=>v.slice(3));
 if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return fim(400,'invalid timestamp');
 const exp=createHmac('sha256',segredo()).update(t+'.').update(raw).digest();
 if(!sg.some(v=>/^[a-f0-9]{64}$/i.test(v)&&timingSafeEqual(Buffer.from(v,'hex'),exp)))return fim(400,'invalid signature');
 const ev=JSON.parse(raw.toString('utf8')),x=ev.data?.object;if(ev.livemode!==true)return fim(400,'live only');
 await schema();
 if(ev.type==='checkout.session.completed'||ev.type==='checkout.session.async_payment_succeeded')await confirma(x);
 else if(ev.type==='checkout.session.expired'&&x?.metadata?.loja==='galeria-1')await sql("UPDATE gal_orders SET status='expirada' WHERE session_id=$1 AND status='aberta'",[x.id]);
 else if(ev.type==='charge.refunded'&&x?.refunded){await devolvida(x.payment_intent,'reembolsada');await sql("UPDATE sol_orders SET status='reembolsado' WHERE payment=$1",[x.payment_intent]).catch(()=>{})}
 else if(ev.type==='charge.dispute.created')await devolvida(x?.payment_intent,'contestada');
 fim(200,'ok');
}
/* se o aviso da Stripe falhar, a conferência acha a compra */
let conferindo=false;
async function confere(){if(!pool||!aberta()||conferindo)return;conferindo=true;try{await schema();await sql("UPDATE gal_orders SET status='expirada' WHERE status='aberta' AND session_id IS NULL AND expires_at<now()");
 for(const o of await sql("SELECT id,session_id FROM gal_orders WHERE status='aberta' AND session_id IS NOT NULL AND created_at<now()-interval '3 minutes' LIMIT 50")){const s=await stripe('checkout/sessions/'+o.session_id);if(s.payment_status==='paid')await confirma(s);else if(s.status==='expired')await sql("UPDATE gal_orders SET status='expirada' WHERE id=$1 AND status='aberta'",[o.id])}}catch(e){console.error('Conferência:',e.message)}finally{conferindo=false}}
/* antes de pagar o artista: o cliente pediu o dinheiro de volta? */
async function situacao(pi){const p=await stripe('payment_intents/'+encodeURIComponent(pi)+'?expand[]=latest_charge'),c=p.latest_charge;return c?.refunded?'reembolsada':c?.disputed?'contestada':'paga'}
module.exports={comeca,pelaSessao,webhook,confere,situacao,devolvida,manda,dono,aberta,avisos};
