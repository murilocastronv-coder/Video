'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const {start,makeNotice}=require('../studio_submission_notify');
const OWNER='murilocastronv@gmail.com';
const CONSOLE='https://muriloarts.art/painel/curadoria';

function fixture({ready=true,enabled=true,pretendFailure=false,rows=[{id:'100',kind:'film',title:'Aurora azul'}]}={}){
 const calls=[], deliveries=[], errors=[];
 let n=0, release=0;
 const pool={
  query:async({text,values})=>{calls.push({text,values});return {rows:[],rowCount:1}},
  connect:async()=>({
   async query({text,values}){
    calls.push({text,values});
    if(/pg_try_advisory/.test(text))return {rows:[{acquired:true}]};
    if(/WITH candidate/.test(text)){
     const row=rows.shift();
     return {rows:row?[{...row,attempts:++n,token:values[0]}]:[]};
    }
    return {rows:[]};
   },
   release(){release++;}
  })
 };
 const mail={
  clientes:()=>ready,
  manda:async notice=>{deliveries.push(notice);if(pretendFailure&&deliveries.length===1)throw Error('e-mail 503 outage');}
 };
 const notifier=start({pool,init:async()=>calls.push('core-init'),mail,environment:{COMMUNITY_NOTIFY_ENABLED:String(enabled)},auto:false,onError:(...a)=>errors.push(a)});
 return {notifier,calls,deliveries,errors,releases:()=>release};
}

test('notification contains only owner, fixed console, safe title and category',()=>{
 const message=makeNotice({id:'100',kind:'music',title:'Cidade à noite',creator_email:'private@example.com',creator_name:'Private Person',note:'Secret private note',work_url:'https://example.com/song'});
 assert.equal(message.para,OWNER);
 assert.match(message.texto,/Categoria: Música/);
 assert.match(message.texto,/Cidade à noite/);
 assert.match(message.texto,new RegExp(CONSOLE));
 assert.doesNotMatch(JSON.stringify(message),/private@example.com|Private Person|Secret private note|example.com/);
 assert.equal(makeNotice({id:'abc',kind:'music',title:'ABC'}),null);
 assert.equal(makeNotice({id:'1',kind:'unknown',title:'ABC'}),null);
 for(const title of ['https://untrusted.test','clique untrusted.test','@root@my.example','Meu tel +33 (0)1 22 33 44 55','<script>ola</script>']){
  const safe=makeNotice({id:'2',kind:'game',title});
  assert.equal(safe.texto.includes('Título informado'),false);
 }
});

test('disabled never initializes or sends; missing verified sender never claims',async()=>{
 const off=fixture({enabled:false});
 assert.equal(off.notifier.active,false);
 assert.equal(await off.notifier.tick(),false);
 assert.deepEqual(off.calls,[]);
 const unready=fixture({ready:false});
 assert.equal(await unready.notifier.tick(),false);
 const ddl=unready.calls.find(x=>x.text?.includes('CREATE TABLE IF NOT EXISTS sol_community_notify_config')).text;
 assert.match(ddl,/active_from timestamptz NOT NULL DEFAULT clock_timestamp\(\)/);
 assert.match(ddl,/ON CONFLICT\(singleton\) DO NOTHING/);
 assert.equal(unready.calls.some(x=>x.text?.includes('WITH candidate')),false);
 assert.deepEqual(unready.deliveries,[]);
});

test('database claims only post-cutoff and within durable budget, then marks sent',async()=>{
 const f=fixture();
 assert.equal(await f.notifier.tick(),true);
 assert.equal(f.releases(),1);
 assert.equal(f.deliveries[0].para,OWNER);
 const c=f.calls.find(x=>x.text?.includes('WITH candidate'));
 assert.match(c.text,/w.created_at>=c.active_from/);
 assert.match(c.text,/sol_community_notify_budget.attempts<20/);
 assert.match(c.text,/j\.sent_at IS NULL AND j.attempts<3/);
 assert.match(c.text,/first_attempt_at>clock_timestamp\(\)-interval '12 hours'/);
 const saved=f.calls.find(x=>x.text?.includes('SET sent_at=clock_timestamp()'));
 assert.equal(saved.values[0],'100');
 assert.equal(saved.values[1],c.values[0]);
 assert.equal(await f.notifier.tick(),false);
 assert.equal(f.deliveries.length,1);
});

test('failure leaves retryable job and reuses the idempotency key',async()=>{
 const row={id:'21',kind:'series',title:'Vaga-lumes'};
 const f=fixture({pretendFailure:true,rows:[row,row]});
 assert.equal(await f.notifier.tick(),false);
 assert.deepEqual(f.errors,[['envio',503]]);
 assert.equal(f.calls.some(x=>x.text?.includes('SET sent_at=clock_timestamp()')),false);
 assert.equal(f.calls.find(x=>x.text?.includes('SET lease_until=NULL')).values[2],15);
 assert.equal(await f.notifier.tick(),true);
 assert.equal(f.deliveries[0].unica,f.deliveries[1].unica);
});
