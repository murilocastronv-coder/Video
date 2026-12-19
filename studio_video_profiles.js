'use strict';

const {isIP}=require('node:net');
const {validJPEG}=require('./studio_video_covers');
const API='/api/comunidade/meu-perfil';
const PHOTO=/^\/perfil-video\/([a-f0-9]{32})\.jpg$/;
const KEY=/^[a-f0-9]{32}$/;
const MAX_PHOTO=96*1024, MAX_BODY=136*1024;
const SCHEMA=`
CREATE TABLE IF NOT EXISTS sol_video_profile_details (
 user_id bigint PRIMARY KEY REFERENCES sol_video_public_profiles(user_id) ON DELETE CASCADE,
 display_name varchar(60) NOT NULL DEFAULT '',
 bio varchar(240) NOT NULL DEFAULT '',
 website varchar(500) NOT NULL DEFAULT '',
 avatar bytea CHECK(avatar IS NULL OR octet_length(avatar) BETWEEN 80 AND 98304),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE sol_video_profile_details ADD COLUMN IF NOT EXISTS handle varchar(24)
 CHECK (handle ~ '^[a-z0-9_]{3,24}$' AND handle !~ '^[a-f0-9]{10}$');
CREATE UNIQUE INDEX IF NOT EXISTS sol_video_profile_handle_uidx ON sol_video_profile_details(handle);`;

const reserved=new Set(['admin','administrator','moderator','moderador','moderateur','support','suporte','soporte','muriloarts','murilo_arts','official','oficial','system','sistema']);
function normalizeHandle(value){
 if(typeof value!=='string'||value.length>80)return null;
 const raw=value.trim().replace(/^@/,'');
 if(!/^[A-Za-z0-9_]{3,24}$/.test(raw))return null;
 const handle=raw.toLowerCase();
 return /^[a-f0-9]{10}$/.test(handle)||reserved.has(handle)?null:handle;
}

function website(value){
 if(typeof value!=='string')return null;
 const v=value.trim();
 if(!v)return '';
 if(v.length>500||/[\s\\\x00-\x1f\x7f<>]/u.test(v))return null;
 try{
  const u=new URL(/^https:\/\//i.test(v)?v:'https://'+v);
  if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||isIP(u.hostname)||/\.(?:localhost|local|internal|test)$/i.test(u.hostname.replace(/\.$/,''))||u.port||u.href.length>500)return null;
  if(/^[a-z][a-z\d+.-]*:/i.test(v)&&!/^https:\/\//i.test(v))return null;
  return u.href;
 }catch{return null;}
}

function sanitizePhoto(s){
 if(typeof s!=='string'||s.length>4*Math.ceil(MAX_PHOTO/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(s)||s.length%4)return null;
 const b=Buffer.from(s,'base64');
 if(b.length>MAX_PHOTO||!validJPEG(b))return null;
 const parts=[b.subarray(0,2)];
 let offset=2;
 while(offset+4<=b.length){
  const start=offset++;
  while(b[offset]===255)offset++;
  const marker=b[offset++], len=b.readUInt16BE(offset);
  if(marker===0xda){
   for(let p=offset+len;p<b.length-2;p++){
    if(b[p]!==0xff)continue;
    const next=b[++p];
    if(next!==0&&(next<0xd0||next>0xd7))return null;
   }
   const image=Buffer.concat([...parts,b.subarray(start)]);
   return image.length>=80?image:null;
  }
  if(marker===0xc1||marker===0xc2)return null;
  if(marker===0xc0&&(b.readUInt16BE(offset+3)>384||b.readUInt16BE(offset+5)>384))return null;
  // Drop APP and comment metadata; images produced by the browser are RGB JPEGs.
  if(!(marker>=0xe0&&marker<=0xef)&&marker!==0xfe)parts.push(b.subarray(start,offset+len));
  offset+=len;
 }
 return null;
}
const cleanText=(s,max,multi=false)=>{
 if(typeof s!=='string')return null;
 const x=s.trim().normalize('NFC').replace(/\r\n?/g,'\n');
 if(x.length>max||/[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(x)||(!multi&&x.includes('\n')))return null;
 return x;
};
function createProfiles({pool,currentUser,relations,origin='https://muriloarts.art'}){
 let ready;
 const q=(text,values=[])=>pool.query({text,values,query_timeout:6000});
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer'};
 function init(){return ready??=(relations.init().then(()=>q(SCHEMA)).catch(e=>{ready=null;throw e;}));}
 async function read(id){
  if(!relations.enabled||!KEY.test(id))return null;
  await init();
  const r=(await q(`SELECT d.display_name,d.bio,d.website,d.handle,(d.avatar IS NOT NULL) AS has_avatar
    FROM sol_video_profile_details d JOIN sol_video_public_profiles p ON p.user_id=d.user_id
    WHERE p.public_id=$1`,[id])).rows[0];
  return r?{customName:r.display_name,handle:r.handle||null,bio:r.bio,website:website(r.website)||'',hasAvatar:r.has_avatar===true}:null;
 }
 function answer(res,code,payload){
  res.writeHead(code,{...headers,'Content-Type':'application/json; charset=utf-8'});
  return res.end(JSON.stringify(payload));
 }
 async function handle(req,res,url){
  const id=url.pathname.match(PHOTO)?.[1];
  if(id?!['GET','HEAD'].includes(req.method):!['GET','POST'].includes(req.method))return answer(res,405,{error:'method'});
  if(!relations.enabled)return answer(res,503,{error:'unavailable'});
  if(!id&&((req.method==='POST'&&req.headers.origin!==origin)||req.headers['sec-fetch-site']==='cross-site')){req.resume();return answer(res,403,{error:'origin'});}
  try{
   const viewer=(await currentUser(req))?.id||null;
   if(id){
    await init();
    const r=(await q(`SELECT octet_length(d.avatar)::int AS size,${req.method==='HEAD'?'NULL::bytea':'d.avatar'} AS image
      FROM sol_video_profile_details d JOIN sol_video_public_profiles p ON p.user_id=d.user_id
      WHERE p.public_id=$1 AND d.avatar IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM sol_video_relationships b WHERE b.lo=LEAST(p.user_id,$2::bigint)
        AND b.hi=GREATEST(p.user_id,$2::bigint) AND (b.lo_blocks OR b.hi_blocks))`,[id,viewer])).rows[0];
    if(!r)return answer(res,404,{error:'missing'});
    res.writeHead(200,{...headers,'Content-Type':'image/jpeg','Content-Length':r.size,'Content-Disposition':'inline','Content-Security-Policy':"sandbox; default-src 'none'"});
    return res.end(req.method==='HEAD'?undefined:r.image);
   }
   if(!viewer){req.resume();return answer(res,401,{error:'auth'});}
   if(req.method==='GET'){
    const own=await relations.identity(viewer);
    if(!own)return answer(res,403,{error:'auth'});
    const details=await read(own.id);
    return answer(res,200,{handle:details?.handle||null,defaultHandle:own.id.slice(0,10)});
   }
   if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){req.resume();return answer(res,415,{error:'invalid'});}
   if(Number(req.headers['content-length']||0)>MAX_BODY){req.resume();return answer(res,413,{error:'size'});}
   const chunks=[];let total=0;
   for await(const part of req.iterator({destroyOnReturn:false})){
    total+=part.length;
    if(total>MAX_BODY){req.resume();return answer(res,413,{error:'size'});}
    chunks.push(part);
   }
   let data;
   try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return answer(res,400,{error:'invalid'});}
   if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>!['name','bio','website','photo','removePhoto','handle'].includes(k)))return answer(res,400,{error:'invalid'});
   const hasHandle=Object.hasOwn(data,'handle'), handle=hasHandle?normalizeHandle(data.handle):null;
   if(hasHandle&&!handle)return answer(res,400,{error:'handle_invalid'});
   const handleOnly=hasHandle&&Object.keys(data).length===1;
   const name=cleanText(data.name,60),bio=cleanText(data.bio,240,true),site=website(data.website);
   if(!handleOnly&&(name===null||bio===null||site===null||('removePhoto' in data&&typeof data.removePhoto!=='boolean')||('photo' in data&&data.removePhoto)))return answer(res,400,{error:'invalid'});
   const photo='photo' in data?sanitizePhoto(data.photo):null;
   if('photo' in data&&!photo)return answer(res,415,{error:'image'});
   const own=await relations.identity(viewer);
   if(!own)return answer(res,403,{error:'auth'});
   await init();
   if(handleOnly){
    const changed=await q(`INSERT INTO sol_video_profile_details (user_id,handle) VALUES ($1,$2)
     ON CONFLICT (user_id) DO UPDATE SET handle=EXCLUDED.handle,updated_at=clock_timestamp()
     WHERE sol_video_profile_details.updated_at<clock_timestamp()-interval '2 seconds'
     RETURNING user_id`,[viewer,handle]);
    return changed.rowCount===1?answer(res,200,{ok:true,handle}):answer(res,429,{error:'rate'});
   }
   const r=await q(`INSERT INTO sol_video_profile_details (user_id,display_name,bio,website,avatar,handle)
    VALUES ($1,$2,$3,$4,$5,$7)
    ON CONFLICT (user_id) DO UPDATE SET display_name=EXCLUDED.display_name,bio=EXCLUDED.bio,website=EXCLUDED.website,
    avatar=CASE WHEN $6::boolean THEN NULL WHEN EXCLUDED.avatar IS NOT NULL THEN EXCLUDED.avatar ELSE sol_video_profile_details.avatar END,
    handle=COALESCE(EXCLUDED.handle,sol_video_profile_details.handle),updated_at=clock_timestamp()
    WHERE sol_video_profile_details.updated_at<clock_timestamp()-interval '2 seconds'
    RETURNING user_id`,[viewer,name,bio,site,photo,data.removePhoto===true,handle]);
   return r.rowCount===1?answer(res,200,{ok:true}):answer(res,429,{error:'rate'});
  }catch(e){if(!res.headersSent&&!res.destroyed){if(e?.code==='23505'&&e?.constraint==='sol_video_profile_handle_uidx')return answer(res,409,{error:'handle_taken'});console.error('Perfil de vídeo:',e?.code||e?.name||'erro');return answer(res,503,{error:'unavailable'});}}
 }
 return {read,handle};
}
module.exports={API,PHOTO,createProfiles,website,cleanText,sanitizePhoto,normalizeHandle};
