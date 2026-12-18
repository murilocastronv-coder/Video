(()=>{
 'use strict';
 const group=document.getElementById('community-upload');
 if(!group)return;
 const category=document.getElementById('kind'), input=document.getElementById('community-file'), link=document.getElementById('work-url'), btn=document.getElementById('community-upload-button'), status=document.getElementById('community-upload-status'), preview=document.getElementById('community-upload-preview');
 const labels={
 pt:['Enviando…','Arquivo guardado em privado. Agora envie a ficha para revisão.','Não deu para enviar. Confira o formato e o tamanho do arquivo.','Apenas MP3 para músicas; MP4 ou WebM para filmes e séries.','Abrir prévia privada'],
 en:['Uploading…','File saved privately. Submit the listing for review.','Upload failed. Check the file format and size.','MP3 for music; MP4 or WebM for films and series.','Open private preview'],
 fr:['Envoi…','Fichier gardé en privé. Envoyez ensuite la fiche pour validation.','Échec. Vérifiez le format et la taille.','MP3 pour la musique ; MP4 ou WebM pour les films et séries.','Ouvrir l’aperçu privé'],
 es:['Subiendo…','Archivo guardado en privado. Envía la ficha para revisión.','Error al subir. Comprueba el formato y el tamaño.','MP3 para música; MP4 o WebM para películas y series.','Abrir vista previa privada']
 }[document.documentElement.lang.split('-')[0]]||[];
 const kinds={music:['audio/mpeg'],film:['video/mp4','video/webm'],series:['video/mp4','video/webm']};
 let uploadedKind=null, current=null;
 function switchKind(){
  const allowed=kinds[category.value];
  group.hidden=!allowed;
  if(current){current.abort();current=null;btn.disabled=false;status.textContent='';}
  if(uploadedKind&&uploadedKind!==category.value){uploadedKind=null;preview.hidden=true;if(link.value.startsWith(location.origin+'/midia/'))link.value='';}
  if(allowed)input.accept=allowed.join(',');
 }
 switchKind();category.addEventListener('change',switchKind);
 btn.addEventListener('click',()=>{
  const file=input.files[0], kind=category.value;
  if(!file||!kinds[kind])return;
  const type=file.type||(/\.mp3$/i.test(file.name)?'audio/mpeg':/\.mp4$/i.test(file.name)?'video/mp4':/\.webm$/i.test(file.name)?'video/webm':'');
  if(!kinds[kind].includes(type)||file.size<=0||file.size>(kind==='music'?20:100)*1024*1024){status.textContent=labels[2];return;}
  const xhr=new XMLHttpRequest();current=xhr;
  xhr.open('POST','/api/catalogo/midia?kind='+encodeURIComponent(kind));xhr.timeout=240000;
  xhr.setRequestHeader('Content-Type',type);xhr.setRequestHeader('X-Upload-Length',String(file.size));
  btn.disabled=true;preview.hidden=true;status.textContent=labels[0];
  xhr.upload.addEventListener('progress',e=>{if(e.lengthComputable&&current===xhr)status.textContent=labels[0]+' '+Math.round(e.loaded/e.total*100)+'%';});
  function finish(ok){
   if(current!==xhr)return;current=null;btn.disabled=false;
   if(!ok){status.textContent=labels[2];return;}
   let r;try{r=JSON.parse(xhr.responseText);const u=new URL(r.url),v=new URL(r.previewUrl);
    if(u.origin!==location.origin||v.origin!==location.origin||!/^\/midia\/[a-f0-9]{32}$/.test(u.pathname)||!/^\/midia\/previa\/[a-f0-9]{32}$/.test(v.pathname))throw Error();
    link.value=u.href;uploadedKind=kind;preview.href=v.href;preview.hidden=false;preview.textContent=labels[4];status.textContent=labels[1];
   }catch{status.textContent=labels[2];}
  }
  xhr.addEventListener('load',()=>finish(xhr.status===201));xhr.addEventListener('error',()=>finish(false));xhr.addEventListener('timeout',()=>finish(false));xhr.send(file);
 });
})();
