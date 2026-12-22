'use strict'
// Links a Murilo Arts account to one guardian. A guest save on this browser is
// claimed on the first sign-in, so progress and Stripe purchases are preserved.
const {createHash,randomBytes}=require('node:crypto')
const hash=s=>createHash('sha256').update(s).digest('hex')
const sessionOf=req=>/(?:^|; )sol_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1]
const keep=30000
function create({pool,currentUser,ensureUsers,now=Date.now}){
 const cache=new Map();let ready
 const schema=()=>ready??=(async()=>{
  await ensureUsers()
  await pool.query('CREATE TABLE IF NOT EXISTS aurora_guardians (id text PRIMARY KEY, state jsonb NOT NULL)')
  await pool.query('CREATE TABLE IF NOT EXISTS aurora_accounts (user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE, guardian_id text UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now())')
 })().catch(e=>{ready=null;throw e})
 const linked=async user=>(await pool.query('SELECT guardian_id FROM aurora_accounts WHERE user_id=$1',[user])).rows[0]?.guardian_id
 async function link(user,token){
  await schema()
  let id=await linked(user)
  if(id)return id
  const add=guardian=>pool.query('INSERT INTO aurora_accounts(user_id,guardian_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[user,guardian])
  if(typeof token==='string'&&/^[a-f0-9]{48}$/.test(token)){
   const guest=hash(token)
   if((await pool.query('SELECT 1 FROM aurora_guardians WHERE id=$1',[guest])).rows.length)await add(guest)
   id=await linked(user)
   if(id)return id
  }
  await add(hash('conta:'+randomBytes(32).toString('hex')))
  return linked(user)
 }
 // Null means the visitor has to sign in. Movement syncs often, so a valid session is cached briefly.
 async function identify(req,d){
  const session=sessionOf(req)
  if(!session||!pool)return null
  const key=hash(session),known=cache.get(key)
  if(known&&known.until>now())return known.guardian
  const user=await currentUser(req)
  if(!user){cache.delete(key);return null}
  const guardian=await link(user.id,d?.token)
  if(cache.size>4000)cache.clear()
  cache.set(key,{guardian,user:String(user.id),until:now()+keep})
  return guardian
 }
 async function remove(user){
  await schema()
  for(const [k,v] of cache)if(v.user===String(user))cache.delete(k)
  const id=await linked(user)
  if(id)await pool.query('DELETE FROM aurora_guardians WHERE id=$1',[id])
  return id
 }
 return {identify,link,remove}
}
module.exports={create}
