'use strict';
/* Ações de quem compra e de quem vende */
const {sql,tx,schema,Falha,dadosJson,json,linha,texto,emailOk,demais,ip,MOEDAS,CATEGORIAS,DESTINOS,VISIVEL,TOMADAS,BASE}=require('./nucleo');
const imagens=require('./imagens'),compra=require('./compra');
const pede=u=>{if(!u)throw new Falha(401,'Connectez-vous pour continuer.','Sign in to continue.');return u};
const artistaDe=async u=>(await sql('SELECT * FROM gal_artists WHERE user_id=$1',[u.id]))[0];
const slugDe=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50)||'artiste';
function centavos(v,campo,campoEn){const s=String(v??'').trim().replace(/\s|R\$|€/g,''),n=/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)?Number(s.replace(/\./g,'').replace(',','.')):/^\d{1,7}([.,]\d{1,2})?$/.test(s)?Number(s.replace(',','.')):NaN;if(!Number.isFinite(n))throw new Falha(400,`Vérifiez ${campo}. Exemple : 150,00`,`Check ${campoEn}. Example: 150.00`);return Math.round(n*100)}
function lePreco(b){const m=b.currency;if(!Object.hasOwn(MOEDAS,m))throw new Falha(400,'Choisissez la devise.','Choose the currency.');const p=centavos(b.price,'le prix','the price');if(p<MOEDAS[m].min||p>MOEDAS[m].max)throw new Falha(400,m==='brl'?'Le prix va de R$ 50 à R$ 60 000.':'Le prix va de 10 € à 10 000 €.',m==='brl'?'The price ranges from R$50 to R$60,000.':'The price ranges from €10 to €10,000.');return p}
async function perfil(b,u){
 const name=linha(b.name,60),paypal=linha(b.paypal,254).toLowerCase(),link=linha(b.link,200);
 if(name.length<2)throw new Falha(400,'Indiquez votre nom d’artiste.','Enter your artist name.');
 if(!emailOk(paypal))throw new Falha(400,'Vérifiez l’e-mail PayPal. C’est là que vous êtes payé.','Check the PayPal email. That is where you get paid.');
 if(link){let x;try{x=new URL(link)}catch{}if(x?.protocol!=='https:')throw new Falha(400,'Le lien doit commencer par https://','The link must start with https://')}
 let avatar=null;if(b.avatar){if(!imagens.ID.test(b.avatar)||!(await sql('SELECT 1 FROM gal_uploads WHERE id=$1 AND user_id=$2',[b.avatar,u.id])).length)throw new Falha(400,'Envoyez la photo à nouveau.','Send the photo again.');avatar=b.avatar}
 const a=await artistaDe(u),v=[u.id,name,texto(b.bio,1200),linha(b.city,80),link,paypal,avatar];
 if(a){await tx(async q=>{await q('UPDATE gal_artists SET name=$2,bio=$3,city=$4,link=$5,paypal_at=CASE WHEN paypal<>$6 THEN now() ELSE paypal_at END,paypal=$6,avatar=coalesce($7,avatar) WHERE user_id=$1',v);await q('UPDATE gal_orders SET paypal=$2 WHERE artist_id=$1 AND payout_id IS NULL',[u.id,paypal])});return{msg:['Profil enregistré.','Profile saved.']}}
 if(b.terms!==true)throw new Falha(400,'Pour vendre, acceptez les conditions de la galerie.','To sell, accept the gallery terms.');
 for(let i=0;i<6;i++){const s=slugDe(name)+(i?'-'+Math.floor(Math.random()*9000+1000):'');if((await sql('INSERT INTO gal_artists(user_id,name,bio,city,link,paypal,avatar,slug) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING RETURNING slug',[...v,s])).length)return{ir:'/atelier/nouvelle'}}
 throw new Falha(409,'Essayez d’enregistrer à nouveau.','Try saving again.');
}
async function publica(b,u){
 const a=await artistaDe(u);if(!a)throw new Falha(403,'Créez d’abord votre profil d’artiste.','Create your artist profile first.');
 if(a.blocked)throw new Falha(403,'Votre profil est suspendu. Contactez l’équipe.','Your profile is suspended. Contact the team.');
 const title=linha(b.title,90),kind=b.kind,price=lePreco(b);
 if(title.length<2)throw new Falha(400,'Donnez un titre à l’œuvre.','Give the work a title.');
 if(!CATEGORIAS.some(c=>c[0]===b.category))throw new Falha(400,'Choisissez la catégorie.','Choose the category.');
 if(!['digital','fisica'].includes(kind))throw new Falha(400,'Choisissez comment l’œuvre est vendue.','Choose how the work is sold.');
 if(b.own!==true)throw new Falha(400,'Confirmez que l’œuvre est la vôtre.','Confirm that the work is yours.');
 const ano=b.year?Number(b.year):null;if(ano!==null&&!(Number.isInteger(ano)&&ano>=1900&&ano<=new Date().getFullYear()))throw new Falha(400,'Vérifiez l’année de l’œuvre.','Check the year of the work.');
 let shipping=0,stock=1,ships='fr';
 if(kind==='fisica'){shipping=centavos(b.shipping||'0','les frais de port','the shipping cost');if(shipping>200000)throw new Falha(400,'Les frais de port sont trop élevés. Vérifiez le montant.','The shipping cost is too high. Check the amount.');stock=Number(b.stock||1);if(!(Number.isInteger(stock)&&stock>=1&&stock<=500))throw new Falha(400,'La quantité va de 1 à 500.','The quantity ranges from 1 to 500.');ships=b.ships;if(!DESTINOS.some(d=>d[0]===ships))throw new Falha(400,'Choisissez où vous livrez.','Choose where you ship.')}
 const up=imagens.ID.test(b.file||'')?(await sql('SELECT * FROM gal_uploads WHERE id=$1 AND user_id=$2 AND NOT EXISTS(SELECT 1 FROM gal_works WHERE file=$1)',[b.file,u.id]))[0]:null;
 if(!up)throw new Falha(400,'Choisissez l’image de l’œuvre.','Choose the image of the work.');
 if((await sql("SELECT count(*)::int n FROM gal_works WHERE artist_id=$1 AND status='analise'",[u.id]))[0].n>=20)throw new Falha(429,'Vous avez déjà 20 œuvres en cours d’examen. Attendez leur validation.','You already have 20 works under review. Wait for those first.');
 const w=(await sql('INSERT INTO gal_works(artist_id,title,description,category,technique,dimensions,year,kind,price,currency,shipping,ships,stock,ai,file,w,h) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id',[u.id,title,texto(b.description,2500),b.category,linha(b.technique,80),linha(b.dimensions,60),ano,kind,price,b.currency,shipping,ships,stock,b.ai===true,up.id,up.w,up.h]))[0];
 if(kind==='fisica')await imagens.soMostra(up.id);
 compra.manda(compra.dono(),'Nouvelle œuvre à valider : '+title,`${a.name} a envoyé « ${title} » à la galerie.\n\nÀ valider dans le tableau de bord : ${BASE}/admin`,'obra-'+w.id).catch(e=>console.error('Aviso:',e.message));
 return{ir:'/atelier?enviada=1'};
}
async function obra(b,u){
 const id=String(b.id||'');if(!/^\d{1,18}$/.test(id))throw new Falha(404,'Œuvre introuvable.','Work not found.');
 const w=(await sql("SELECT * FROM gal_works WHERE id=$1 AND artist_id=$2 AND status<>'removida'",[id,u.id]))[0];if(!w)throw new Falha(404,'Œuvre introuvable.','Work not found.');
 if(b.acao==='preco'){const p=lePreco({...b,currency:w.currency});await sql('UPDATE gal_works SET price=$2 WHERE id=$1',[id,p]);return{recarrega:true}}
 if(b.acao==='pausar')await sql("UPDATE gal_works SET status='pausada' WHERE id=$1 AND status='publicada'",[id]);
 else if(b.acao==='voltar')await sql("UPDATE gal_works SET status='publicada' WHERE id=$1 AND status='pausada'",[id]);
 else if(b.acao==='remover')await sql("UPDATE gal_works SET status='removida' WHERE id=$1",[id]);
 else throw new Falha(400,'Action non valide.','Invalid action.');
 imagens.esquece();return{recarrega:true};
}
async function envio(b,u){const c=linha(b.tracking,120);if(c.length<4)throw new Falha(400,'Indiquez le numéro ou le lien de suivi.','Enter the tracking code or link.');
 const o=(await sql("UPDATE gal_orders SET tracking=$3,shipped_at=coalesce(shipped_at,now()) WHERE id=$1 AND artist_id=$2 AND kind='fisica' AND status='paga' RETURNING *",[String(b.id||''),u.id,c]))[0];if(!o)throw new Falha(404,'Vente introuvable.','Sale not found.');
 const m=(await sql('SELECT email FROM sol_users WHERE id=$1',[o.buyer_id]))[0]?.email;compra.manda(m,'Votre œuvre est en route : '+o.title,`« ${o.title} » est en route.\n\nSuivi : ${c}\n\nMurilo Arts`,'envio-'+o.id).catch(()=>{});return{recarrega:true}}
async function curte(b,u){const id=String(b.id||'');if(!/^\d{1,18}$/.test(id)||!(await sql(`SELECT 1 FROM gal_works w JOIN gal_artists a ON a.user_id=w.artist_id WHERE w.id=$1 AND ${VISIVEL}`,[id])).length)throw new Falha(404,'Œuvre introuvable.','Work not found.');
 const tirou=(await sql('DELETE FROM gal_likes WHERE user_id=$1 AND work_id=$2 RETURNING 1',[u.id,id])).length;if(!tirou)await sql('INSERT INTO gal_likes VALUES($1,$2) ON CONFLICT DO NOTHING',[u.id,id]);return{curtiu:!tirou,n:(await sql('SELECT count(*)::int n FROM gal_likes WHERE work_id=$1',[id]))[0].n}}
async function denuncia(b,req){if(demais('d'+ip(req),6,3600000))throw new Falha(429,'Vous avez déjà envoyé plusieurs signalements. Patientez un peu.','You already sent several reports. Wait a while.');
 const id=String(b.id||'');if(!['copia','ofensa','golpe','outro'].includes(b.reason))throw new Falha(400,'Choisissez le motif.','Choose the reason.');if(!/^\d{1,18}$/.test(id)||!(await sql("SELECT 1 FROM gal_works WHERE id=$1 AND status='publicada'",[id])).length)throw new Falha(404,'Œuvre introuvable.','Work not found.');
 await sql('INSERT INTO gal_reports(work_id,reason,detail) VALUES($1,$2,$3)',[id,b.reason,texto(b.detail,800)]);compra.manda(compra.dono(),'Œuvre signalée dans la galerie',`Une œuvre a été signalée. À examiner : ${BASE}/admin`).catch(()=>{});return{msg:['Signalement envoyé. L’équipe va l’examiner.','Report sent. The team will review it.'],limpa:true}}
async function handle(req,res,p,{user,en}){
 if(req.method!=='POST')throw new Falha(405,'Méthode non valide.','Invalid method.');
 await schema();const u=await user();
 if(p==='/api/g/imagem')return json(res,200,await imagens.recebe(req,pede(u)));
 const b=await dadosJson(req);let r;
 if(p==='/api/g/denuncia')r=await denuncia(b,req);
 else if(p==='/api/g/compra-status'){if(demais('s'+ip(req),60,600000))throw new Falha(429,'Patientez un instant.','Wait a moment.');const o=await compra.pelaSessao(String(b.s||''));r={status:o?.status||null,kind:o?.kind}}
 else{pede(u);
  if(p==='/api/g/perfil')r=await perfil(b,u);
  else if(p==='/api/g/publicar')r=await publica(b,u);
  else if(p==='/api/g/obra')r=await obra(b,u);
  else if(p==='/api/g/envio')r=await envio(b,u);
  else if(p==='/api/g/curtir')r=await curte(b,u);
  else if(p==='/api/g/comprar'){if(demais('c'+u.id,20,3600000))throw new Falha(429,'Trop de tentatives. Patientez un peu.','Too many attempts. Wait a while.');if(b.ok!==true)throw new Falha(400,'Cochez la case pour continuer.','Tick the box to continue.');if(!/^\d{1,18}$/.test(String(b.id||'')))throw new Falha(404,'Œuvre introuvable.','Work not found.');r={fora:await compra.comeca(u,String(b.id),en)}}
  else throw new Falha(404,'Introuvable.','Not found.')}
 if(r.msg)r.msg=r.msg[en?1:0];if(r.ir&&en)r.ir='/en'+r.ir;
 return json(res,200,r);
}
module.exports={handle,artistaDe};
