const {chromium,devices}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),http=require('node:http'),fs=require('node:fs/promises'),zlib=require('node:zlib');
// Optional browser QA: npm i --no-save playwright-core @sparticuz/chromium
// node testes/eternal-mobile.cjs; NATIVE=1 node testes/eternal-mobile.cjs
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
 const sp=(await import('@sparticuz/chromium')).default;
 let browser;
 try{
 browser=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args.filter(x=>x!=='--disable-web-security'),'--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const c=await browser.newContext({...devices['Galaxy S9+'],deviceScaleFactor:1});
 const p=await c.newPage(), d=await c.newCDPSession(p);p.setDefaultTimeout(15000);
 let errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|CSP/.test(m.text()))errors.push(m.text())});
 if(!process.env.NATIVE)await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('WebView does not support fullscreen'))});
 await p.goto(base+'/fr/eternal-monsters-online',{waitUntil:'domcontentloaded'});
 await p.getByRole('heading',{name:'Eternal Monsters Online'}).waitFor();
 await p.locator('#em-name').fill('Alfa Aether');await p.locator('#em-starters input[value=pyrax]').check();
 await p.locator('#em-create button[type=submit]').click();
 await p.locator('#em-canvas').waitFor();
 await p.waitForFunction(()=>document.querySelector('#em-canvas').width>100&&document.querySelector('#em-canvas').getContext('webgl2')!==null);
 await p.getByRole('button',{name:'Plein écran'}).tap();await p.locator(process.env.NATIVE?'#em-stage:fullscreen':'#em-stage.em-screen-fill').waitFor();
 assert(await p.evaluate(()=>{const r=document.querySelector('#em-stage').getBoundingClientRect();return Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-innerHeight)<2&&r.top===0;}));
 assert.equal(await p.getByRole('button',{name:'Quitter le plein écran'}).getAttribute('aria-pressed'),'true');
 const region=await p.locator('#em-stage').boundingBox(), j=await p.locator('#em-joystick').boundingBox(), jump=await p.locator('#em-jump').boundingBox();
 assert(j.x<region.width/2 && jump.x>region.width/2);
 assert(j.height>70 && jump.height>=44);
 await p.locator('#em-run').tap();
 assert.equal(await p.locator('#em-run').getAttribute('aria-pressed'),'true');
 await p.locator('#em-run').tap();
 const pt=(bx,offset=0,id=1)=>({x:bx.x+bx.width/2,y:bx.y+bx.height/2+offset,id});
 const touch=(type,touchPoints)=>d.send('Input.dispatchTouchEvent',{type,touchPoints});
 const currentZ=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('eternal-monsters-preview-1')).profile.z);
 const before=await currentZ();
 await touch('touchStart',[pt(j)]);
 await touch('touchMove',[pt(j,-30)]);
 await p.locator('#em-joystick.engaged').waitFor();
 assert.notEqual(await p.locator('.analog-thumb').evaluate(el=>getComputedStyle(el).transform),'none');
 await touch('touchStart',[pt(j,-30),pt(jump,0,2)]);
 await p.waitForTimeout(100);
 // End both touches after walking into interaction range.
 await p.locator('#em-joystick.engaged').waitFor();
 await p.waitForFunction(()=>!document.querySelector('#em-interact').disabled);
 await touch('touchEnd',[]);
 await p.locator('#em-joystick.engaged').waitFor({state:'hidden'});
 await p.waitForTimeout(1000);
 assert((await currentZ())<before-2);
 const stopped=await currentZ();await p.waitForTimeout(1100);assert(Math.abs((await currentZ())-stopped)<.28);
 await p.locator('#em-interact').tap();await p.locator('#em-stage #em-dialog[open]').waitFor();await p.locator('#em-close').tap();
 await p.locator('.world-settings summary').tap();await p.locator('#em-quality').selectOption('high');await p.locator('#em-near').tap();await p.locator('#em-far').tap();await p.locator('#em-quality').selectOption('low');await p.locator('.world-settings summary').tap();
 {
   await p.getByRole('button',{name:'Vue de face'}).tap();
   await p.getByRole('button',{name:'Revenir à la caméra de jeu'}).waitFor();
   await p.waitForTimeout(550);
   if(process.env.SCREENSHOTS)await p.screenshot({path:path.join(require('node:os').tmpdir(),'eternal-mobile-portrait.png')});
   await p.getByRole('button',{name:'Revenir à la caméra de jeu'}).tap();
 }
 if(process.env.SCREENSHOTS)await p.screenshot({path:path.join(require('node:os').tmpdir(),'eternal-mobile-full.png')});
 await p.getByRole('button',{name:'Quitter le plein écran'}).tap();await p.locator(process.env.NATIVE?'#em-stage:fullscreen':'#em-stage.em-screen-fill').waitFor({state:'hidden'});
 await p.reload({waitUntil:'domcontentloaded'});await p.locator('#em-canvas').waitFor();
 assert((await currentZ())<before-2);
 assert.deepEqual(errors,[]);
 console.log('PASS Galaxy touch: analog stick, separate controls, no stuck motion, phase dialog in fullscreen, quality/zoom, persisted progress');
 }finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
})().catch(err=>{console.error(err);process.exit(1);});
