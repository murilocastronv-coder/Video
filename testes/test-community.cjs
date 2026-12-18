'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const {test}=require('node:test');
const create=require('../community');

const origin='https://muriloarts.art';
function fakeDB(){
  let serial=0; const rows=[];
  const pool={rows, async query(spec){
    if(typeof spec==='string' && spec.includes('CREATE TABLE'))return {rows:[]};
    const {text,values}=spec;
    const project=r=>({kind:r.kind,title:r.title,description:r.description,work_url:r.work_url,creator_name:r.creator_name,work_language:r.work_language});
    if(text.includes('INSERT INTO')){
      if(rows.some(r=>r.work_url===values[4]))return {rowCount:0,rows:[]};
      const [kind,title,description,creator_name,work_url,ai_description,owner_id,title_key,work_key,automated_review_consent,work_language]=values;
      const row={id:String(++serial),kind,title,description,creator_name,work_url,ai_description,owner_id,title_key,work_key,automated_review_consent,work_language,status:'pending',review_note:'',approved:false};
      rows.push(row);return {rowCount:1,rows:[{id:row.id}]};
    }
    if(text.includes('UPDATE ')){
      const [status,note,id,expected]=values;const row=rows.find(r=>r.id===id&&r.status===expected);
      if(!row)return {rowCount:0};
      Object.assign(row,{status,review_note:note});return {rowCount:1};
    }
    if(text.includes("status='approved'"))return {rows:rows.filter(r=>r.status==='approved').map(project)};
    if(text.includes('WHERE owner_id='))return {rows:rows.filter(r=>r.owner_id===values[0])};
    if(text.includes('WHERE w.status=$1'))return {rows:rows.filter(r=>r.status===values[0]).map(r=>({...r,same_work:r.work_key&&rows.some(x=>x.owner_id!==r.owner_id&&x.work_key===r.work_key),same_title:r.title_key&&rows.some(x=>x.owner_id!==r.owner_id&&x.kind===r.kind&&x.title_key===r.title_key)}))};
    throw new Error('Unsupported SQL fixture');
  }};
  return pool;
}
const item={kind:'film',language:'pt',title:'Céu e mar',description:'Animação de curta duração.',creatorName:'Criador',
  url:'https://videos.muriloarts.art/ceu',ai:'IA usada para paisagens e animação.',madeWithAI:'yes',rights:'yes'};
const admin='sol_admin=mockadminsecret'.repeat(1);
test('submissions, transcript privacy, anti-forgery and publication lifecycle through HTTP', async t=>{
  const pool=fakeDB();
  const app=create({pool,isAdmin:(req)=>req.headers.cookie===admin,currentUser:(req)=>/producer=[12]/.test(String(req.headers.cookie))?{id:req.headers.cookie.slice(-1),name:'PRIVATE_NAME',email:'private@unit.test'}:null});
  const server=http.createServer((req,res)=>app.handle(req,res,new URL(req.url,origin)));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  let ip=0;
  const get=(path,headers={})=>fetch(base+path,{headers,redirect:'manual'});
  const post=(path,values,headers={})=>fetch(base+path,{method:'POST',headers:{origin,cookie:'producer=1','x-forwarded-for':'192.0.2.'+(++ip),'content-type':'application/x-www-form-urlencoded',...headers},body:new URLSearchParams(values).toString(),redirect:'manual'});
  let res=await get('/en/submit');assert.equal(res.status,303);assert.equal(res.headers.get('location'),'/en/producer?enviar=1');
  res=await post('/enviar',item,{cookie:''});assert.equal(res.status,401);
  res=await get('/en/producer');assert.equal(res.status,200);assert.match(await res.text(),/\/api\/cadastro\?lang=en/);assert.match(res.headers.get('content-security-policy'),/script-src 'nonce-/);
  res=await get('/en/submit',{cookie:'producer=1'});assert.equal(res.status,200);assert.match(await res.text(),/Submit your work/);assert.match(res.headers.get('content-security-policy'),/form-action 'self'/);
  res=await get('/enviar',{cookie:'producer=1'});assert.equal(res.status,200);assert.match(await res.text(),/Envie sua obra/);
  res=await get('/painel/curadoria');assert.equal(res.status,403);assert.match(res.headers.get('x-robots-tag'),/noindex/);
  res=await post('/enviar',item,{origin:'https://other.muriloarts.art'});assert.equal(res.status,403);
  res=await post('/enviar',item,{origin:''});assert.equal(res.status,403);
  for(const url of ['http://videos.muriloarts.art','https://127.0.0.1/foo','https://[::1]/foo','https://thing.local/foo','https://videos.muriloarts.art@evil.org','https://videos.muriloarts.art:444/foo','javascript:alert(1)']){
    res=await post('/enviar',{...item,url});assert.equal(res.status,400,url);
  }
  res=await post('/enviar',{...item,madeWithAI:'no'});assert.equal(res.status,400);
  res=await post('/enviar',{...item,rights:'no'});assert.equal(res.status,400);
  res=await post('/enviar',{...item,ai:'x'.repeat(9000)});assert.equal(res.status,413);
  res=await post('/enviar',{...item,website:'bot-input'});assert.equal(res.status,400);
  res=await post('/enviar',{...item,title:'<script>alert(1)</script>',ai:'Processo privado de composição de longa duração.'});assert.equal(res.status,303);
  assert.equal(res.headers.get('location'),'/produtor?enviado=1');assert.equal(pool.rows[0].status,'pending');
  assert.equal(pool.rows[0].owner_id,'1');
  res=await get('/produtor?enviado=1',{cookie:'producer=1'});let dashboard=await res.text();
  assert.match(dashboard,/Animação de curta duração/);assert.doesNotMatch(dashboard,/PRIVATE_NAME|private@unit.test|Processo privado/);
  res=await get('/en/producer',{cookie:'producer=2'});assert.doesNotMatch(await res.text(),/Animação de curta duração/);
  assert.deepEqual(await app.approved(),[]);
  res=await post('/en/submit',{...item,url:item.url+'#fragment'});assert.equal(res.status,409);
  res=await get('/painel/curadoria',{cookie:admin});assert.equal(res.status,200);
  let html=await res.text();assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/Processo privado/);
  let token=html.match(/name="csrf" value="([a-f0-9]{64})"/)[1];
  let approve={csrf:token,id:'1',expected:'pending',action:'approve',reviewed:'yes',note:'Motivo só para o moderador.'};
  res=await post('/painel/curadoria',approve);assert.equal(res.status,403);
  res=await post('/painel/curadoria',approve,{cookie:admin,origin:'https://other.tld'});assert.equal(res.status,403);
  res=await post('/painel/curadoria',{...approve,csrf:'f'.repeat(64)},{cookie:admin});assert.equal(res.status,403);
  res=await post('/painel/curadoria',{...approve,reviewed:''},{cookie:admin});assert.equal(res.status,400);
  res=await post('/painel/curadoria',approve,{cookie:admin});assert.equal(res.status,303);
  let [published]=await app.approved();
  assert.deepEqual(Object.keys(published).sort(),['creatorName','description','kind','language','title','url']);assert.equal(published.kind,'film');assert.equal(published.language,'pt');assert.equal(published.url,item.url);
  res=await post('/painel/curadoria',approve,{cookie:admin});assert.equal(res.status,409);
  res=await post('/painel/curadoria',{csrf:token,id:'1',expected:'approved',action:'unpublish'},{cookie:admin});assert.equal(res.status,303);
  assert.deepEqual(await app.approved(),[]);
  res=await post('/painel/curadoria',{csrf:token,id:'1',expected:'unpublished',action:'reject'},{cookie:admin});assert.equal(res.status,303);
  assert.deepEqual(await app.approved(),[]);
  res=await post('/enviar',{...item,title:'Céu, Mar e Terra!',url:'https://youtu.be/Q0bvx6JJ6fS'},{cookie:'producer=1'});assert.equal(res.status,303);
  res=await post('/en/submit',{...item,title:'CEU MAR E TERRA',url:'https://www.youtube.com/watch?v=Q0bvx6JJ6fS'},{cookie:'producer=2'});assert.equal(res.status,303);
  res=await get('/painel/curadoria',{cookie:admin});html=await res.text();
  assert.match(html,/identificador de obra/);assert.match(html,/título equivalente/);
  assert.equal(pool.rows[1].work_key,pool.rows[2].work_key);
  assert.equal(pool.rows[1].title_key,pool.rows[2].title_key);
  assert.deepEqual(await app.approved(),[]);
  const langs=[['/fr/proposer','/fr/producteur','fr','Langue de l’œuvre','Espace créateur','Français'],['/es/enviar','/es/productor','es','Idioma de la obra','Panel del creador','Español']];
  for(const [form,dash,language,label,heading,badge] of langs){
    let r=await get(form);assert.equal(r.status,303);assert.equal(r.headers.get('location'),dash+'?enviar=1');
    r=await get(dash+'?enviar=1');assert.equal(r.status,200);let h=await r.text();
    assert.ok(h.includes(heading));assert.ok(h.includes(JSON.stringify(form)));assert.match(h,/\/api\/login\?lang=en/);
    const nonce=h.match(/<script nonce="([^"]+)"/)[1];assert.ok(r.headers.get('content-security-policy').includes("'nonce-"+nonce+"'"));
    r=await get(form,{cookie:'producer=1'});assert.equal(r.status,200);h=await r.text();assert.ok(h.includes(label));
    assert.ok(h.includes('<html lang="'+language+'">'));assert.match(h,/<select id="language" name="language" required>/);
    assert.deepEqual([...h.match(/<select id="language"[\s\S]*?<\/select>/)[0].matchAll(/<option value="([a-z]+)"/g)].map(m=>m[1]),['pt','en','fr','es']);
    r=await post(form,{...item,language:'',url:'https://videos.muriloarts.art/'+language});assert.equal(r.status,400);
    r=await post(form,{...item,language:'xx',url:'https://videos.muriloarts.art/'+language});assert.equal(r.status,400);
    r=await post(form,{...item,language,title:'Original '+language,url:'https://videos.muriloarts.art/'+language});assert.equal(r.status,303);assert.equal(r.headers.get('location'),dash+'?enviado=1');
    r=await get(dash,{cookie:'producer=1'});h=await r.text();assert.ok(h.includes(badge));assert.ok(h.includes('Original '+language));
    r=await get(dash,{cookie:'producer=2'});assert.doesNotMatch(await r.text(),/Original (fr|es)/);
  }
  assert.deepEqual(await app.approved(),[]);
  pool.rows.push({...pool.rows[0],status:'approved',work_language:null});
  assert.equal((await app.approved())[0].language,null);
});
test('fails closed without database or admin callback',async()=>{
  const app=create();
  assert.deepEqual(await app.approved(),[]);
  const reply={writeHead(code){this.code=code;return this;},end(){}};
  await app.handle({method:'GET',headers:{}},reply,new URL('/painel/curadoria',origin));assert.equal(reply.code,403);
  await app.handle({method:'GET',headers:{}},reply,new URL('/enviar',origin));assert.equal(reply.code,503);
});
test('quick video form and submission are short, retain login intent, and require owned thumbnails',async t=>{
  const pool=fakeDB();
  const cover='9'.repeat(32);
  const app=create({pool,isAdmin:()=>false,currentUser:req=>req.headers.cookie==='producer=1'?{id:1,email:'private@example.org'}:null,
    media:()=>({enabled:true,isLocalURL:()=>false}),covers:()=>({owns:async(id,uid)=>id===cover&&uid==='1'}),authorPublicKey:()=> 'e'.repeat(32)});
  const server=http.createServer((req,res)=>app.handle(req,res,new URL(req.url,origin)));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const route=base+'/enviar?tipo=long';
  const guest=await fetch(route,{redirect:'manual'});
  assert.equal(guest.headers.get('location'),'/produtor?enviar=1&tipo=long');
  const login=await (await fetch(base+guest.headers.get('location'))).text();
  assert.match(login,/location.assign\("\/enviar\?tipo=long"\)/);
  const view=await (await fetch(route,{headers:{cookie:'producer=1'}})).text();
  assert.match(view,/Publicar vídeo/);assert.match(view,/id="quick-cover"/);assert.match(view,/id="quick-video"/);
  assert.doesNotMatch(view,/name="creatorName"|name="madeWithAI"|name="ai"/);
  const post=payload=>fetch(route,{method:'POST',redirect:'manual',headers:{origin,cookie:'producer=1','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(payload)});
  const simple={title:'Vídeo de teste',description:'Descrição simples de teste',url:'https://youtu.be/Q0bvx6JJ6fS',language:'pt',cover,confirm:'yes'};
  assert.equal((await post({...simple,confirm:''})).status,400);
  assert.equal((await post({...simple,cover:'8'.repeat(32)})).status,400);
  assert.equal((await post({...simple,url:'https://unsafe-example.org/my-video.mp4'})).status,400);
  assert.equal((await post(simple)).status,303);
  assert.equal(pool.rows[0].kind,'long');
  assert.equal(pool.rows[0].creator_name,'Criador EEEEEEEE');
  assert.equal(pool.rows[0].status,'pending');
});
