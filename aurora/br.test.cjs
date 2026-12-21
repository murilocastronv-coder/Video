const assert=require('node:assert/strict'),{create,ad}=require('./br.cjs'),{createHash}=require('node:crypto')
const id=x=>createHash('sha256').update(x.token).digest('hex')
const sent=[],channel={authorized:true,webhook:'https://discord.com/api/webhooks/123/fake'}
const app=create(':memory:',{BR_CANAIS_AUTORIZADOS:JSON.stringify([channel,channel,{...channel,authorized:false,webhook:'https://discord.com/api/webhooks/456/false'},{authorized:true,token:'123:abc',chat:'@test'}])},async u=>{sent.push(u);return {ok:true}})
const p={wins:0,seq:1,welcome:{points:0}},a={token:'a'.repeat(48),visit:'1'.repeat(48)},b={token:'b'.repeat(48),visit:'2'.repeat(48),src:'discord'}
app.credit(id(a),p,true,a)
b.ref=app.report(a).code
const q=structuredClone(p)
app.visit(b);app.visit(b);app.credit(id(b),q,true,b)
assert.equal(app.report(a).invites.n,1);assert.equal(app.report(a).top.length,0)
q.wins=1;for(let i=0;i<3;i++){app.credit(id(b),q,false,b);app.credit(id(a),p,false,a)}
assert.equal(q.welcome.points,50);assert.equal(p.welcome.points,50);assert.equal(app.report(a).stats.length,2)
assert.equal(app.report(a).stats.find(x=>x.src==='discord').visits,1)
app.credit('duplicate-browser',q,true,b);app.credit('existing',q,false,{...b,visit:'3'.repeat(48)});assert.equal(app.report(a).top[0].n,1)
assert.notEqual(ad(0),ad(6*3600000))
;(async()=>{await app.schedule(new Date('2026-12-21T21:59Z'));assert.equal(sent.length,0);await app.schedule(new Date('2026-12-21T22:00Z'));await app.schedule(new Date('2026-12-21T22:30Z'));assert.equal(sent.length,2);console.log('PASS')})()
