'use strict';

const {randomUUID}=require('node:crypto');

const idle=require('./studio_eternal_idle');
const PREFIX='/api/eternal/';
const STARTERS=Object.freeze(['pyrax','aquaryn','sylvor','voltari','nocthyr']);
const WILDS=Object.freeze({
  braseiro:Object.freeze({x:-20,z:-15,favorite:'calm'}),
  marujo:Object.freeze({x:18,z:-21,favorite:'offer'}),
  ramal:Object.freeze({x:26,z:7,favorite:'offer'}),
  centelha:Object.freeze({x:-27,z:12,favorite:'calm'}),
  sussurro:Object.freeze({x:10,z:-33,favorite:'calm'})
});
const PATHS=new Set(['state','profile','move','encounter','bond','presence','idle','idle-start','idle-claim']);
const ACTIONS=new Set(['observe','calm','offer','capture','flee']);
const PHASE=Object.freeze({spawnX:0,spawnZ:12,boundary:45,proximity:4.8,moveMs:160,speed:9.6,capacity:19,initialCredit:2,encounterMs:180000,bondMs:220,cooldownMs:2600,presenceMs:14000,mapPeers:50,maxSeq:2147483647});
const MAX_BODY=1024, MAX_LIMITERS=6500;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ID=/^[1-9][0-9]{0,18}$/;
const DDL=`
 CREATE TABLE IF NOT EXISTS eternal_profiles (
  user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE,
  alias varchar(24) NOT NULL,
  starter varchar(16) NOT NULL CHECK (starter IN ('pyrax','aquaryn','sylvor','voltari','nocthyr')),
  x double precision NOT NULL DEFAULT 0 CHECK (x >= -45 AND x <= 45),
  z double precision NOT NULL DEFAULT 12 CHECK (z >= -45 AND z <= 45),
  seq integer NOT NULL DEFAULT 0 CHECK (seq >= 0),
  move_at bigint NOT NULL, move_credit double precision NOT NULL DEFAULT 2,
  encounter_seq integer NOT NULL DEFAULT -1,
  encounter_at bigint NOT NULL DEFAULT 0,
  presence_at bigint NOT NULL DEFAULT 0,
  presence_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
 );
 CREATE INDEX IF NOT EXISTS eternal_profiles_presence_idx ON eternal_profiles(presence_at DESC) WHERE presence_id IS NOT NULL;
 CREATE TABLE IF NOT EXISTS eternal_creatures (
  user_id bigint NOT NULL REFERENCES eternal_profiles(user_id) ON DELETE CASCADE,
  species varchar(16) NOT NULL CHECK (species IN ('pyrax','aquaryn','sylvor','voltari','nocthyr','braseiro','marujo','ramal','centelha','sussurro')),
  quantity integer NOT NULL CHECK (quantity >= 1 AND quantity <= 999),
  first_owned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id,species)
 );
 CREATE TABLE IF NOT EXISTS eternal_encounters (
  user_id bigint PRIMARY KEY REFERENCES eternal_profiles(user_id) ON DELETE CASCADE,
  id uuid NOT NULL UNIQUE,
  species varchar(16) NOT NULL CHECK (species IN ('braseiro','marujo','ramal','centelha','sussurro')),
  bond integer NOT NULL DEFAULT 0 CHECK (bond BETWEEN 0 AND 100),
  turn integer NOT NULL DEFAULT 0 CHECK (turn BETWEEN 0 AND 14),
  status varchar(12) NOT NULL DEFAULT 'active' CHECK (status IN ('active','captured','fled')),
  expires_at bigint NOT NULL,
  action_at bigint NOT NULL DEFAULT 0
 );
`;
class GameError extends Error{constructor(status,error,extra){super(error);this.status=status;this.extra=extra;}}
const abort=(status,key,extra)=>{throw new GameError(status,key,extra);};
const own=(o,k)=>Object.hasOwn(o,k);
const ms=(r,k)=>Number(r[k])||0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const sq=(n)=>Number.isInteger(n)&&n>=0&&n<=PHASE.maxSeq;
const pos=(n)=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=PHASE.boundary;
const round=n=>Math.round(n*100)/100;
function alias(value){
 if(typeof value!=='string')return null;
 const n=value.normalize('NFC').trim().replace(/ +/g,' ');
 return n.length>=3&&n.length<=24&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]*[\p{L}\p{N}]$/u.test(n)?n:null;
}
function sid(user){
 if(!user || typeof user.id==='number'&&!Number.isSafeInteger(user.id)||!['number','string','bigint'].includes(typeof user.id))return null;
 const rendered=String(user.id);
 return ID.test(rendered)&&BigInt(rendered)<=9223372036854775807n?rendered:null;
}
function sameOrigin(req,expected,mustHave){
 const raw=req.headers.origin, site=req.headers['sec-fetch-site'];
 if(site&&site!=='same-origin'&&site!=='none') return false;
 if(!raw) return !mustHave;
 if(typeof raw!=='string'||typeof req.headers.host!=='string') return false;
 try{
  const c=new URL(raw);
  if(!['https:','http:'].includes(c.protocol)||c.origin!==raw)return false;
  if(expected) return c.origin===expected;
  const proto=req.socket.encrypted?'https:':'http:';
  if(c.host!==new URL(c.protocol+'//'+req.headers.host).host)return false;
  return c.protocol===proto||(!req.socket.encrypted&&c.protocol==='https:'&&req.headers['x-forwarded-proto']==='https');
 }catch{return false;}
}
function reply(res,status,data){
 if(res.destroyed||res.writableEnded)return;
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Vary':'Origin, Sec-Fetch-Site'});
 res.end(JSON.stringify(data));
}
function body(req){
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(String(req.headers['content-type']||'')))return Promise.reject(new GameError(415,'json_required'));
 const length=req.headers['content-length'];
 if(length!=null&&(!/^\d+$/.test(String(length))||Number(length)>MAX_BODY))return Promise.reject(new GameError(413,'body_large'));
 return new Promise((ok,no)=>{
  let bytes=0,buf=[],done=false;
  const close=()=>finish(new GameError(400,'bad_request'));
  const data=b=>{bytes+=b.length;if(bytes>MAX_BODY)finish(new GameError(413,'body_large'));else buf.push(b);};
  const end=()=>{try{const obj=JSON.parse(Buffer.concat(buf).toString('utf8'));if(!obj||Array.isArray(obj)||typeof obj!=='object'||Object.keys(obj).length>8)throw Error();finish(null,obj);}catch{finish(new GameError(400,'bad_request'));}};
  const timer=setTimeout(()=>finish(new GameError(408,'request_timeout')),3500);timer.unref();
  function finish(err,val){if(done)return;done=true;clearTimeout(timer);req.off('data',data);req.off('end',end);req.off('close',close);req.off('error',close);if(err){req.resume();no(err);}else ok(val);}
  req.on('data',data);req.once('end',end);req.once('close',close);req.once('error',close);
 });
}
function active(e,t){return !!e&&e.status==='active'&&t<ms(e,'expires_at');}
function prompt(e){
 if(e.bond>=100)return 'capture';
 if(e.turn===0)return 'observe';
 return e.bond<61?WILDS[e.species].favorite:WILDS[e.species].favorite==='calm'?'offer':'calm';
}
function publicEncounter(e,t){
 return active(e,t)?{id:e.id,species:e.species,target:e.species,bond:e.bond,needed:100,turn:e.turn,prompt:prompt(e),attemptsLeft:12-e.turn,expiresAt:ms(e,'expires_at')}:null;
}
function publicPosition(p){return {x:p.x,z:p.z,seq:p.seq};}
function hasPresence(p,t){return !!p?.presence_id&&ms(p,'presence_at')>=t-PHASE.presenceMs;}
function movement(p,input,t){
 if(!sq(input.seq)||!pos(input.x)||!pos(input.z))abort(400,'invalid_move');
 if(input.seq!==p.seq+1)abort(409,'move_sequence',{position:publicPosition(p)});
 const elapsed=Math.max(0,t-ms(p,'move_at'));
 if(elapsed<PHASE.moveMs)abort(409,'move_too_soon',{position:publicPosition(p)});
 const next={x:round(input.x),z:round(input.z)}, distance=dist(next,p);
 const available=Math.min(PHASE.capacity,Number(p.move_credit)+elapsed/1000*PHASE.speed);
 if(distance>available+.02)abort(409,'move_too_far',{position:publicPosition(p),budget:round(available)});
 return {...next,seq:input.seq,credit:Math.max(0,available-distance)};
}
function create({pool,currentUser,origin,now=Date.now,uuid=randomUUID}={}){
 const trusted=origin?new URL(origin).origin:undefined;
 const limits=new Map();
 let ready,swept=0;
 function limit(key,count,t,ms=60000){
  if(t>=swept){for(const [k,v] of limits)if(t>=v.until)limits.delete(k);swept=t+15000;}
  let bucket=limits.get(key);
  if(!bucket||t>=bucket.until){
   if(!bucket&&limits.size>=MAX_LIMITERS)abort(503,'busy');
   bucket={n:0,until:t+ms};limits.set(key,bucket);
  }
  if(++bucket.n>count)abort(429,'rate_limited');
 }
 async function tx(fn){
  const c=await pool.connect();
  let hold=false;
  try {await c.query('BEGIN');hold=true;const r=await fn(c);await c.query('COMMIT');hold=false;return r;}
  catch(e){if(hold)try{await c.query('ROLLBACK');}catch{}throw e;}finally{c.release();}
 }
 function ensure(){
  return ready||(ready=tx(async c=>{await c.query('SELECT pg_advisory_xact_lock(17893,5127774)');await c.query(DDL);await c.query(idle.DDL);}).catch(e=>{ready=null;throw e;}));
 }
 const readProfile=async(c,id,lock=false)=>(await c.query('SELECT * FROM eternal_profiles WHERE user_id=$1'+(lock?' FOR UPDATE':''),[id])).rows[0]||null;
 const readEncounter=async(c,id)=>(await c.query('SELECT * FROM eternal_encounters WHERE user_id=$1',[id])).rows[0]||null;
 async function snapshot(c,id,p,enc,t,extra={}){
  if(!p)return {profile:null,encounter:null,...extra};
  const creatures=(await c.query('SELECT species,quantity FROM eternal_creatures WHERE user_id=$1 ORDER BY first_owned_at,species',[id])).rows;
  return {profile:{name:p.alias,starter:p.starter,...publicPosition(p),creatures,online:hasPresence(p,t)},encounter:publicEncounter(enc,t),...extra};
 }
 async function online(c,id,p,t){
  const cut=t-PHASE.presenceMs;
  // One snapshot: exact total, at most 50 peers. Expose only opted-in game aliases,
  // temporary presence IDs and coordinates, never site names, account IDs or emails.
  const result=await c.query(`
    SELECT
     (SELECT count(*)::integer FROM eternal_profiles WHERE presence_id IS NOT NULL AND presence_at >= $1) AS count,
     COALESCE((SELECT json_agg(v) FROM (
       SELECT presence_id AS id, alias AS name, starter, x, z FROM eternal_profiles
       WHERE presence_id IS NOT NULL AND presence_at >= $1 AND user_id<>$2
       ORDER BY ((x-$3::double precision)*(x-$3::double precision)+(z-$4::double precision)*(z-$4::double precision)), presence_at DESC LIMIT $5
     ) v),'[]'::json) AS peers`,[cut,id,p.x,p.z,hasPresence(p,t)?PHASE.mapPeers:0]);
  return {count:Number(result.rows[0].count),peers:result.rows[0].peers,active:hasPresence(p,t)};
 }
 async function handle(req,res,url){
  if(!url.pathname.startsWith(PREFIX))return false;
  try{
   const action=url.pathname.slice(PREFIX.length);
   if(!PATHS.has(action))abort(404,'not_found');
   const isPresence=action==='presence',write=req.method==='POST';
   const allowed=action==='state'||action==='idle'?'GET':isPresence?'GET, POST':'POST';
   if(!allowed.split(', ').includes(req.method)){res.setHeader('Allow',allowed);abort(405,'bad_method');}
   if(!sameOrigin(req,trusted,write))abort(403,'origin_denied');
   if(!pool||typeof currentUser!=='function')abort(503,'unavailable');
   const t0=now();
   limit('p:'+String(req.socket.remoteAddress||''),1400,t0);
   const id=sid(await currentUser(req));
   if(!id)abort(401,'login_required');
   limit('u:'+id,150,t0);
   if(action==='profile'||action==='encounter'||action==='bond')limit('a:'+id,45,t0);
   const input=write?await body(req):{};
   await ensure();
   const result=await tx(async c=>{
    let p=await readProfile(c,id,write),e;
    const t=now();
    if(action==='profile'){
      const name=alias(input.name);
      if(!name||!STARTERS.includes(input.starter))abort(400,'invalid_profile');
      if(!p){
       await c.query(`INSERT INTO eternal_profiles(user_id,alias,starter,move_at)
        VALUES($1,$2,$3,$4) ON CONFLICT (user_id) DO NOTHING`,[id,name,input.starter,t]);
       p=await readProfile(c,id,true);
       await c.query('INSERT INTO eternal_creatures(user_id,species,quantity) VALUES($1,$2,1) ON CONFLICT DO NOTHING',[id,p.starter]);
      }
      if(p.alias!==name||p.starter!==input.starter)abort(409,'profile_exists');
      return snapshot(c,id,p,await readEncounter(c,id),t);
    }
    if(!p){if(action==='state')return {profile:null,encounter:null};abort(409,'profile_required');}
    if(action==='idle'||action==='idle-start'||action==='idle-claim'){
     if(action==='idle-claim'&&(typeof input.id!=='string'||!UUID.test(input.id)))abort(400,'idle_invalid_id');
     return idle.handle(c,id,t,action,action==='idle-start'?{route:input.route,id:uuid()}:input,abort);
    }
    if(isPresence){
      if(write){
       if(typeof input.active!=='boolean')abort(400,'bad_request');
       const key=input.active?(hasPresence(p,t)?p.presence_id:uuid()):null;
       p=(await c.query('UPDATE eternal_profiles SET presence_id=$2,presence_at=$3 WHERE user_id=$1 RETURNING *',[id,key,key?t:0])).rows[0];
      }
      return online(c,id,p,t);
    }
    e=await readEncounter(c,id);
    if(action==='state')return snapshot(c,id,p,e,t);
    if(action==='move'){
      if(active(e,t))abort(409,'encounter_active',{position:publicPosition(p),encounter:publicEncounter(e,t)});
      const m=movement(p,input,t);
      p=(await c.query(`UPDATE eternal_profiles SET x=$2,z=$3,seq=$4,move_at=$5,move_credit=$6,
        presence_at=CASE WHEN presence_id IS NOT NULL AND presence_at >= $7 THEN $5 ELSE presence_at END
        WHERE user_id=$1 RETURNING *`,[id,m.x,m.z,m.seq,t,m.credit,t-PHASE.presenceMs])).rows[0];
      return snapshot(c,id,p,e,t);
    }
    if(action==='encounter'){
      if(!sq(input.seq)||typeof input.target!=='string'||!own(WILDS,input.target))abort(400,'invalid_encounter');
      if(input.seq!==p.seq)abort(409,'move_sequence',{position:publicPosition(p)});
      if(active(e,t)){
       if(e.species!==input.target)abort(409,'encounter_active',{encounter:publicEncounter(e,t)});
       return snapshot(c,id,p,e,t);
      }
      if(dist(p,WILDS[input.target])>PHASE.proximity)abort(409,'too_far',{position:publicPosition(p)});
      if(t-ms(p,'encounter_at')<PHASE.cooldownMs&&ms(p,'encounter_at')>0)abort(409,'encounter_cooldown');
      if(p.seq<=p.encounter_seq)abort(409,'explore_more');
      e=(await c.query(`INSERT INTO eternal_encounters(user_id,id,species,expires_at)
        VALUES($1,$2,$3,$4)
        ON CONFLICT (user_id) DO UPDATE SET id=EXCLUDED.id,species=EXCLUDED.species,expires_at=EXCLUDED.expires_at,bond=0,turn=0,status='active',action_at=0 RETURNING *`,
        [id,uuid(),input.target,t+PHASE.encounterMs])).rows[0];
      p=(await c.query('UPDATE eternal_profiles SET encounter_seq=seq,encounter_at=$2 WHERE user_id=$1 RETURNING *',[id,t])).rows[0];
      return snapshot(c,id,p,e,t);
    }
    if(typeof input.id!=='string'||!UUID.test(input.id)||!Number.isInteger(input.turn)||input.turn<0||input.turn>12||!ACTIONS.has(input.action))abort(400,'invalid_action');
    if(!e||e.id!==input.id)abort(404,'encounter_missing');
    if(e.status==='captured'&&input.action==='capture'&&input.turn===e.turn-1)return snapshot(c,id,p,e,t,{captured:e.species});
    if(!active(e,t))abort(409,'encounter_ended');
    if(input.turn!==e.turn)abort(409,'encounter_turn',{encounter:publicEncounter(e,t)});
    if(dist(p,WILDS[e.species])>PHASE.proximity)abort(409,'too_far',{position:publicPosition(p)});
    if(ms(e,'action_at')>0&&t-ms(e,'action_at')<PHASE.bondMs)abort(409,'bond_too_soon',{encounter:publicEncounter(e,t)});
    const want=prompt(e), chose=input.action;
    if(chose==='capture'&&want!=='capture')abort(409,'bond_incomplete',{encounter:publicEncounter(e,t)});
    let stage='active',bond=e.bond;
    if(chose==='capture')stage='captured';
    else if(chose==='flee'||e.turn>=12)stage='fled';
    else if(want===chose)bond=Math.min(100,bond+(chose==='observe'?26:chose===WILDS[e.species].favorite?37:39));
    else bond=Math.max(0,bond-10);
    if(stage==='active'&&e.turn===11&&bond<100)stage='fled';
    e=(await c.query('UPDATE eternal_encounters SET status=$2,bond=$3,turn=turn+1,action_at=$4 WHERE user_id=$1 RETURNING *',[id,stage,bond,t])).rows[0];
    if(stage==='captured'){
     await c.query(`INSERT INTO eternal_creatures(user_id,species,quantity) VALUES($1,$2,1)
      ON CONFLICT (user_id,species) DO UPDATE SET quantity=least(999,eternal_creatures.quantity+1)`,[id,e.species]);
     return snapshot(c,id,p,e,t,{captured:e.species});
    }
    return snapshot(c,id,p,e,t,stage==='fled'?{fled:true}:{});
   });
   reply(res,200,result);
  }catch(e){
   if(!req.readableEnded)req.resume();
   if(e instanceof GameError){if(e.status===429)res.setHeader('Retry-After','15');reply(res,e.status,{error:e.message,...e.extra});}
   else if(e.code==='23503')reply(res,401,{error:'login_required'});
   else {console.error('Eternal API:',e.code||e.name||'error');reply(res,503,{error:'unavailable'});}
  }
  return true;
 }
 return handle;
}
module.exports={create,STARTERS,WILDS,PHASE,internals:{alias,sameOrigin,movement,prompt,publicEncounter}};
