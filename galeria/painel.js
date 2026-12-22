'use strict';
/* Painel do dono: aprovar obras, ver vendas e pagar os artistas pelo PayPal */
const {createHmac,createHash,timingSafeEqual}=require('node:crypto');
const {sql,tx,schema,Falha,dadosJson,json,linha,demais,ip,h,dinheiro,TAXA,ESPERA,BASE,CATEGORIAS}=require('./nucleo');
const compra=require('./compra'),imagens=require('./imagens'),correio=require('../correio');
const senha=()=>String(process.env.ADMIN_PASSWORD||''),pronta=()=>senha().length>=12;
const assina=e=>createHmac('sha256',createHash('sha256').update('sol-admin|'+senha()+'|'+(process.env.DATABASE_URL||'')).digest()).update(String(e)).digest('hex');
const ig=(a,b)=>timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());
function dono(req){const m=(req.headers.cookie||'').match(/(?:^|; )sol_admin=(\d{13})\.([a-f0-9]{64})(?:;|$)/);return pronta()&&!!m&&Number(m[1])>Date.now()&&ig(m[2],assina(m[1]))}
const LIBERADA=`(o.status='paga' AND o.payout_id IS NULL AND CASE WHEN o.kind='digital' THEN o.paid_at<now()-interval '${ESPERA.digital} days' ELSE o.shipped_at<now()-interval '${ESPERA.fisica} days' END)`;
const data=d=>d?new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date(d)):'';
const MOTIVOS={copia:'copie d’une autre œuvre',ofensa:'contenu offensant',golpe:'arnaque ou tromperie',outro:'autre motif'},ESTADO={paga:'paga',reembolsada:'remboursée',contestada:'contestée auprès de la banque'};
async function pagina(){
 const [an,pagar,espera,vendas,den,arts,tot,feitos,antigos]=await Promise.all([
  sql("SELECT w.*,a.name artista,a.slug FROM gal_works w JOIN gal_artists a ON a.user_id=w.artist_id WHERE w.status='analise' ORDER BY w.created_at LIMIT 60"),
  sql(`SELECT o.paypal,o.currency,sum(o.due)::int total,count(*)::int n,string_agg(DISTINCT o.artist_name,', ') nome,max(a.paypal_at) mudou,max(a.created_at) criado FROM gal_orders o LEFT JOIN gal_artists a ON a.user_id=o.artist_id WHERE ${LIBERADA} GROUP BY o.paypal,o.currency ORDER BY total DESC`),
  sql(`SELECT o.currency,sum(o.due)::int total FROM gal_orders o WHERE o.status='paga' AND o.payout_id IS NULL AND ${LIBERADA} IS NOT TRUE GROUP BY o.currency`),
  sql("SELECT * FROM gal_orders WHERE status IN ('paga','reembolsada','contestada') ORDER BY paid_at DESC LIMIT 60"),
  sql("SELECT r.*,w.title,w.file FROM gal_reports r JOIN gal_works w ON w.id=r.work_id WHERE NOT r.done ORDER BY r.created_at LIMIT 40"),
  sql("SELECT a.*,(SELECT count(*)::int FROM gal_works w WHERE w.artist_id=a.user_id AND w.status='publicada') obras FROM gal_artists a ORDER BY a.created_at DESC LIMIT 100"),
  sql("SELECT currency,count(*)::int n,sum(price+shipping)::int bruto,sum(fee)::int taxa FROM gal_orders WHERE status='paga' GROUP BY currency ORDER BY currency"),
  sql("SELECT * FROM gal_payouts ORDER BY id DESC LIMIT 20"),
  sql("SELECT session_id,payment,items,amount,country,paid_at FROM sol_orders WHERE physical AND status='pago' ORDER BY paid_at").catch(()=>[])]);
 const disco=await imagens.espaco(),mb=n=>Math.round(n/1048576)+' Mo',cat=c=>CATEGORIAS.find(x=>x[0]===c)?.[1]||c;
 return h`<div class="topo-painel"><h1>Tableau de bord</h1><button class="b claro" data-api="/api/painel/sair" data-dados="{}">Se déconnecter</button></div>
${compra.aberta()?'':h`<p class="aviso">Les achats sont en pause : il manque la clé Stripe réelle dans Render.</p>`}
<section class="numeros">${tot.length?tot.map(t=>h`<div><strong>${dinheiro(t.taxa,t.currency)}</strong><span>vos ${TAXA} % sur ${t.n} ${t.n===1?'vente':'ventes'} (total ${dinheiro(t.bruto,t.currency)})</span></div>`):h`<div><strong>${dinheiro(0,'eur')}</strong><span>vos ${TAXA} %. Aucune vente pour l’instant.</span></div>`}
<div><strong>${an.length}</strong><span>${an.length===1?'œuvre':'œuvres'} à valider</span></div><div><strong>${mb(disco.livre)}</strong><span>libres pour les images, sur ${mb(disco.total)}</span></div></section>
<h2>Payer les artistes par PayPal</h2>
<p class="suave">Seul ce qui peut déjà être payé apparaît ici : œuvre numérique ${ESPERA.digital} jours après la vente, œuvre physique ${ESPERA.fisica} jours après l’envoi. Vos ${TAXA} % sont déjà déduits.${espera.length?h` Encore en attente : ${espera.map(e=>dinheiro(e.total,e.currency)).join(' et ')}.`:''}</p>
${pagar.length?h`<ul class="fichas">${pagar.map(p=>h`<li><div><strong>${dinheiro(p.total,p.currency)}</strong> à ${p.nome}<br><span class="copia">${p.paypal}</span><br><span class="suave">${p.n} ${p.n===1?'vente':'ventes'}</span>${p.mudou&&new Date(p.mudou)-new Date(p.criado)>60000&&Date.now()-new Date(p.mudou)<14*864e5?h`<p class="aviso">Cet artiste a changé son e-mail PayPal le ${data(p.mudou)}. Vérifiez avec lui avant de payer.</p>`:''}</div><div class="acoes"><button class="b claro" data-copia="${p.paypal}">Copier l’e-mail</button><a class="b claro" href="https://www.paypal.com/myaccount/transfer/homepage" target="_blank" rel="noopener">Ouvrir PayPal</a><button class="b" data-api="/api/painel/pagar" data-confirma="Avez-vous déjà envoyé ${dinheiro(p.total,p.currency)} par PayPal à ${p.paypal} ?" data-dados="${JSON.stringify({paypal:p.paypal,currency:p.currency,total:p.total})}">C’est payé</button></div></li>`)}</ul>`:h`<p>Aucun paiement à faire pour le moment.</p>`}
<h2>Œuvres à valider</h2>
${an.length?h`<ul class="fichas">${an.map(w=>h`<li class="com-foto"><a href="/img/${w.file}-g.webp" target="_blank"><img src="/img/${w.file}-p.webp" alt="${w.title}" loading="lazy"></a><div><strong>${w.title}</strong>, de ${w.artista}<br>${dinheiro(w.price,w.currency)}, ${w.kind==='digital'?'fichier numérique':'œuvre physique, '+w.stock+' ex., port '+dinheiro(w.shipping,w.currency)}<br><span class="suave">${cat(w.category)}${w.ai?', réalisée avec l’IA':''}. Envoyée le ${data(w.created_at)}</span>${w.description?h`<p>${w.description}</p>`:''}<form data-form="/api/painel/obra" class="acoes"><input type="hidden" name="id" value="${w.id}"><button class="b" name="acao" value="aprovar">Valider</button><label class="fino">Motif en cas de refus<input name="reason" maxlength="200"></label><button class="b claro" name="acao" value="recusar">Refuser</button></form></div></li>`)}</ul>`:h`<p>Aucune œuvre en attente.</p>`}
<h2>Signalements</h2>
${den.length?h`<ul class="fichas">${den.map(r=>h`<li class="com-foto"><img src="/img/${r.file}-p.webp" alt=""><div><strong><a href="/oeuvre/${r.work_id}">${r.title}</a></strong><br>Motif : ${MOTIVOS[r.reason]||r.reason}${r.detail?h`<p>${r.detail}</p>`:''}<div class="acoes"><button class="b" data-api="/api/painel/denuncia" data-confirma="Retirer cette œuvre du site ?" data-dados="${JSON.stringify({id:r.id,acao:'remover'})}">Retirer</button><button class="b claro" data-api="/api/painel/denuncia" data-dados="${JSON.stringify({id:r.id,acao:'ignorar'})}">Garder</button></div></div></li>`)}</ul>`:h`<p>Aucun signalement ouvert.</p>`}
<h2>Ventes</h2>
${vendas.length?h`<ul class="fichas">${vendas.map(o=>h`<li><div><strong>${o.title}</strong>, de ${o.artist_name}<br>Payé ${dinheiro(o.price+o.shipping,o.currency)}, vos ${TAXA} % ${dinheiro(o.fee,o.currency)}, artiste ${dinheiro(o.due,o.currency)}<br><span class="suave">${data(o.paid_at)}. ${o.status!=='paga'?'Vente '+ESTADO[o.status]:o.payout_id?'Artiste payé':o.kind==='fisica'&&!o.shipped_at?'En attente d’envoi par l’artiste':'Artiste à payer'}.</span></div><div class="acoes">${o.payment?h`<a class="b claro" target="_blank" rel="noopener" href="https://dashboard.stripe.com/payments/${o.payment}">Voir dans Stripe</a>`:''}</div></li>`)}</ul>`:h`<p>Les ventes apparaissent ici.</p>`}
${feitos.length?h`<h2>Paiements effectués</h2><ul class="fichas">${feitos.map(p=>h`<li><div><strong>${dinheiro(p.amount,p.currency)}</strong> à ${p.artist_name}<br><span class="suave">${p.paypal}, ${data(p.created_at)}</span></div></li>`)}</ul>`:''}
<h2>Artistes</h2>
${arts.length?h`<ul class="fichas">${arts.map(a=>h`<li><div><strong><a href="/artiste/${a.slug}">${a.name}</a></strong><br><span class="suave">${a.obras} ${a.obras===1?'œuvre en ligne':'œuvres en ligne'}. PayPal : ${a.paypal}</span></div><div class="acoes"><button class="b claro" data-api="/api/painel/artista" data-confirma="${a.blocked?'Réactiver cet artiste ?':'Suspendre cet artiste ? Ses œuvres seront retirées du site.'}" data-dados="${JSON.stringify({id:a.user_id,bloqueia:!a.blocked})}">${a.blocked?'Réactiver':'Suspendre'}</button></div></li>`)}</ul>`:h`<p>Aucun artiste inscrit pour l’instant.</p>`}
${antigos.length?h`<h2>Commandes de l’ancienne boutique à envoyer</h2><p class="suave">Achats physiques faits avant la galerie et pas encore marqués comme envoyés.</p><ul class="fichas">${antigos.map(o=>h`<li><div><strong>${dinheiro(o.amount,'brl')}</strong> le ${data(o.paid_at)}<br><span class="suave">Articles : ${o.items}${o.country?', '+o.country:''}</span></div><div class="acoes">${o.payment?h`<a class="b claro" target="_blank" rel="noopener" href="https://dashboard.stripe.com/payments/${o.payment}">Adresse dans Stripe</a>`:''}<button class="b claro" data-api="/api/painel/antigo" data-dados="${JSON.stringify({id:o.session_id})}">C’est envoyé</button></div></li>`)}</ul>`:''}`;
}
const login=()=>h`<div class="estreito"><h1>Tableau de bord</h1>${pronta()?h`<form data-form="/api/painel/entrar" class="campos"><label>Mot de passe administrateur<input type="password" name="senha" autocomplete="current-password" required></label><button class="b">Se connecter</button></form>`:h`<p class="aviso">Il faut créer le mot de passe : ajoutez ADMIN_PASSWORD dans Render, avec 12 caractères ou plus.</p>`}</div>`;
async function pagar(b){
 const paypal=linha(b.paypal,254),cur=b.currency==='eur'?'eur':'brl';
 const lista=await sql(`SELECT o.id,o.payment FROM gal_orders o WHERE o.paypal=$1 AND o.currency=$2 AND ${LIBERADA}`,[paypal,cur]);
 let mudou=false;for(const o of lista)if(o.payment){let s='paga';try{s=await compra.situacao(o.payment)}catch(e){console.error('Conferir pagamento:',e.message)}if(s!=='paga'){await compra.devolvida(o.payment,s);mudou=true}}
 if(mudou)throw new Falha(409,'Une de ces ventes a été remboursée ou contestée, et le montant a changé. Actualisez la page avant de payer.');
 const r=await tx(async q=>{const o=await q(`SELECT o.id,o.due,o.artist_name,o.artist_id FROM gal_orders o WHERE o.paypal=$1 AND o.currency=$2 AND ${LIBERADA} FOR UPDATE`,[paypal,cur]),total=o.reduce((a,x)=>a+x.due,0);
  if(!o.length||total!==Number(b.total))throw new Falha(409,'Le montant a changé depuis l’ouverture du tableau de bord. Actualisez la page et vérifiez.');
  const p=(await q('INSERT INTO gal_payouts(artist_name,paypal,currency,amount) VALUES($1,$2,$3,$4) RETURNING id',[o[0].artist_name,paypal,cur,total]))[0];await q('UPDATE gal_orders SET payout_id=$1 WHERE id=ANY($2)',[p.id,o.map(x=>x.id)]);return{id:p.id,total,artista:o[0].artist_id}});
 const m=(await sql('SELECT email FROM sol_users WHERE id=$1',[r.artista]))[0]?.email;compra.manda(m,'Paiement envoyé : '+dinheiro(r.total,cur),`Nous avons envoyé ${dinheiro(r.total,cur)} sur votre PayPal (${paypal}).\n\nMerci d’exposer chez Murilo Arts.\n${BASE}/atelier`,'pago-'+r.id).catch(()=>{});
}
async function decide(b){
 const id=String(b.id||'');if(!/^\d{1,18}$/.test(id))throw new Falha(404,'Œuvre introuvable.');const ok=b.acao==='aprovar';if(!ok&&b.acao!=='recusar')throw new Falha(400,'Action non valide.');
 const w=(await sql(`UPDATE gal_works SET status=$2,reason=$3,approved_at=CASE WHEN $4 THEN now() ELSE approved_at END WHERE id=$1 AND status='analise' RETURNING *`,[id,ok?'publicada':'recusada',ok?'':linha(b.reason,200),ok]))[0];if(!w)throw new Falha(409,'Cette œuvre a déjà été examinée. Actualisez la page.');
 imagens.esquece();const m=(await sql('SELECT email FROM sol_users WHERE id=$1',[w.artist_id]))[0]?.email;
 compra.manda(m,ok?`Votre œuvre est dans la galerie : ${w.title}`:`À propos de votre œuvre : ${w.title}`,ok?`« ${w.title} » est validée et en vente.\n\n${BASE}/oeuvre/${w.id}\n\nMurilo Arts`:`« ${w.title} » n’a pas été retenue pour la galerie.${w.reason?'\n\nMotif : '+w.reason:''}\n\nVous pouvez envoyer une autre version depuis votre atelier : ${BASE}/atelier\n\nMurilo Arts`,'decisao-'+w.id).catch(()=>{});
}
async function handle(req,res,p){
 if(req.method!=='POST')throw new Falha(405,'Méthode non valide.');
 const b=await dadosJson(req);
 if(p==='/api/painel/entrar'){if(!pronta())throw new Falha(503,'Il manque le mot de passe administrateur dans Render.');if(demais('a'+ip(req),8,900000)||demais('a*',60,900000))throw new Falha(429,'Trop de tentatives. Attendez 15 minutes.');if(!ig(String(b.senha||''),senha()))throw new Falha(401,'Mot de passe incorrect.');const e=Date.now()+12*3600000;return json(res,200,{recarrega:true},{'Set-Cookie':'sol_admin='+e+'.'+assina(e)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200'})}
 if(p==='/api/painel/sair')return json(res,200,{recarrega:true},{'Set-Cookie':'sol_admin=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'});
 if(!dono(req))throw new Falha(401,'Reconnectez-vous au tableau de bord.');
 await schema();
 if(p==='/api/painel/obra')await decide(b);
 else if(p==='/api/painel/pagar')await pagar(b);
 else if(p==='/api/painel/artista'){await sql('UPDATE gal_artists SET blocked=$2 WHERE user_id=$1',[String(b.id),b.bloqueia===true]);imagens.esquece()}
 else if(p==='/api/painel/denuncia'){const r=(await sql('UPDATE gal_reports SET done=true WHERE id=$1 RETURNING work_id',[String(b.id)]))[0];if(r&&b.acao==='remover'){await sql("UPDATE gal_works SET status='recusada',reason='Retirée après un signalement.' WHERE id=$1",[r.work_id]);await sql('UPDATE gal_reports SET done=true WHERE work_id=$1',[r.work_id]);imagens.esquece()}}
 else if(p==='/api/painel/antigo')await sql("UPDATE sol_orders SET status='enviado' WHERE session_id=$1 AND status='pago'",[String(b.id||'')]);
 else throw new Falha(404,'Introuvable.');
 return json(res,200,{recarrega:true});
}
module.exports={dono,pagina,login,handle};
