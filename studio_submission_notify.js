'use strict';

const {randomUUID}=require('node:crypto');

const OWNER='murilocastronv@gmail.com';
const CONSOLE='https://muriloarts.art/painel/curadoria';
const categories=Object.freeze({game:'Jogo',series:'Série',film:'Filme',music:'Música'});
const mutex=819435671;

const schema=`
 CREATE TABLE IF NOT EXISTS sol_community_notify_config (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  active_from timestamptz NOT NULL DEFAULT clock_timestamp()
 );
 INSERT INTO sol_community_notify_config(singleton) VALUES(true) ON CONFLICT(singleton) DO NOTHING;
 CREATE TABLE IF NOT EXISTS sol_community_notify_jobs (
  work_id bigint PRIMARY KEY REFERENCES sol_community_works(id) ON DELETE CASCADE,
  token uuid NOT NULL,
  attempts smallint NOT NULL CHECK (attempts BETWEEN 1 AND 3),
  first_attempt_at timestamptz NOT NULL,
  lease_until timestamptz,
  next_attempt_at timestamptz,
  sent_at timestamptz
 );
 CREATE TABLE IF NOT EXISTS sol_community_notify_budget (
  day date PRIMARY KEY,
  attempts smallint NOT NULL CHECK (attempts BETWEEN 1 AND 20)
 );
 CREATE INDEX IF NOT EXISTS sol_community_notify_work_order ON sol_community_works(created_at,id);
`;

const claimSql=`
 WITH candidate AS (
  SELECT w.id,w.kind,w.title
   FROM sol_community_works w
   CROSS JOIN sol_community_notify_config c
   LEFT JOIN sol_community_notify_jobs j ON j.work_id=w.id
   WHERE w.created_at>=c.active_from AND w.owner_id IS NOT NULL
    AND (j.work_id IS NULL OR (j.sent_at IS NULL AND j.attempts<3
     AND j.first_attempt_at>clock_timestamp()-interval '12 hours'
     AND (j.lease_until IS NULL OR j.lease_until<=clock_timestamp())
     AND j.next_attempt_at<=clock_timestamp()))
   ORDER BY w.created_at,w.id LIMIT 1
 ), budget AS (
  INSERT INTO sol_community_notify_budget(day,attempts)
   SELECT (now() AT TIME ZONE 'UTC')::date,1 FROM candidate
   ON CONFLICT(day) DO UPDATE SET attempts=sol_community_notify_budget.attempts+1
   WHERE sol_community_notify_budget.attempts<20 RETURNING day
 ), job AS (
  INSERT INTO sol_community_notify_jobs(work_id,token,attempts,first_attempt_at,lease_until,next_attempt_at)
   SELECT c.id,$1,1,clock_timestamp(),clock_timestamp()+interval '2 minutes',clock_timestamp()+interval '15 minutes'
    FROM candidate c CROSS JOIN budget b
   ON CONFLICT(work_id) DO UPDATE SET token=EXCLUDED.token,attempts=sol_community_notify_jobs.attempts+1,
    lease_until=EXCLUDED.lease_until,next_attempt_at=clock_timestamp()+interval '45 minutes'
   RETURNING work_id,token,attempts
 )
 SELECT c.id,c.kind,c.title,j.token,j.attempts FROM candidate c JOIN job j ON j.work_id=c.id
`;

function safeTitle(value){
 if(typeof value!=='string')return null;
 const title=value.normalize('NFKC').replace(/[\p{C}\s]+/gu,' ').trim();
 // Use a generic alert when an untrusted title resembles contact info, a URL,
 // markup, or a code/data secret. The title alone is never used as instructions.
 if(!title||/[<>{}@]/.test(title)||/(?:\b[a-z][a-z\d+.-]*:\/\/|\bwww\.|(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?=\b|\/)|\+?\d(?:[ ().-]*\d){6,}|\b[A-Za-z0-9_-]{33,}\b)/iu.test(title))return null;
 const display=[...title].slice(0,100).join('').trim();
 return display||null;
}
function makeNotice(row){
 if(!Object.hasOwn(categories,row?.kind)||!/^[1-9]\d{0,18}$/.test(String(row?.id||'')))return null;
 const title=safeTitle(row.title);
 const lines=['Uma nova obra foi enviada para curadoria no Murilo Arts.', '', 'Categoria: '+categories[row.kind]];
 if(title)lines.push('Título informado pelo produtor (não verificado): '+title);
 lines.push('', 'Abra somente o painel oficial do Murilo Arts para revisar a obra:', CONSOLE,'','Este aviso não aprova nem publica a obra.');
 return {para:OWNER,assunto:'Murilo Arts: nova obra para curadoria',texto:lines.join('\n'),unica:'murilo-community-submission-v1-'+row.id};
}

const config=(text,values=[])=>({text,values,query_timeout:6000});
async function claim(pool){
 const conn=await pool.connect();
 try{
  await conn.query(config('BEGIN'));
  const got=(await conn.query(config('SELECT pg_try_advisory_xact_lock($1) AS acquired',[mutex]))).rows[0]?.acquired===true;
  if(!got){await conn.query(config('ROLLBACK'));return null;}
  const row=(await conn.query(config(claimSql,[randomUUID()]))).rows[0]??null;
  await conn.query(config('COMMIT'));
  return row;
 }catch(error){try{await conn.query(config('ROLLBACK'));}catch{}throw error;}
 finally{conn.release();}
}
function providerStatus(error){
 const direct=Number(error?.status||0);
 if(direct>=400&&direct<=599)return direct;
 const match=String(error?.message||'').match(/^e-mail ([45]\d{2})\b/);
 return match?Number(match[1]):0;
}

function start({pool,init,mail,environment=process.env,auto=true,onError=(type,status)=>console.error('Aviso de curadoria:',type,status||'')}={}){
 const active=environment.COMMUNITY_NOTIFY_ENABLED==='true'&&!!pool&&typeof init==='function'&&typeof mail?.clientes==='function'&&typeof mail?.manda==='function';
 if(!active)return {active:false,prepare:async()=>false,tick:async()=>false,stop:()=>{}};
 let setup, busy=false, suspendedUntil=0, timer, first;
 function prepare(){
  if(!setup)setup=Promise.resolve().then(init).then(()=>pool.query(config(schema))).then(()=>true).catch(error=>{setup=undefined;throw error;});
  return setup;
 }
 async function tick(){
  if(busy||Date.now()<suspendedUntil)return false;
  busy=true;
  let row,dispatched=false;
  try{
   await prepare();
   if(!mail.clientes())return false;
   row=await claim(pool);
   if(!row)return false;
   const notice=makeNotice(row);
   if(!notice)throw new Error('invalid_notice');
   await mail.manda(notice);
   dispatched=true;
   await pool.query(config(`UPDATE sol_community_notify_jobs SET sent_at=clock_timestamp(),lease_until=NULL,next_attempt_at=NULL
      WHERE work_id=$1 AND token=$2 AND sent_at IS NULL`,[row.id,row.token]));
   return true;
  }catch(error){
   const status=providerStatus(error), locked=status===401||status===403;
   if(locked)suspendedUntil=Date.now()+60*60*1000;
   // If the process crashes after send, retry with the same provider key; the
   // first-attempt window is restricted to stay within Resend's dedup window.
   if(row&&!dispatched)await pool.query(config(`UPDATE sol_community_notify_jobs SET lease_until=NULL,
       next_attempt_at=clock_timestamp()+($3::int*interval '1 minute') WHERE work_id=$1 AND token=$2 AND sent_at IS NULL`,
     [row.id,row.token,locked?60:row.attempts===1?15:45])).catch(()=>{});
   onError(row?'envio':'preparo',status);
   return false;
  }finally{busy=false;}
 }
 if(auto){
  first=setTimeout(tick,1000);first.unref?.();
  timer=setInterval(tick,45000);timer.unref?.();
 }
 return {active,prepare,tick,stop:()=>{clearTimeout(first);clearInterval(timer);}};
}

module.exports={start,makeNotice};
