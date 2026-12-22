'use strict';
/* Imagens das obras no disco do Render: original (só para quem compra) e duas versões para mostrar no site. */
const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path');
const {randomBytes}=require('node:crypto');
const sharp=require('sharp');
const {sql,schema,Falha,corpo,demais,VISIVEL}=require('./nucleo');
sharp.concurrency(1);sharp.cache(false);
const DIR=path.join(process.env.COMMUNITY_MEDIA_DIR||'/var/data/creator-media','galeria');
const MAX=15*1024*1024,FOLGA=60*1024*1024,ID=/^[a-f0-9]{32}$/;
const arq=(id,s)=>path.join(DIR,id+s);
let fila=Promise.resolve();
const naVez=f=>{const r=fila.then(f,f);fila=r.catch(()=>{});return r};
async function espaco(){try{await fsp.mkdir(DIR,{recursive:true});const s=await fsp.statfs(DIR);return{livre:s.bavail*s.bsize,total:s.blocks*s.bsize}}catch{return{livre:0,total:0}}}
async function recebe(req,user){
 if(demais('img'+user.id,40,86400000))throw new Falha(429,'Vous avez envoyé beaucoup d’images aujourd’hui. Réessayez demain.','You sent many images today. Try again tomorrow.');
 if(Number(req.headers['content-length'])>MAX)throw new Falha(413,'L’image dépasse 15 Mo. Envoyez-en une plus légère.','The image is over 15 MB. Send a smaller one.');
 if((await espaco()).livre<FOLGA)throw new Falha(507,'L’espace de la galerie est plein pour le moment. Prévenez l’équipe.','The gallery is out of storage right now. Please let the team know.');
 const b=await corpo(req,MAX);
 return naVez(async()=>{
  let m;try{m=await sharp(b,{limitInputPixels:60e6}).metadata()}catch{throw new Falha(415,'Impossible d’ouvrir l’image. Utilisez JPG, PNG ou WebP.','That image could not be opened. Use JPG, PNG or WebP.')}
  const ext={jpeg:'jpg',png:'png',webp:'webp'}[m.format];
  if(!ext)throw new Falha(415,'Utilisez une image JPG, PNG ou WebP.','Use a JPG, PNG or WebP image.');
  if(Math.max(m.width,m.height)<800)throw new Falha(400,'L’image est trop petite. Le plus grand côté doit faire au moins 800 pixels.','The image is small. The longest side needs at least 800 pixels.');
  const id=randomBytes(16).toString('hex');
  try{
   const g=await sharp(b,{limitInputPixels:60e6}).rotate().resize({width:1400,height:1400,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).webp({quality:82}).toBuffer({resolveWithObject:true});
   await fsp.writeFile(arq(id,'-g.webp'),g.data);
   await fsp.writeFile(arq(id,'-p.webp'),await sharp(g.data).resize({width:640,height:900,fit:'inside',withoutEnlargement:true}).webp({quality:78}).toBuffer());
   await fsp.writeFile(arq(id,'-o.jpg'),await sharp(g.data).resize({width:1200,height:630,fit:'contain',background:'#16423f'}).jpeg({quality:80}).toBuffer());
   await fsp.writeFile(arq(id,'.'+ext),b);
   await schema();
   await sql('INSERT INTO gal_uploads(id,user_id,ext,w,h,size) VALUES($1,$2,$3,$4,$5,$6)',[id,user.id,ext,g.info.width,g.info.height,b.length]);
   return{id,w:g.info.width,h:g.info.height};
  }catch(e){await apaga(id).catch(()=>{});if(e instanceof Falha)throw e;if(e.code==='ENOSPC')throw new Falha(507,'L’espace de la galerie est plein pour le moment.','The gallery is out of storage right now.');if(/pixel|corrupt|premature|unsupported/i.test(e.message))throw new Falha(415,'L’image semble endommagée. Exportez-la à nouveau et réessayez.','The image looks damaged. Export it again and retry.');throw e}
 });
}
async function apaga(id){if(!ID.test(id))return;await Promise.all(['-g.webp','-p.webp','-o.jpg','.jpg','.png','.webp'].map(s=>fsp.rm(arq(id,s),{force:true})))}
/* obra física não precisa do original */
async function soMostra(id){if(ID.test(id))await Promise.all(['.jpg','.png','.webp'].map(s=>fsp.rm(arq(id,s),{force:true})))}
const publicas=new Map();
async function publica(id){const v=publicas.get(id);if(v&&v>Date.now())return true;if(!(await sql(`SELECT 1 FROM gal_works w JOIN gal_artists a ON a.user_id=w.artist_id WHERE w.file=$1 AND ${VISIVEL} UNION ALL SELECT 1 FROM gal_artists WHERE avatar=$1 AND NOT blocked LIMIT 1`,[id])).length)return false;if(publicas.size>3000)publicas.clear();publicas.set(id,Date.now()+60000);return true}
async function serve(req,res,nome,{user,dono}){
 const m=/^([a-f0-9]{32})-([gpo])\.(webp|jpg)$/.exec(nome);
 const nada=()=>{res.writeHead(404,{'Cache-Control':'no-store'});res.end()};
 if(!m||(m[2]==='o')!==(m[3]==='jpg'))return nada();
 const aberta=await publica(m[1]);
 if(!aberta&&!dono()){const u=await user();if(!u||!(await sql("SELECT 1 FROM gal_uploads WHERE id=$1 AND user_id=$2 UNION ALL SELECT 1 FROM gal_orders o JOIN gal_works w ON w.id=o.work_id WHERE w.file=$1 AND o.buyer_id=$2 AND o.status='paga' LIMIT 1",[m[1],u.id])).length)return nada()}
 let b;try{b=await fsp.readFile(arq(m[1],'-'+m[2]+'.'+m[3]))}catch{return nada()}
 res.writeHead(200,{'Content-Type':m[3]==='jpg'?'image/jpeg':'image/webp','Content-Length':b.length,'Cache-Control':aberta?'public, max-age=86400':'private, no-store','X-Content-Type-Options':'nosniff'});
 res.end(req.method==='HEAD'?undefined:b);
}
async function original(res,id,titulo){
 const u=(await sql('SELECT ext,size FROM gal_uploads WHERE id=$1',[id]))[0];if(!u||!ID.test(id))return false;
 const f=arq(id,'.'+u.ext);let s;try{s=await fsp.stat(f)}catch{return false}
 const nome=titulo.normalize('NFD').replace(/[^\w -]/g,'').trim().slice(0,60)||'obra';
 res.writeHead(200,{'Content-Type':{jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[u.ext],'Content-Length':s.size,'Content-Disposition':`attachment; filename="${nome}.${u.ext}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res);return true;
}
/* apaga imagens enviadas e nunca usadas, e as de obras removidas sem venda */
async function limpa(){const r=await sql("SELECT u.id FROM gal_uploads u WHERE u.created_at<now()-interval '1 day' AND NOT EXISTS(SELECT 1 FROM gal_works w WHERE w.file=u.id AND (w.status<>'removida' OR EXISTS(SELECT 1 FROM gal_orders o WHERE o.work_id=w.id AND o.status IN ('aberta','paga','contestada')))) AND NOT EXISTS(SELECT 1 FROM gal_artists a WHERE a.avatar=u.id) LIMIT 200");for(const{id}of r){await apaga(id);await sql('DELETE FROM gal_uploads WHERE id=$1',[id])}return r.length}
const esquece=()=>publicas.clear();
module.exports={recebe,serve,original,soMostra,limpa,espaco,esquece,ID};
