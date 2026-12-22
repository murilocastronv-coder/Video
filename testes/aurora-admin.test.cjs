const test=require('node:test')
const assert=require('node:assert/strict')
const {PGlite}=require('@electric-sql/pglite')
const {create,path}=require('../aurora/admin.cjs')
const game=require('../aurora/server.cjs')
async function response(handler,pathname,allow=false,method='GET'){
 const r={status:0,body:'',headers:{}}
 await handler({method,allow},{writeHead:(status,headers)=>Object.assign(r,{status,headers}),end:body=>{r.body=body||''}},pathname)
 return r
}
test('admin counters and in-game names are private, distinct, and reflect live presence',async()=>{
 const db=new PGlite()
 try{
  const a=game.create(db)
  const handle=create({pool:db,isAdmin:req=>req.allow,online:a.online,presence:a.presence})
  assert.equal((await response(handle,path+'/dados')).status,401)
  const locked=await response(handle,path)
  assert.equal(locked.status,200)
  assert.match(locked.body,/Senha de administrador/)
  assert.match(locked.headers['Cache-Control'],/no-store/)
  const zero=JSON.parse((await response(handle,path+'/dados',true)).body)
  assert.equal(zero.guardians,0)
  assert.equal(zero.accounts,0)
  const guest=await a.play({action:'name',value:'Privado'})
  assert.equal(a.online(guest.time),1)
  assert.equal(a.online(guest.time+31),0)
  await db.exec('CREATE TABLE sol_users (id int); INSERT INTO sol_users VALUES (1),(2)')
  await db.query('INSERT INTO aurora_guardians VALUES($1,$2::jsonb)',['old',JSON.stringify({last:guest.time-100000,wins:4,catches:2,story:{ending:1}})])
  const r=await response(handle,path+'/dados',true)
  assert.equal(r.status,200,r.body)
  assert(!r.body.includes(guest.token))
  const m=JSON.parse(r.body)
  assert.equal(m.online,1);assert.equal(m.npcs,25);assert.equal(m.total,26);assert.equal(m.players[0].name,'Privado');assert.equal(m.bots.length,25);assert.equal(m.day,1);assert.equal(m.week,2)
  assert.equal(m.guardians,2);assert.equal(m.accounts,2)
  assert.equal(m.battles,4);assert.equal(m.captures,2);assert.equal(m.stories,1)
  assert.equal((await response(handle,path+'/dados',true,'POST')).status,405)
 }finally{await db.close()}
})
