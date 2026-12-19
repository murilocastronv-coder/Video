'use strict';

const KEY=/^[a-f0-9]{32}$/;
const ID=/^[1-9][0-9]{0,17}$/;
const MAX_BODY_BYTES=2048;
const REACTIONS=new Set(['like','dislike','smile','love','laugh','wow','fire','clap']);
const SQL=`
 CREATE TABLE IF NOT EXISTS sol_catalog_reactions (
  work_key varchar(32) NOT NULL,
  user_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  reaction text NOT NULL CHECK (reaction IN ('like','dislike','smile','love','laugh','wow','fire','clap')),
  PRIMARY KEY(work_key,user_id)
 );
 DO $$ BEGIN
  PERFORM pg_advisory_xact_lock(613286978);
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='sol_catalog_reactions'::regclass
    AND conname='sol_catalog_reactions_reaction_check' AND pg_get_constraintdef(oid) LIKE '%clap%') THEN
   ALTER TABLE sol_catalog_reactions DROP CONSTRAINT IF EXISTS sol_catalog_reactions_reaction_check;
   ALTER TABLE sol_catalog_reactions ADD CONSTRAINT sol_catalog_reactions_reaction_check
     CHECK (reaction IN ('like','dislike','smile','love','laugh','wow','fire','clap'));
  END IF;
 END $$;
 CREATE TABLE IF NOT EXISTS sol_catalog_comments (
  id bigserial PRIMARY KEY,
  work_key varchar(32) NOT NULL,
  user_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 400),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
 );
 CREATE INDEX IF NOT EXISTS sol_catalog_comments_feed ON sol_catalog_comments(work_key,status,id DESC);
 CREATE INDEX IF NOT EXISTS sol_catalog_comments_by_user ON sol_catalog_comments(user_id,work_key,id DESC);
 CREATE INDEX IF NOT EXISTS sol_catalog_reactions_by_user ON sol_catalog_reactions(user_id);
 CREATE TABLE IF NOT EXISTS sol_catalog_comment_limits (
  user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE,
  window_since timestamptz NOT NULL,
  used smallint NOT NULL CHECK (used BETWEEN 1 AND 5)
 );
 CREATE TABLE IF NOT EXISTS sol_catalog_comment_reports (
  comment_id bigint NOT NULL REFERENCES sol_catalog_comments(id) ON DELETE CASCADE,
  reporter_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(comment_id,reporter_id)
 );
 CREATE INDEX IF NOT EXISTS sol_catalog_comment_reports_by_user ON sol_catalog_comment_reports(reporter_id);
 CREATE TABLE IF NOT EXISTS sol_catalog_comment_blocks (
  viewer_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  blocked_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(viewer_id,blocked_id),
  CHECK (viewer_id<>blocked_id)
 );
 CREATE INDEX IF NOT EXISTS sol_catalog_comment_blocks_blocked ON sol_catalog_comment_blocks(blocked_id);
`;

function reply(res,status,data,extra={}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex',...extra});
 return res.end(JSON.stringify(data));
}

function parseId(id){
 return (typeof id==='string'||typeof id==='bigint'||Number.isSafeInteger(id))&&ID.test(String(id))?String(id):null;
}
function cleanComment(raw){
 if(typeof raw!=='string')return null;
 const msg=raw.normalize('NFKC').trim();
 if(!msg||[...msg].length>400||/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/u.test(msg))return null;
 if(/\b(?:[a-z][a-z0-9+.-]*:\/\/|www\.|mailto:)|@\s*[\w-]+(?:\.[\w-]+)+|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?=\b|\/)/iu.test(msg))return null;
 if(/\+?\d(?:[ ().-]*\d){6,}/.test(msg))return null;
 return msg;
}

async function parseBody(req){
 if(String(req.headers['content-type']||'').split(';',1)[0].trim().toLowerCase()!=='application/json')throw {status:415,error:'type'};
 if(Number(req.headers['content-length']||0)>MAX_BODY_BYTES)throw {status:413,error:'size'};
 const chunks=[];
 let size=0;
 const source=typeof req.iterator==='function'?req.iterator({destroyOnReturn:false}):req;
 for await(const part of source){
  const chunk=Buffer.isBuffer(part)?part:Buffer.from(part);
  size+=chunk.length;
  if(size>MAX_BODY_BYTES){req.resume?.();throw {status:413,error:'size'};}
  chunks.push(chunk);
 }
 try{
  const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
  if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))return parsed;
 }catch{}
 throw {status:400,error:'invalid'};
}

function createSocial({pool,currentUser,ensureUsersSchema,origin='https://muriloarts.art',availableKeys,isAdmin}={}){
 const trustedOrigin=new URL(origin).origin;
 const query=(text,values=[])=>pool.query({text,values,query_timeout:3500});
 let initialized;
 function init(){
  if(!initialized)initialized=Promise.resolve().then(()=>ensureUsersSchema?.()).then(()=>query(SQL)).catch(e=>{initialized=undefined;throw e;});
  return initialized;
 }
 async function view(workKey,viewer,moderator){
  const [reactions, comments]=await Promise.all([
   query(`SELECT reaction,count(*)::int AS count,coalesce(bool_or(user_id=$2::bigint),false) AS mine
    FROM sol_catalog_reactions WHERE work_key=$1 GROUP BY reaction`,[workKey,viewer]),
   query(`SELECT id,body,created_at,status,mine,
    EXISTS(SELECT 1 FROM sol_catalog_comment_reports r WHERE r.comment_id=shown.id AND r.reporter_id=$2::bigint) AS reported,
    CASE WHEN $3::boolean THEN (SELECT count(*)::int FROM sol_catalog_comment_reports r WHERE r.comment_id=shown.id) ELSE NULL END AS reports
    FROM (
    (SELECT c.id,c.body,c.created_at,c.status,coalesce(c.user_id=$2::bigint,false) AS mine FROM sol_catalog_comments c
     WHERE c.work_key=$1 AND c.status='approved'
       AND NOT EXISTS (SELECT 1 FROM sol_catalog_comment_blocks b WHERE b.viewer_id=$2::bigint AND b.blocked_id=c.user_id)
       AND NOT ($3::boolean AND EXISTS(SELECT 1 FROM sol_catalog_comment_reports r WHERE r.comment_id=c.id))
     ORDER BY c.id DESC LIMIT 50)
    UNION ALL
    (SELECT c.id,c.body,c.created_at,c.status,coalesce(c.user_id=$2::bigint,false) AS mine FROM sol_catalog_comments c
     WHERE c.work_key=$1 AND ((c.status='pending' AND ($3::boolean OR c.user_id=$2::bigint))
       OR ($3::boolean AND c.status='approved' AND EXISTS(SELECT 1 FROM sol_catalog_comment_reports r WHERE r.comment_id=c.id)))
     ORDER BY c.id DESC LIMIT 60)
   ) AS shown ORDER BY id DESC`,[workKey,viewer,moderator])
  ]);
  const counts=Object.fromEntries([...REACTIONS].map(reaction=>[reaction,0]));
  let myReaction=null;
  for(const row of reactions.rows)if(REACTIONS.has(row.reaction)){
   counts[row.reaction]=Number(row.count)||0;
   if(row.mine===true)myReaction=row.reaction;
  }
  return {counts,myReaction,comments:comments.rows.filter(row=>row.status==='approved'||row.status==='pending'&&(moderator||row.mine===true)).map(row=>({
   id:String(row.id),body:row.body,createdAt:row.created_at,mine:row.mine===true,status:row.status,reported:row.reported===true,
   canBlock:!!viewer&&row.mine!==true&&row.status==='approved',...(moderator&&Number(row.reports)>0?{reports:Number(row.reports)}:{})
  })),moderator,signedIn:!!viewer};
 }
 async function handle(req,res,url){
  const method=req.method;
  if(method!=='GET'&&method!=='POST')return reply(res,405,{error:'method'},{Allow:'GET, POST'});
  if(method==='POST'&&(req.headers.origin!==trustedOrigin||req.headers['sec-fetch-site']==='cross-site'))return reply(res,403,{error:'origin'});
  if(!pool)return reply(res,503,{error:'unavailable'});
  try{
   const body=method==='POST'?await parseBody(req):null;
   const workKey=method==='GET'?url.searchParams.get('key'):body.key;
   if(typeof workKey!=='string'||!KEY.test(workKey))return reply(res,400,{error:'key'});
   const action=body?.action;
   if(body&&!['react','comment','delete','review','report','block','unblock'].includes(action))return reply(res,400,{error:'action'});
   const viewer=parseId((typeof currentUser==='function'?await currentUser(req):null)?.id);
   const moderator=typeof isAdmin==='function'&&(await isAdmin(req))===true;
   if(body&&!viewer&&!(moderator&&(action==='review'||action==='delete')))return reply(res,401,{error:'auth'});
   if(action==='review'&&!moderator)return reply(res,403,{error:'forbidden'});
   const publicKeys=await availableKeys?.();
   if(!(publicKeys instanceof Set))return reply(res,503,{error:'unavailable'});
   if(!publicKeys.has(workKey))return reply(res,404,{error:'not_found'});
   let comment,commentId,decision;
   if(action==='react'&&body.reaction!==null&&!REACTIONS.has(body.reaction))return reply(res,400,{error:'reaction'});
   if(action==='comment'&&body.accepted!==true)return reply(res,400,{error:'acceptance'});
   if(action==='comment'&&!(comment=cleanComment(body.body)))return reply(res,400,{error:'comment'});
   if(['delete','review','report','block','unblock'].includes(action)&&!(commentId=parseId(body.id)))return reply(res,400,{error:'id'});
   if(action==='review'&&!['approve','hide'].includes(decision=body.decision))return reply(res,400,{error:'decision'});
   await init();
   if(action==='react'){
    if(body.reaction===null)await query('DELETE FROM sol_catalog_reactions WHERE work_key=$1 AND user_id=$2',[workKey,viewer]);
    else await query(`INSERT INTO sol_catalog_reactions(work_key,user_id,reaction) VALUES($1,$2,$3)
     ON CONFLICT(work_key,user_id) DO UPDATE SET reaction=EXCLUDED.reaction`,[workKey,viewer,body.reaction]);
   }else if(action==='comment'){
    const result=await query(`WITH allowed AS (
     INSERT INTO sol_catalog_comment_limits(user_id,window_since,used) VALUES($2,now(),1)
     ON CONFLICT(user_id) DO UPDATE SET
       window_since=CASE WHEN sol_catalog_comment_limits.window_since<=now()-interval '15 minutes' THEN now() ELSE sol_catalog_comment_limits.window_since END,
       used=CASE WHEN sol_catalog_comment_limits.window_since<=now()-interval '15 minutes' THEN 1 ELSE sol_catalog_comment_limits.used+1 END
     WHERE sol_catalog_comment_limits.window_since<=now()-interval '15 minutes' OR sol_catalog_comment_limits.used<5
     RETURNING user_id
    ) INSERT INTO sol_catalog_comments(work_key,user_id,body) SELECT $1,user_id,$3 FROM allowed RETURNING id`,[workKey,viewer,comment]);
    if(result.rowCount!==1)return reply(res,429,{error:'rate'},{'Retry-After':'900'});
   }else if(action==='report'){
    const result=await query(`WITH target AS (
     SELECT c.id FROM sol_catalog_comments c WHERE c.id=$1 AND c.work_key=$2 AND c.status='approved' AND c.user_id<>$3::bigint
    ), made AS (
     INSERT INTO sol_catalog_comment_reports(comment_id,reporter_id)
      SELECT id,$3 FROM target ON CONFLICT(comment_id,reporter_id) DO NOTHING RETURNING comment_id
    ) SELECT EXISTS(SELECT 1 FROM target) AS found`,[commentId,workKey,viewer]);
    if(result.rows[0]?.found!==true)return reply(res,404,{error:'not_found'});
   }else if(action==='block'){
    const result=await query(`WITH target AS (
     SELECT c.user_id FROM sol_catalog_comments c WHERE c.id=$1 AND c.work_key=$2 AND c.status='approved' AND c.user_id<>$3::bigint
    ), made AS (
     INSERT INTO sol_catalog_comment_blocks(viewer_id,blocked_id)
      SELECT $3,user_id FROM target ON CONFLICT(viewer_id,blocked_id) DO NOTHING RETURNING blocked_id
    ) SELECT EXISTS(SELECT 1 FROM target) AS found`,[commentId,workKey,viewer]);
    if(result.rows[0]?.found!==true)return reply(res,404,{error:'not_found'});
   }else if(action==='unblock'){
    await query(`DELETE FROM sol_catalog_comment_blocks b USING sol_catalog_comments c
     WHERE c.id=$1 AND c.work_key=$2 AND c.user_id=b.blocked_id AND b.viewer_id=$3`,[commentId,workKey,viewer]);
   }else if(action==='delete'){
    const result=await query(`DELETE FROM sol_catalog_comments WHERE id=$1 AND work_key=$2 AND ($4::boolean OR user_id=$3::bigint)`,[commentId,workKey,viewer,moderator]);
    if(result.rowCount!==1)return reply(res,404,{error:'not_found'});
   }else if(action==='review'){
    const result=await query(`UPDATE sol_catalog_comments SET status=$3 WHERE id=$1 AND work_key=$2
     AND (($3='approved' AND status='pending') OR ($3='hidden' AND status IN ('pending','approved')))`,[commentId,workKey,decision==='approve'?'approved':'hidden']);
    if(result.rowCount!==1)return reply(res,404,{error:'not_found'});
   }
   return reply(res,200,await view(workKey,viewer,moderator));
  }catch(e){
   if(e?.status&&['type','size','invalid'].includes(e?.error))return reply(res,e.status,{error:e.error});
   console.error('Interações do catálogo:',e?.code||e?.name||'erro');
   return reply(res,503,{error:'unavailable'});
  }
 }
 async function pendingKeys(req){
  if(typeof isAdmin!=='function'||(await isAdmin(req))!==true)throw Object.assign(new Error('forbidden'),{status:403});
  if(!pool)throw Object.assign(new Error('unavailable'),{status:503});
  const valid=await availableKeys?.();
  if(!(valid instanceof Set))throw Object.assign(new Error('unavailable'),{status:503});
  const keys=[...valid].filter(k=>typeof k==='string'&&KEY.test(k));
  if(!keys.length)return [];
  await init();
  const result=await query(`SELECT c.work_key AS key,count(*)::int AS count FROM sol_catalog_comments c
   WHERE c.work_key=ANY($1::varchar[])
    AND (c.status='pending' OR (c.status='approved' AND EXISTS(SELECT 1 FROM sol_catalog_comment_reports r WHERE r.comment_id=c.id)))
   GROUP BY c.work_key ORDER BY min(c.id) LIMIT 100`,[keys]);
  return result.rows.map(row=>({key:row.key,count:Number(row.count)||0}));
 }
 return {handle,pendingKeys,init};
}

module.exports={createSocial};
