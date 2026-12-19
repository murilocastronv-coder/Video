'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {createMedia,signature,byteRange,LIMITS,UPLOAD}=require('../studio_media_upload');
const SITE='https://muriloarts.art';
function mp3Fixture(){
 const frame=Buffer.alloc(417);
 frame.writeUInt32BE(0xfffb9000,0);
 return Buffer.concat([frame,frame]);
}
test('byte ranges enforce one valid range',()=>{
 assert.equal(byteRange(undefined,100),null);
 assert.deepEqual(byteRange('bytes=0-4',100),{start:0,end:4});
 assert.deepEqual(byteRange('bytes=-7',100),{start:93,end:99});
 assert.deepEqual(byteRange('bytes=5-200',100),{start:5,end:99});
 for(const v of ['bytes=100-','bytes=6-5','bytes=0-1,4-7','bytes=-0','bytes=-','bad'])assert.equal(byteRange(v,100),false,v);
});
test('cold filesystem verifies actual synthetic codec formats from ffmpeg',async t=>{
 try{execFileSync('ffmpeg',['-version'],{stdio:'ignore'});}catch{return t.skip('ffmpeg unavailable');}
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'murilo-fixtures-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const root=['-nostdin','-hide_banner','-loglevel','error','-y'];
 for(const [name,args,mime] of [
  ['a.mp3',['-f','lavfi','-i','sine=frequency=330','-t','0.5','-c:a','libmp3lame'],'audio/mpeg'],
  ['a.mp4',['-f','lavfi','-i','color=blue:size=128x72:rate=15','-t','0.5','-c:v','libx264','-pix_fmt','yuv420p'],'video/mp4'],
  ['a.webm',['-f','lavfi','-i','color=red:size=128x72:rate=15','-t','0.5','-c:v','libvpx-vp9'],'video/webm']
 ]){
  const file=path.join(dir,name);
  execFileSync('ffmpeg',[...root,...args,file]);
  const fd=await fs.open(file,'r');
  try{
   assert.equal(await signature(fd,mime,(await fd.stat()).size),true,name);
   assert.equal(await signature(fd,mime==='audio/mpeg'?'video/mp4':'audio/mpeg',(await fd.stat()).size),false);
  }finally{await fd.close();}
 }
});

test('audio-only MP4 is a valid Telegram call but not a catalog video',async t=>{
 try{execFileSync('ffmpeg',['-version'],{stdio:'ignore'});}catch{return t.skip('ffmpeg unavailable');}
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'murilo-call-mp4-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'call.mp4');
 execFileSync('ffmpeg',['-nostdin','-v','error','-f','lavfi','-i','sine=frequency=330','-t','1','-c:a','aac',file]);
 const fd=await fs.open(file,'r');
 try{
  const {size}=await fd.stat();
  assert.equal(await signature(fd,'video/mp4',size,'call'),true);
  assert.equal(await signature(fd,'video/mp4',size,'short'),false);
 }finally{await fd.close();}
});

async function fixture(t,{enabled=true}={}){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'murilo-native-upload-'));
 const rows=new Map(),approved=new Set(), calls=[];
 function sql({text,values:a}){
  calls.push({text,a});
  if(/CREATE TABLE|^(BEGIN|ROLLBACK|COMMIT)/.test(text.trim()))return {rows:[],rowCount:0};
  if(text.includes('pg_try_advisory_xact_lock'))return {rows:[{acquired:true}]};
  if(text.includes("to_regclass('sol_community_game_builds')"))return {rows:[{present:false}]};
  if(text.includes('SELECT coalesce(sum'))return {rows:[{total:0,files:0,own:0,own_files:0,live:0,own_live:0}]};
  if(text.includes('INSERT INTO sol_community_media_budget'))return {rowCount:1};
  if(text.includes('INSERT INTO sol_community_media')){const [id,owner,kind,mime,size]=a;rows.set(id,{id,owner,kind,mime,size,state:'writing'});return {rowCount:1};}
  if(text.includes('UPDATE sol_community_media')){const row=rows.get(a[0]);row.state='ready';return {rowCount:1};}
  if(text.includes('DELETE FROM sol_community_media WHERE id=')){rows.delete(a[0]);return {rowCount:1};}
  if(text.includes('JOIN sol_community_works w')){
   const row=rows.get(a[0]);const show=row?.state==='ready'&&approved.has(a[0]);
   assert.match(text,/w\.owner_id=m\.owner_id AND w\.kind=m\.kind/);
   assert.match(text,/w\.status='approved' AND w\.published_at IS NOT NULL AND \(w\.kind='call' OR w\.ai_confirmed\) AND w\.rights_confirmed/);
   return {rows:show?[row]:[]};
  }
  if(text.includes('SELECT mime,size FROM sol_community_media')){
   const r=rows.get(a[0]);return {rows:r?.state==='ready'&&(a[2]===true||r.owner===a[1])?[r]:[]};
  }
  if(text.includes('SELECT size FROM sol_community_media')){
   const r=rows.get(a[0]);return {rows:r?.state==='ready'&&r.owner===a[1]&&r.kind===a[2]?[r]:[]};
  }
  throw Error('SQL fixture does not handle '+text);
 }
 const pool={query:async c=>sql(c),connect:async()=>({query:async c=>sql(c),release(){}})};
 const media=createMedia({pool,dir:enabled?dir:'',currentUser:async req=>({id:req.headers['x-user']}),ensureUsersSchema:async()=>{},isAdmin:req=>req.headers['x-moderator']==='yes',origin:SITE,auto:false});
 const server=http.createServer((req,res)=>media.handle(req,res,new URL(req.url,SITE)));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await fs.rm(dir,{recursive:true,force:true});});
 const req=(url,options)=>fetch('http://127.0.0.1:'+server.address().port+url,options);
 const send=async({user='1',mime='audio/mpeg',kind='music',origin=SITE,body=mp3Fixture(),headers={}}={})=>
  req(UPLOAD+'?kind='+kind,{method:'POST',headers:{origin,'x-user':user,'content-type':mime,'x-upload-length':String(body.length),...headers},body});
 return {media,req,send,approved,rows,dir,calls};
}

test('upload fails closed when storage unset, no disk or postgres work performed',async t=>{
 const f=await fixture(t,{enabled:false});
 assert.equal(f.media.enabled,false);
 assert.equal((await f.send()).status,503);
 assert.deepEqual(f.calls,[]);
 assert.equal((await f.req('/midia/'+'a'.repeat(32))).status,404);
});
test('file stays private until confirmed, native range works and owner attachment is strict',async t=>{
 const f=await fixture(t);
 const response=await f.send();
 assert.equal(response.status,201);
 const sent=await response.json(), url=new URL(sent.url), preview=new URL(sent.previewUrl);
 assert.equal(sent.state,'private');assert.match(sent.id,/^[a-f0-9]{32}$/);
 assert.equal(f.media.isLocalURL('https://www.muriloarts.art/m%69dia/privada'),true);
 assert.equal(await f.media.owns('1',sent.url,'music'),true);
 assert.equal(await f.media.owns('2',sent.url,'music'),false);
 assert.equal(await f.media.owns('1',sent.previewUrl,'music'),false);
 assert.equal(await f.media.owns('1',sent.url,'film'),false);
 assert.equal((await f.req(url.pathname)).status,404);
 assert.equal((await f.req(preview.pathname)).status,404);
 assert.equal((await f.req(preview.pathname,{headers:{'x-user':'2'}})).status,404);
 const ok=await f.req(preview.pathname,{headers:{'x-user':'1'}});
 assert.equal(ok.status,200);assert.equal(ok.headers.get('cache-control'),'private, no-store');assert.equal((await ok.arrayBuffer()).byteLength,sent.size);
 assert.equal((await f.req(preview.pathname,{headers:{'x-moderator':'yes'},method:'HEAD'})).status,200);
 f.approved.add(sent.id);
 const part=await f.req(url.pathname,{headers:{range:'bytes=0-7'}});
 assert.equal(part.status,206);assert.equal(part.headers.get('content-range'),'bytes 0-7/'+sent.size);
 assert.equal((await part.arrayBuffer()).byteLength,8);
 assert.equal((await f.req(url.pathname,{headers:{range:'bytes=9999-'}})).status,416);
 f.approved.delete(sent.id);
 assert.equal((await f.req(url.pathname)).status,404);
});
test('rejects cross-origin, unsigned, executable/game, MIME spoof and oversized uploads',async t=>{
 const f=await fixture(t);
 assert.equal((await f.send({origin:'https://example.net'})).status,403);
 assert.equal((await f.send({user:''})).status,401);
 assert.equal((await f.send({kind:'game'})).status,415);
 assert.equal((await f.send({mime:'application/octet-stream'})).status,415);
 assert.equal((await f.send({headers:{'x-upload-length':String(LIMITS.music+1)}})).status,413);
 assert.equal((await f.send({body:Buffer.from('<html><script>this is not real audio</script></html>')})).status,415);
 assert.equal(f.rows.size,0);
 assert.deepEqual(await fs.readdir(path.join(f.dir,'.murilo-community-media')),[]);
});

test('Telegram recordings accept MP3/MP4 only, honor per-type limits and private receipts',async t=>{
 const f=await fixture(t);
 assert.equal((await f.send({kind:'call',mime:'video/webm'})).status,415);
 assert.equal((await f.send({kind:'call',headers:{'x-upload-length':String(50*1024**2+1)}})).status,413);
 assert.equal((await f.send({kind:'call',mime:'video/mp4',body:mp3Fixture()})).status,415);
 const upload=await f.send({kind:'call'});assert.equal(upload.status,201);
 const sent=await upload.json();
 assert.equal(sent.kind,'call');
 assert.equal(await f.media.owns('1',sent.url,'call'),true);
 assert.equal(await f.media.owns('1',sent.url,'music'),false);
 assert.equal(await f.media.owns('2',sent.url,'call'),false);
 assert.equal((await f.req(new URL(sent.url).pathname)).status,404);
 f.approved.add(sent.id);
 assert.equal((await f.req(new URL(sent.url).pathname,{headers:{range:'bytes=0-8'}})).status,206);
});
