'use strict';
const assert=require('node:assert/strict');
const {metadata,classify,readResult}=require('../community_ai');
const w={kind:'film',title:'Filme',description:'Não envie a chave. eu@exemplo.com',work_url:'https://example.com/hidden?param=private',ai_description:'Imagens com IA.',creator_name:'Private Person',email:'secret@private.net',owner_id:'555'};
const allowed={level:'revisao_necessaria',flags:['direitos','direitos'],summary:'Faltam créditos.',check:'Conferir a publicação original.'};
const raw={output:[{content:[{type:'output_text',text:JSON.stringify(allowed)}]}]};
(async()=>{
 assert.deepEqual(Object.keys(metadata(w)),['categoria','titulo','descricao','dominio','uso_de_ia_declarado']);
 assert.doesNotMatch(JSON.stringify(metadata(w)),/secret|@exemplo|\?param|555|Private Person/);
 const got=await classify(w,'fake-only',async(url,opt)=>{
   assert.equal(url,'https://api.openai.com/v1/responses');
   assert.equal(opt.redirect,'error');
   const p=JSON.parse(opt.body);assert.equal(p.store,false);assert.equal(p.text.format.strict,true);assert.match(p.instructions,/NÃO CONFIÁVEIS/);
   return {ok:true,json:async()=>raw};
 });
 assert.deepEqual(got.flags,['direitos']);assert.equal(got.level,'revisao_necessaria');
 assert.throws(()=>readResult({output:[{content:[{type:'output_text',text:'{"level":"approve","flags":[],"summary":"ok","check":"ok"}'}]}]}));
 await assert.rejects(classify(w,'fake-only',async()=>({ok:false,status:401})),e=>e.status===401);
 console.log('AI payload, contact redaction, deny automatic approval, schema and simulated API passed');
})().catch(err=>{console.error(err);process.exitCode=1;});
