'use strict';

const fs=require('node:fs');
const fsp=require('node:fs/promises');
const path=require('node:path');
const {randomBytes,createHash,createHmac,timingSafeEqual}=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const {readGameZip,safeName,mimeOf,ZIP_LIMIT,EXTRACT_LIMIT,zipError}=require('./studio_game_zip');

const UPLOAD='/api/catalogo/jogo-zip';
const ENTRY=/^\/jogo-publicado\/(?:(previa)\/)?([a-f0-9]{32})$/;
const ASSET=/^\/g\/(public|[0-9]{10}\.[a-f0-9]{64})\/([a-f0-9]{32})\/(.+)$/;
const ID=/^[a-f0-9]{32}$/;
const WHO=/^[1-9][0-9]{0,17}$/;
const RENDER_SANDBOX='cronicas-do-sol-partido.onrender.com';
const MB=1024**2, GLOBAL_GAME_LIMIT=112*MB, OWNER_LIMIT=48*MB, SHARED_LIMIT=768*MB;
// Same transaction lock as studio_media_upload. Quota applies before any files are written.
const SHARED_LOCK=613286975;
const GAMES='sol_community_game_builds';
const SCHEMA=`
CREATE TABLE IF NOT EXISTS ${GAMES}(
 id char(32) PRIMARY KEY,
 owner_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
 size integer NOT NULL CHECK(size BETWEEN 1 AND 25165824),
 state text NOT NULL DEFAULT 'writing' CHECK(state IN ('writing','ready')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE ${GAMES} ADD COLUMN IF NOT EXISTS build_sha256 char(64);
CREATE INDEX IF NOT EXISTS sol_community_game_hash ON ${GAMES}(build_sha256) WHERE build_sha256 IS NOT NULL AND state='ready';
CREATE INDEX IF NOT EXISTS sol_community_game_owner_index ON ${GAMES}(owner_id);
CREATE INDEX IF NOT EXISTS sol_community_game_state_index ON ${GAMES}(state,created_at);`;
const codes={bad:400,archive:400,entry:400,asset:415,quota:429,size:413,auth:401,origin:403,method:405,missing:404,disk:503,unsupported:503};
const fail=zipError;
const query=(text,values=[])=>({text,values,query_timeout:6000});
const ownerId=id=>(typeof id==='string'||typeof id==='bigint'||Number.isSafeInteger(id))&&WHO.test(String(id))?String(id):null;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const sameHost=(value,expected)=>typeof value==='string'&&value.toLowerCase()===expected;
function json(res,status,body,more={}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'",'X-Robots-Tag':'noindex,nofollow',...more});
 return res.end(JSON.stringify(body));
}
function validateOrigin(candidate,portal){
 try{
   const u=new URL(String(candidate||''));
   // Only the dedicated custom hostname is eligible; never repurpose existing Render aliases.
   return u.protocol==='https:'&&u.origin===String(candidate).replace(/\/$/,'')&&!u.port&&
     (u.hostname==='jogos.'+portal.hostname||portal.hostname==='muriloarts.art'&&u.hostname===RENDER_SANDBOX)?u.origin:null;
 }catch{return null;}
}
function markId(folder,id,suffix=''){
 if(!ID.test(id)||!['','.part'].includes(suffix))throw fail('bad');
 return path.join(folder,id+suffix);
}
function desktopAgent(req){
 const ua=String(req.headers['user-agent']||'');
 return !/(Android|Mobile|iPhone|iPad|WebView|; wv\)|Silk|FBAN|Instagram)/i.test(ua)&&/(?:Chrome|Chromium|Edg)\/\d+/.test(ua);
}
function supportedDesktop(req){
 const platform=String(req.headers['sec-ch-ua-platform']||'');
 return desktopAgent(req)&&req.headers['sec-ch-ua-mobile']==='?0'&&
  /^"(Windows|macOS|Linux|Chrome OS)"$/.test(platform);
}
function blockedDesktopPage(req,res){
 res.writeHead(403,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex,nofollow',
  'X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'; frame-ancestors 'none'"});
 if(req.method==='HEAD')return res.end();
 return res.end('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Jogo da comunidade | Murilo Arts</title><h1>Abra no Chrome ou Edge de um computador</h1><p>Jogos enviados por criadores ainda não podem rodar dentro do aplicativo ou no celular.</p><p lang="en">Open in desktop Chrome or Edge. Creator-uploaded games are not available in the app or on mobile yet.</p><p lang="fr">Ouvrez dans Chrome ou Edge sur ordinateur. Ces jeux ne sont pas encore disponibles dans l’application ni sur mobile.</p><p lang="es">Abre en Chrome o Edge en un ordenador. Estos juegos aún no están disponibles en la aplicación ni en el móvil.</p></html>');
}
function storedAssetsHeaders(sandbox, portal, prefix, type, length, req){
 const base=sandbox+prefix;
 const csp=["sandbox allow-scripts","default-src 'none'","base-uri 'none'","object-src 'none'",
   "form-action 'none'","frame-src 'none'","worker-src 'none'","manifest-src 'none'",
   'frame-ancestors '+portal,'script-src '+base+" 'unsafe-inline' 'wasm-unsafe-eval'",
   'style-src '+base+" 'unsafe-inline'",'img-src '+base+' data: blob:','font-src '+base+' data:',
   'media-src '+base+' data: blob:','connect-src '+base].join('; ');
 return {'Content-Type':type,'Content-Length':String(length),'Cache-Control':'private, no-store',
   'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex,nofollow','Referrer-Policy':'no-referrer',
   'Cross-Origin-Resource-Policy':'cross-origin',
   'Permissions-Policy':'accelerometer=(), camera=(), clipboard-read=(), clipboard-write=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()',
   'Content-Security-Policy':csp,'Vary':'Origin',
   // Opaque sandbox frames cannot use a named Origin; only methods/resources validated here are served.
   ...(req.headers.origin==='null'?{'Access-Control-Allow-Origin':'null'}:{})};
}
function wrapPage(res,req,src,isPreview,gameOrigin,language='pt'){
 const locale=['pt','en','fr','es'].includes(language)?language:'pt';
 const translations={
 pt:['Jogo da comunidade','Prévia privada','Voltar','O jogo roda isolado e sem acesso à sua conta.'],
 en:['Community game','Private preview','Back','The game runs in isolation without access to your account.'],
 fr:['Jeu de la communauté','Aperçu privé','Retour','Le jeu est isolé et n’a pas accès à votre compte.'],
 es:['Juego de la comunidad','Vista previa privada','Volver','El juego se ejecuta aislado, sin acceso a tu cuenta.']
 }[locale];
 const [title,preview,back,help]=translations;
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
 'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex,nofollow','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; frame-src "+gameOrigin+"; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
 'Permissions-Policy':'ch-ua-mobile=(self "'+gameOrigin+'"), ch-ua-platform=(self "'+gameOrigin+'")'});
 if(req.method==='HEAD')return res.end();
 return res.end('<!doctype html><html lang="'+(locale==='pt'?'pt-BR':locale)+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(isPreview?preview:title)+'</title>'+
 '<style>body{margin:0;background:#0d0d13;color:#fff3ee;font:16px/1.5 system-ui,sans-serif}main{max-width:1220px;margin:auto;padding:16px}a{color:#ffa88b}h1{font-size:clamp(1.3rem,5vw,2rem);margin:.4em 0}iframe{display:block;width:100%;height:min(75vh,850px);min-height:320px;border:1px solid #443e4a;border-radius:12px;background:#151219}p{color:#c6a9c5}</style><main><a href="'+({pt:'/',en:'/en',fr:'/fr',es:'/es'}[locale])+'">← '+escape(back)+'</a><h1>'+escape(isPreview?preview:title)+'</h1><p>'+escape(help)+'</p>'+
 '<iframe title="'+escape(title)+'" sandbox="allow-scripts" referrerpolicy="no-referrer" allow="ch-ua-mobile; ch-ua-platform" credentialless src="'+escape(src)+'"></iframe></main></html>');
}

// Hash the validated contents, independent of archive order, timestamps or compression.
function buildFingerprint(files){
 const hash=createHash('sha256').update('murilo-html5-build-v1\0');
 for(const name of [...files.keys()].sort()){
  const data=files.get(name), n=Buffer.from(name,'utf8'), header=Buffer.alloc(8);
  header.writeUInt32BE(n.length);header.writeUInt32BE(data.length,4);
  hash.update(header).update(n).update(data);
 }
 return hash.digest('hex');
}
function createGameUploads({pool,currentUser,isAdmin,ensureUsersSchema,ensureWorksSchema,origin='https://muriloarts.art',
 dir=process.env.COMMUNITY_MEDIA_DIR,gameOrigin=process.env.COMMUNITY_GAME_ORIGIN,auto=true,onError=(code)=>console.error('Jogos da comunidade:',code||'erro')}={}){
 const portal=new URL(origin), canonical=portal.origin;
 const sandbox=validateOrigin(gameOrigin,portal), sandboxHost=sandbox?new URL(sandbox).hostname:'jogos.'+portal.hostname;
 const enabled=portal.protocol==='https:'&&!!sandbox&&!!pool&&typeof currentUser==='function'&&typeof ensureWorksSchema==='function'&&
   typeof ensureUsersSchema==='function'&&typeof dir==='string'&&path.isAbsolute(dir)&&path.resolve(dir)!==path.parse(dir).root;
 const key=randomBytes(32);
 const q=(sql,args)=>pool.query(query(sql,args));
 const receipt=id=>canonical+'/jogo-publicado/'+id;
 const qurl=id=>canonical+'/jogo-publicado/previa/'+id;
 let initialization,timer,sweeping=false,windowStart=0,attempts=0;
 const inflight=new Set(),recent=new Set();
 function isSandboxHost(host){return sameHost(host,sandboxHost);}
 function routesToSandbox(host,pathname){
  const dedicated='jogos.'+portal.hostname;
  if(sameHost(host,dedicated))return true;
  return portal.hostname==='muriloarts.art'&&sameHost(host,RENDER_SANDBOX)&&(pathname==='/g'||pathname.startsWith('/g/'));
 }
 function isLocalURL(value){
   try{
    const u=new URL(String(value));if(routesToSandbox(u.host,u.pathname))return true;
    const host=u.hostname.replace(/^www\./,'');
    if(host!==portal.hostname.replace(/^www\./,''))return false;
    const p=decodeURIComponent(u.pathname).toLowerCase();
    return /^\/jogo-publicado(?:\/|$)/.test(p)||p===UPLOAD||p.startsWith(UPLOAD+'/');
   }catch{return false;}
 }
 function init(){
   if(!enabled)return Promise.reject(fail('unsupported'));
   if(!initialization)initialization=(async()=>{
    const base=await fsp.realpath(dir);
    if(base===path.parse(base).root||!(await fsp.stat(base)).isDirectory())throw fail('disk');
    const folder=path.join(base,'.murilo-community-games');
    try{await fsp.mkdir(folder,{mode:0o700})}catch(e){if(e.code!=='EEXIST')throw e;}
    const st=await fsp.lstat(folder);
    if(!st.isDirectory()||st.isSymbolicLink()||(st.mode&0o077)!==0||(typeof process.getuid==='function'&&st.uid!==process.getuid()))throw fail('disk');
    await ensureUsersSchema();await ensureWorksSchema();await q(SCHEMA);
    return folder;
   })().catch(e=>{initialization=undefined;throw e;});
   return initialization;
 }
 async function reserve(id,owner,size){
   const conn=await pool.connect();
   const cq=(sql,args)=>conn.query(query(sql,args));
   try{
    await cq('BEGIN');
    if((await cq('SELECT pg_try_advisory_xact_lock($1) AS acquired',[SHARED_LOCK])).rows[0]?.acquired!==true)throw fail('quota');
    const otherExists=(await cq("SELECT to_regclass('sol_community_media') IS NOT NULL AS present")).rows[0]?.present===true;
    const mediaSize=otherExists?Number((await cq('SELECT coalesce(sum(size),0) AS size FROM sol_community_media')).rows[0]?.size):0;
    const row=(await cq(`SELECT count(*) AS files,coalesce(sum(size),0) AS total,
      coalesce(sum(size) FILTER(WHERE owner_id=$1),0) AS own,
      count(*) FILTER(WHERE owner_id=$1) AS own_files FROM ${GAMES}`,[owner])).rows[0];
    if(!row||!Number.isFinite(mediaSize)||Number(row.total)+size>GLOBAL_GAME_LIMIT||
       Number(row.total)+mediaSize+size>SHARED_LIMIT||Number(row.own)+size>OWNER_LIMIT||
       Number(row.files)>=60||Number(row.own_files)>=5)throw fail('quota');
    await cq(`INSERT INTO ${GAMES}(id,owner_id,size) VALUES ($1,$2,$3)`,[id,owner,size]);
    await cq('COMMIT');
   }catch(e){try{await cq('ROLLBACK')}catch{}throw e;}finally{conn.release();}
 }
 async function owns(owner,value,kind){
   if(!enabled||kind!=='game'||!ownerId(owner))return false;
   const match=typeof value==='string'&&/\/jogo-publicado\/([a-f0-9]{32})$/.exec(value);
   if(!match||value!==receipt(match[1]))return false;
   try{
    const folder=await init(), id=match[1];
    const row=(await q(`SELECT 1 FROM ${GAMES} WHERE id=$1 AND owner_id=$2 AND state='ready' AND created_at>=clock_timestamp()-interval '36 hours'`,[id,owner])).rows[0];
    const entry=row&&await fsp.lstat(path.join(markId(folder,id),'index.html'));
    return !!entry?.isFile()&&!entry.isSymbolicLink();
   }catch{return false;}
 }
 async function duplicatesForReview(urls){
  if(!enabled)return [];
  const ids=[...new Set(urls.slice(0,100).flatMap(url=>{
   const id=typeof url==='string'?url.match(/\/jogo-publicado\/([a-f0-9]{32})$/)?.[1]:null;
   return id&&url===receipt(id)?[id]:[];
  }))];
  if(!ids.length)return [];
  await init();
  const out=await q(`SELECT a.id FROM ${GAMES} a
    WHERE a.id=ANY($1::bpchar[]) AND a.state='ready' AND a.build_sha256 IS NOT NULL
      AND EXISTS(SELECT 1 FROM ${GAMES} b
        JOIN sol_community_works w ON w.work_url=$2||b.id::text AND w.owner_id=b.owner_id AND w.kind='game'
        WHERE b.build_sha256=a.build_sha256 AND b.state='ready' AND b.id<>a.id
          AND w.status IN ('pending','approved','unpublished'))`,[ids,canonical+'/jogo-publicado/']);
  return out.rows.map(r=>receipt(String(r.id).trim()));
 }
 function throttle(owner){
  const now=Date.now();
  if(now>=windowStart+10*60*1000){windowStart=now;attempts=0;recent.clear();}
  if(inflight.has(owner)||inflight.size>=2||attempts>=16||recent.has(owner))return false;
  attempts++;recent.add(owner);inflight.add(owner);return true;
 }
 async function upload(req,res){
  if(req.method!=='POST')return json(res,405,{error:'method'},{Allow:'POST'});
  if(!sameHost(req.headers.host,portal.host)||req.headers.origin!==canonical||req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'origin'});
  if(!enabled)return json(res,503,{error:'unsupported'});
  const owner=ownerId((await currentUser(req))?.id);
  if(!owner)return json(res,401,{error:'auth'});
  if(!['application/zip','application/x-zip-compressed'].includes(req.headers['content-type'])||req.headers['content-encoding'])return json(res,415,{error:'asset'});
  const declared=String(req.headers['x-upload-length']||req.headers['content-length']||'');
  if(!/^[1-9][0-9]{0,8}$/.test(declared)||req.headers['content-length']!==undefined&&req.headers['content-length']!==declared)return json(res,400,{error:'bad'});
  const length=Number(declared);
  if(length<22||length>ZIP_LIMIT)return json(res,413,{error:'size'});
  if(!throttle(owner))return json(res,429,{error:'quota'},{'Retry-After':'600'});
  let temp,final,createdTmp=false,createdFinal=false,ready=false,reserved=false,deadline;
  const id=randomBytes(16).toString('hex');
  try{
   const chunks=[];let bytes=0;
   deadline=setTimeout(()=>req.destroy?.(),120000);deadline.unref?.();
   const source=typeof req.iterator==='function'?req.iterator({destroyOnReturn:false}):req;
   for await(const part of source){
    const chunk=Buffer.isBuffer(part)?part:Buffer.from(part);
    bytes+=chunk.length;
    if(bytes>length){req.resume?.();throw fail('size');}
    chunks.push(chunk);
   }
   if(bytes!==length)throw fail('bad');
   const {files,total}=await readGameZip(Buffer.concat(chunks,bytes));
   if(!(total>0&&total<=EXTRACT_LIMIT))throw fail('size');
   const folder=await init();
   const disk=await fsp.statfs(folder);
   if(disk.bavail*disk.bsize<total+64*MB)throw fail('disk');
   await reserve(id,owner,total);reserved=true;
   temp=markId(folder,id,'.part');final=markId(folder,id);
   await fsp.mkdir(temp,{mode:0o700});createdTmp=true;
   for(const [rel,data] of files){
    const loc=path.join(temp,rel);
    await fsp.mkdir(path.dirname(loc),{recursive:true,mode:0o700});
    await fsp.writeFile(loc,data,{mode:0o600,flag:'wx'});
   }
   // The random-ID target lives in a service-owned directory, inaccessible to producer code.
   try{await fsp.lstat(final);throw fail('disk')}catch(e){if(e.code!=='ENOENT')throw e;}
   await fsp.rename(temp,final);createdTmp=false;createdFinal=true;
   if((await q(`UPDATE ${GAMES} SET state='ready',build_sha256=$3 WHERE id=$1 AND owner_id=$2 AND state='writing'`,[id,owner,buildFingerprint(files)])).rowCount!==1)throw fail('disk');
   ready=true;
   return json(res,201,{id,url:receipt(id),previewUrl:qurl(id),kind:'game',size:total,state:'private',expiresHours:36});
  }finally{
   clearTimeout(deadline);inflight.delete(owner);
   let filesRemoved=true;
   if(createdTmp)await fsp.rm(temp,{recursive:true,force:true}).catch(()=>{filesRemoved=false});
   if(createdFinal&&!ready)await fsp.rm(final,{recursive:true,force:true}).catch(()=>{filesRemoved=false});
   if(reserved&&!ready&&filesRemoved)await q(`DELETE FROM ${GAMES} WHERE id=$1 AND owner_id=$2 AND state='writing'`,[id,owner]).catch(()=>{});
  }
 }
 const signature=(id,deadline)=>createHmac('sha256',key).update('game-preview|'+id+'|'+deadline).digest('hex');
 function confirmToken(id,token){
  const [expires,received]=token.split('.');
  const dt=Number(expires),now=Math.floor(Date.now()/1000);
  return /^[a-f0-9]{64}$/.test(received||'')&&dt>=now&&dt<=now+640&&
   timingSafeEqual(Buffer.from(received,'hex'),Buffer.from(signature(id,expires),'hex'));
 }
 async function eligible(id,user=null,admin=false){
  if(user||admin)return (await q(`SELECT 1 FROM ${GAMES} WHERE id=$1 AND state='ready' AND ($3::boolean OR owner_id=$2::bigint)`,[id,user,admin])).rows[0];
  return (await q(`SELECT w.work_language FROM ${GAMES} g JOIN sol_community_works w
    ON w.work_url=$2 AND w.owner_id=g.owner_id AND w.kind='game' WHERE g.id=$1 AND g.state='ready'
    AND w.status='approved' AND w.published_at IS NOT NULL AND w.ai_confirmed AND w.rights_confirmed`,[id,receipt(id)])).rows[0];
 }
 async function page(req,res,privateRoute,id){
  if(!enabled||!sameHost(req.headers.host,portal.host))return json(res,404,{error:'missing'});
  if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'method'},{Allow:'GET, HEAD'});
  let user=null,admin=false;
  if(privateRoute){
   user=ownerId((await currentUser(req))?.id);
   admin=typeof isAdmin==='function'&&(await isAdmin(req))===true;
   if(!user&&!admin)return json(res,404,{error:'missing'});
  }
  await init();
  const row=await eligible(id,user,admin);
  if(!row)return json(res,404,{error:'missing'});
  if(!supportedDesktop(req))return blockedDesktopPage(req,res);
  const expiry=String(Math.floor(Date.now()/1000)+600);
  const scope=privateRoute?expiry+'.'+signature(id,expiry):'public';
  return wrapPage(res,req,sandbox+'/g/'+scope+'/'+id+'/index.html',privateRoute,sandbox,row.work_language||'pt');
 }
 async function sandboxRequest(req,res,url){
  // When the sandbox hostname is used, absolutely no portal route or authentication handler runs.
  if(!enabled||!isSandboxHost(req.headers.host)||!['GET','HEAD'].includes(req.method))return json(res,404,{error:'missing'});
  const found=ASSET.exec(url.pathname);
  if(!found)return json(res,404,{error:'missing'});
  const [,scope,id,raw]=found;
  const name=safeName(raw),type=name&&mimeOf(name);
  if(!type)return json(res,404,{error:'missing'});
  // Opaque sandbox subresources do not emit UA client hints. Keep the platform
  // check mandatory for every HTML/document entry, and allow only non-document
  // fetch destinations with a desktop UA and no contradictory mobile signals.
  if(!supportedDesktop(req)){
   const h=req.headers;
   if(type.startsWith('text/html')||!desktopAgent(req)||
      h['sec-ch-ua-mobile']==='?1'||/Android|iOS/i.test(String(h['sec-ch-ua-platform']||''))||
      !['script','style','image','font','audio','video','empty'].includes(h['sec-fetch-dest']))return json(res,404,{error:'missing'});
  }
  if(scope!=='public'&&!confirmToken(id,scope))return json(res,404,{error:'missing'});
  let handle;
  try{
   const folder=await init();
   if(scope==='public'&&!await eligible(id))return json(res,404,{error:'missing'});
   if(scope!=='public'&&!(await q(`SELECT 1 FROM ${GAMES} WHERE id=$1 AND state='ready'`,[id])).rows[0])return json(res,404,{error:'missing'});
   const file=path.join(markId(folder,id),name);
   handle=await fsp.open(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
   const st=await handle.stat();
   if(!st.isFile()||st.size>EXTRACT_LIMIT)return json(res,404,{error:'missing'});
   const headers=storedAssetsHeaders(sandbox,canonical,'/g/'+scope+'/'+id+'/',type,st.size,req);
   res.writeHead(200,headers);
   if(req.method==='HEAD')return res.end();
   await pipeline(handle.createReadStream({autoClose:false}),res);
  }catch(e){
   if(res.headersSent||req.aborted||res.destroyed)return;
   if(['ENOENT','EISDIR','ELOOP','ENOTDIR'].includes(e?.code))return json(res,404,{error:'missing'});
   onError(e?.code||e?.name);return json(res,503,{error:'unsupported'});
  }finally{if(handle)await handle.close().catch(()=>{});}
 }
 async function handle(req,res,url){
  try{
   if(url.pathname===UPLOAD)return await upload(req,res);
   const match=ENTRY.exec(url.pathname);
   if(match)return await page(req,res,!!match[1],match[2]);
   return json(res,404,{error:'missing'});
  }catch(e){
   if(res.headersSent||res.destroyed||req.aborted)return;
   const code=e?.gameCode;
   if(!Object.hasOwn(codes,code))onError(e?.code||e?.name);
   return json(res,codes[code]??503,{error:codes[code]?code:'unsupported'});
  }
 }
 async function sweep(){
  if(!enabled||sweeping)return false;
  sweeping=true;
  try{
   const folder=await init();
   const rows=(await q(`SELECT g.id FROM ${GAMES} g WHERE
    (g.state='writing' AND g.created_at < clock_timestamp()-interval '30 minutes')
    OR (g.state='ready' AND g.created_at < clock_timestamp()-interval '48 hours'
      AND NOT EXISTS(SELECT 1 FROM sol_community_works w WHERE w.work_url=$1||g.id::text AND w.owner_id=g.owner_id))
    ORDER BY created_at LIMIT 50`,[canonical+'/jogo-publicado/'])).rows;
   // Old writing paths cannot be active: upload timeout is two minutes; leave all published records untouched.
   for(const row of rows){
    const id=String(row.id).trim();
    // Block a racing submission before deleting files. A ready row cannot be attached after 36h.
    const deleted=await q(`DELETE FROM ${GAMES} g WHERE id=$1 AND ((state='writing' AND created_at<clock_timestamp()-interval '30 minutes') OR
      (state='ready' AND created_at<clock_timestamp()-interval '48 hours' AND NOT EXISTS(SELECT 1 FROM sol_community_works w
      WHERE w.work_url=$2||g.id::text AND w.owner_id=g.owner_id))) RETURNING id`,[id,canonical+'/jogo-publicado/']);
    if(deleted.rowCount===1)for(const ext of ['','.part'])await fsp.rm(markId(folder,id,ext),{recursive:true,force:true}).catch(()=>{});
   }
   // Owner deletion cascades database rows. Only remove aged orphan directories created by this module.
   const dirHandle=await fsp.opendir(folder);
   let n=0;
   for await(const dent of dirHandle){
    const m=/^([a-f0-9]{32})(\.part)?$/.exec(dent.name);
    if(!m||!dent.isDirectory())continue;
    const loc=markId(folder,m[1],m[2]||''), st=await fsp.lstat(loc).catch(()=>null);
    if(!st?.isDirectory()||st.isSymbolicLink()||Date.now()-st.mtimeMs<2*60*60*1000)continue;
    if(!(await q(`SELECT 1 FROM ${GAMES} WHERE id=$1`,[m[1]])).rowCount)await fsp.rm(loc,{recursive:true,force:true}).catch(()=>{});
    if(++n>=120)break;
   }
   return true;
  }catch(e){onError(e?.code||e?.name);return false;}finally{sweeping=false;}
 }
 if(enabled&&auto){timer=setInterval(sweep,60*60*1000);timer.unref?.();}
 return {enabled,isSandboxHost,routesToSandbox,sandboxRequest,handle,isLocalURL,owns,duplicatesForReview,sweep,stop:()=>clearInterval(timer)};
}
module.exports={buildFingerprint,createGameUploads,UPLOAD,ENTRY,validateOrigin,supportedDesktop,storedAssetsHeaders};
