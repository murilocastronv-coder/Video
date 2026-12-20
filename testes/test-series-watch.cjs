'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const http=require('node:http');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {renderWatch}=require('../studio_series_watch');
const path='/series/cronicas-do-sol-partido/temporada-1/episodio-1';
const pt2=path.replace(/1$/,'2'),pt3=path.replace(/1$/,'3');
const en='/en/series/chronicles-of-the-broken-sun/season-1/episode-1';
const key='muriloarts:watch-progress:v1';
const fixture={id:'p9Naufmc3dU',slug:path,season:1,number:1,title:'A Chama Desperta',series:'Crônicas do Sol Partido',thumbnail:'https://i.ytimg.com/vi/p9Naufmc3dU/hqdefault.jpg',language:'pt-BR',description:'Original'};
test('renders four locales with actual media language and safe canonical metadata',()=>{
 for(const [locale,code] of Object.entries({pt:'pt-BR',en:'en',fr:'fr',es:'es'})){
  const entry={...fixture,description:'</script><img src=x onerror=alert(1)>'};
  let html=renderWatch({entry,episodes:[entry,{...entry,slug:pt2,number:2}],locale,base:'https://muriloarts.art'});
  assert.match(html,new RegExp('<html lang="'+code+'"'));
  assert.ok(html.includes('https://muriloarts.art'+path));
  assert.match(html,/<h1 lang="pt-BR"/);
  assert.match(html,/data-video-id="p9Naufmc3dU"/);
  assert.ok(html.includes('href="'+pt2+(locale==='pt'?'':'?ui='+locale)+'"'));
  assert.doesNotMatch(html,/<img src=x|<script>alert/);
 }
});
test('serves actual published episodes and verifies progress/navigation in mobile Chromium',async t=>{
 if(!process.env.STREAM_CHROMIUM)return t.skip('set STREAM_CHROMIUM=/path/to/chromium to run browser QA');
 const {chromium}=require('playwright');
 const probe=http.createServer().listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));
 const origin='http://127.0.0.1:'+port;
 const app=spawn(process.execPath,['server.js'],{cwd:require('node:path').resolve(__dirname,'..'),env:{...process.env,DATABASE_URL:'',PORT:String(port)},stdio:['ignore','pipe','pipe']});
 t.after(()=>{app.kill()});
 let log='';app.stderr.on('data',x=>{log+=x});
 for(let i=0;i<60;i++){if(await fetch(origin+'/healthz').then(x=>x.ok,()=>false))break;await new Promise(r=>setTimeout(r,150));}
 assert.ok(await fetch(origin+'/healthz').then(x=>x.ok,()=>false),log);
 const browser=await chromium.launch({executablePath:process.env.STREAM_CHROMIUM,headless:true,args:['--disable-dev-shm-usage','--no-sandbox']});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true,userAgent:'Android test MuriloArtsAndroid/1'});
 await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><title>YouTube test fixture</title>'}));
 await page.route('https://i.ytimg.com/**',r=>r.abort());
 await page.route('https://www.youtube.com/iframe_api',r=>r.fulfill({contentType:'text/javascript',body:`
  window.YT={PlayerState:{PLAYING:1,PAUSED:2,ENDED:0},Player:class {
   constructor(frame,options){this.t=0;this.opts=options;window.fake=this;options.events.onReady({target:this});}
   getCurrentTime(){return this.t} getDuration(){return 421}
   seekTo(time){this.t=time}
   state(state,time){this.t=time;this.opts.events.onStateChange({target:this,data:state})}
  }};
  window.onYouTubeIframeAPIReady();
 `}));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=undefined});
 const status=await page.goto(origin+path+'?ui=fr');
 assert.equal(status.status(),200);
 assert.equal(await page.locator('html').getAttribute('lang'),'fr');
 assert.match(await page.locator('.sw-kicker').innerText(),/portugais/);
 assert.equal(await page.locator('iframe').count(),0);
 await page.getByRole('button',{name:'Regarder',exact:false}).first().click();
 await page.waitForFunction(()=>window.fake);
 const src=new URL(await page.locator('iframe').getAttribute('src'));
 assert.equal(src.hostname,'www.youtube-nocookie.com');
 assert.equal(src.searchParams.get('origin'),origin);
 assert.equal(src.searchParams.get('enablejsapi'),'1');
 assert.equal(src.searchParams.get('playsinline'),'1');
 await page.getByRole('button',{name:'Plein écran'}).click();
 assert.ok(await page.locator('body.sw-immersive').count());
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('body.sw-immersive').count(),0);
 await page.evaluate(()=>{window.fake.state(1,0);window.fake.state(2,67)});
 const rec=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 assert.deepEqual([rec[0].url,rec[0].time,rec[0].completed],[path,67,false]);
 await page.reload();
 await page.getByRole('button',{name:'Reprendre à 1:07',exact:false}).click();
 await page.waitForFunction(()=>window.fake);
 assert.equal(new URL(await page.locator('iframe').getAttribute('src')).searchParams.get('start'),'67');
 assert.equal(await page.evaluate(()=>{window.fake.state(1,64);return window.fake.getCurrentTime()}),67);
 await page.evaluate(()=>window.fake.state(0,421));
 assert.match(await page.locator('[data-player-status]').innerText(),/Épisode terminé/);
 assert.ok(await page.locator('[data-complete-next]').isVisible());
 assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k))[0].completed,key),true);
 await page.locator('[data-complete-next]').click();
 assert.equal(new URL(page.url()).pathname,pt2);
 assert.equal(new URL(page.url()).searchParams.get('ui'),'fr');
 assert.equal(await page.locator('[data-next]').getAttribute('href'),pt3+'?ui=fr');
 await page.goto(origin+en+'?ui=es');
 assert.match(await page.locator('.sw-kicker').innerText(),/inglés/);
 assert.equal(await page.locator('[data-series-watch]').getAttribute('data-video-id'),'FC3VUO363oo');
 assert.ok(await fetch(origin+'/catalogo/jogos').then(x=>x.ok));
 assert.equal((await fetch(origin+path,{method:'HEAD'})).status,200);
 assert.equal((await fetch(origin+path,{method:'POST'})).status,405);
});
