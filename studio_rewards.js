'use strict';

const apiPath='/api/studio/rewards';
const schedule=Object.freeze([10,10,20,20,30,40,55]);
const timezone='Europe/Paris';
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',calendar:'gregory',numberingSystem:'latn'});
const CREATE=`CREATE TABLE IF NOT EXISTS sol_studio_reward_claims (
 user_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE,
 claim_day date NOT NULL,
 cycle_day smallint NOT NULL CHECK (cycle_day BETWEEN 1 AND 7),
 coins smallint NOT NULL CHECK (coins = (ARRAY[10,10,20,20,30,40,55])[cycle_day]),
 PRIMARY KEY (user_id, claim_day)
)`;
const snapshotSql=`SELECT COALESCE(SUM(r.coins),0)::text AS balance,
 (SELECT TO_CHAR(q.claim_day,'YYYY-MM-DD') FROM sol_studio_reward_claims q WHERE q.user_id=$1 ORDER BY q.claim_day DESC LIMIT 1) AS last_day,
 (SELECT q.cycle_day FROM sol_studio_reward_claims q WHERE q.user_id=$1 ORDER BY q.claim_day DESC LIMIT 1) AS last_slot
 FROM sol_studio_reward_claims r WHERE r.user_id=$1`;
const errors={400:'invalid',401:'auth',403:'origin',405:'method',409:'date_changed',413:'size',415:'type',503:'unavailable'};
const LIMIT=256;
function reply(res,status,data={error:errors[status]}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',Vary:'Cookie','X-Content-Type-Options':'nosniff',...(status===405?{Allow:'GET, POST'}:{})});
 res.end(JSON.stringify(data));
}
function parisDay(now){
 const parts=Object.fromEntries(formatter.formatToParts(now).map(({type,value})=>[type,value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
function previousDay(day){
 const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10);
}
function validDay(v){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
}
function toState(day,row){
 const slot=Number(row.last_slot);
 const last=Number.isInteger(slot)&&slot>=1&&slot<=7?slot:0;
 const claimedToday=last>0&&row.last_day===day;
 const prior=last>0&&row.last_day===previousDay(day);
 const cycleDay=claimedToday?last:prior?last%7+1:1;
 return {day,timezone,balance:String(row.balance),cycleDay,claimedToday,amount:schedule[cycleDay-1]};
}
const userId=v=>{
 const s=(typeof v==='string'||typeof v==='bigint'||(typeof v==='number'&&Number.isSafeInteger(v)))?String(v):'';
 return /^[1-9]\d{0,18}$/.test(s)&&BigInt(s)<=9223372036854775807n?s:null;
};
async function readBody(req){
 const chunks=[];let size=0;
 for await(const v of req.iterator({destroyOnReturn:false})){
  const b=Buffer.isBuffer(v)?v:Buffer.from(v);size+=b.length;
  if(size>LIMIT){req.resume();throw 413;}
  chunks.push(b);
 }
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{throw 400;}
}
function createRewards({pool,currentUser,ensureUsersSchema,origin='https://muriloarts.art',now=()=>new Date()}){
 let init;
 function schema(){
  if(!pool)return Promise.reject(new Error('Unavailable'));
  if(!init)init=Promise.resolve().then(ensureUsersSchema).then(()=>pool.query(CREATE)).catch(e=>{init=null;throw e;});
  return init;
 }
 async function snapshot(db,id,day){
  const row=(await db.query(snapshotSql,[id])).rows[0];return toState(day,row);
 }
 async function getBalance(value){
  const id=userId(value);if(!id)return null;
  try{
   await schema();
   return (await pool.query('SELECT COALESCE(SUM(coins),0)::text AS balance FROM sol_studio_reward_claims WHERE user_id=$1',[id])).rows[0].balance;
  }catch{return null;}
 }
 async function claim(id,expectedDay){
  const db=await pool.connect();let open=false,releaseError;
  try{
   await db.query('BEGIN');open=true;await db.query("SET LOCAL statement_timeout = '4s'");
   // Lock the canonical account row so different workers resolve exactly one sequence per account;
   // a simultaneous account deletion cannot leave a claim behind.
   const lock=await db.query('SELECT id FROM sol_users WHERE id=$1 FOR UPDATE',[id]);if(!lock.rowCount)return {status:401};
   const day=parisDay(now());
   const before=await snapshot(db,id,day);
   if(expectedDay!==day)return {status:409,data:{error:errors[409],state:before}};
   if(before.claimedToday){
    await db.query('COMMIT');open=false;return {status:200,data:{state:before,awarded:0}};
   }
   const result=await db.query('INSERT INTO sol_studio_reward_claims (user_id,claim_day,cycle_day,coins) VALUES ($1,$2::date,$3,$4) ON CONFLICT DO NOTHING RETURNING coins',[id,day,before.cycleDay,before.amount]);
   const after=await snapshot(db,id,day);
   await db.query('COMMIT');open=false;return {status:200,data:{state:after,awarded:result.rows[0]?.coins??0}};
  }finally{if(open)try{await db.query('ROLLBACK');}catch(e){releaseError=e;}db.release(releaseError);}
 }
 async function handle(req,res){
  const post=req.method==='POST';
  if(!post&&req.method!=='GET'){req.resume();return reply(res,405);}
  if(post){
   // Strict allowlist: do not infer a trusted origin from a supplied Host header.
   if(req.headers.origin!==origin||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')){req.resume();return reply(res,403);}
   if(!/^application\/json(?:\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8))?$/i.test(req.headers['content-type']||'')){req.resume();return reply(res,415);}
   if(Number(req.headers['content-length'])>LIMIT){req.resume();return reply(res,413);}
  }
  try{
   if(!pool){if(post)req.resume();return reply(res,503);}
   const id=userId((await currentUser(req))?.id);
   if(!id){if(post)req.resume();return reply(res,401);}
   if(!post){await schema();return reply(res,200,{state:await snapshot(pool,id,parisDay(now()))});}
   let body;
   try{body=await readBody(req);}catch(s){return reply(res,s===413?413:400);}
   if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||!validDay(body.day)){return reply(res,400);}
   await schema();
   const r=await claim(id,body.day);return reply(res,r.status,r.data);
  }catch(e){if(post)req.resume();return reply(res,503);}
 }
 return {apiPath,handle,getBalance};
}
module.exports={apiPath,schedule,timezone,parisDay,toState,createRewards};
