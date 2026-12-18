(()=>{
 'use strict';
 const group=document.getElementById('community-upload');
 if(!group)return;
 const category=document.getElementById('kind'), input=document.getElementById('community-file'), link=document.getElementById('work-url'), btn=document.getElementById('community-upload-button'), status=document.getElementById('community-upload-status'), preview=document.getElementById('community-upload-preview');
 const labels={
 pt:['Enviando…','Arquivo guardado em privado. Agora envie a ficha para revisão.','Não deu para enviar. Confira o formato e o tamanho do arquivo.','Apenas MP3 para músicas; MP4 ou WebM para filmes, séries e vídeos.','Abrir prévia privada'],
 en:['Uploading…','File saved privately. Submit the listing for review.','Upload failed. Check the file format and size.','MP3 for music; MP4 or WebM for films, series and videos.','Open private preview'],
 fr:['Envoi…','Fichier gardé en privé. Envoyez ensuite la fiche pour validation.','Échec. Vérifiez le format et la taille.','MP3 pour la musique ; MP4 ou WebM pour les films, les séries et les vidéos.','Ouvrir l’aperçu privé'],
 es:['Subiendo…','Archivo guardado en privado. Envía la ficha para revisión.','Error al subir. Comprueba el formato y el tamaño.','MP3 para música; MP4 o WebM para películas, series y vídeos.','Abrir vista previa privada']
 }[document.documentElement.lang.split('-')[0]]||[];
 const kinds=group.dataset.media==='1'?{music:['audio/mpeg'],film:['video/mp4','video/webm'],series:['video/mp4','video/webm'],short:['video/mp4','video/webm'],long:['video/mp4','video/webm']}:{};
 if(group.dataset.games==='1')kinds.game=['application/zip','application/x-zip-compressed'];
 let uploadedKind=null, current=null;
 function switchKind(){
  const allowed=kinds[category.value];
  group.hidden=!allowed;
  if(current){current.abort();current=null;btn.disabled=false;status.textContent='';}
  if(uploadedKind&&uploadedKind!==category.value){uploadedKind=null;preview.hidden=true;if(link.value.startsWith(location.origin+'/midia/')||link.value.startsWith(location.origin+'/jogo-publicado/'))link.value='';}
  if(allowed)input.accept=allowed.join(',')+(category.value==='game'?',.zip':'');
 }
 switchKind();category.addEventListener('change',switchKind);
 btn.addEventListener('click',()=>{
  const file=input.files[0], kind=category.value;
  if(!file||!kinds[kind])return;
  const type=kind==='game'&&/\.zip$/i.test(file.name)?'application/zip':file.type||(/\.mp3$/i.test(file.name)?'audio/mpeg':/\.mp4$/i.test(file.name)?'video/mp4':/\.webm$/i.test(file.name)?'video/webm':'');
  if(!kinds[kind].includes(type)||file.size<=0||file.size>(kind==='game'?10:kind==='music'?20:100)*1024*1024){status.textContent=labels[2];return;}
  const xhr=new XMLHttpRequest();current=xhr;
  xhr.open('POST',kind==='game'?'/api/catalogo/jogo-zip':'/api/catalogo/midia?kind='+encodeURIComponent(kind));xhr.timeout=240000;
  xhr.setRequestHeader('Content-Type',type);xhr.setRequestHeader('X-Upload-Length',String(file.size));
  btn.disabled=true;preview.hidden=true;status.textContent=labels[0];
  xhr.upload.addEventListener('progress',e=>{if(e.lengthComputable&&current===xhr)status.textContent=labels[0]+' '+Math.round(e.loaded/e.total*100)+'%';});
  function finish(ok){
   if(current!==xhr)return;current=null;btn.disabled=false;
   if(!ok){status.textContent=labels[2];return;}
   let r;try{r=JSON.parse(xhr.responseText);const u=new URL(r.url),v=new URL(r.previewUrl);const pub=kind==='game'?/^\/jogo-publicado\/[a-f0-9]{32}$/:/^\/midia\/[a-f0-9]{32}$/;const priv=kind==='game'?/^\/jogo-publicado\/previa\/[a-f0-9]{32}$/:/^\/midia\/previa\/[a-f0-9]{32}$/;
    if(u.origin!==location.origin||v.origin!==location.origin||!pub.test(u.pathname)||!priv.test(v.pathname))throw Error();
    link.value=u.href;uploadedKind=kind;preview.href=v.href;preview.hidden=false;preview.textContent=labels[4];status.textContent=labels[1];
   }catch{status.textContent=labels[2];}
  }
  xhr.addEventListener('load',()=>finish(xhr.status===201));xhr.addEventListener('error',()=>finish(false));xhr.addEventListener('timeout',()=>finish(false));xhr.send(file);
 });
})();
