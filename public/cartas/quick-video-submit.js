(()=>{
'use strict';
const form=document.querySelector('.quick-form');if(!form)return;
const file=form.querySelector('#quick-video'),cover=form.querySelector('#quick-cover'),preview=form.querySelector('[data-cover-preview]'),link=form.querySelector('#quick-url'),status=form.querySelector('[data-upload-status]'),button=form.querySelector('button[type=submit]');
let previewUrl=null,emitting=false,running=false,uploadedCover=null,uploadedFile=null,lastCover=null,lastFile=null;
cover.addEventListener('change',()=>{
 if(previewUrl)URL.revokeObjectURL(previewUrl);
 previewUrl=null;preview.hidden=true;preview.removeAttribute('src');form.elements.cover.value='';lastCover=null;uploadedCover=null;
 if(cover.files[0]&&cover.files[0].size<=12*1024*1024){previewUrl=URL.createObjectURL(cover.files[0]);preview.src=previewUrl;preview.hidden=false;}
});
async function jpeg(f){
 if(!f||!f.size||f.size>12*1024*1024||!(/^image\/(?:jpeg|png|webp)$/.test(f.type)||(!f.type&&/\.(?:jpe?g|png|webp)$/i.test(f.name))))throw Error('cover');
 const bitmap=await createImageBitmap(f);
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>26000000)throw Error('cover');
  let edge=1280;
  for(let i=0;i<4;i++,edge=Math.round(edge*.72)){
   const canvas=document.createElement('canvas'),s=Math.min(1,edge/Math.max(bitmap.width,bitmap.height));
   canvas.width=Math.max(1,Math.round(bitmap.width*s));canvas.height=Math.max(1,Math.round(bitmap.height*s));
   const ctx=canvas.getContext('2d',{alpha:false});
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const out=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.84-i*.11));
   if(out&&out.size<=384*1024)return out;
  }
  throw Error('cover_size');
 }finally{bitmap.close();}
}
function uploadVideo(f,type){
 return new Promise((ok,bad)=>{
  const x=new XMLHttpRequest();x.open('POST','/api/catalogo/midia?kind='+encodeURIComponent(form.dataset.kind));x.timeout=300000;
  x.setRequestHeader('Content-Type',type);x.setRequestHeader('X-Upload-Length',String(f.size));
  x.upload.onprogress=e=>{if(e.lengthComputable)status.textContent=form.dataset.wait+' '+Math.round(100*e.loaded/e.total)+'%';};
  x.onerror=x.ontimeout=x.onabort=()=>bad(Error('upload'));
  x.onload=()=>{try{if(x.status!==201)throw Error('upload');const u=new URL(JSON.parse(x.responseText).url);
   if(u.origin!==location.origin||!/^\/midia\/[a-f0-9]{32}$/.test(u.pathname))throw Error('upload');ok(u.href);}catch(e){bad(e);}};
  x.send(f);
 });
}
form.addEventListener('submit',async e=>{
 if(emitting)return;
 e.preventDefault();if(running)return;
 const f=file?.files[0],thumb=cover.files[0],url=link.value.trim();
 const type=f?.type||(/\.mp4$/i.test(f?.name||'')?'video/mp4':/\.webm$/i.test(f?.name||'')?'video/webm':'');
 if((!f&&!url)||(f&&(!['video/mp4','video/webm'].includes(type)||!f.size||f.size>100*1024*1024))){status.textContent=form.dataset.sourceError;return;}
 running=true;button.disabled=true;link.readOnly=true;
 if(file)file.disabled=true;cover.disabled=true;
 status.textContent=form.dataset.wait;
 try{
  if(f&&f!==lastFile){uploadedFile=await uploadVideo(f,type);lastFile=f;}
  if(thumb&&thumb!==lastCover){
   const image=await jpeg(thumb),r=await fetch('/api/catalogo/capa-video',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'image/jpeg'},body:image});
   if(!r.ok)throw Error('cover');
   uploadedCover=(await r.json()).id;
   if(!/^[a-f0-9]{32}$/.test(uploadedCover||''))throw Error('cover');
   lastCover=thumb;
  }
  if(f)link.value=uploadedFile;
  if(thumb)form.elements.cover.value=uploadedCover;
  button.disabled=false;emitting=true;form.requestSubmit(button);emitting=false;
 }catch{status.textContent=form.dataset.error;}
 finally{running=false;button.disabled=false;link.readOnly=false;if(file)file.disabled=false;cover.disabled=false;}
});
})();
