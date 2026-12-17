'use strict';
/* Progresso do antigo RPG idle. O jogo completo (jogo.js) lê esta tabela e converte uma vez; nada aqui é apagado. */
const auth=require('./auth');
let pool=null,pronto;
const banco=()=>{if(!process.env.DATABASE_URL)throw new Error('sem banco');if(!pool){const{Pool}=require('pg');pool=new Pool({connectionString:process.env.DATABASE_URL,max:3});if(pool.on)pool.on('error',e=>console.error('RPG banco:',e.code||e.name))}return pronto||(pronto=auth.schema().then(()=>pool.query('CREATE TABLE IF NOT EXISTS sol_idle (user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE, save jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())')).catch(e=>{pronto=null;throw e}))};
const manda=(res,st,d)=>{res.writeHead(st,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(d))};
async function handle(req,res){try{
 if(req.method==='GET'){const u=await auth.quem(req);if(!u)return manda(res,200,{conta:false,save:null});await banco();const r=(await pool.query('SELECT save FROM sol_idle WHERE user_id=$1',[u.id])).rows[0];return manda(res,200,{conta:true,save:r?r.save:null})}
 if(req.method!=='POST')return manda(res,405,{});
 let h='';try{h=new URL(req.headers.origin||'').host}catch{}if(h!==req.headers.host)return manda(res,403,{});
 const u=await auth.quem(req);if(!u)return manda(res,401,{});
 let b='';for await(const c of req){b+=c;if(b.length>4096)return manda(res,413,{})}
 let s;try{s=JSON.parse(b)}catch{return manda(res,400,{})}if(!s||typeof s!=='object'||Array.isArray(s)||s.v!==1||!Number.isFinite(s.tot))return manda(res,400,{});
 await banco();/* um aparelho atrasado não apaga o progresso mais novo */
 await pool.query("INSERT INTO sol_idle(user_id,save) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET save=$2,updated_at=now() WHERE (sol_idle.save->>'tot')::float8<=$3",[u.id,JSON.stringify(s),s.tot]);return manda(res,200,{ok:true})
}catch(e){console.error('RPG:',e.code||e.message);if(!res.headersSent)manda(res,500,{});else res.end()}}
module.exports={paths:/^\/api\/idle$/,handle};
