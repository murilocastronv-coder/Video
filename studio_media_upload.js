'use strict';

const fs=require('node:fs');
const fsp=require('node:fs/promises');
const path=require('node:path');
const {createHash,randomBytes}=require('node:crypto');
const {pipeline}=require('node:stream/promises');

const UNIT=1024**2;
const LIMITS=Object.freeze({music:20*UNIT,film:100*UNIT,series:100*UNIT,short:100*UNIT,long:100*UNIT,call:100*UNIT});
const MIME=Object.freeze({music:['audio/mpeg'],film:['video/mp4','video/webm'],series:['video/mp4','video/webm'],short:['video/mp4','video/webm'],long:['video/mp4','video/webm'],call:['audio/mpeg','video/mp4']});
const GLOBAL_LIMIT=768*UNIT, OWNER_LIMIT=240*UNIT;
const ID=/^[a-f0-9]{32}$/;
const USER=/^[1-9][0-9]{0,17}$/;
const ENTRY=/^\/midia\/(?:(previa)\/)?([a-f0-9]{32})$/;
const UPLOAD='/api/catalogo/midia';
const LOCK=613286975;
const types={json:'application/json; charset=utf-8'};
const codes={bad:400,auth:401,origin:403,missing:404,disk:503,mime:415,size:413,quota:429,method:405,unavailable:503};
const schema=`
 CREATE TABLE IF NOT EXISTS sol_community_media (
  id char(32) PRIMARY KEY,
  owner_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  kind text NOT NULL CONSTRAINT sol_community_media_kind_v2_check CHECK (kind IN ('music','film','series','short','long')),
  mime text NOT NULL CHECK (mime IN ('audio/mpeg','video/mp4','video/webm')),
  size integer NOT NULL CHECK (size BETWEEN 1 AND 104857600),
  state text NOT NULL DEFAULT 'writing' CHECK (state IN ('writing','ready')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
 );
 CREATE INDEX IF NOT EXISTS sol_community_media_owner ON sol_community_media(owner_id);
 CREATE INDEX IF NOT EXISTS sol_community_media_state_time ON sol_community_media(state,created_at);
DO $community_kind_v2$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='sol_community_media'::regclass AND conname IN ('sol_community_media_kind_v2_check','sol_community_media_kind_v3_check')) THEN
   ALTER TABLE sol_community_media ADD CONSTRAINT sol_community_media_kind_v2_check CHECK (kind IN ('music','film','series','short','long'));
 END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$community_kind_v2$;
ALTER TABLE sol_community_media DROP CONSTRAINT IF EXISTS sol_community_media_kind_check;
DO $media_call_v3$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='sol_community_media'::regclass AND conname='sol_community_media_kind_v3_check') THEN
   ALTER TABLE sol_community_media DROP CONSTRAINT IF EXISTS sol_community_media_kind_v2_check,
     ADD CONSTRAINT sol_community_media_kind_v3_check CHECK (kind IN ('music','film','series','short','long','call'));
 END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$media_call_v3$;
 ALTER TABLE sol_community_media ADD COLUMN IF NOT EXISTS video_sha256 char(64);
 CREATE INDEX IF NOT EXISTS sol_community_media_video_sha256 ON sol_community_media(video_sha256)
   WHERE video_sha256 IS NOT NULL AND state='ready';
 CREATE TABLE IF NOT EXISTS sol_community_media_budget (
  owner_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE,
  reset_at timestamptz NOT NULL,
  attempts smallint NOT NULL CHECK (attempts BETWEEN 1 AND 8),
  bytes bigint NOT NULL CHECK (bytes BETWEEN 1 AND 402653184)
 );
`;
const query=(text,values=[])=>({text,values,query_timeout:6000});
const error=code=>Object.assign(new Error(code),{mediaCode:code});
function json(res,status,body,more={}){
 res.writeHead(status,{'Content-Type':types.json,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex',...more});
 return res.end(JSON.stringify(body));
}
const ownerId=id=>(typeof id==='string'||Number.isSafeInteger(id)||typeof id==='bigint')&&USER.test(String(id))?String(id):null;

async function read(fd,position,len){
 const b=Buffer.alloc(len);
 const result=await fd.read(b,0,len,position);
 return b.subarray(0,result.bytesRead);
}
function mpegHeader(b,offset){
 if(offset+4>b.length)return null;
 const n=b.readUInt32BE(offset);
 if((n>>>21)!==2047)return null;
 const version=(n>>>19)&3,layer=(n>>>17)&3,rateIndex=(n>>>10)&3,bitIndex=(n>>>12)&15;
 if(version===1||layer!==1||rateIndex===3||bitIndex===0||bitIndex===15)return null;
 const rate=[44100,48000,32000][rateIndex]/(version===3?1:version===2?2:4);
 const bits=(version===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[bitIndex];
 return {rate,version,len:Math.floor((version===3?144000:72000)*bits/rate)+((n>>>9)&1)};
}
async function mp3(fd,size){
 const tag=await read(fd,0,10);
 let start=0;
 if(tag.toString('ascii',0,3)==='ID3'){
  if(tag.length!==10||![2,3,4].includes(tag[3])||tag[4]===255||tag.subarray(6).some(n=>n>127))return false;
  start=10+tag.subarray(6).reduce((n,c)=>n*128+c,0)+(tag[3]===4&&(tag[5]&16)?10:0);
 }
 if(start>2*UNIT||size-start<32)return false;
 const prefix=await read(fd,start,2048);
 const first=mpegHeader(prefix,0),second=first&&mpegHeader(prefix,first.len);
 return !!second&&second.version===first.version&&second.rate===first.rate&&start+first.len+second.len<=size;
}
async function mp4(fd,size,allowAudio=false){
 let count=0;
 async function boxes(start,end,at){
  for(let off=start;off<end;){
   if(++count>2500||end-off<8)return false;
   const h=await read(fd,off,16);
   let len=h.readUInt32BE(0),skip=8;
   if(len===1){
    if(h.length<16)return false;
    const n=h.readBigUInt64BE(8);
    if(n>BigInt(end-off))return false;
    len=Number(n);skip=16;
   }else if(len===0)len=end-off;
   if(len<skip||len>end-off)return false;
   await at(h.toString('ascii',4,8),off+skip,off+len,off);
   off+=len;
  }
  return true;
 }
 let ftyp=false, mdat=false, video=false, malformed=false;
 const ok=await boxes(0,size,async(type,body,end,off)=>{
  if(type==='ftyp'&&off===0&&end-body>=8){
   const b=await read(fd,body,Math.min(end-body,96));
   ftyp=/^(?:isom|iso[2-9]|mp4[12]|avc1|M4V |dash|MSNV|cmfc|cmfv|hvc1|hev1|av01)/.test(b.toString('ascii',0,4));
  }else if(type==='mdat'&&end-body>8)mdat=true;
  else if(type==='moov'){
   const k=await boxes(body,end,async(t,a,b)=>{
    if(t!=='trak')return;
    if(!await boxes(a,b,async(t2,c,d)=>{
     if(t2!=='mdia')return;
     if(!await boxes(c,d,async(t3,e,f)=>{
      if(t3==='hdlr'&&f-e>=12){const track=(await read(fd,e+8,4)).toString('ascii');if(track==='vide'||(allowAudio&&track==='soun'))video=true;}
     }))malformed=true;
    }))malformed=true;
   });
   if(!k)malformed=true;
  }
 });
 return ok&&ftyp&&mdat&&video&&!malformed;
}
function vint(b,off,isID=false){
 let lead=128,i=1;
 const first=b[off];
 if(!first)return null;
 while(!(lead&first)){lead>>=1;i++;}
 if(i>(isID?4:8)||off+i>b.length)return null;
 let n=BigInt(isID?first:first&(lead-1));
 for(let j=1;j<i;j++)n=n*256n+BigInt(b[off+j]);
 const unknown=!isID&&n===(1n<<BigInt(7*i))-1n;
 return n>BigInt(Number.MAX_SAFE_INTEGER)&&!unknown?null:{n:Number(n),len:i,unknown};
}
function ebml(b,off,end){
 const id=vint(b,off,true),size=id&&vint(b,off+id.len);
 if(!size)return null;
 const start=off+id.len+size.len,stop=size.unknown?end:start+size.n;
 return stop>end||stop<start?null:{id:id.n,start,stop,unknown:size.unknown};
}
async function webm(fd,size){
 const b=await read(fd,0,Math.min(size,UNIT));
 const header=ebml(b,0,b.length);
 if(!header||header.id!==0x1A45DFA3||header.unknown||header.stop>4096)return false;
 let doc=false;
 for(let p=header.start;p<header.stop;){
  const n=ebml(b,p,header.stop);if(!n||n.unknown)return false;
  if(n.id===0x4282&&b.toString('ascii',n.start,n.stop)==='webm')doc=true;
  p=n.stop;
 }
 // Segment size frequently extends beyond our prefix; only metadata is parsed.
 const segid=vint(b,header.stop,true),segsize=segid&&vint(b,header.stop+segid.len);
 if(!doc||segid?.n!==0x18538067||!segsize)return false;
 const segStart=header.stop+segid.len+segsize.len;
 if(!segsize.unknown&&segStart+segsize.n>size)return false;
 const end=segsize.unknown?b.length:Math.min(b.length,segStart+segsize.n);
 let video=false,cluster=false;
 for(let p=segStart;p<end;){
  const id=vint(b,p,true),len=id&&vint(b,p+id.len);
  if(!id||!len)return false;
  if(id.n===0x1F43B675){cluster=len.unknown||len.n>0;break;}
  const item=ebml(b,p,end);if(!item||item.unknown)return false;
  if(item.id===0x1654AE6B){
   for(let q=item.start;q<item.stop;){
    const tr=ebml(b,q,item.stop);if(!tr||tr.unknown)return false;
    if(tr.id===0xae){
     let type=false,codec=false;
     for(let r=tr.start;r<tr.stop;){
      const prop=ebml(b,r,tr.stop);if(!prop||prop.unknown)return false;
      if(prop.id===0x83&&prop.stop-prop.start===1&&b[prop.start]===1)type=true;
      if(prop.id===0x86&&/^(?:V_VP8|V_VP9|V_AV1)$/.test(b.toString('ascii',prop.start,prop.stop)))codec=true;
      r=prop.stop;
     }
     if(type&&codec)video=true;
    }
    q=tr.stop;
   }
  }
  p=item.stop;
 }
 return video&&cluster;
}
async function signature(fd,mime,size,kind){
 if(!Object.values(MIME).flat().includes(mime)||!Number.isSafeInteger(size)||size<32)return false;
 try{return mime==='audio/mpeg'?await mp3(fd,size):mime==='video/mp4'?await mp4(fd,size,kind==='call'):await webm(fd,size);}
 catch(e){if(e instanceof RangeError)return false;throw e;}
}
function byteRange(header,length){
 if(header===undefined)return null;
 const m=String(header).match(/^bytes=(\d{0,16})-(\d{0,16})$/);
 if(!m||(!m[1]&&!m[2]))return false;
 const start=m[1]?Number(m[1]):Math.max(0,length-Number(m[2]));
 const end=m[1]&&m[2]?Math.min(length-1,Number(m[2])):length-1;
 return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<length?{start,end}:false;
}

function createMedia({pool,currentUser,isAdmin,ensureUsersSchema,ensureWorksSchema,origin='https://muriloarts.art',
 dir=process.env.COMMUNITY_MEDIA_DIR,auto=true,onError=(type,code)=>console.error('Mídia do catálogo:',type,code||'erro')}={}){
 const trusted=new URL(origin);
 const canonical=trusted.origin;
 const enabled=trusted.protocol==='https:'&&!!pool&&typeof currentUser==='function'&&typeof ensureUsersSchema==='function'
  &&typeof dir==='string'&&path.isAbsolute(dir)&&path.resolve(dir)!==path.parse(dir).root;
 let initialized,timer,sweeping=false;
 const receipt=id=>canonical+'/midia/'+id;
 const stored=(folder,id,suffix='.blob')=>{if(!ID.test(id))throw error('bad');return path.join(folder,id+suffix);};
 const q=(text,values=[])=>pool.query(query(text,values));
 function init(){
  if(!enabled)return Promise.reject(error('unavailable'));
  if(!initialized)initialized=(async()=>{
   const base=await fsp.realpath(dir);
   if(base===path.parse(base).root||!(await fsp.stat(base)).isDirectory())throw error('disk');
   const folder=path.join(base,'.murilo-community-media');
   try{await fsp.mkdir(folder,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}
   const stat=await fsp.lstat(folder);
   if(!stat.isDirectory()||stat.isSymbolicLink()||(stat.mode&0o077)!==0||(typeof process.getuid==='function'&&stat.uid!==process.getuid()))throw error('disk');
   await ensureUsersSchema();
   if(ensureWorksSchema)await ensureWorksSchema();
   await q(schema);
   return folder;
  })().catch(e=>{initialized=undefined;throw e;});
  return initialized;
 }
 function isLocalURL(value){
  try{
   const u=new URL(String(value));
   const host=u.hostname.toLowerCase(),root=trusted.hostname.replace(/^www\./,'');
   const p=decodeURIComponent(u.pathname).toLowerCase();
   return (host===root||host==='www.'+root)&&(/^\/midia(?:\/|$)/.test(p)||p===UPLOAD||p.startsWith(UPLOAD+'/'));
  }catch{return false;}
 }
 async function owns(owner,url,kind){
  const who=ownerId(owner), entry=typeof url==='string'&&url.match(/\/midia\/([a-f0-9]{32})$/), id=entry?.[1];
  if(!enabled||!who||!id||url!==receipt(id)||!Object.hasOwn(MIME,kind))return false;
  try{
   const folder=await init();
   const row=(await q(`SELECT size FROM sol_community_media WHERE id=$1 AND owner_id=$2 AND kind=$3 AND state='ready'
     AND created_at>=clock_timestamp()-interval '36 hours'`,[id,who,kind])).rows[0];
   if(!row)return false;
   const file=await fsp.lstat(stored(folder,id));
   return file.isFile()&&!file.isSymbolicLink()&&file.size===Number(row.size);
  }catch{return false;}
 }
 async function reserve(id,who,kind,mime,length){
  const conn=await pool.connect();
  try{
   await conn.query(query('BEGIN'));
   const held=(await conn.query(query('SELECT pg_try_advisory_xact_lock($1) AS acquired',[LOCK]))).rows[0]?.acquired===true;
   if(!held)throw error('quota');
   const sharedGames=(await conn.query(query("SELECT to_regclass('sol_community_game_builds') IS NOT NULL AS present"))).rows[0]?.present===true;
   const gameSize=sharedGames?Number((await conn.query(query('SELECT coalesce(sum(size),0) AS size FROM sol_community_game_builds'))).rows[0]?.size):0;
   const r=(await conn.query(query(`SELECT coalesce(sum(size),0) AS total,count(*) AS files,
     coalesce(sum(size) FILTER (WHERE owner_id=$1),0) AS own,count(*) FILTER (WHERE owner_id=$1) AS own_files,
     count(*) FILTER (WHERE state='writing') AS live,count(*) FILTER (WHERE owner_id=$1 AND state='writing') AS own_live
     FROM sol_community_media`,[who]))).rows[0];
   if(!r||!Number.isFinite(gameSize)||Number(r.total)+gameSize+length>GLOBAL_LIMIT||Number(r.own)+length>OWNER_LIMIT||
      Number(r.files)>=250||Number(r.own_files)>=20||Number(r.live)>=5||Number(r.own_live)>=1)throw error('quota');
   const budget=await conn.query(query(`INSERT INTO sol_community_media_budget(owner_id,reset_at,attempts,bytes)
     VALUES($1,clock_timestamp()+interval '24 hours',1,$2)
     ON CONFLICT(owner_id) DO UPDATE SET
       reset_at=CASE WHEN sol_community_media_budget.reset_at<=clock_timestamp() THEN EXCLUDED.reset_at ELSE sol_community_media_budget.reset_at END,
       attempts=CASE WHEN sol_community_media_budget.reset_at<=clock_timestamp() THEN 1 ELSE sol_community_media_budget.attempts+1 END,
       bytes=CASE WHEN sol_community_media_budget.reset_at<=clock_timestamp() THEN EXCLUDED.bytes ELSE sol_community_media_budget.bytes+EXCLUDED.bytes END
     WHERE sol_community_media_budget.reset_at<=clock_timestamp()
       OR (sol_community_media_budget.attempts<8 AND sol_community_media_budget.bytes+EXCLUDED.bytes<=402653184)
     RETURNING owner_id`,[who,length]));
   if(budget.rowCount!==1)throw error('quota');
   await conn.query(query('INSERT INTO sol_community_media(id,owner_id,kind,mime,size) VALUES($1,$2,$3,$4,$5)',[id,who,kind,mime,length]));
   await conn.query(query('COMMIT'));
  }catch(e){try{await conn.query(query('ROLLBACK'));}catch{}throw e;}
  finally{conn.release();}
 }
 async function upload(req,res,url){
  if(req.method!=='POST')return json(res,405,{error:'method'},{Allow:'POST'});
  if(req.headers.origin!==canonical||req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'origin'});
  if(!enabled)return json(res,503,{error:'unavailable'});
  const who=ownerId((await currentUser(req))?.id);
  if(!who)return json(res,401,{error:'auth'});
  const kind=url.searchParams.get('kind'),mime=String(req.headers['content-type']||'').trim().toLowerCase();
  if(!Object.hasOwn(MIME,kind)||!MIME[kind].includes(mime)||req.headers['content-encoding'])return json(res,415,{error:'mime'});
  const declared=String(req.headers['x-upload-length']||req.headers['content-length']||'');
  if(!/^[1-9][0-9]{0,8}$/.test(declared))return json(res,400,{error:'bad'});
  const length=Number(declared);
  if(length<32||length>(kind==='call'&&mime==='audio/mpeg'?50*UNIT:LIMITS[kind]))return json(res,413,{error:'size'});
  if(req.headers['content-length']!==undefined&&req.headers['content-length']!==declared)return json(res,400,{error:'bad'});
  const folder=await init();
  if(typeof fsp.statfs==='function'){
   const disk=await fsp.statfs(folder);
   if(disk.bavail*disk.bsize<length+64*UNIT)throw error('disk');
  }
  const id=randomBytes(16).toString('hex'), tmp=stored(folder,id,'.part'), final=stored(folder,id);
  await reserve(id,who,kind,mime,length);
  const fingerprint=createHash('sha256');
  let file=null,complete=false,hasTemp=false,hasFinal=false,timeout;
  try{
   file=await fsp.open(tmp,fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_RDWR|fs.constants.O_NOFOLLOW,0o600);
   hasTemp=true;
   let seen=0;
   timeout=setTimeout(()=>req.destroy?.(),20*60*1000);timeout.unref?.();
   const source=typeof req.iterator==='function'?req.iterator({destroyOnReturn:false}):req;
   for await(const part of source){
    const chunk=Buffer.isBuffer(part)?part:Buffer.from(part);
    seen+=chunk.length;
    if(seen>length){req.resume?.();throw error('size');}
    await file.writeFile(chunk);
    fingerprint.update(chunk);
   }
   if(seen!==length)throw error('bad');
   if(!await signature(file,mime,seen,kind))throw error('mime');
   await file.sync();
   await file.close();file=null;
   // link() is atomic and refuses to replace even a path pre-existing by collision.
   await fsp.link(tmp,final);hasFinal=true;
   await fsp.unlink(tmp);hasTemp=false;
   const ready=await q("UPDATE sol_community_media SET state='ready',video_sha256=$3 WHERE id=$1 AND owner_id=$2 AND state='writing'",[id,who,fingerprint.digest('hex')]);
   if(ready.rowCount!==1)throw error('unavailable');
   complete=true;
   return json(res,201,{id,url:receipt(id),previewUrl:canonical+'/midia/previa/'+id,kind,mime,size:seen,state:'private',expiresHours:36});
  }finally{
   clearTimeout(timeout);
   if(file)await file.close().catch(()=>{});
   if(hasTemp)await fsp.unlink(tmp).catch(()=>{});
   if(!complete){
    if(hasFinal)await fsp.unlink(final).catch(()=>{});
    await q("DELETE FROM sol_community_media WHERE id=$1 AND owner_id=$2 AND state='writing'",[id,who]).catch(()=>{});
   }
  }
 }
 async function playback(req,res,id,privateRoute){
  if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'method'},{Allow:'GET, HEAD'});
  if(!enabled)return json(res,404,{error:'missing'});
  let user=null,admin=false;
  if(privateRoute){
   user=ownerId((await currentUser(req))?.id);
   admin=typeof isAdmin==='function'&&(await isAdmin(req))===true;
   if(!user&&!admin)return json(res,404,{error:'missing'});
  }
  const folder=await init();
  const result=privateRoute?
   await q(`SELECT mime,size FROM sol_community_media WHERE id=$1 AND state='ready'
    AND ($3::boolean OR owner_id=$2::bigint)`,[id,user,admin]):
   await q(`SELECT m.mime,m.size FROM sol_community_media m
    JOIN sol_community_works w ON w.work_url=$2 AND w.owner_id=m.owner_id AND w.kind=m.kind
    WHERE m.id=$1 AND m.state='ready' AND w.status='approved' AND w.published_at IS NOT NULL AND (w.kind='call' OR w.ai_confirmed) AND w.rights_confirmed`,[id,receipt(id)]);
  const row=result.rows[0];
  if(!row||!['audio/mpeg','video/mp4','video/webm'].includes(row.mime))return json(res,404,{error:'missing'});
  const size=Number(row.size);
  let fd;
  try{
   fd=await fsp.open(stored(folder,id),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
   const st=await fd.stat();
   if(!st.isFile()||st.size!==size)return json(res,404,{error:'missing'});
   const range=byteRange(req.headers.range,size), ext={'audio/mpeg':'mp3','video/mp4':'mp4','video/webm':'webm'}[row.mime];
   const headers={'Content-Type':row.mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; sandbox",
    'X-Robots-Tag':privateRoute?'noindex':'noarchive','Accept-Ranges':'bytes','Content-Disposition':'inline; filename="muriloarts.'+ext+'"'};
   if(range===false){res.writeHead(416,{...headers,'Content-Range':'bytes */'+size});return res.end();}
   if(range){headers['Content-Range']='bytes '+range.start+'-'+range.end+'/'+size;headers['Content-Length']=range.end-range.start+1;}
   else headers['Content-Length']=size;
   res.writeHead(range?206:200,headers);
   if(req.method==='HEAD')return res.end();
   await pipeline(fd.createReadStream({start:range?.start??0,end:range?.end??size-1,autoClose:false}),res);
  }catch(e){
   if(e?.code==='ENOENT'||e?.code==='ELOOP')return json(res,404,{error:'missing'});
   if(res.headersSent||res.destroyed)return;
   throw e;
  }finally{if(fd)await fd.close().catch(()=>{});}
 }
 async function handle(req,res,url){
  try{
   if(url.pathname===UPLOAD)return await upload(req,res,url);
   const match=ENTRY.exec(url.pathname);
   if(!match)return json(res,404,{error:'missing'});
   return await playback(req,res,match[2],!!match[1]);
  }catch(e){
   if(res.headersSent||res.destroyed||req.aborted)return;
   const code=e?.mediaCode;
   if(!Object.hasOwn(codes,code))onError('io',e?.code||e?.name);
   return json(res,codes[code]??503,{error:codes[code]?code:'unavailable'});
  }
 }
 // Private moderator signal only. Return IDs of listed entries, never digests or owners.
 async function duplicatesForReview(urls){
  if(!enabled)return [];
  const ids=[...new Set(urls.slice(0,100).flatMap(url=>{
   const id=typeof url==='string'?url.match(/\/midia\/([a-f0-9]{32})$/)?.[1]:null;
   return id&&url===receipt(id)?[id]:[];
  }))];
  if(!ids.length)return [];
  await init();
  const out=await q(`SELECT a.id FROM sol_community_media a
    WHERE a.id=ANY($1::bpchar[]) AND a.state='ready' AND a.video_sha256 IS NOT NULL
      AND EXISTS(SELECT 1 FROM sol_community_media b
        JOIN sol_community_works w ON w.work_url=$2||b.id::text AND w.owner_id=b.owner_id AND w.kind=b.kind
        WHERE b.video_sha256=a.video_sha256 AND b.state='ready' AND b.id<>a.id
          AND w.status IN ('pending','approved','unpublished'))`,[ids,canonical+'/midia/']);
  return out.rows.map(r=>receipt(String(r.id).trim()));
 }
 async function sweep(){
  if(!enabled||sweeping)return false;
  sweeping=true;
  try{
   const folder=await init();
   const rows=(await q(`WITH expired AS (
    SELECT m.id FROM sol_community_media m WHERE m.created_at<clock_timestamp()-interval '30 minutes'
     AND (m.state='writing' OR (m.created_at<clock_timestamp()-interval '48 hours'
      AND NOT EXISTS(SELECT 1 FROM sol_community_works w WHERE w.work_url=$1||m.id::text AND w.owner_id=m.owner_id)))
     ORDER BY m.created_at LIMIT 50 FOR UPDATE SKIP LOCKED
   ) DELETE FROM sol_community_media m USING expired e WHERE m.id=e.id RETURNING m.id`,[canonical+'/midia/'])).rows;
   for(const row of rows)for(const ext of ['.part','.blob'])await fsp.unlink(stored(folder,String(row.id).trim(),ext)).catch(()=>{});
   // Cascading account deletion can leave files without rows. Delete only old,
   // random-ID files in the privately owned media subdirectory, not mount siblings.
   const dirHandle=await fsp.opendir(folder);
   let checked=0;
   for await(const dent of dirHandle){
    const name=/^([a-f0-9]{32})(\.part|\.blob)$/.exec(dent.name);
    if(!name||!dent.isFile())continue;
    const loc=stored(folder,name[1],name[2]), stat=await fsp.lstat(loc).catch(()=>null);
    if(!stat?.isFile()||Date.now()-stat.mtimeMs<2*60*60*1000)continue;
    const got=await q('SELECT 1 FROM sol_community_media WHERE id=$1',[name[1]]);
    if(!got.rowCount)await fsp.unlink(loc).catch(()=>{});
    if(++checked>=350)break;
   }
   return true;
  }catch(e){onError('limpeza',e?.code||e?.name);return false;}
  finally{sweeping=false;}
 }
 if(enabled&&auto){timer=setInterval(sweep,60*60*1000);timer.unref?.();}
 return {handle,enabled,init,owns,isLocalURL,duplicatesForReview,sweep,stop:()=>clearInterval(timer)};
}
module.exports={createMedia,signature,byteRange,LIMITS,UPLOAD,ENTRY};
