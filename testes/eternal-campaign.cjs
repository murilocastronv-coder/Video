const {chromium,devices}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),http=require('node:http'),fs=require('node:fs/promises'),zlib=require('node:zlib');
// Optional browser QA: npm i --no-save playwright-core @sparticuz/chromium
// node testes/eternal-campaign.cjs
const source=path.resolve(__dirname,'..');
const page=require(path.join(source,'studio_eternal_page'));
const webglFile=path.join(source,'eternal3d/world.js.gz');
(async()=>{
 const world=zlib.gunzipSync(await fs.readFile(webglFile));
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  if(u.pathname==='/cartas/eternal-world.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(world);}
  if(page.assets.has(u.pathname)){res.writeHead(200,{'Content-Type':u.pathname.endsWith('.css')?'text/css':u.pathname.endsWith('.webp')?'image/webp':'text/javascript'});return res.end(await fs.readFile(path.join(source,'public',u.pathname)));}
  if(page.byPath.has(u.pathname)){res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'"});return res.end(page.render(page.byPath.get(u.pathname)));}
  res.writeHead(404);res.end();
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+server.address().port;
 const sp=process.env.CHROMIUM_PATH?null:(await import('@sparticuz/chromium')).default;
 const until=async(fn,ms=15000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,45));}throw Error('Condition did not become true');};
 let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await sp.executablePath(),args:[...(sp?sp.args.filter(x=>x!=='--disable-web-security'):['--no-sandbox','--disable-dev-shm-usage']),'--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const c=await browser.newContext({...devices['Galaxy S9+'],deviceScaleFactor:1});
 const p=await c.newPage(), d=await c.newCDPSession(p);p.setDefaultTimeout(15000);
 let errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|CSP/.test(m.text()))errors.push(m.text())});
 await p.addInitScript(()=>{
  Element.prototype.requestFullscreen=()=>Promise.reject(new Error('WebView does not support fullscreen'));
  const k='eternal-monsters-preview-1';
  if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({profile:{name:'Alfa Aether',starter:'aquaryn',x:0,z:12,cores:5,creatures:[{species:'aquaryn',quantity:1}]},progress:{}}));
 });
 await p.goto(base+'/eternal-monsters-online',{waitUntil:'domcontentloaded'});
 await p.getByRole('heading',{name:'Eternal Monsters Online'}).waitFor();
 await p.waitForFunction(()=>document.querySelector('#em-canvas').width>100&&document.querySelector('#em-canvas').getContext('webgl2')!==null);
 await p.getByRole('button',{name:'Tela cheia',exact:true}).tap();await p.locator('#em-stage.em-screen-fill').waitFor();
 await p.locator('.world-settings summary').tap();await p.locator('#em-quality').selectOption('low');await p.locator('.world-settings summary').tap();
 await p.locator('#em-adventure-tools').getByRole('button',{name:'Som',exact:true}).tap();
 await p.locator('#em-adventure-tools').getByRole('button',{name:'Silenciar',exact:true}).waitFor();
 const h=p.locator('#em-adventure-tools').getByRole('button',{name:'História',exact:true});
 await h.tap();
 const sm=p.locator('#em-adventure-dialog');
 assert.equal(await sm.locator('select').first().locator('option').count(),30);
 assert.equal(await sm.locator('select').first().locator('option:disabled').count(),29);
 assert.equal(await sm.locator('h2').innerText(),'Mapa 1 · Vale das Origens: O Primeiro Vínculo');
 console.log('PASS mobile HUD, audio opt-in, campaign index and level lock');
 await sm.getByRole('button',{name:'Automático',exact:true}).tap();
 const bm=p.locator('#em-battle-dialog');
 await bm.waitFor({state:'visible', timeout:85000});
 const store=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('eternal-monsters-preview-1')));
 assert.equal((await store()).progress.lira,true);
 await bm.getByRole('button',{name:'Pausar automático',exact:true}).tap();
 await p.locator('#em-stage.em-in-battle').waitFor();
 await until(()=>bm.getByRole('button',{name:'Ataque',exact:true}).isEnabled());
 const hp=Number(await bm.locator('.wild progress').getAttribute('value'));
 const box=await p.locator('#em-canvas').boundingBox(), commands=await bm.boundingBox();
 assert(box.y+box.height<commands.y+14,'3D view must not sit under the controls');
 if(process.env.EM_QA_SCREENSHOTS)await p.screenshot({path:'/tmp/em-fight-idle.png'});
 await bm.getByRole('button',{name:'Ataque',exact:true}).tap();
 assert.equal(await bm.getByRole('button',{name:'Ataque',exact:true}).isDisabled(),true);
 await until(async()=>Number(await bm.locator('.wild progress').getAttribute('value'))<hp);
 await bm.getByRole('button',{name:'Ataque',exact:true}).waitFor();
 await bm.getByRole('button',{name:'Defender',exact:true}).tap();

 console.log('PASS clear mobile battle stage, synchronized HP, manual attack and guard');
 await bm.getByRole('button',{name:'Automático',exact:true}).tap();
 await until(async()=>(await store()).progress.adventure?.region===1,45000);
 const result=await store();assert.equal(result.progress.adventure.done[0],0);
 assert(result.progress.adventure.xp>0);assert(result.progress.firstCapture);
 assert(result.profile.creatures.some(c=>c.species==='braseiro'));
 await p.locator('#em-adventure-tools').getByRole('button',{name:'Pausar automático',exact:true}).tap();
 await p.reload({waitUntil:'domcontentloaded'});
 await p.locator('#em-adventure-summary h2').waitFor();
 assert((await p.locator('#em-adventure-summary h2').innerText()).includes('Mapa 2/30'));
 assert.deepEqual(errors,[]);
 const landscape=await browser.newContext({viewport:{width:720,height:360},hasTouch:true,deviceScaleFactor:1});
 const wide=await landscape.newPage();
 await wide.addInitScript(()=>localStorage.setItem('eternal-monsters-preview-1',JSON.stringify({profile:{name:'Teste',starter:'voltari',x:-18.5,z:-15,cores:5,creatures:[{species:'voltari',quantity:1}]},progress:{lira:true}})));
 await wide.goto(base+'/eternal-monsters-online',{waitUntil:'domcontentloaded'});
 await wide.locator('#em-stage.em-in-battle').waitFor();
 const wideView=await wide.locator('#em-canvas').boundingBox(),wideCommands=await wide.locator('#em-battle-dialog').boundingBox();
 assert(wideView.x+wideView.width<=wideCommands.x,'landscape combat controls must be beside the stage');
 const wideDialog=wide.locator('#em-battle-dialog');
 await wideDialog.getByRole('button',{name:'Ataque',exact:true}).tap();
 await wideDialog.getByRole('button',{name:'Poder',exact:true}).tap();
 if(process.env.EM_QA_SCREENSHOTS){await wide.waitForTimeout(300);await wide.screenshot({path:'/tmp/em-fight-wide.png'});}
 await until(()=>wideDialog.getByRole('button',{name:'Ataque',exact:true}).isEnabled());
 await landscape.close();
 console.log('PASS automatic victory/capture/travel, save/reload');

 }finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
})().catch(err=>{console.error(err);process.exit(1);});
