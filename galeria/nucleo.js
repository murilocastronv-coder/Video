'use strict';
const auth=require('../auth');
const pool=auth.pool;
const BASE=(process.env.PUBLIC_SITE_URL||'https://muriloarts.art').replace(/\/$/,'');
const TAXA=10; /* porcentagem da galeria sobre o preço da obra; o frete é todo do artista */
const CONTATO='murilocastronv@gmail.com';
const MOEDAS={brl:{min:5000,max:6000000},eur:{min:1000,max:1000000}};
/* dias até o valor ser liberado: cobre desistência e contestação do cartão */
const ESPERA={digital:7,fisica:21};
const CATEGORIAS=[['peinture','Peinture','Painting'],['dessin','Dessin','Drawing'],['illustration','Illustration','Illustration'],['numerique','Art numérique','Digital art'],['photographie','Photographie','Photography'],['estampe','Estampe et tirage','Print'],['sculpture','Sculpture','Sculpture'],['collage','Collage et technique mixte','Collage and mixed media']];
const DESTINOS=[['fr','France uniquement','France only'],['eu','Europe','Europe'],['breu','Europe et Brésil','Europe and Brazil'],['mundo','Europe, Brésil, États-Unis et Canada','Europe, Brazil, US and Canada'],['br','Brésil uniquement','Brazil only']];
const EUROPA=['FR','PT','ES','DE','IT','BE','NL','LU','IE','AT','GR','FI','SE','DK','PL','CZ','CH','GB'];
const PAISES={fr:['FR'],br:['BR'],eu:EUROPA,breu:['BR',...EUROPA],mundo:['BR',...EUROPA,'US','CA']};

class Falha extends Error{constructor(status,pt,en){super(pt);this.status=status;this.pt=pt;this.en=en||pt}}
const sql=async(t,v=[])=>(await pool.query(t,v)).rows;
async function tx(f){const c=await pool.connect();try{await c.query('BEGIN');const r=await f(async(t,v=[])=>(await c.query(t,v)).rows);await c.query('COMMIT');return r}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}}

let pronto;
const schema=()=>pronto||(pronto=auth.schema().then(()=>pool.query(`
CREATE TABLE IF NOT EXISTS gal_artists (user_id bigint PRIMARY KEY REFERENCES sol_users(id) ON DELETE CASCADE, slug text UNIQUE NOT NULL, name text NOT NULL, bio text NOT NULL DEFAULT '', city text NOT NULL DEFAULT '', link text NOT NULL DEFAULT '', paypal text NOT NULL, paypal_at timestamptz NOT NULL DEFAULT now(), avatar text, blocked boolean NOT NULL DEFAULT false, terms_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS gal_uploads (id text PRIMARY KEY, user_id bigint REFERENCES sol_users(id) ON DELETE SET NULL, ext text NOT NULL, w int NOT NULL, h int NOT NULL, size int NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS gal_works (id bigserial PRIMARY KEY, artist_id bigint REFERENCES gal_artists(user_id) ON DELETE SET NULL, title text NOT NULL, description text NOT NULL DEFAULT '', category text NOT NULL, technique text NOT NULL DEFAULT '', dimensions text NOT NULL DEFAULT '', year int, kind text NOT NULL CHECK (kind IN ('digital','fisica')), price int NOT NULL, currency text NOT NULL CHECK (currency IN ('brl','eur')), shipping int NOT NULL DEFAULT 0, ships text NOT NULL DEFAULT 'fr', stock int NOT NULL DEFAULT 1, ai boolean NOT NULL DEFAULT false, file text NOT NULL, w int NOT NULL, h int NOT NULL, status text NOT NULL DEFAULT 'analise' CHECK (status IN ('analise','publicada','recusada','pausada','removida')), reason text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), approved_at timestamptz);
CREATE INDEX IF NOT EXISTS gal_works_pub ON gal_works(status,approved_at DESC);
CREATE INDEX IF NOT EXISTS gal_works_artist ON gal_works(artist_id);
CREATE TABLE IF NOT EXISTS gal_payouts (id bigserial PRIMARY KEY, artist_name text NOT NULL, paypal text NOT NULL, currency text NOT NULL, amount int NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS gal_orders (id text PRIMARY KEY, work_id bigint NOT NULL REFERENCES gal_works(id), buyer_id bigint REFERENCES sol_users(id) ON DELETE SET NULL, artist_id bigint REFERENCES gal_artists(user_id) ON DELETE SET NULL, title text NOT NULL, artist_name text NOT NULL, paypal text NOT NULL, kind text NOT NULL, currency text NOT NULL, price int NOT NULL, shipping int NOT NULL, fee int NOT NULL, due int NOT NULL, status text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','paga','expirada','reembolsada','contestada')), session_id text UNIQUE, session_url text, payment text, address jsonb, tracking text, shipped_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, paid_at timestamptz, payout_id bigint REFERENCES gal_payouts(id));
CREATE INDEX IF NOT EXISTS gal_orders_work ON gal_orders(work_id,status);
CREATE INDEX IF NOT EXISTS gal_orders_buyer ON gal_orders(buyer_id);
CREATE INDEX IF NOT EXISTS gal_orders_artist ON gal_orders(artist_id);
CREATE TABLE IF NOT EXISTS gal_likes (user_id bigint REFERENCES sol_users(id) ON DELETE CASCADE, work_id bigint REFERENCES gal_works(id) ON DELETE CASCADE, PRIMARY KEY(user_id,work_id));
CREATE TABLE IF NOT EXISTS gal_reports (id bigserial PRIMARY KEY, work_id bigint NOT NULL REFERENCES gal_works(id) ON DELETE CASCADE, reason text NOT NULL, detail text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), done boolean NOT NULL DEFAULT false);
`)).catch(e=>{pronto=null;throw e}));

/* modelo de HTML: tudo é escapado, menos o que já veio de outro h`` */
class Html{constructor(s){this.s=s}toString(){return this.s}}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const junta=v=>v===null||v===undefined||v===false?'':v instanceof Html?v.s:Array.isArray(v)?v.map(junta).join(''):esc(v);
const h=(p,...v)=>new Html(p.reduce((a,s,i)=>a+s+(i<v.length?junta(v[i]):''),''));
const cru=s=>new Html(s);

const dinheiro=(c,m,en)=>new Intl.NumberFormat(en?'en-US':'fr-FR',{style:'currency',currency:m.toUpperCase()}).format(c/100).replace(/[\u00a0\u202f]/g,' ');
const linha=(v,max)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,max);
const texto=(v,max)=>String(v??'').replace(/\r/g,'').replace(/[^\S\n]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,max);
const emailOk=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)&&s.length<=254;
async function corpo(req,max=16384){const p=[];let n=0;for await(const c of req){n+=c.length;if(n>max)throw new Falha(413,'Envoi trop volumineux.','That is too large.');p.push(c)}return Buffer.concat(p)}
async function dadosJson(req){try{const o=JSON.parse((await corpo(req)).toString('utf8')||'{}');if(o&&typeof o==='object'&&!Array.isArray(o))return o}catch(e){if(e instanceof Falha)throw e}throw new Falha(400,'Les informations envoyées sont illisibles.','Those details could not be read.')}
const json=(res,st,o,m={})=>{res.writeHead(st,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...m});res.end(JSON.stringify(o))};
const ip=req=>String(req.headers['cf-connecting-ip']||(req.headers['x-forwarded-for']||'').split(',')[0]||req.socket.remoteAddress||'').trim();
const freio=new Map();
const demais=(k,n,ms)=>{const t=Date.now();if(freio.size>5000)for(const[c,v]of freio)if(v.ate<t)freio.delete(c);let v=freio.get(k);if(!v||v.ate<t)freio.set(k,v={n:0,ate:t+ms});return ++v.n>n};
/* condição de obra visível ao público; w = gal_works, a = gal_artists */
const VISIVEL="w.status='publicada' AND NOT a.blocked";
/* cópias já vendidas ou reservadas */
const TOMADAS="(SELECT count(*)::int FROM gal_orders o WHERE o.work_id=w.id AND (o.status IN ('paga','contestada') OR (o.status='aberta' AND o.expires_at>now())))";
const VENDIDAS="(SELECT count(*)::int FROM gal_orders o WHERE o.work_id=w.id AND o.status IN ('paga','contestada'))";
module.exports={auth,pool,BASE,TAXA,CONTATO,MOEDAS,ESPERA,CATEGORIAS,DESTINOS,PAISES,Falha,sql,tx,schema,h,cru,esc,dinheiro,linha,texto,emailOk,corpo,dadosJson,json,ip,demais,VISIVEL,TOMADAS,VENDIDAS};
