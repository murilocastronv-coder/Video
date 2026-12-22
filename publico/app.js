'use strict';
(()=>{
const en=document.documentElement.lang==='en',l=(p,e)=>en?e:p,$$=(s,r=document)=>[...r.querySelectorAll(s)];
async function pede(url,dados,cru){
 let r;try{r=await fetch(url+(en?'?lang=en':''),{method:'POST',headers:{'Content-Type':cru?(dados.type||'application/octet-stream'):'application/json'},body:cru?dados:JSON.stringify(dados)})}catch{throw Error(l('Pas de connexion. Vérifiez votre accès à Internet et réessayez.','No connection. Check your internet and try again.'))}
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||l('Cela n’a pas fonctionné. Réessayez.','That did not work. Try again.'));return j}
function fala(f,t,ruim){let p=f.querySelector(':scope>.erro,:scope>.dito');if(!p){p=document.createElement('p');p.setAttribute('role','alert');f.append(p)}p.className=ruim?'erro':'dito';p.textContent=t;p.scrollIntoView({block:'nearest'})}
function segue(j,f){if(j.fora){location.href=j.fora;return true}if(j.ir){location.href=j.ir;return true}if(j.recarrega){location.reload();return true}const m=typeof j.msg==='string'?j.msg:'';if(m){if(j.limpa)f.reset();fala(f,m)}return false}
const junta=(f,b)=>{const o={};for(const c of f.elements){if(!c.name||c.type==='file'||c.disabled)continue;if(c.type==='checkbox')o[c.name]=c.checked;else if(c.type==='radio'){if(c.checked)o[c.name]=c.value}else if(c.type==='submit'||c.tagName==='BUTTON')continue;else o[c.name]=c.value}if(b&&b.name)o[b.name]=b.value;for(const e of $$('[data-envio]',f))if(e.dataset.id)o[e.dataset.envio]=e.dataset.id;return o};
const trava=(f,v)=>$$('button',f).forEach(b=>{b.disabled=v});
for(const f of $$('form[data-form],form[data-conta],form[data-senha]'))f.addEventListener('submit',async e=>{
 e.preventDefault();if(f.dataset.confirma&&!confirm(f.dataset.confirma))return;
 if($$('[data-envio]',f).some(x=>x.dataset.ocupado)){fala(f,l('Attendez la fin de l’envoi de l’image.','Wait for the image to finish uploading.'),true);return}
 const o=junta(f,e.submitter);trava(f,true);
 try{
  if(f.dataset.conta){await pede(f.dataset.conta,o);location.href=f.dataset.conta==='/api/excluir'?(en?'/en':'/'):(document.querySelector('[data-entrar]')||{dataset:{}}).dataset.entrar||'/compte';return}
  if('senha'in f.dataset){await pede('/api/senha/nova',{t:chave,password:o.password});location.href=en?'/en/compte':'/compte';return}
  if(segue(await pede(f.dataset.form,o),f))return;
 }catch(x){fala(f,x.message,true)}trava(f,false)});
for(const b of $$('[data-api]'))b.addEventListener('click',async()=>{if(b.dataset.confirma&&!confirm(b.dataset.confirma))return;b.disabled=true;try{if(segue(await pede(b.dataset.api,JSON.parse(b.dataset.dados)),b.parentElement))return}catch(x){fala(b.parentElement,x.message,true)}b.disabled=false});
let chave='';if(document.querySelector('[data-senha]')){chave=location.hash.slice(1);history.replaceState(null,'',location.pathname)}
for(const b of $$('[data-sair]'))b.addEventListener('click',async()=>{try{await pede('/api/sair',{})}catch{}location.href=en?'/en':'/'});
for(const b of $$('[data-copia]'))b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(b.dataset.copia);b.textContent=l('Copié','Copied')}catch{prompt('',b.dataset.copia)}});
for(const b of $$('[data-partilha]'))b.addEventListener('click',async()=>{const u=b.dataset.partilha;try{if(navigator.share)await navigator.share({title:document.title,url:u});else{await navigator.clipboard.writeText(u);b.textContent=l('Lien copié','Link copied')}}catch{}});
for(const b of $$('[data-curtir]'))b.addEventListener('click',async()=>{try{const j=await pede('/api/g/curtir',{id:b.dataset.curtir});b.setAttribute('aria-pressed',j.curtiu);b.querySelector('[data-n]').textContent=j.n}catch{}});
for(const s of $$('form[data-auto] select'))s.addEventListener('change',()=>s.form.requestSubmit());
for(const e of $$('[data-envio]')){const i=e.querySelector('input'),img=e.querySelector('img'),p=e.querySelector('p');let vez=0;i.addEventListener('change',async()=>{
 const a=i.files[0],n=++vez;delete e.dataset.id;p.className='';if(!a){p.textContent='';delete e.dataset.ocupado;return}
 const falha=t=>{p.className='erro';p.textContent=t;i.value='';img.hidden=true};
 if(a.size>15*1024*1024)return falha(l('L’image dépasse 15 Mo. Choisissez-en une plus légère.','The image is over 15 MB. Choose a smaller one.'));
 e.dataset.ocupado='1';img.src=URL.createObjectURL(a);img.hidden=false;p.textContent=l('Envoi de l’image…','Uploading the image…');
 try{const j=await pede('/api/g/imagem',a,true);if(n!==vez)return;e.dataset.id=j.id;p.className='dito';p.textContent=l('Image envoyée.','Image uploaded.')}catch(x){if(n===vez)falha(x.message)}if(n===vez)delete e.dataset.ocupado})}
const f=document.querySelector('[data-nova]');if(f){const c=f.querySelector('[data-conta-preco]'),ini=c.textContent,g=k=>f.elements[k];
 const num=v=>{const s=v.trim().replace(/\s|R\$|€/g,''),x=/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)?Number(s.replace(/\./g,'').replace(',','.')):Number(s.replace(',','.'));return s&&Number.isFinite(x)?x:0};
 const conta=()=>{const m=g('currency').value,p=num(g('price').value),fr=g('kind').value==='fisica'?num(g('shipping').value):0;c.textContent=p<(m==='brl'?50:10)?ini:c.dataset.txt+' '+new Intl.NumberFormat(en?'en-US':'fr-FR',{style:'currency',currency:m.toUpperCase()}).format(p*(100-Number(c.dataset.taxa))/100+fr)+(fr?l(', livraison comprise.',', shipping included.'):l(' par vente.',' per sale.'))};
 const tipo=()=>{for(const d of $$('[data-so]',f)){const sim=d.dataset.so===g('kind').value;d.hidden=!sim;$$('input,select',d).forEach(x=>{x.disabled=!sim})}conta()};
 f.addEventListener('input',conta);$$('[name=kind]',f).forEach(r=>r.addEventListener('change',tipo));tipo()}
const k=document.querySelector('[data-compra]');if(k){(async()=>{const h=k.querySelector('h1'),p=k.querySelector('p');for(let i=0;i<8;i++){try{const j=await pede('/api/g/compra-status',{s:k.dataset.compra});if(j.status==='paga'){h.textContent=k.dataset.ok;p.textContent=k.dataset[j.kind];return}}catch{}await new Promise(r=>setTimeout(r,2500))}p.textContent=k.dataset.espera})()}
if('serviceWorker'in navigator)navigator.serviceWorker.getRegistrations().then(r=>r.forEach(x=>x.unregister())).catch(()=>{});
if(window.caches)caches.keys().then(k=>k.forEach(c=>caches.delete(c))).catch(()=>{});
})();
