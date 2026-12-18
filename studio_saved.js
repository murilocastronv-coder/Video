'use strict';
const KEY=/^[a-f0-9]{32}$/, MAX=200, LIMIT=2048;
const LIST='SELECT entry_key FROM sol_catalog_saved WHERE user_id = $1 ORDER BY saved_at DESC, entry_key ASC LIMIT 200';
const CREATE=`CREATE TABLE IF NOT EXISTS sol_catalog_saved (
user_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
entry_key text NOT NULL CHECK (entry_key ~ '^[a-f0-9]{32}$'),
saved_at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(user_id,entry_key))`;
const errors={400:'invalid',401:'auth',403:'origin',404:'missing',405:'method',409:'capacity',413:'size',415:'type',503:'unavailable'};
function reply(res,status,data={error:errors[status]}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',Vary:'Cookie','X-Content-Type-Options':'nosniff',...(status===405?{Allow:'GET, POST'}:{})});
 res.end(JSON.stringify(data));
}
async function body(req){
 let size=0;const chunks=[];
 for await(const v of req.iterator({destroyOnReturn:false})){
  const b=Buffer.isBuffer(v)?v:Buffer.from(v);size+=b.length;if(size>LIMIT){req.resume();throw 413;}chunks.push(b);
 }
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{throw 400;}
}
function createSaved({pool,currentUser,ensureUsersSchema,origin='https://muriloarts.art',availableKeys}){
 let init;
 function schema(){if(!pool)return Promise.reject(new Error('Unavailable'));if(!init)init=Promise.resolve().then(ensureUsersSchema).then(()=>pool.query(CREATE)).catch(e=>{init=null;throw e;});return init;}
 const userId=value=>{const id=typeof value==='string'||typeof value==='bigint'||(typeof value==='number'&&Number.isSafeInteger(value))?String(value):'';return /^[1-9]\d{0,18}$/.test(id)&&BigInt(id)<=9223372036854775807n?id:null;};
 async function keys(db,id){return (await db.query(LIST,[id])).rows.map(r=>r.entry_key);}
 async function list(value){const id=userId(value);if(!id)throw new TypeError('Invalid user');await schema();return keys(pool,id);}
 async function write(id,key,saved){
  await schema();const db=await pool.connect();let open=false,releaseError;
  try{
   await db.query('BEGIN');open=true;await db.query("SET LOCAL statement_timeout = '4s'");
   const lock=await db.query('SELECT id FROM sol_users WHERE id = $1 FOR UPDATE',[id]);if(!lock.rowCount)return {status:401};
   if(saved){const existing=await keys(db,id);if(!existing.includes(key)){if(existing.length>=MAX)return {status:409};await db.query('INSERT INTO sol_catalog_saved (user_id, entry_key) VALUES ($1, $2) ON CONFLICT DO NOTHING',[id,key]);}}
   else await db.query('DELETE FROM sol_catalog_saved WHERE user_id = $1 AND entry_key = $2',[id,key]);
   const result=await keys(db,id);await db.query('COMMIT');open=false;return {status:200,keys:result};
  }finally{if(open)try{await db.query('ROLLBACK');}catch(e){releaseError=e;}db.release(releaseError);}
 }
 async function handle(req,res){
  if(req.method!=='GET'&&req.method!=='POST')return reply(res,405);
  const post=req.method==='POST';
  if(post){
   if(req.headers.origin!==origin||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')){req.resume();return reply(res,403);}
   if(!/^application\/json(?:\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8))?$/i.test(req.headers['content-type']||'')){req.resume();return reply(res,415);}
   if(Number(req.headers['content-length'])>LIMIT){req.resume();return reply(res,413);}
  }
  try{
   if(!pool){if(post)req.resume();return reply(res,503);}
   const id=userId((await currentUser(req))?.id);if(!id){if(post)req.resume();return reply(res,401);}
   if(!post)return reply(res,200,{keys:await list(id)});
   let v;try{v=await body(req);}catch(s){return reply(res,s===413?413:400);}
   if(!v||Array.isArray(v)||typeof v!=='object'||Object.keys(v).length!==2||typeof v.key!=='string'||!KEY.test(v.key)||typeof v.saved!=='boolean')return reply(res,400);
   if(v.saved&&!(await availableKeys()).has(v.key))return reply(res,404);
   const r=await write(id,v.key,v.saved);return r.status===200?reply(res,200,{keys:r.keys}):reply(res,r.status);
  }catch{if(post)req.resume();return reply(res,503);}
 }
 return {handle,list};
}
module.exports={createSaved};
