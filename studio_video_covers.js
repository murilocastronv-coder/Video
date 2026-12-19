'use strict';
const {randomBytes}=require('node:crypto');
const MAX=384*1024;
const ENTRY=/^\/capa-video\/([a-f0-9]{32})$/;
const UPLOAD='/api/catalogo/capa-video';
const ID=/^[a-f0-9]{32}$/;
const schema=`
CREATE TABLE IF NOT EXISTS sol_video_covers (
 id varchar(32) PRIMARY KEY CHECK(id ~ '^[a-f0-9]{32}$'),
 owner_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
 jpeg bytea NOT NULL CHECK(octet_length(jpeg) BETWEEN 80 AND 393216),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS sol_video_covers_owner ON sol_video_covers(owner_id,created_at);
ALTER TABLE sol_community_works ADD COLUMN IF NOT EXISTS cover_id varchar(32)
 REFERENCES sol_video_covers(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS sol_video_work_cover_unique ON sol_community_works(cover_id) WHERE cover_id IS NOT NULL;`;
function validJPEG(b){
 if(!Buffer.isBuffer(b)||b.length<80||b.length>MAX||b.readUInt16BE(0)!==0xffd8||b.readUInt16BE(b.length-2)!==0xffd9)return false;
 let frame=false,offset=2;
 while(offset+4<=b.length){
  if(b[offset++]!==0xff)return false;
  while(offset<b.length&&b[offset]===0xff)offset++;
  if(offset+3>b.length)return false;
  const marker=b[offset++], len=b.readUInt16BE(offset);
  if(len<2||offset+len>b.length-2)return false;
  if(marker===0xda)return frame&&len>=8&&offset+len<b.length-2;
  if([0xc0,0xc1,0xc2].includes(marker)){
   if(frame||len<11||b[offset+2]!==8)return false;
   const h=b.readUInt16BE(offset+3),w=b.readUInt16BE(offset+5),c=b[offset+7];
   if(!w||!h||w>1280||h>1280||![1,3].includes(c)||len!==8+3*c)return false;
   frame=true;
  }
  offset+=len;
 }
 return false;
}
const isId=x=>typeof x==='string'&&ID.test(x);
function create({pool,currentUser,isAdmin,ensureWorksSchema,origin='https://muriloarts.art'}){
 const q=(text,values=[])=>pool.query({text,values,query_timeout:6000});
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'",'X-Robots-Tag':'noindex'};
 const fail=(res,status,error)=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8'});return res.end(JSON.stringify({error}));};
 async function owns(id,owner){
  if(!isId(id)||!pool)return false;
  const r=await q(`SELECT 1 FROM sol_video_covers c WHERE c.id=$1 AND c.owner_id=$2
     AND c.created_at>now()-interval '48 hours' AND NOT EXISTS(SELECT 1 FROM sol_community_works w WHERE w.cover_id=c.id)`,[id,owner]);
  return r.rowCount===1;
 }
 async function handle(req,res,url){
  const upload=url.pathname===UPLOAD,id=url.pathname.match(ENTRY)?.[1];
  if(req.method!=='POST'&&upload||!['GET','HEAD'].includes(req.method)&&!upload)return fail(res,405,'method');
  if(upload&&(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'))return fail(res,403,'origin');
  if(!pool)return fail(res,503,'unavailable');
  try{
   if(!upload){
    await ensureWorksSchema();
    const publicImage=(await q(`SELECT c.jpeg FROM sol_video_covers c JOIN sol_community_works w ON w.cover_id=c.id AND w.owner_id=c.owner_id
      WHERE c.id=$1 AND w.status='approved' AND w.published_at IS NOT NULL AND w.kind IN ('short','long') AND w.ai_confirmed AND w.rights_confirmed`,[id])).rows[0];
    let row=publicImage;
    if(!row){
     const u=await currentUser(req);
     const admin=typeof isAdmin==='function'&&isAdmin(req)===true;
     if(!admin&&!u?.id)return fail(res,404,'missing');
     row=(await q(`SELECT jpeg FROM sol_video_covers WHERE id=$1 AND (owner_id=$2 OR $3::boolean)`,[id,u?.id||null,admin])).rows[0];
    }
    if(!row)return fail(res,404,'missing');
    res.writeHead(200,{...headers,'Content-Type':'image/jpeg','Content-Length':row.jpeg.length,'Content-Disposition':'inline'});
    return res.end(req.method==='HEAD'?undefined:row.jpeg);
   }
   const u=await currentUser(req);
   if(!u?.id){req.resume?.();return fail(res,401,'auth');}
   if(req.headers['content-type']!=='image/jpeg'){req.resume?.();return fail(res,415,'type');}
   if(Number(req.headers['content-length']||0)>MAX){req.resume?.();return fail(res,413,'size');}
   const chunks=[];let total=0;
   const source=typeof req.iterator==='function'?req.iterator({destroyOnReturn:false}):req;
   for await(const part of source){total+=part.length;if(total>MAX){req.resume?.();return fail(res,413,'size');}chunks.push(part);}
   const jpeg=Buffer.concat(chunks,total);
   if(!validJPEG(jpeg))return fail(res,415,'image');
   await ensureWorksSchema();
   const c=await pool.connect();const run=(text,values=[])=>c.query({text,values,query_timeout:6000});
   try{
    await run('BEGIN');
    const lock=(await run('SELECT pg_try_advisory_xact_lock(678070141) AS ok')).rows[0].ok;
    if(!lock){await run('ROLLBACK');return fail(res,429,'rate');}
    await run(`DELETE FROM sol_video_covers c WHERE c.created_at<now()-interval '48 hours'
        AND NOT EXISTS(SELECT 1 FROM sol_community_works w WHERE w.cover_id=c.id)`);
    const used=(await run(`SELECT count(*) FILTER(WHERE owner_id=$1 AND created_at>=now()-interval '10 minutes')::int AS recent,
      COALESCE(sum(octet_length(jpeg)),0)::bigint AS bytes FROM sol_video_covers`,[u.id])).rows[0];
    if(used.recent>=8||Number(used.bytes)+total>64*1024*1024){await run('ROLLBACK');return fail(res,429,'quota');}
    const key=randomBytes(16).toString('hex');
    await run('INSERT INTO sol_video_covers(id,owner_id,jpeg) VALUES($1,$2,$3)',[key,u.id,jpeg]);
    await run('COMMIT');
    res.writeHead(201,{...headers,'Content-Type':'application/json; charset=utf-8'});
    return res.end(JSON.stringify({id:key}));
   }catch(e){try{await run('ROLLBACK')}catch{}throw e;}finally{c.release();}
  }catch(e){if(!res.headersSent&&!res.destroyed){console.error('Capa de vídeo:',e?.code||e?.name||'erro');return fail(res,503,'unavailable');}}
 }
 return {handle,owns};
}
module.exports={UPLOAD,ENTRY,schema,create,validJPEG};
