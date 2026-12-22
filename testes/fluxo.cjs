'use strict';
/* Teste ponta a ponta: artista publica, dono aprova, cliente compra, dono paga pelo PayPal.
   Uso: DATABASE_URL=postgres://... FOTOS=/pasta/com/a.jpg,b.jpg,c.jpg,peq.jpg node testes/fluxo.cjs (precisa de playwright) */
const http=require('node:http'),{spawn}=require('node:child_process'),{createHmac}=require('node:crypto'),assert=require('node:assert'),fs=require('node:fs');
const {chromium}=require('playwright'),{Pool}=require('pg');
const B='http://localhost:5077',F=process.env.FOTOS||'/tmp/t',SHOT=process.env.PRINTS,WH='whsec_teste';
const db=new Pool({connectionString:process.env.DATABASE_URL}),sess=new Map();let devolvido=false;
const falso=http.createServer(async(q,r)=>{let b='';for await(const c of q)b+=c;const p=new URLSearchParams(b),j=o=>{r.writeHead(200,{'Content-Type':'application/json'});r.end(JSON.stringify(o))};
 if(q.method==='POST'){const id='cs_live_'+'a'.repeat(12)+sess.size,s={id,object:'checkout.session',livemode:true,status:'open',payment_status:'unpaid',currency:p.get('line_items[0][price_data][currency]'),amount_total:+p.get('line_items[0][price_data][unit_amount]')+Number(p.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]')||0),metadata:{loja:p.get('metadata[loja]'),pedido:p.get('metadata[pedido]')},payment_intent:'pi_'+sess.size,url:B+'/achat?s='+id,p};sess.set(id,s);return j(s)}
 if(q.url.includes('payment_intents'))return j({latest_charge:{refunded:devolvido,disputed:false}});
 j(sess.get(q.url.split('/').pop()))}).listen(5078);
const aviso=async(tipo,o,seg=WH)=>{const b=JSON.stringify({type:tipo,livemode:true,data:{object:o}}),t=Math.floor(Date.now()/1000);return(await fetch(B+'/api/stripe/webhook',{method:'POST',body:b,headers:{'stripe-signature':`t=${t},v1=${createHmac('sha256',seg).update(t+'.'+b).digest('hex')}`}})).status};
const paga=s=>{s.payment_status='paid';s.status='complete';s.customer_details={email:'c@x.fr',phone:'+33600000000'};if([...s.p.keys()].some(k=>k.startsWith('shipping_address')))s.collected_information={shipping_details:{name:'Claire Test',address:{line1:'1 rue X',city:'Bayonne',postal_code:'64100',country:'FR'}}};return s};
(async()=>{
 const srv=spawn(process.execPath,['server.js'],{stdio:'inherit',env:{...process.env,PORT:5077,COMMUNITY_MEDIA_DIR:'/tmp/t/midia',PUBLIC_SITE_URL:B,STRIPE_API_BASE:'http://localhost:5078/v1/',STRIPE_SECRET_KEY:'sk_live_teste',STRIPE_LIVE_READY:'true',STRIPE_WEBHOOK_SECRET:WH,ADMIN_PASSWORD:'senha-de-teste-123',RESEND_API_KEY:''}});
 for(let i=0;i<50;i++){try{if((await fetch(B+'/healthz')).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 const nav=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),erros=[];
 const novo=async()=>{const c=await nav.newContext({viewport:{width:390,height:844},deviceScaleFactor:1.5}),p=await c.newPage();p.on('pageerror',e=>erros.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/status of (4|5)/.test(m.text()))erros.push(m.text())});p.on('dialog',d=>d.accept());return p};
 const foto=async(p,n)=>{if(SHOT)await p.screenshot({path:`${SHOT}/${n}.png`,fullPage:true})};
 const larg=async p=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'página mais larga que a tela: '+p.url());
 const cria=async(p,nome,mail,volta)=>{await p.goto(B+'/connexion'+(volta?'?retour='+volta:''));const f=p.locator('form[data-conta="/api/cadastro"]');await f.locator('[name=name]').fill(nome);await f.locator('[name=email]').fill(mail);await f.locator('[name=password]').fill('segredo123');await f.locator('button').click();await p.waitForURL(B+(volta||'/compte'))};
 try{
 const a=await novo(),c=await novo(),d=await novo(),o=await novo();
 await a.goto(B);await larg(a);await foto(a,'01-inicio-vazio');await a.goto(B+'/atelier');await foto(a,'02-vender');
 await cria(a,'Ana','ana@x.fr','/atelier');await foto(a,'03-perfil');
 await a.fill('[name=name]','Ana Dupré');await a.fill('[name=paypal]','ana.paypal@x.fr');await a.fill('[name=city]','Biarritz, France');await a.fill('[name=bio]','Je peins la côte basque.');await a.check('[name=terms]');await a.click('form[data-form] button.b');await a.waitForURL('**/atelier/nouvelle');await larg(a);
 await a.setInputFiles('[type=file]',F+'/peq.jpg');await a.waitForSelector('.envio p.erro');
 const envia=async(arq,t,preco,tipo,mais={})=>{await a.goto(B+'/atelier/nouvelle');await a.setInputFiles('[type=file]',`${F}/${arq}.jpg`);await a.waitForSelector('.envio p.dito');await a.fill('[name=title]',t);await a.check(`[name=kind][value=${tipo}]`);await a.fill('[name=price]',preco);for(const[k,v]of Object.entries(mais))await a.fill(`form [name=${k}]`,v);await a.check('[name=own]');if(arq==='a'){assert.match(await a.textContent('[data-conta-preco]'),/145,00/);await foto(a,'04-enviar')}await a.click('button.b:has-text("Envoyer pour validation")');await a.waitForURL('**/atelier?enviada=1')};
 await envia('a','La côte en été','150','fisica',{shipping:'10',technique:'Huile sur toile',dimensions:'40 × 50 cm',description:'Peinte sur place, en juillet.\nVernis mat.'});
 await envia('b','Nuit à Bayonne','25,50','digital');await envia('c','Jardin <b>x</b>','80','digital');await foto(a,'05-atelie');
 const w=(await db.query('SELECT * FROM gal_works ORDER BY id')).rows;
 assert.equal((await fetch(`${B}/oeuvre/${w[0].id}`)).status,404,'obra em análise não é pública');assert.equal((await fetch(`${B}/img/${w[0].file}-g.webp`)).status,404);
 assert(!fs.existsSync(`/tmp/t/midia/galeria/${w[0].file}.jpg`));assert(fs.existsSync(`/tmp/t/midia/galeria/${w[1].file}.jpg`));
 await o.goto(B+'/admin');assert.equal((await fetch(B+'/api/painel/obra',{method:'POST',headers:{origin:B},body:'{}'})).status,401);
 await o.fill('[name=senha]','errada');await o.click('button.b');await o.waitForSelector('.erro');await o.fill('[name=senha]','senha-de-teste-123');await o.click('main button.b');await o.waitForSelector('text=Œuvres à valider');await foto(o,'06-painel');
 for(let i=0;i<3;i++){await Promise.all([o.waitForEvent('load'),o.locator('button[value=aprovar]').first().click()])}
 await c.goto(B);await larg(c);await foto(c,'07-inicio');await c.goto(B+'/oeuvres?q=bayonne');assert.equal(await c.locator('.grade .obra').count(),1);await c.goto(B+'/oeuvres');await larg(c);await foto(c,'08-obras');
 await c.goto(B+'/artiste/ana-dupre');await larg(c);await foto(c,'09-artista');
 await cria(c,'Claire','c@x.fr',`/oeuvre/${w[0].id}`);await larg(c);await foto(c,'10-obra');
 await c.setViewportSize({width:1280,height:800});await foto(c,'16-obra-pc');await c.goto(B);await foto(c,'17-inicio-pc');await c.goto(`${B}/oeuvre/${w[0].id}`);await c.setViewportSize({width:390,height:844});await c.click('[data-curtir]');await c.waitForSelector('[aria-pressed=true]');
 await c.check('[name=ok]');await c.click('.compra button');await c.waitForURL('**/achat?s=*');const s1=[...sess.values()][0];assert.equal(s1.amount_total,16000);assert.equal(s1.currency,'eur');
 await cria(d,'Dan','d@x.fr',`/oeuvre/${w[0].id}`);await d.waitForSelector('text=en train de payer');
 paga(s1);assert.equal(await aviso('checkout.session.completed',s1,'whsec_falso'),400);assert.equal(await aviso('checkout.session.completed',s1),200);assert.equal(await aviso('checkout.session.completed',s1),200);
 await c.waitForSelector('text=Achat confirmé');await foto(c,'11-compra');
 await d.reload();await d.waitForSelector('.valor .ponto');
 let p1=(await db.query("SELECT * FROM gal_orders WHERE status='paga'")).rows;assert.equal(p1.length,1);assert.equal(p1[0].fee,1500);assert.equal(p1[0].due,14500);
 /* digital: sem aviso da Stripe, a página de retorno confirma sozinha */
 await d.goto(`${B}/oeuvre/${w[1].id}`);await d.check('[name=ok]');await d.click('.compra button');await d.waitForURL('**/achat?s=*');paga([...sess.values()][1]);await d.waitForSelector('text=Achat confirmé');
 await d.goto(B+'/compte');const [bx]=await Promise.all([d.waitForEvent('download'),d.click('text=Télécharger le fichier')]);assert.equal(fs.statSync(await bx.path()).size,fs.statSync(F+'/b.jpg').size);
 const od=(await db.query("SELECT id FROM gal_orders WHERE kind='digital'")).rows[0].id;await c.goto(B+'/compte');assert.equal((await c.request.get(`${B}/telecharger/${od}`)).status(),404,'só quem comprou baixa');await foto(c,'12-conta');
 await a.goto(B+'/atelier');await a.waitForSelector('text=Claire Test');await a.fill('[name=tracking]','LX123456789FR');await Promise.all([a.waitForEvent('load'),a.click('text=Marquer comme envoyée')]);await larg(a);await foto(a,'13-atelie-venda');
 await o.reload();assert.equal(await o.locator('text=C’est payé').count(),0,'nada liberado antes do prazo');
 await db.query("UPDATE gal_orders SET paid_at=now()-interval '30 days',shipped_at=CASE WHEN kind='fisica' THEN now()-interval '22 days' END");
 await o.reload();await larg(o);await foto(o,'14-pagar');assert.match(await o.textContent('main'),/167,95/);
 await Promise.all([o.waitForEvent('load'),o.click('text=C’est payé')]);const py=(await db.query('SELECT * FROM gal_payouts')).rows;assert.equal(py.length,1);assert.equal(py[0].amount,14500+2295);
 /* venda devolvida não é paga */
 await c.goto(`${B}/oeuvre/${w[2].id}`);await c.check('[name=ok]');await c.click('.compra button');await c.waitForURL('**/achat?s=*');await aviso('checkout.session.completed',paga([...sess.values()][2]));await db.query("UPDATE gal_orders SET paid_at=now()-interval '9 days' WHERE payout_id IS NULL");devolvido=true;await o.reload();await o.click('text=C’est payé');await o.waitForSelector('.erro');assert.equal((await db.query('SELECT 1 FROM gal_payouts')).rows.length,1);
 /* denúncia, suspensão, exclusão, endereços antigos, inglês */
 await c.goto(`${B}/oeuvre/${w[2].id}`);await c.click('summary');await c.click('text=Envoyer le signalement');await c.waitForSelector('.dito');await o.reload();await Promise.all([o.waitForEvent('load'),o.click('button:has-text("Retirer")')]);assert.equal((await fetch(`${B}/oeuvre/${w[2].id}`)).status,404);
 await c.goto(B+'/en');await larg(c);await foto(c,'15-en');for(const p of['/conditions','/confidentialite','/supprimer-compte','/en/conditions','/artistes','/sitemap.xml','/robots.txt','/murilo-arts.webmanifest','/sw.js'])assert.equal((await fetch(B+p)).status,200,p);
 for(const p of['/jogo','/en/game','/loja','/series/x/y','/aurora/index.html','/fr'])assert.equal((await fetch(B+p,{redirect:'manual'})).status,302,p);assert.equal((await fetch(B+'/excluir-conta',{redirect:'manual'})).headers.get('location'),'/supprimer-compte');
 assert.equal((await fetch(B+'/api/g/publicar',{method:'POST',headers:{origin:'https://mau.com'},body:'{}'})).status,403);
 await a.goto(B+'/compte');await a.click('.excluir summary');await a.fill('.excluir [name=password]','segredo123');await a.click('.excluir button');await a.waitForURL(B+'/');assert.equal((await db.query("SELECT 1 FROM gal_works WHERE status='publicada'")).rows.length,0);
 await d.goto(B+'/compte');assert.equal((await d.request.get(`${B}/telecharger/${od}`)).status(),200,'quem comprou ainda baixa');
 await d.setViewportSize({width:1280,height:800});assert.deepEqual(erros,[]);console.log('TUDO CERTO');
 }catch(e){console.error('FALHOU',e.message,e.stack.split('\n').filter(x=>/fluxo/.test(x))[0],erros);process.exitCode=1}
 await nav.close();srv.kill();falso.close();process.exit()})();
