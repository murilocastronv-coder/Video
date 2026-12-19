'use strict';

const STEP=5*60*1000;
const LIMIT=24*60*60*1000;
const ROUTES=Object.freeze({
 meadow:Object.freeze({gold:6,xp:4,material:'herbs',every:1}),
 river:Object.freeze({gold:9,xp:4,material:'shells',every:3}),
 ridge:Object.freeze({gold:4,xp:8,material:'crystals',every:5})
});
const DDL=`
 CREATE TABLE IF NOT EXISTS eternal_idle_inventory (
  user_id bigint PRIMARY KEY REFERENCES eternal_profiles(user_id) ON DELETE CASCADE,
  gold bigint NOT NULL DEFAULT 0 CHECK(gold>=0),
  xp bigint NOT NULL DEFAULT 0 CHECK(xp>=0),
  herbs bigint NOT NULL DEFAULT 0 CHECK(herbs>=0),
  shells bigint NOT NULL DEFAULT 0 CHECK(shells>=0),
  crystals bigint NOT NULL DEFAULT 0 CHECK(crystals>=0)
 );
 CREATE TABLE IF NOT EXISTS eternal_idle_dispatch (
  id uuid PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES eternal_profiles(user_id) ON DELETE CASCADE,
  route varchar(12) NOT NULL CHECK(route IN ('meadow','river','ridge')),
  started_at bigint NOT NULL,
  claimed_at bigint,
  report jsonb
 );
 CREATE INDEX IF NOT EXISTS eternal_idle_account ON eternal_idle_dispatch(user_id,claimed_at DESC);
 CREATE UNIQUE INDEX IF NOT EXISTS eternal_idle_single ON eternal_idle_dispatch(user_id) WHERE claimed_at IS NULL;
`;
const items=['gold','xp','herbs','shells','crystals'];
function report(route,start,end){
 const r=ROUTES[route];
 const duration=Math.max(0,Math.min(LIMIT,end-start));
 const steps=Math.floor(duration/STEP);
 const gold=steps*r.gold,xp=steps*r.xp,materials=Math.floor(steps/r.every);
 return {duration,steps,gold,xp,material:r.material,materials};
}
function activeView(row,t){
 if(!row)return null;
 const startedAt=Number(row.started_at);
 return {id:row.id,route:row.route,startedAt,readyAt:startedAt+STEP,fullAt:startedAt+LIMIT,estimate:report(row.route,startedAt,t)};
}
async function status(c,id,t){
 const data=(await c.query(`SELECT i.gold,i.xp,i.herbs,i.shells,i.crystals,d.id,d.route,d.started_at
   FROM eternal_profiles p LEFT JOIN eternal_idle_inventory i ON i.user_id=p.user_id
   LEFT JOIN eternal_idle_dispatch d ON d.user_id=p.user_id AND d.claimed_at IS NULL
   WHERE p.user_id=$1`,[id])).rows[0];
 const inventory=Object.fromEntries(items.map(key=>[key,Number(data?.[key]??0)]));
 return {inventory,expedition:activeView(data?.id?data:null,t),serverTime:t};
}
// Caller holds the account profile row lock for every write, including retries.
async function handle(c,id,t,action,data,abort){
 if(action==='idle')return status(c,id,t);
 if(action==='idle-start'){
  if(typeof data.route!=='string'||!Object.hasOwn(ROUTES,data.route))abort(400,'idle_invalid_route');
  if((await c.query('SELECT 1 FROM eternal_idle_dispatch WHERE user_id=$1 AND claimed_at IS NULL',[id])).rows.length)
   return status(c,id,t);
  await c.query('INSERT INTO eternal_idle_dispatch(id,user_id,route,started_at) VALUES($1,$2,$3,$4)',[data.id,id,data.route,t]);
  return status(c,id,t);
 }
 const job=(await c.query('SELECT id,route,started_at,claimed_at,report FROM eternal_idle_dispatch WHERE user_id=$1 AND id=$2',[id,data.id])).rows[0];
 if(!job)abort(404,'idle_missing');
 if(job.claimed_at!==null)return {report:job.report,...await status(c,id,t)};
 const result=report(job.route,Number(job.started_at),t);
 if(!result.steps)abort(409,'idle_too_soon',{readyAt:Number(job.started_at)+STEP,serverTime:t});
 const amounts=items.map(k=>k===result.material?result.materials:result[k]||0);
 await c.query(`INSERT INTO eternal_idle_inventory(user_id,gold,xp,herbs,shells,crystals) VALUES($1,$2,$3,$4,$5,$6)
   ON CONFLICT (user_id) DO UPDATE SET gold=eternal_idle_inventory.gold+excluded.gold,
   xp=eternal_idle_inventory.xp+excluded.xp,herbs=eternal_idle_inventory.herbs+excluded.herbs,
   shells=eternal_idle_inventory.shells+excluded.shells,crystals=eternal_idle_inventory.crystals+excluded.crystals`,[id,...amounts]);
 await c.query('UPDATE eternal_idle_dispatch SET claimed_at=$3,report=$4::jsonb WHERE user_id=$1 AND id=$2',[id,job.id,t,JSON.stringify(result)]);
 return {report:result,...await status(c,id,t)};
}
module.exports={STEP,LIMIT,report,handle,DDL};
