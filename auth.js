const {Pool}=require('pg');
const {randomBytes,scrypt,timingSafeEqual,createHash}=require('node:crypto');
const {promisify}=require('node:util');
const derive=promisify(scrypt);
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,max:5}):null;
if(pool&&pool.on)pool.on('error',e=>console.error('Conta banco:',e.code||e.name));
let init;
const schema=()=>init||(init=pool.query("CREATE TABLE IF NOT EXISTS sol_users (id bigserial PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL, salt text NOT NULL, password_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()); CREATE TABLE IF NOT EXISTS sol_sessions (token_hash text PRIMARY KEY, user_id bigint NOT NULL REFERENCES sol_users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL); CREATE TABLE IF NOT EXISTS sol_favorites (user_id bigint REFERENCES sol_users(id) ON DELETE CASCADE, episode int NOT NULL, PRIMARY KEY(user_id,episode));").catch(e=>{init=null;throw e}));
const digest=s=>createHash('sha256').update(s).digest('hex');
const cookie=(token,age)=>'sol_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age;
const {t}=require('./i18n');
const reply=(res,status,data)=>{if(res.en&&data.error)data={...data,error:t(data.error)};res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
async function body(req){let s='';for await(const chunk of req){s+=chunk;if(Buffer.byteLength(s)>8192)throw new Error('size')}return JSON.parse(s||'{}')}
const getToken=req=>((req.headers.cookie||'').match(/(?:^|; )sol_session=([a-f0-9]{64})(?:;|$)/)||[])[1];
async function user(req){let token=getToken(req);if(!token)return null;return (await pool.query('SELECT u.id,u.name,u.email FROM sol_users u JOIN sol_sessions s ON s.user_id=u.id WHERE s.token_hash=$1 AND s.expires_at>now()',[digest(token)])).rows[0]||null}
async function session(res,id){let token=randomBytes(32).toString('hex');await pool.query("DELETE FROM sol_sessions WHERE expires_at<now()");await pool.query("INSERT INTO sol_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '30 days')",[digest(token),id]);res.setHeader('Set-Cookie',cookie(token,2592000))}
const limits=new Map();
function limited(req){const ip=String(req.headers['cf-connecting-ip']||(req.headers['x-forwarded-for']||'').split(',')[0]||req.socket.remoteAddress||'').trim();const now=Date.now();if(limits.size>5000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);const v=limits.get(ip)||{until:0,n:0};if(v.until<now){v.until=now+600000;v.n=0}v.n++;limits.set(ip,v);return v.n>20}
module.exports=async function auth(req,res,path){if(!pool)return reply(res,503,{error:'Cadastro temporariamente indisponível.'});try{await schema();if(req.method==='POST'&&req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return reply(res,403,{error:'Origem inválida.'});
if(path==='/api/conta'&&req.method==='GET'){let u=await user(req);return reply(res,200,{user:u,recupera:require('./correio').clientes(),favorite:u?!!(await pool.query('SELECT 1 FROM sol_favorites WHERE user_id=$1 AND episode=1',[u.id])).rowCount:false})}
if(req.method!=='POST')return reply(res,405,{error:'Método inválido.'});
if(path==='/api/cadastro'||path==='/api/login'){if(limited(req))return reply(res,429,{error:'Muitas tentativas seguidas. Espere 10 minutos e tente de novo.'});let b=await body(req),email=String(b.email||'').trim().toLowerCase(),pass=String(b.password||'');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return reply(res,400,{error:'Confira o e-mail. Exemplo: nome@gmail.com'});if(!pass||pass.length>128||path==='/api/cadastro'&&pass.length<8)return reply(res,400,{error:'A senha precisa ter de 8 a 128 caracteres.'});let u;
if(path==='/api/cadastro'){let name=String(b.name||'').trim();if(!name||name.length>80)return reply(res,400,{error:'Informe seu nome.'});let salt=randomBytes(16).toString('hex'),hash=(await derive(pass,salt,64)).toString('hex');try{u=(await pool.query('INSERT INTO sol_users(email,name,salt,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email',[email,name,salt,hash])).rows[0]}catch(e){if(e.code==='23505')return reply(res,409,{code:'existe',error:'Este e-mail já tem conta. Digite a senha para entrar.'});throw e}}
else{let row=(await pool.query('SELECT * FROM sol_users WHERE email=$1',[email])).rows[0];let hash=await derive(pass,row?.salt||'dummy-salt',64);if(!row||!timingSafeEqual(hash,Buffer.from(row.password_hash,'hex')))return reply(res,401,{error:'E-mail ou senha incorretos.'});u={id:row.id,name:row.name,email:row.email}}await session(res,u.id);return reply(res,200,{user:u})}
let u=await user(req);if(!u)return reply(res,401,{error:'Entre na sua conta.'});
if(path==='/api/sair'){await pool.query('DELETE FROM sol_sessions WHERE token_hash=$1',[digest(getToken(req))]);res.setHeader('Set-Cookie',cookie('',0));return reply(res,200,{ok:true})}
if(path==='/api/favorito'){let b=await body(req);if(b.saved===true)await pool.query('INSERT INTO sol_favorites(user_id,episode) VALUES($1,1) ON CONFLICT DO NOTHING',[u.id]);else await pool.query('DELETE FROM sol_favorites WHERE user_id=$1 AND episode=1',[u.id]);return reply(res,200,{ok:true})}
if(path==='/api/excluir'){let b=await body(req),row=(await pool.query('SELECT salt,password_hash FROM sol_users WHERE id=$1',[u.id])).rows[0];if(!row||typeof b.password!=='string'||b.password.length>128||!timingSafeEqual(await derive(b.password,row.salt,64),Buffer.from(row.password_hash,'hex')))return reply(res,401,{error:'Senha incorreta.'});if(module.exports.aoExcluir)await module.exports.aoExcluir(u.id);await pool.query('DELETE FROM sol_users WHERE id=$1',[u.id]);res.setHeader('Set-Cookie',cookie('',0));return reply(res,200,{ok:true})}
return reply(res,404,{error:'Não encontrado.'})}catch(e){console.error('Conta:',e.code||e.name);return reply(res,500,{error:'Não foi possível concluir a operação.'})}};
module.exports.pool=pool;
module.exports.entra=session;
/* senha nova: derruba as sessões antigas */
module.exports.trocaSenha=async(id,pass)=>{const salt=randomBytes(16).toString('hex'),hash=(await derive(pass,salt,64)).toString('hex');await pool.query('UPDATE sol_users SET salt=$1,password_hash=$2 WHERE id=$3',[salt,hash,id]);await pool.query('DELETE FROM sol_sessions WHERE user_id=$1',[id])};
module.exports.schema=()=>pool?schema():Promise.reject(new Error('sem banco'));
module.exports.quem=async req=>{if(!pool||!getToken(req))return null;await schema();return user(req)};
