'use strict';

const {createHash,createHmac}=require('node:crypto');

const ROUTE='/api/comunidade/conexoes';
const paths=/^\/api\/comunidade\/conexoes\/?$/;
const PUBLIC=/^[a-f0-9]{32}$/;
const ACCOUNT=/^[1-9]\d{0,17}$/;
const ACTIONS=new Set(['follow','unfollow','request','accept','remove','block','unblock','report']);
const REASONS=new Set(['spam','harassment','unsafe','other']);
const schema=`
 CREATE TABLE IF NOT EXISTS sol_video_public_profiles (
  user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE,
  public_id varchar(32) NOT NULL UNIQUE CHECK (public_id ~ '^[a-f0-9]{32}$'),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
 );
 CREATE TABLE IF NOT EXISTS sol_video_relationships (
  lo bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  hi bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  lo_follows boolean NOT NULL DEFAULT false,
  hi_follows boolean NOT NULL DEFAULT false,
  lo_blocks boolean NOT NULL DEFAULT false,
  hi_blocks boolean NOT NULL DEFAULT false,
  requested_by bigint,
  friends boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(lo,hi),
  CHECK (lo<hi AND (requested_by IS NULL OR requested_by IN (lo,hi))),
  CHECK (NOT friends OR requested_by IS NULL),
  CHECK (NOT (lo_blocks OR hi_blocks) OR (NOT lo_follows AND NOT hi_follows AND NOT friends AND requested_by IS NULL))
 );
 CREATE INDEX IF NOT EXISTS sol_video_relationships_hi ON sol_video_relationships(hi,lo);
 CREATE TABLE IF NOT EXISTS sol_video_relationship_budget (
  user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE,
  minute_reset timestamptz NOT NULL,
  minute_uses smallint NOT NULL CHECK (minute_uses BETWEEN 1 AND 20),
  day_reset timestamptz NOT NULL,
  day_uses smallint NOT NULL CHECK (day_uses BETWEEN 1 AND 100)
 );
 CREATE TABLE IF NOT EXISTS sol_video_user_reports (
  reporter bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  reported bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('spam','harassment','unsafe','other')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  closed_at timestamptz,
  PRIMARY KEY(reporter,reported),
  CHECK(reporter<>reported)
 );
 CREATE INDEX IF NOT EXISTS sol_video_user_reports_open ON sol_video_user_reports(reported,created_at) WHERE closed_at IS NULL;
 CREATE INDEX IF NOT EXISTS sol_video_user_reports_target ON sol_video_user_reports(reported);
`;

const q=(text,values=[])=>({text,values,query_timeout:5000});
const fail=(status,explanation)=>Object.assign(new Error(explanation),{status,publicReason:explanation});
const account=id=>(typeof id==='string'||typeof id==='bigint'||Number.isSafeInteger(id))&&ACCOUNT.test(String(id))?String(id):null;
const publicID=id=>typeof id==='string'&&PUBLIC.test(id)?id:null;
function face(id){return publicID(id)?{id,label:'Membro '+id.slice(0,8).toUpperCase()}:null;}
function axes(viewer,target){
 const low=BigInt(viewer)<BigInt(target);
 return {low,lo:low?viewer:target,hi:low?target:viewer};
}
const blank=()=>({lo_follows:false,hi_follows:false,lo_blocks:false,hi_blocks:false,requested_by:null,friends:false});

function personalize(row,viewer){
 const profile=face(row.public_id);
 if(!profile)return null;
 const low=String(row.lo)===viewer;
 const blocks=low?row.lo_blocks:row.hi_blocks, blocked=low?row.hi_blocks:row.lo_blocks;
 if(blocks||blocked)return null;
 return {...profile,following:(low?row.lo_follows:row.hi_follows)===true,
  followsMe:(low?row.hi_follows:row.lo_follows)===true,
  friend:row.friends===true?'accepted':!row.requested_by?'none':String(row.requested_by)===viewer?'sent':'received'};
}

function transition(previous,viewer,target,action){
 const {low,lo,hi}=axes(viewer,target);
 const row={...blank(),...previous,lo,hi};
 const ownBlock=low?'lo_blocks':'hi_blocks',otherBlock=low?'hi_blocks':'lo_blocks';
 const ownFollow=low?'lo_follows':'hi_follows';
 if(action==='block'){
  row[ownBlock]=true;
  row.lo_follows=false;row.hi_follows=false;row.friends=false;row.requested_by=null;
 }else if(action==='unblock'){
  row[ownBlock]=false;
 }else{
  if(row[ownBlock]||row[otherBlock])throw fail(404,'not_found');
  if(action==='follow'||action==='unfollow')row[ownFollow]=action==='follow';
  else if(action==='request'&&!row.friends){
   if(row.requested_by&&String(row.requested_by)!==viewer)throw fail(409,'incoming');
   row.requested_by=viewer;
  }else if(action==='accept'&&!row.friends){
   if(!row.requested_by||String(row.requested_by)!==target)throw fail(409,'request_missing');
   row.friends=true;row.requested_by=null;
  }else if(action==='remove'){
   row.friends=false;row.requested_by=null;
  }
 }
 return row;
}
function output(res,code,body,more={}){
 res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie','X-Robots-Tag':'noindex',...more});
 return res.end(JSON.stringify(body));
}
async function readBody(req){
 if(String(req.headers['content-type']||'').split(';',1)[0].trim().toLowerCase()!=='application/json')throw fail(415,'type');
 if(Number(req.headers['content-length']||0)>1024){req.resume?.();throw fail(413,'size');}
 const source=typeof req.iterator==='function'?req.iterator({destroyOnReturn:false}):req;
 let length=0;
 const buffers=[];
 for await(const part of source){
  const chunk=Buffer.isBuffer(part)?part:Buffer.from(part);
  length+=chunk.length;
  if(length>1024){req.resume?.();throw fail(413,'size');}
  buffers.push(chunk);
 }
 try{
  const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(buffers)));
  if(x&&typeof x==='object'&&!Array.isArray(x))return x;
 }catch{}
 throw fail(400,'invalid');
}

function createRelationships({pool,currentUser,ensureUsersSchema,isAdmin,origin='https://muriloarts.art',profileSecret=process.env.VIDEO_RELATIONSHIP_SECRET,
 log=(where,e)=>console.error('Conexões de vídeo:',where,e?.code||e?.name||'erro')}={}){
 const trusted=new URL(origin);
 const canonical=trusted.origin;
 const secret=typeof profileSecret==='string'&&/^[a-f0-9]{64}$/i.test(profileSecret)?Buffer.from(profileSecret,'hex'):null;
 const enabled=trusted.protocol==='https:'&&!!secret&&!!pool&&typeof currentUser==='function'&&typeof ensureUsersSchema==='function';
 function authorPublicKey(id){
  const decoded=account(id);
  return decoded&&secret?createHmac('sha256',secret).update('murilo-video-profile-v1:'+decoded).digest('hex').slice(0,32):null;
 }
 let ready;
 const query=(text,values)=>pool.query(q(text,values));
 function init(){
  if(!enabled)return Promise.reject(fail(503,'unavailable'));
  if(!ready)ready=Promise.resolve().then(()=>ensureUsersSchema()).then(()=>query(schema)).catch(e=>{ready=undefined;throw e;});
  return ready;
 }
 async function identity(id){
  // The caller must pass the authenticated account, or an account whose works
  // are intentionally public. Only a public opaque alias is returned.
  const owner=account(id), code=authorPublicKey(owner);
  if(!enabled||!owner||!code)return null;
  await init();
  const existing=(await query('SELECT public_id FROM sol_video_public_profiles WHERE user_id=$1',[owner])).rows[0];
  if(existing)return existing.public_id===code?face(code):null;
  const changed=(await query(`INSERT INTO sol_video_public_profiles(user_id,public_id)
    SELECT id,$2 FROM sol_users WHERE id=$1 ON CONFLICT(user_id) DO NOTHING RETURNING public_id`,[owner,code])).rows[0];
  if(changed)return changed.public_id===code?face(code):null;
  const raced=(await query('SELECT public_id FROM sol_video_public_profiles WHERE user_id=$1',[owner])).rows[0];
  return raced?.public_id===code?face(code):null;
 }
 async function budget(viewer){
  const ok=await query(`WITH clocks AS (SELECT clock_timestamp() AS n)
   INSERT INTO sol_video_relationship_budget(user_id,minute_reset,minute_uses,day_reset,day_uses)
    SELECT $1,n+interval '1 minute',1,n+interval '24 hours',1 FROM clocks
   ON CONFLICT(user_id) DO UPDATE SET
    minute_reset=CASE WHEN sol_video_relationship_budget.minute_reset<=EXCLUDED.minute_reset-interval '1 minute' THEN EXCLUDED.minute_reset ELSE sol_video_relationship_budget.minute_reset END,
    minute_uses=CASE WHEN sol_video_relationship_budget.minute_reset<=EXCLUDED.minute_reset-interval '1 minute' THEN 1 ELSE sol_video_relationship_budget.minute_uses+1 END,
    day_reset=CASE WHEN sol_video_relationship_budget.day_reset<=EXCLUDED.day_reset-interval '24 hours' THEN EXCLUDED.day_reset ELSE sol_video_relationship_budget.day_reset END,
    day_uses=CASE WHEN sol_video_relationship_budget.day_reset<=EXCLUDED.day_reset-interval '24 hours' THEN 1 ELSE sol_video_relationship_budget.day_uses+1 END
   WHERE (sol_video_relationship_budget.minute_reset<=EXCLUDED.minute_reset-interval '1 minute' OR sol_video_relationship_budget.minute_uses<20)
    AND (sol_video_relationship_budget.day_reset<=EXCLUDED.day_reset-interval '24 hours' OR sol_video_relationship_budget.day_uses<100)
   RETURNING user_id`,[viewer]);
  if(ok.rowCount!==1)throw fail(429,'rate');
 }
 async function getView(viewer,me,selected){
  const list=query(`SELECT r.lo,r.hi,r.lo_follows,r.hi_follows,r.lo_blocks,r.hi_blocks,r.requested_by,r.friends,p.public_id
    FROM sol_video_relationships r JOIN sol_video_public_profiles p
     ON p.user_id=CASE WHEN r.lo=$1 THEN r.hi ELSE r.lo END
    WHERE (r.lo=$1 OR r.hi=$1) AND NOT r.lo_blocks AND NOT r.hi_blocks
    ORDER BY r.friends DESC,(r.requested_by IS NOT NULL) DESC,r.updated_at DESC LIMIT 100`,[viewer]);
  const blocks=query(`SELECT p.public_id
    FROM sol_video_relationships r JOIN sol_video_public_profiles p
     ON p.user_id=CASE WHEN r.lo=$1 THEN r.hi ELSE r.lo END
    WHERE (r.lo=$1 AND r.lo_blocks) OR (r.hi=$1 AND r.hi_blocks)
    ORDER BY r.updated_at DESC LIMIT 100`,[viewer]);
  const selection=selected&&selected!==me.id?query(`SELECT p.public_id,r.lo,r.hi,r.lo_follows,r.hi_follows,r.lo_blocks,r.hi_blocks,r.requested_by,r.friends
    FROM sol_video_public_profiles p LEFT JOIN sol_video_relationships r
     ON r.lo=least($1::bigint,p.user_id) AND r.hi=greatest($1::bigint,p.user_id)
    WHERE p.public_id=$2`,[viewer,selected]):Promise.resolve({rows:[]});
  const [direct,blocked,target]=await Promise.all([list,blocks,selection]);
  return {me,relationships:direct.rows.map(r=>personalize(r,viewer)).filter(Boolean),
   blocked:blocked.rows.map(r=>face(r.public_id)).filter(Boolean),...(selected?{selected:target.rows[0]?personalize(target.rows[0],viewer):null}:{})};
 }
 async function mutate(viewer,id,action,reason){
  const target=account((await query('SELECT user_id FROM sol_video_public_profiles WHERE public_id=$1',[id])).rows[0]?.user_id);
  if(!target)throw fail(404,'not_found');
  if(target===viewer)throw fail(400,'self');
  if(action==='report'){
   await query(`INSERT INTO sol_video_user_reports(reporter,reported,reason) VALUES($1,$2,$3)
    ON CONFLICT(reporter,reported) DO UPDATE SET reason=EXCLUDED.reason,created_at=EXCLUDED.created_at,closed_at=NULL
    WHERE sol_video_user_reports.closed_at<clock_timestamp()-interval '30 days'`,[viewer,target,reason]);
   return;
  }
  const {lo,hi}=axes(viewer,target);
  const lock=createHash('sha256').update('murilo-video-relations-v1/'+lo+'/'+hi).digest().readBigInt64BE(0).toString();
  const conn=await pool.connect();
  try{
   await conn.query(q('BEGIN'));
   await conn.query(q('SELECT pg_advisory_xact_lock($1::bigint)',[lock]));
   const previous=(await conn.query(q(`SELECT lo_follows,hi_follows,lo_blocks,hi_blocks,requested_by,friends
     FROM sol_video_relationships WHERE lo=$1 AND hi=$2`,[lo,hi]))).rows[0];
   const state=transition(previous,viewer,target,action);
   if(state.lo_follows||state.hi_follows||state.lo_blocks||state.hi_blocks||state.requested_by||state.friends){
    await conn.query(q(`INSERT INTO sol_video_relationships(lo,hi,lo_follows,hi_follows,lo_blocks,hi_blocks,requested_by,friends)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(lo,hi) DO UPDATE SET
      lo_follows=EXCLUDED.lo_follows,hi_follows=EXCLUDED.hi_follows,lo_blocks=EXCLUDED.lo_blocks,hi_blocks=EXCLUDED.hi_blocks,
      requested_by=EXCLUDED.requested_by,friends=EXCLUDED.friends,updated_at=clock_timestamp()`,
     [lo,hi,state.lo_follows,state.hi_follows,state.lo_blocks,state.hi_blocks,state.requested_by,state.friends]));
   }else if(previous){
    await conn.query(q('DELETE FROM sol_video_relationships WHERE lo=$1 AND hi=$2',[lo,hi]));
   }
   await conn.query(q('COMMIT'));
  }catch(e){try{await conn.query(q('ROLLBACK'));}catch{}throw e;}
  finally{conn.release();}
 }
 async function handle(req,res,url){
  const method=req.method;
  if(!paths.test(url?.pathname||''))return output(res,404,{error:'not_found'});
  if(!['GET','POST'].includes(method))return output(res,405,{error:'method'},{Allow:'GET, POST'});
  if(method==='POST'&&(req.headers.origin!==canonical||req.headers['sec-fetch-site']==='cross-site')){
   req.resume?.();
   return output(res,403,{error:'origin'});
  }
  if(!enabled)return output(res,503,{error:'unavailable'});
  try{
   const viewer=account((await currentUser(req))?.id);
   if(!viewer){req.resume?.();return output(res,401,{error:'auth'});}
   let id;
   if(method==='POST'){
    const input=await readBody(req);
    id=publicID(input.id);
    if(!id||!ACTIONS.has(input.action)||Object.keys(input).some(k=>!['id','action','reason'].includes(k)))throw fail(400,'invalid');
    const reason=input.reason===undefined?'other':input.reason;
    if(input.action==='report'?!REASONS.has(reason):input.reason!==undefined)throw fail(400,'invalid');
    await init();await budget(viewer);
    await mutate(viewer,id,input.action,reason);
   }else{
    const idRaw=url.searchParams.get('id');id=publicID(idRaw);
    if(idRaw!==null&&!id)throw fail(400,'invalid');
   }
   const me=await identity(viewer);
   if(!me)throw fail(401,'auth');
   return output(res,200,await getView(viewer,me,id));
  }catch(e){
   if(res.destroyed||req.aborted)return;
   if(e?.publicReason)return output(res,e.status,{error:e.publicReason},e.status===429?{'Retry-After':'60'}:{});
   log('api',e);
   return output(res,503,{error:'unavailable'});
  }
 }
 async function blockedAuthorKeys(req){
  if(!enabled)return new Set();
  const viewer=account((await currentUser(req))?.id);
  if(!viewer)return new Set();
  await init();
  const found=await query(`SELECT p.public_id
    FROM sol_video_relationships r JOIN sol_video_public_profiles p
     ON p.user_id=CASE WHEN r.lo=$1 THEN r.hi ELSE r.lo END
    WHERE (r.lo=$1 OR r.hi=$1) AND (r.lo_blocks OR r.hi_blocks)`,[viewer]);
  return new Set(found.rows.map(row=>publicID(row.public_id)).filter(Boolean));
 }
 async function feedAudience(req,{selected=null,following=false,friends=false,inbox=false,own=false}={}){
  const unavailable={signedIn:false,me:null,profile:null,followingKeys:new Set(),friendKeys:new Set(),incoming:[],blocked:new Set()};
  if(!enabled)return unavailable;
  const viewer=account((await currentUser(req))?.id);
  if(!viewer&&!selected)return unavailable;
  await init();
  const me=viewer&&own?await identity(viewer):null;
  const target=publicID(selected)||me?.id;
  const relations=viewer?query(`SELECT p.public_id,(r.lo_blocks OR r.hi_blocks) AS blocked,
       CASE WHEN r.lo=$1 THEN r.lo_follows ELSE r.hi_follows END AS following,r.friends,
       (r.requested_by IS NOT NULL AND r.requested_by<>$1) AS incoming
    FROM sol_video_relationships r JOIN sol_video_public_profiles p
     ON p.user_id=CASE WHEN r.lo=$1 THEN r.hi ELSE r.lo END
    WHERE (r.lo=$1 OR r.hi=$1) AND ((r.lo_blocks OR r.hi_blocks) OR
       ($2::boolean AND ((r.lo=$1 AND r.lo_follows) OR (r.hi=$1 AND r.hi_follows))) OR
       ($3::boolean AND r.friends) OR ($4::boolean AND r.requested_by IS NOT NULL AND r.requested_by<>$1))`,[viewer,following,friends,inbox]):Promise.resolve({rows:[]});
  const metric=target?query(`SELECT p.public_id, (
    SELECT count(*)::int FROM sol_video_relationships r
     WHERE (r.lo=p.user_id AND r.hi_follows) OR (r.hi=p.user_id AND r.lo_follows)) AS followers, (
    SELECT count(*)::int FROM sol_video_relationships r
     WHERE (r.lo=p.user_id AND r.lo_follows) OR (r.hi=p.user_id AND r.hi_follows)) AS following
    FROM sol_video_public_profiles p WHERE p.public_id=$1`,[target]):Promise.resolve({rows:[]});
  const [edges,metrics]=await Promise.all([relations,metric]);
  const blocked=new Set(edges.rows.filter(r=>r.blocked===true).map(r=>r.public_id).filter(publicID));
  const followingKeys=new Set(edges.rows.filter(r=>r.following===true&&!blocked.has(r.public_id)).map(r=>r.public_id).filter(publicID));
  const friendKeys=new Set(edges.rows.filter(r=>r.friends===true&&!blocked.has(r.public_id)).map(r=>r.public_id).filter(publicID));
  const incoming=edges.rows.filter(r=>r.incoming===true&&!blocked.has(r.public_id)).map(r=>face(r.public_id)).filter(Boolean);
  const row=metrics.rows[0];
  const profile=row&&!blocked.has(row.public_id)?{id:row.public_id,isOwner:!!viewer&&authorPublicKey(viewer)===row.public_id,followers:Number(row.followers)||0,following:Number(row.following)||0}:null;
  return {signedIn:!!viewer,me,profile,blocked,followingKeys,friendKeys,incoming};
 }
 async function ownerGate(req){
  if(typeof isAdmin!=='function'||(await isAdmin(req))!==true)throw fail(403,'forbidden');
  await init();
 }
 async function pendingReports(req){
  await ownerGate(req);
  const rows=(await query(`SELECT p.public_id,count(*)::int AS reports,min(r.created_at) AS oldest,
    array_agg(DISTINCT r.reason ORDER BY r.reason) AS reasons
    FROM sol_video_user_reports r JOIN sol_video_public_profiles p ON p.user_id=r.reported
    WHERE r.closed_at IS NULL GROUP BY p.public_id ORDER BY min(r.created_at) LIMIT 100`)).rows;
  return rows.map(r=>({...face(r.public_id),reports:Number(r.reports)||0,oldest:r.oldest,reasons:r.reasons.filter(reason=>REASONS.has(reason))}));
 }
 async function closeReport(req,id){
  await ownerGate(req);
  if(req.method!=='POST'||req.headers.origin!==canonical||req.headers['sec-fetch-site']==='cross-site')throw fail(403,'origin');
  if(!publicID(id))throw fail(400,'invalid');
  return (await query(`UPDATE sol_video_user_reports r SET closed_at=clock_timestamp() FROM sol_video_public_profiles p
    WHERE p.public_id=$1 AND p.user_id=r.reported AND r.closed_at IS NULL`,[id])).rowCount;
 }
 return {handle,paths,init,enabled,authorPublicKey,identity,blockedAuthorKeys,feedAudience,pendingReports,closeReport};
}
module.exports={createRelationships,ROUTE,paths,transition};
