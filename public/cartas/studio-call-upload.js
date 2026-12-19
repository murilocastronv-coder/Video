(()=>{
 'use strict';
 const form=document.querySelector('#call-submit');
 if(!form)return;
 const fileInput=form.querySelector('#call-file'),message=form.querySelector('#call-status'),button=form.querySelector('button'),url=form.elements.namedItem('url');
 let active=false,receipt=null;
 form.addEventListener('submit',e=>{
  e.preventDefault();
  if(active||!form.reportValidity())return;
  const file=fileInput.files[0],format=file&&/\.(mp3|mp4)$/i.exec(file.name)?.[1]?.toLowerCase();
  if(!format||file.size<32||file.size>(format==='mp3'?50:100)*1024*1024){message.textContent=form.dataset.error;return;}
  if(receipt?.file===file){HTMLFormElement.prototype.submit.call(form);return;}
  active=true;button.disabled=true;fileInput.disabled=true;message.textContent=form.dataset.progress;
  const xhr=new XMLHttpRequest();
  xhr.open('POST','/api/catalogo/midia?kind=call');xhr.timeout=20*60*1000;
  xhr.setRequestHeader('Content-Type',format==='mp3'?'audio/mpeg':'video/mp4');
  xhr.setRequestHeader('X-Upload-Length',String(file.size));
  xhr.upload.addEventListener('progress',e=>{if(e.lengthComputable)message.textContent=form.dataset.progress+' '+Math.round(e.loaded/e.total*100)+'%';});
  function finish(ok){
   active=false;button.disabled=false;fileInput.disabled=false;
   if(!ok){message.textContent=xhr.status===429||xhr.status===503?form.dataset.limit:form.dataset.error;return;}
   try{
    const response=JSON.parse(xhr.responseText),u=new URL(response.url);
    if(u.origin!==location.origin||!/^\/midia\/[a-f0-9]{32}$/.test(u.pathname)||u.search||u.hash||response.kind!=='call')throw Error();
    url.value=u.href;receipt={file};message.textContent=form.dataset.submitting;
    if(form.reportValidity())HTMLFormElement.prototype.submit.call(form);
   }catch{message.textContent=form.dataset.error;}
  }
  xhr.addEventListener('load',()=>finish(xhr.status===201));xhr.addEventListener('error',()=>finish(false));xhr.addEventListener('timeout',()=>finish(false));xhr.send(file);
 });
})();
