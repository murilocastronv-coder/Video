'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {buildFingerprint,createGameUploads,UPLOAD,supportedDesktop,validateOrigin}=require('../studio_game_upload');
const {readGameZip,safeName}=require('../studio_game_zip');

const SITE='https://muriloarts.art';
const PLAY='https://cronicas-do-sol-partido.onrender.com';
const desktop={'user-agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/133.0.0.0 Safari/537.36','sec-ch-ua-platform':'"Linux"','sec-ch-ua-mobile':'?0'};
const android={...desktop,'sec-ch-ua-platform':'"Android"','sec-ch-ua-mobile':'?1','user-agent':'Mozilla/5.0 (Linux; Android 14) Mobile Chrome/133.0.0.0'};
const html='<!doctype html><title>A safe test game</title><script src="assets/game.js"></script><canvas id="world"></canvas>';
const build=rows=>execFileSync('python3',['-c',
 'import io,json,sys,stat,zipfile\na=io.BytesIO()\nwith zipfile.ZipFile(a,"w",compression=zipfile.ZIP_DEFLATED) as z:\n for name,data,mode in json.load(sys.stdin):\n  q=zipfile.ZipInfo(name);q.create_system=3;q.external_attr=(mode<<16);q.compress_type=zipfile.ZIP_DEFLATED\n  z.writestr(q,data)\nsys.stdout.buffer.write(a.getvalue())',
 ],{input:JSON.stringify(rows),maxBuffer:12*1024**2});
const good=()=>build([['index.html',html,0o100644],['assets/game.js','document.getElementById("world").dataset.ready="yes";',0o100644]]);
test('ZIP validated before writing; bounded names, types, sizes, CRC and entry',async()=>{
 const b=good(), ok=await readGameZip(b);
 assert.equal(ok.files.get('index.html').toString(),html);
 assert.equal(ok.files.size,2);
 for(const bad of [null,'..','x/../y','/x','x\\y','x/%2e','\u0000','x/y.', 'x y'])assert.equal(safeName(bad),null,bad);
 await assert.rejects(readGameZip(build([['example.html',html,0o100644]])),e=>e.gameCode==='entry');
 await assert.rejects(readGameZip(build([['index.html',html,0o100644],['asset.link','not a normal file',0o120777]])),e=>e.gameCode==='archive');
 await assert.rejects(readGameZip(build([['index.html',html,0o100644],['../bad.js','x',0o100644]])),e=>e.gameCode==='archive');
 await assert.rejects(readGameZip(build([['index.html',html,0o100644],['a.js','a',0o100644],['A.js','b',0o100644]])),e=>e.gameCode==='archive');
 await assert.rejects(readGameZip(build([['index.html',html,0o100644],['extension.exe','x',0o100644]])),e=>e.gameCode==='asset');
 await assert.rejects(readGameZip(build([['index.html',html,0o100644],['big.txt','a'.repeat(2*1024**2),0o100644]])),e=>e.gameCode==='quota');
 const bad=Buffer.from(b);const central=bad.indexOf(Buffer.from([0x50,0x4b,0x01,0x02]));bad.writeUInt32LE(42,central+16);
 await assert.rejects(readGameZip(bad),e=>e.gameCode==='archive');
});

test('unsupported platforms are fail-closed even for desktop-looking mobile UA',()=>{
 assert.equal(supportedDesktop({headers:desktop}),true);
 assert.equal(supportedDesktop({headers:android}),false);
 assert.equal(supportedDesktop({headers:{...desktop,'sec-ch-ua-platform':'"Android"'}}),false);
 assert.equal(supportedDesktop({headers:{'user-agent':desktop['user-agent']}}),false);
 for(const bad of [SITE,'http://cronicas-do-sol-partido.onrender.com',PLAY+'/g/','https://foreign.example',PLAY+':444','https://fake@cronicas-do-sol-partido.onrender.com'])assert.equal(validateOrigin(bad,new URL(SITE)),null,bad);
 assert.equal(validateOrigin(PLAY,new URL(SITE)),PLAY);
});
function mockDB(){
 const rows=new Map(),approved=new Set(), calls=[];
 let mediaSize=0;
 function sql({text,values:a}){
  calls.push({text,a});
  if(/CREATE TABLE|^(BEGIN|ROLLBACK|COMMIT)/.test(text.trim()))return {rows:[],rowCount:0};
  if(text.includes('pg_try_advisory_xact_lock')){assert.equal(a[0],613286975);return {rows:[{acquired:true}]};}
  if(text.includes("to_regclass('sol_community_media')"))return {rows:[{present:true}]};
  if(text.includes('FROM sol_community_media'))return {rows:[{size:mediaSize}]};
  if(text.includes('AS own_files'))return {rows:[{files:rows.size,total:[...rows.values()].reduce((s,r)=>s+r.size,0),own_files:[...rows.values()].filter(r=>r.owner===a[0]).length,own:[...rows.values()].filter(r=>r.owner===a[0]).reduce((s,r)=>s+r.size,0)}]};
  if(text.includes('INSERT INTO sol_community_game_builds')){const [id,owner,size]=a;rows.set(id,{owner,size,state:'writing'});return {rowCount:1};}
  if(text.includes('UPDATE sol_community_game_builds')){rows.get(a[0]).state='ready';return {rowCount:1};}
  if(text.includes('DELETE FROM sol_community_game_builds')){rows.delete(a[0]);return {rowCount:1,rows:[{id:a[0]}]};}
  if(text.includes('JOIN sol_community_works w')){
   assert.match(text,/w\.owner_id=g\.owner_id AND w\.kind='game'/);
   assert.match(text,/w\.status='approved' AND w\.published_at IS NOT NULL AND w\.ai_confirmed AND w\.rights_confirmed/);
   return {rows:rows.get(a[0])?.state==='ready'&&approved.has(a[0])?[{work_language:'en'}]:[]};
  }
  if(text.includes('SELECT 1 FROM sol_community_game_builds')){
   const row=rows.get(a[0]);
   return {rows:row?.state==='ready'&&(a.length===1||row.owner===a[1]||a[2]===true)?[{}]:[]};
  }
  throw Error('SQL fixture could not handle '+text);
 }
 return {rows,approved,calls,mediaSize:n=>mediaSize=n,pool:{query:async c=>sql(c),connect:async()=>({query:async c=>sql(c),release(){}})}};
}
async function fixture(t,{enabled=true}={}){
 const db=mockDB(), dir=await fs.mkdtemp(path.join(os.tmpdir(),'murilo-game-zip-test-'));
 const game=createGameUploads({pool:db.pool,origin:SITE,gameOrigin:enabled?PLAY:'',dir,currentUser:async req=>({id:req.headers['x-test-user']}),ensureUsersSchema:async()=>{},ensureWorksSchema:async()=>{},isAdmin:req=>req.headers['x-test-admin']==='yes',auto:false,onError:e=>assert.fail(e)});
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,SITE);
  if(game.routesToSandbox(req.headers.host,u.pathname))return game.sandboxRequest(req,res,u);
  if(req.headers.host===new URL(PLAY).hostname){res.writeHead(302,{Location:SITE+u.pathname});return res.end();}
  return game.handle(req,res,u);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(dir,{recursive:true,force:true});});
 const req=(url,options={})=>new Promise((resolve,reject)=>{
  const r=http.request({hostname:'127.0.0.1',port:server.address().port,path:url,method:options.method,headers:{host:new URL(options.origin||SITE).hostname,...desktop,...options.headers}},res=>{
   const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>{const body=Buffer.concat(chunks).toString();resolve({status:res.statusCode,headers:res.headers,body,json:()=>JSON.parse(body)});});
  });r.on('error',reject);r.end(options.body);
 });
 const upload=({user='1',origin=SITE,data=good(),headers={}}={})=>req(UPLOAD,{method:'POST',headers:{origin,'x-test-user':user,'content-type':'application/zip','content-length':String(data.length),'x-upload-length':String(data.length),...headers},body:data});
 return {game,db,dir,req,upload};
}
test('producer upload, owner-only preview, approval/revocation and desktop-only isolation',async t=>{
 const f=await fixture(t);assert.equal(f.game.enabled,true);
 assert.equal((await f.upload({origin:'https://elsewhere.example'})).status,403);
 assert.equal((await f.upload({user:''})).status,401);
 let u=await f.upload();assert.equal(u.status,201,u.body);const rec=u.json();
 const p=new URL(rec.previewUrl).pathname, view=new URL(rec.url).pathname;
 assert.match(rec.url,/^https:\/\/muriloarts\.art\/jogo-publicado\//);
 assert.equal(await f.game.owns('1',rec.url,'game'),true);
 assert.equal(await f.game.owns('2',rec.url,'game'),false);
 assert.equal(await f.game.owns('1',rec.url,'film'),false);
 assert.equal(await f.game.owns('1',rec.previewUrl,'game'),false);
 assert.equal(f.game.isLocalURL(PLAY+'/g/public/'+rec.id+'/index.html'),true);
 assert.equal(f.game.isLocalURL('https://www.muriloarts.art/jogo-%70ublicado/mp'),true);
 assert.equal((await f.req(p)).status,404);
 assert.equal((await f.req(p,{headers:{'x-test-user':'2'}})).status,404);
 let r=await f.req(p,{headers:{'x-test-user':'1',...android}});
 assert.equal(r.status,403);assert.doesNotMatch(r.body,/<iframe|\/g\//);
 r=await f.req(p,{headers:{'x-test-admin':'yes'}});
 assert.equal(r.status,200);assert.match(r.body,/sandbox="allow-scripts"/);assert.doesNotMatch(r.body,/allow-same-origin|script>/);
 const launch=new URL(r.body.match(/src="(https:[^"]+)"/)[1]);
 assert.equal(launch.origin,PLAY);
 assert.equal((await f.req(launch.pathname)).status,404,'same portal must never serve active asset');
 assert.equal((await f.req(launch.pathname,{origin:PLAY,headers:android})).status,404);
 r=await f.req(launch.pathname,{origin:PLAY});
 assert.equal(r.status,200);assert.equal(r.body,html);assert.match(r.headers['content-security-policy'],/^sandbox allow-scripts;/);
 assert.match(r.headers['content-security-policy'],/form-action 'none'; frame-src 'none'; worker-src 'none'/);
 assert.match(r.headers['content-security-policy'],/frame-ancestors https:\/\/muriloarts\.art/);
 assert.equal(r.headers['set-cookie'],undefined);
 r=await f.req(launch.pathname.replace('index.html','assets/game.js'),{origin:PLAY,headers:{origin:'null'}});
 assert.equal(r.status,200);assert.equal(r.headers['access-control-allow-origin'],'null');
 assert.equal(r.headers['access-control-allow-credentials'],undefined);
 r=await f.req(launch.pathname.replace(/\.[a-f0-9]{64}\//,'.'+'f'.repeat(64)+'/'),{origin:PLAY});
 assert.equal(r.status,404);
 assert.equal((await f.req(view)).status,404,'build remains pending');
 const alias='/g/public/'+rec.id+'/index.html';
 assert.equal((await f.req(alias,{origin:PLAY})).status,404,'direct public path pending');
 f.db.approved.add(rec.id);
 assert.equal((await f.req(view)).status,200);
 assert.equal((await f.req(alias,{origin:PLAY})).status,200);
 f.db.approved.delete(rec.id);
 assert.equal((await f.req(alias,{origin:PLAY})).status,404,'unpublish revokes immediately');
 assert.equal((await f.req('/admin',{origin:PLAY})).status,302,'preserve existing Render redirect');
 assert.equal((await f.req('/g/api/login',{origin:PLAY})).status,404,'game namespace exposes no portal APIs');
 assert.equal((await f.req(alias,{method:'POST',origin:PLAY})).status,404);
});
test('disabled state and existing physical upload quota block safely without writing game bytes',async t=>{
 const disabled=await fixture(t,{enabled:false});
 assert.equal((await disabled.upload()).status,503);
 assert.deepEqual(disabled.db.calls,[]);
 const f=await fixture(t);
 f.db.mediaSize(768*1024**2);
 assert.equal((await f.upload()).status,429);
 assert.deepEqual(await fs.readdir(path.join(f.dir,'.murilo-community-games')),[]);
});

test('actual Chromium executes only the offline demo inside the opaque cross-origin frame',async t=>{
 if(process.env.STUDIO_GAME_CHROMIUM!=='1')return t.skip('set STUDIO_GAME_CHROMIUM=1 for the local HTTPS browser harness');
 const https=require('node:https'),net=require('node:net');
 const {execFile}=require('node:child_process'),run=require('node:util').promisify(execFile);
 const PORTAL='https://portal.murilo.test', DEDICATED='https://jogos.portal.murilo.test';
 const host=new URL(PORTAL).hostname, assetHost=new URL(DEDICATED).hostname;
 const db=mockDB(), dir=await fs.mkdtemp(path.join(os.tmpdir(),'murilo-chromium-game-'));
 const key=path.join(dir,'local.key'),cert=path.join(dir,'local.crt');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-sha256','-nodes','-keyout',key,'-out',cert,'-days','1',
  '-subj','/CN='+host,'-addext','subjectAltName=DNS:'+host+',DNS:'+assetHost],{stdio:'ignore'});
 const proof=[],crossOriginReqs=[],openSockets=new Set();
 const game=createGameUploads({pool:db.pool,origin:PORTAL,gameOrigin:DEDICATED,dir,currentUser:async req=>({id:req.headers['x-test-user']}),ensureUsersSchema:async()=>{},ensureWorksSchema:async()=>{},auto:false,onError:e=>assert.fail(e)});
 assert.equal(game.enabled,true);
 const server=https.createServer({key:await fs.readFile(key),cert:await fs.readFile(cert)},(req,res)=>{
  const u=new URL(req.url,PORTAL);
  if(game.routesToSandbox(req.headers.host,u.pathname)){
   crossOriginReqs.push({path:u.pathname,destination:req.headers['sec-fetch-dest'],uaPlatform:req.headers['sec-ch-ua-platform'],uaMobile:req.headers['sec-ch-ua-mobile']});
   if(u.pathname.endsWith('/assets/proof.json'))proof.push({opaque:u.searchParams.get('opaque'),isolated:u.searchParams.get('isolated'),origin:req.headers.origin});
   return game.sandboxRequest(req,res,u);
  }
  return game.handle(req,res,u);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const data=build([
  ['index.html',html,0o100644],
  ['assets/game.js','let isolated = false; try { void parent.document; } catch { isolated = true; } fetch("./assets/proof.json?opaque=" + (self.origin === "null") + "&isolated=" + isolated).then(r => r.json());',0o100644],
  ['assets/proof.json','{"ok":true}',0o100644],
 ]);
 const receipt=await new Promise((resolve,reject)=>{
  const req=https.request({hostname:'127.0.0.1',port:server.address().port,path:UPLOAD,method:'POST',rejectUnauthorized:false,
   servername:host,headers:{host,origin:PORTAL,'x-test-user':'1','content-type':'application/zip','content-length':data.length}},res=>{
    const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,...JSON.parse(Buffer.concat(chunks).toString())}));});
  req.on('error',reject);req.end(data);
 });
 assert.equal(receipt.status,201,JSON.stringify(receipt));db.approved.add(receipt.id);
 const proxy=http.createServer((_,res)=>{res.writeHead(403);res.end();});
 proxy.on('connect',(req,client,head)=>{
  const names=[host+':443',assetHost+':443'];
  if(!names.includes(req.url)){client.end('HTTP/1.1 403 Forbidden\r\n\r\n');return;}
  const upstream=net.connect(server.address().port,'127.0.0.1',()=>{
   client.write('HTTP/1.1 200 Connection Established\r\n\r\n');if(head.length)upstream.write(head);
   client.pipe(upstream);upstream.pipe(client);
  });
  openSockets.add(client);openSockets.add(upstream);
  upstream.on('error',()=>client.destroy());client.on('error',()=>upstream.destroy());
  upstream.on('close',()=>openSockets.delete(upstream));client.on('close',()=>openSockets.delete(client));
 });
 await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{
  for(const sock of openSockets)sock.destroy();
  server.closeAllConnections();proxy.closeAllConnections();
  await Promise.all([new Promise(r=>server.close(r)),new Promise(r=>proxy.close(r))]);
  await fs.rm(dir,{force:true,recursive:true});
 });
 const runner=process.env.STUDIO_GAME_PLAYWRIGHT_PATH;
 if(runner){
  const {chromium}=require(runner);
  const browser=await chromium.launch({executablePath:process.env.STUDIO_GAME_CHROMIUM_BINARY,headless:true,
   args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking'],
   env:{...process.env,XDG_CACHE_HOME:path.join(dir,'cache')},proxy:{server:'http://127.0.0.1:'+proxy.address().port}});
  try{
   const page=await browser.newPage({ignoreHTTPSErrors:true});
   const resp=await page.goto(receipt.url,{waitUntil:'networkidle',timeout:12000});
   assert.equal(resp.status(),200,await page.content());
   assert.match(await page.content(),/<iframe[^>]+sandbox="allow-scripts"/);
  }finally{await browser.close();}
 }else{
  const out=await run(process.env.STUDIO_GAME_CHROMIUM_BINARY||'chromium',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--no-first-run',
    '--ignore-certificate-errors','--proxy-server=http://127.0.0.1:'+proxy.address().port,
    '--user-data-dir='+path.join(dir,'profile'),'--virtual-time-budget=6500','--dump-dom',receipt.url],{timeout:20000,maxBuffer:2*1024**2,XDG_CACHE_HOME:path.join(dir,'cache')});
  assert.match(out.stdout,/<iframe[^>]+sandbox="allow-scripts"/);
 }
 assert.deepEqual(proof,[{opaque:'true',isolated:'true',origin:'null'}],JSON.stringify(crossOriginReqs));
});
test('identical extracted games have the same fingerprint regardless of ZIP ordering', async()=>{
 const a=['index.html',html,0o100644],b=['assets/game.js','console.log(1)',0o100644];
 const fingerprint=async entries=>buildFingerprint((await readGameZip(build(entries))).files);
 assert.equal(await fingerprint([a,b]),await fingerprint([b,a]));
 assert.notEqual(await fingerprint([a,b]),await fingerprint([a,[b[0],'console.log(2)',b[2]]]));
 assert.notEqual(await fingerprint([a,b]),await fingerprint([a,['assets/play.js',b[1],b[2]]]));
});
