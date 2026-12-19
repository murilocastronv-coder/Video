'use strict';

const VIDEO_KEY=/^[a-f0-9]{32}$/;
const USER_ID=/^[1-9][0-9]{0,17}$/;
const WATCH_SECONDS=10;
const MAX_BATCH=100;
const BODY_LIMIT=1024;
const MAX_MUTATIONS=30;
const UTC_DAY="(CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date";
const ACTIONS=new Set(['start','view','repost','unrepost']);

const SCHEMA=`
CREATE TABLE IF NOT EXISTS sol_catalog_video_watch (
 work_key varchar(32) NOT NULL,
 user_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
 watch_day date NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 counted boolean NOT NULL DEFAULT false,
 PRIMARY KEY (work_key,user_id,watch_day)
);
CREATE INDEX IF NOT EXISTS sol_catalog_video_watch_day ON sol_catalog_video_watch(watch_day);
CREATE INDEX IF NOT EXISTS sol_catalog_video_watch_user ON sol_catalog_video_watch(user_id);
CREATE TABLE IF NOT EXISTS sol_catalog_video_views (
 work_key varchar(32) PRIMARY KEY,
 views bigint NOT NULL CHECK(views>=0)
);
CREATE TABLE IF NOT EXISTS sol_catalog_video_reposts (
 user_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
 work_key varchar(32) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,work_key)
);
CREATE INDEX IF NOT EXISTS sol_catalog_video_reposts_key ON sol_catalog_video_reposts(work_key);
CREATE INDEX IF NOT EXISTS sol_catalog_video_reposts_feed ON sol_catalog_video_reposts(user_id,created_at DESC,work_key);
CREATE TABLE IF NOT EXISTS sol_catalog_video_mutations (
 user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE,
 since timestamptz NOT NULL,
 used smallint NOT NULL CHECK(used BETWEEN 1 AND 30)
);
`;

const READ_TOTALS=`
SELECT keys.key,
 coalesce(v.views,0) AS views,
 (SELECT count(*) FROM sol_catalog_reactions r WHERE r.work_key=keys.key AND r.reaction='like') AS likes,
 (SELECT count(*) FROM sol_catalog_comments c WHERE c.work_key=keys.key AND c.status='approved') AS comments,
 (SELECT count(*) FROM sol_catalog_video_reposts p WHERE p.work_key=keys.key) AS shares,
 EXISTS(SELECT 1 FROM sol_catalog_video_reposts p WHERE p.work_key=keys.key AND p.user_id=$2::bigint) AS reposted
FROM unnest($1::varchar[]) AS keys(key)
LEFT JOIN sol_catalog_video_views v ON v.work_key=keys.key`;

function assnUser(x){
 return (typeof x==='string'||typeof x==='bigint'||Number.isSafeInteger(x))&&USER_ID.test(String(x))?String(x):null;
}
function isKey(x){return typeof x==='string'&&VIDEO_KEY.test(x);}
function cleanTotal(x){const n=Number(x);return Number.isSafeInteger(n)&&n>=0?n:0;}

function reply(res,status,data,extra={}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex',...extra});
 return res.end(JSON.stringify(data));
}

async function parseBody(req){
 if(String(req.headers['content-type']||'').split(';',1)[0].trim().toLowerCase()!=='application/json')throw {status:415,error:'type'};
 if(Number(req.headers['content-length']||0)>BODY_LIMIT)throw {status:413,error:'size'};
 const chunks=[];let total=0;
 const source=typeof req.iterator==='function'?req.iterator({destroyOnReturn:false}):req;
 for await(const part of source){
  const chunk=Buffer.isBuffer(part)?part:Buffer.from(part);
  total+=chunk.length;
  if(total>BODY_LIMIT){req.resume?.();throw {status:413,error:'size'};}
  chunks.push(chunk);
 }
 try{
  const result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
  if(result&&typeof result==='object'&&!Array.isArray(result))return result;
 }catch{}
 throw {status:400,error:'invalid'};
}

function createVideoMetrics({pool,currentUser,ensureUsersSchema,ensureSocialSchema,availableVideoKeys,ensurePublicProfile,ensureRelationshipSchema,origin='https://muriloarts.art'}={}){
 const trustedOrigin=new URL(origin).origin;
 const query=(text,values=[])=>pool.query({text,values,query_timeout:3500});
 let initialized,lastPrune=0;
 function requirePool(){if(!pool)throw {status:503,error:'unavailable'};}
 function init(){
  requirePool();
  if(!initialized)initialized=Promise.resolve().then(()=>ensureUsersSchema?.()).then(()=>ensureSocialSchema?.()).then(()=>query(SCHEMA)).catch(error=>{initialized=undefined;throw error;});
  return initialized;
 }
 async function publicKeys(){
  const keys=await availableVideoKeys?.();
  if(!(keys instanceof Set))throw {status:503,error:'unavailable'};
  return keys;
 }
 async function prune(){
  // Keep only current and previous UTC day for abuse/deduplication; long-term data is aggregate only.
  const at=Date.now();
  if(at-lastPrune<60*60*1000)return;
  lastPrune=at;
  try{
   await query(`DELETE FROM sol_catalog_video_watch WHERE watch_day < ${UTC_DAY}-1`);
   await query("DELETE FROM sol_catalog_video_mutations WHERE since < now()-interval '1 day'");
  }catch{lastPrune=at-59*60*1000;}
 }
 async function readTotals(keys,viewer){
  if(!keys.length)return new Map();
  const result=await query(READ_TOTALS,[keys,viewer]);
  return new Map(result.rows.map(row=>[row.key,{
   views:cleanTotal(row.views),likes:cleanTotal(row.likes),comments:cleanTotal(row.comments),
   shares:cleanTotal(row.shares),reposted:row.reposted===true
  }]));
 }
 async function counts(keys){
  requirePool();
  if(!Array.isArray(keys)&&!(keys instanceof Set))throw new TypeError('Expected array or set of keys');
  // Never send an unbounded IN list from the feed renderer to PG.
  const valid=await publicKeys();
  const batch=new Set();
  for(const key of keys){
   if(isKey(key)&&valid.has(key))batch.add(key);
   if(batch.size>=MAX_BATCH)break;
  }
  if(!batch.size)return new Map();
  await init();
  await prune();
  const totals=await readTotals([...batch],null);
  return new Map([...totals].map(([key,{views,likes,comments,shares}])=>[key,{views,likes,comments,shares}]));
 }
 async function user(req){return assnUser((await currentUser?.(req))?.id);}
 async function mineFor(viewer,eligible){
  // Fetch only the 100 most recent links, then verify every one remains approved.
  // Paging before the in-memory publication check bounds private reads and query parameters.
  const {rows}=await query(`SELECT work_key AS key,created_at FROM sol_catalog_video_reposts
    WHERE user_id=$1 ORDER BY created_at DESC,work_key LIMIT 100`,[viewer]);
  return rows.filter(r=>eligible.has(r.key)&&isKey(r.key)).map(r=>({key:r.key,createdAt:r.created_at}));
 }
 async function mine(req){
  requirePool();
  const viewer=await user(req);
  if(!viewer)throw {status:401,error:'auth'};
  const eligible=await publicKeys();
  await init();
  return mineFor(viewer,eligible);
 }
 async function publicReposts(profileKey,eligible){
  if(!isKey(profileKey)||typeof ensureRelationshipSchema!=='function')return [];
  await Promise.all([init(),ensureRelationshipSchema()]);
  const {rows}=await query(`SELECT r.work_key AS key,r.created_at FROM sol_catalog_video_reposts r
    JOIN sol_video_public_profiles p ON p.user_id=r.user_id WHERE p.public_id=$1
    ORDER BY r.created_at DESC,r.work_key LIMIT 100`,[profileKey]);
  return rows.filter(r=>eligible.has(r.key)&&isKey(r.key)).map(r=>({key:r.key,createdAt:r.created_at}));
 }
 async function rate(viewer){
  const result=await query(`INSERT INTO sol_catalog_video_mutations(user_id,since,used) VALUES($1,now(),1)
   ON CONFLICT(user_id) DO UPDATE SET
    since=CASE WHEN sol_catalog_video_mutations.since<=now()-interval '1 minute' THEN now() ELSE sol_catalog_video_mutations.since END,
    used=CASE WHEN sol_catalog_video_mutations.since<=now()-interval '1 minute' THEN 1 ELSE sol_catalog_video_mutations.used+1 END
   WHERE sol_catalog_video_mutations.since<=now()-interval '1 minute' OR sol_catalog_video_mutations.used<$2
   RETURNING used`,[viewer,MAX_MUTATIONS]);
  return result.rowCount===1;
 }
 async function start(key,viewer){
  // Reopening never resets a counted day. The clock comes from PG, not the browser.
  await query(`INSERT INTO sol_catalog_video_watch(work_key,user_id,watch_day) VALUES($1,$2,${UTC_DAY})
   ON CONFLICT(work_key,user_id,watch_day) DO NOTHING`,[key,viewer]);
 }
 async function countView(key,viewer){
  // Conditional update serializes concurrent completions. A failure during roll-up
  // rolls back the mark as part of this same PostgreSQL statement.
  const result=await query(`WITH marked AS (
   UPDATE sol_catalog_video_watch SET counted=true WHERE work_key=$1 AND user_id=$2
     AND watch_day=${UTC_DAY} AND NOT counted
     AND started_at<=now()-($3::int * interval '1 second')
   RETURNING work_key
  ), bumped AS (
   INSERT INTO sol_catalog_video_views(work_key,views) SELECT work_key,1 FROM marked
   ON CONFLICT(work_key) DO UPDATE SET views=sol_catalog_video_views.views+1 RETURNING work_key
  )
  SELECT EXISTS(SELECT 1 FROM bumped) AS counted,
   EXISTS(SELECT 1 FROM sol_catalog_video_watch WHERE work_key=$1 AND user_id=$2 AND watch_day=${UTC_DAY} AND counted) AS already`,[key,viewer,WATCH_SECONDS]);
  return {counted:result.rows[0]?.counted===true,qualified:result.rows[0]?.counted===true||result.rows[0]?.already===true};
 }
 async function changeRepost(key,viewer,enabled){
  if(enabled)await query(`INSERT INTO sol_catalog_video_reposts(user_id,work_key) VALUES($2,$1)
     ON CONFLICT(user_id,work_key) DO NOTHING`,[key,viewer]);
  else await query('DELETE FROM sol_catalog_video_reposts WHERE work_key=$1 AND user_id=$2',[key,viewer]);
 }
 async function handle(req,res,url){
  const method=req.method;
  if(!['GET','POST'].includes(method))return reply(res,405,{error:'method'},{Allow:'GET, POST'});
  if(method==='POST'&&(req.headers.origin!==trustedOrigin||req.headers['sec-fetch-site']==='cross-site'))return reply(res,403,{error:'origin'});
  try{
   requirePool();
   if(method==='GET'&&url.searchParams.get('feed')==='mine'){
    const items=await mine(req),viewer=await user(req);
    const profile=await ensurePublicProfile?.(viewer);
    return reply(res,200,{items,...(isKey(profile?.id)?{publicProfileKey:profile.id}:{})});
   }
   const body=method==='POST'?await parseBody(req):null;
   const key=body?body.key:url.searchParams.get('key');
   if(!isKey(key))return reply(res,400,{error:'key'});
   if(body&&!ACTIONS.has(body.action))return reply(res,400,{error:'action'});
   if(body&&Object.keys(body).some(k=>!['key','action',...(body.action==='view'?['watchedSeconds']:[])].includes(k)))return reply(res,400,{error:'invalid'});
   if(body?.action==='view'&&(!Number.isFinite(body.watchedSeconds)||body.watchedSeconds<WATCH_SECONDS||body.watchedSeconds>86400))return reply(res,400,{error:'watch_time',minimumSeconds:WATCH_SECONDS});
   const viewer=await user(req);
   if(body&&!viewer)return reply(res,401,{error:'auth'});
   const eligible=await publicKeys();
   if(!eligible.has(key))return reply(res,404,{error:'not_found'});
   await init();
   await prune();
   let extra={};
   if(body){
    if(!await rate(viewer))return reply(res,429,{error:'rate'},{'Retry-After':'60'});
    if(body.action==='start'){await start(key,viewer);extra.minimumSeconds=WATCH_SECONDS;}
    if(body.action==='view')extra=await countView(key,viewer);
    if(body.action==='repost'||body.action==='unrepost'){
     const profile=body.action==='repost'?await ensurePublicProfile?.(viewer):null;
     await changeRepost(key,viewer,body.action==='repost');
     if(isKey(profile?.id))extra.publicProfileKey=profile.id;
    }
   }
   const totals=(await readTotals([key],viewer)).get(key)||{views:0,likes:0,comments:0,shares:0,reposted:false};
   return reply(res,200,{...totals,...extra,signedIn:!!viewer});
  }catch(error){
   if([400,401,413,415,503].includes(error?.status)&&['invalid','auth','size','type','unavailable'].includes(error?.error))return reply(res,error.status,{error:error.error});
   console.error('Métricas de vídeo:',error?.code||error?.name||'erro');
   return reply(res,503,{error:'unavailable'});
  }
 }
 return {handle,mine,counts,init,publicReposts};
}

module.exports={createVideoMetrics,WATCH_SECONDS};
