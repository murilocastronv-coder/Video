'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),zl=require('node:zlib');
const {createHash}=require('node:crypto');
const auth=require('./auth'),senha=require('./senha'),i18n=require('./i18n');
const {sql,schema,Falha,json,pool}=require('./galeria/nucleo');
const P=require('./galeria/paginas'),api=require('./galeria/api'),compra=require('./galeria/compra'),painel=require('./galeria/painel'),imagens=require('./galeria/imagens');
const tipos={css:'text/css; charset=utf-8',js:'application/javascript; charset=utf-8',woff:'font/woff',png:'image/png',svg:'image/svg+xml',webp:'image/webp'};
const fixos=new Map(fs.readdirSync(path.join(__dirname,'publico')).filter(f=>tipos[f.split('.').pop()]).map(f=>['/publico/'+f,[tipos[f.split('.').pop()],fs.readFileSync(path.join(__dirname,'publico',f))]]));
P.versao(createHash('sha256').update(fixos.get('/publico/estilo.css')[1]).update(fixos.get('/publico/app.js')[1]).digest('hex').slice(0,10));
fixos.set('/icon.svg',fixos.get('/publico/icone.svg'));fixos.set('/favicon.ico',fixos.get('/publico/icone-192.png'));
/* quem visitou o site antigo tem partes dele guardadas no aparelho: isto apaga tudo */
const varre="self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.map(c=>caches.delete(c)))).then(()=>self.registration.unregister())))";
for(const p of['/sw.js','/game-reminders/sw.js','/aurora/sw.js'])fixos.set(p,[tipos.js,Buffer.from(varre),'no-cache']);
fixos.set('/robots.txt',['text/plain; charset=utf-8',Buffer.from('User-agent: *\nDisallow: /api/\nDisallow: /admin\nSitemap: https://muriloarts.art/sitemap.xml\n')]);
const manifesto=en=>JSON.stringify({name:'Murilo Arts',short_name:'Murilo Arts',start_url:en?'/en':'/',scope:'/',display:'standalone',background_color:'#ffffff',theme_color:'#16423f',icons:[192,512].map(n=>({src:`/publico/icone-${n}.png`,sizes:`${n}x${n}`,type:'image/png'}))});
const CSP="default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'self'";
/* conta excluída: as obras saem do ar e o progresso ligado aos jogos antigos também é apagado */
auth.aoExcluir=async id=>{await schema();await sql("UPDATE gal_works SET status='removida' WHERE artist_id=$1",[id]);await sql('DELETE FROM aurora_guardians WHERE id IN (SELECT guardian_id FROM aurora_accounts WHERE user_id=$1)',[id]).catch(e=>{if(e.code!=='42P01')throw e});imagens.esquece()};
function manda(req,res,st,tipo,b,cab={}){
 b=Buffer.isBuffer(b)?b:Buffer.from(b);const h={'Content-Type':tipo,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',...cab};
 if(b.length>900&&/text|javascript|json|svg|xml/.test(tipo)){h.Vary='Accept-Encoding';if(/\bgzip\b/.test(String(req.headers['accept-encoding']||''))){b=zl.gzipSync(b);h['Content-Encoding']='gzip'}}
 h['Content-Length']=b.length;res.writeHead(st,h);res.end(req.method==='HEAD'?undefined:b);
}
const vai=(res,st,l)=>{res.writeHead(st,{Location:l,'Cache-Control':'no-store'});res.end()};
const origemOk=req=>{try{return new URL(req.headers.origin).host===req.headers.host}catch{return false}};
/* endereços do site antigo levam para a galeria */
const ANTIGO=/^\/(?:(?:en|fr|es)\/)?(?:aurora|darkness|series|catalogo|catalog|catalogue|videos|jogo|game|rpg|loja|shop|studio|enviar|submit|proposer|tienda|boutique|personagens|characters|explorar|explore|explorer|android|iphone|painel|midia|cartas|checkout|calls|recompensas|rewards|perfil|profile|sobre|about|jogos|games|regras-da-comunidade|guard[a-z-]+)(?:\/|$)/;
async function atende(req,res){
 const url=new URL(req.url,'http://localhost');let p=url.pathname.length>1?url.pathname.replace(/\/+$/,'')||'/':'/';
 if(p==='/healthz')return manda(req,res,200,'text/plain','ok',{'Cache-Control':'no-store'});
 if(p==='/api/stripe/webhook'&&req.method==='POST')return compra.webhook(req,res);
 const le=['GET','HEAD'].includes(req.method);
 if(le&&/^(cronicas-do-sol-partido\.onrender\.com|www\.muriloarts\.art)$/.test(req.headers.host||'')&&!p.startsWith('/api/'))return vai(res,302,'https://muriloarts.art'+url.pathname.replace(/^\/{2,}/,'/')+url.search);
 if(!le&&!origemOk(req))throw new Falha(403,'Origine non valide.','Invalid origin.');
 const en=res.en=i18n.en(req,url);
 const f=fixos.get(p);if(f&&le)return manda(req,res,200,f[0],f[1],{'Cache-Control':f[2]||(url.searchParams.has('v')?'public, max-age=31536000, immutable':'public, max-age=86400')});
 if(p==='/murilo-arts.webmanifest')return manda(req,res,200,'application/manifest+json; charset=utf-8',manifesto(url.searchParams.get('lang')==='en'),{'Cache-Control':'public, max-age=300'});
 if(['/api/conta','/api/cadastro','/api/login','/api/sair','/api/excluir'].includes(p)){if(p==='/api/excluir'&&pool)await schema();return auth(req,res,p)}
 if(senha.paths.test(p))return senha.handle(req,res,p);
 let visto;const user=()=>visto||(visto=auth.quem(req)),dono=()=>painel.dono(req);
 if(!pool)throw new Falha(503,'La galerie est en maintenance. Revenez dans quelques minutes.','The gallery is under maintenance. Come back in a few minutes.');
 await schema();
 if(p.startsWith('/api/g/'))return api.handle(req,res,p,{user,en});
 if(p.startsWith('/api/painel/'))return painel.handle(req,res,p);
 if(p.startsWith('/api/')){res.writeHead(404,{'Cache-Control':'no-store'});return res.end()}
 if(!le)throw new Falha(405,'Méthode non valide.','Invalid method.');
 if(p.startsWith('/img/'))return imagens.serve(req,res,p.slice(5),{user,dono});
 if(p==='/sitemap.xml')return manda(req,res,200,'application/xml; charset=utf-8',await P.mapa(),{'Cache-Control':'public, max-age=3600'});
 const html=(b,st=200)=>manda(req,res,st,'text/html; charset=utf-8',b,{'Cache-Control':'private, no-store','Content-Security-Policy':CSP});
 const u=await user(),c={en:/^\/en(\/|$)/.test(p),user:u,admin:dono()},U=P.U(c.en);
 if(c.en)p=p.slice(3)||'/';
 let m;
 if(m=/^\/telecharger\/([a-f0-9]{24})$/.exec(p)){if(!u)return vai(res,303,U('/connexion')+'?retour=/compte');const o=(await sql("SELECT o.title,w.file FROM gal_orders o JOIN gal_works w ON w.id=o.work_id WHERE o.id=$1 AND o.buyer_id=$2 AND o.kind='digital' AND o.status='paga'",[m[1],u.id]))[0];return o&&await imagens.original(res,o.file,o.title)?undefined:html(P.nada(c),404)}
 if(p==='/')return html(await P.inicio(c));
 if(p==='/oeuvres')return html(await P.obras(c,url.searchParams));
 if(m=/^\/oeuvre\/(\d{1,18})$/.exec(p)){const b=await P.obra(c,m[1]);return html(b||P.nada(c),b?200:404)}
 if(p==='/artistes')return html(await P.artistas(c));
 if(m=/^\/artiste\/([a-z0-9-]{1,60})$/.exec(p)){const b=await P.perfil(c,m[1]);return html(b||P.nada(c),b?200:404)}
 if(p==='/connexion'){const v=url.searchParams.get('retour')||'',para=/^\/(oeuvre\/\d+|atelier(\/nouvelle)?|compte)$/.test(v)?v:'/compte';return u?vai(res,303,U(para)):html(P.entrar(c,para))}
 if(p==='/mot-de-passe')return html(P.senha(c));
 if(p==='/achat')return html(P.compra(c,String(url.searchParams.get('s')||'').slice(0,260)));
 if(p==='/compte')return u?html(await P.conta(c)):vai(res,303,U('/connexion'));
 if(p==='/atelier'){const a=u?await api.artistaDe(u):null;return html(await P.estudio(c,a,url.searchParams.has('enviada')))}
 if(p==='/atelier/nouvelle')return !u?vai(res,303,U('/connexion')+'?retour=/atelier'):await api.artistaDe(u)?html(P.nova(c)):vai(res,303,U('/atelier'));
 if(p==='/conditions')return html(P.termos(c));
 if(p==='/confidentialite')return html(P.privacidade(c));
 if(/^\/(privacy|privacidade)$/.test(p))return vai(res,301,U('/confidentialite'));
 if(p==='/supprimer-compte')return html(P.excluir(c));
 if(/^\/(delete-account|excluir-conta)$/.test(p))return vai(res,301,U('/supprimer-compte'));
 if(p==='/admin'&&!c.en)return html(P.painel(c,c.admin?await painel.pagina():painel.login()));
 if(ANTIGO.test(url.pathname)||/^\/(fr|es)$/.test(p))return vai(res,302,c.en?'/en':'/');
 return html(P.nada(c),404);
}
http.createServer((req,res)=>{atende(req,res).catch(e=>{
 if(!(e instanceof Falha))console.error('Erro:',req.method,String(req.url).split('?')[0],e.code||'',e.message);
 if(res.headersSent)return res.destroy();
 const x=e instanceof Falha?e:e.code==='ERR_INVALID_URL'?new Falha(400,'Adresse non valide.','Invalid address.'):new Falha(500,'Un problème est survenu de notre côté. Réessayez.','Something failed on our side. Try again.'),t=res.en?x.en:x.pt;
 if(x.status===413)res.setHeader('Connection','close');
 if(String(req.url).startsWith('/api/'))return json(res,x.status,{error:t});
 res.writeHead(x.status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(t);
})}).listen(process.env.PORT||10000,'0.0.0.0',()=>{console.log('Galeria no ar | compras:',compra.aberta()?'abertas':'pausadas','| avisos da Stripe:',compra.avisos()?'ok':'faltando');
 if(pool)schema().then(async()=>{const d=await imagens.espaco();console.log('Banco ok | disco livre:',Math.round(d.livre/1048576),'de',Math.round(d.total/1048576),'MB')}).catch(e=>console.error('Banco:',e.code||e.message))});
setInterval(compra.confere,300000).unref();
setInterval(()=>{if(pool)schema().then(imagens.limpa).catch(e=>console.error('Limpeza:',e.message))},3600000).unref();
