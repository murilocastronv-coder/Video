const test=require('node:test'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{create}=require('../aurora/accounts.cjs')
const hash=s=>createHash('sha256').update(s).digest('hex')
function setup(){
 const links=new Map(),saves=new Set()
 const pool={query:async(q,a=[])=>{
  if(q.startsWith('SELECT guardian_id'))return {rows:links.has(a[0])?[{guardian_id:links.get(a[0])}]:[]}
  if(q.startsWith('SELECT 1'))return {rows:saves.has(a[0])?[{}]:[]}
  if(q.startsWith('INSERT')){if(!links.has(a[0])&&![...links.values()].includes(a[1]))links.set(a[0],a[1])}
  if(q.startsWith('DELETE'))saves.delete(a[0])
  return {rows:[]}
 }}
 const users=new Map([['1'.repeat(64),{id:1}],['2'.repeat(64),{id:2}]]),req=k=>({headers:{cookie:'sol_session='+k.repeat(64)}})
 const app=create({pool,currentUser:async r=>users.get(r.headers.cookie.slice(12))||null,ensureUsers:async()=>{}})
 return {app,req,saves}
}
test('nobody plays without a valid session',async()=>{
 const {app,req}=setup()
 assert.equal(await app.identify({headers:{}},{token:'a'.repeat(48)}),null)
 assert.equal(await app.identify(req('9'),{token:'a'.repeat(48)}),null)
})
test('a guest save is claimed once and never by a second account',async()=>{
 const {app,req,saves}=setup(),token='a'.repeat(48);saves.add(hash(token))
 assert.equal(await app.identify(req('1'),{token}),hash(token))
 const other=await app.identify(req('2'),{token})
 assert.match(other,/^[a-f0-9]{64}$/);assert.notEqual(other,hash(token))
 assert.equal(await app.remove(1),hash(token));assert.equal(saves.size,0)
})
