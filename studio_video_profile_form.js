'use strict';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function handleWords(t){
 return {
  label:t('Seu @ público','Your public @','Votre @ public','Tu @ público'),
  edit:t('Editar seu @ sem sair do envio','Edit your @ without leaving this upload','Modifier votre @ sans quitter l’envoi','Editar tu @ sin salir del envío'),
  save:t('Salvar @','Save @','Enregistrer le @','Guardar @'),
  hint:t('Use de 3 a 24 letras sem acento, números ou _.','Use 3 to 24 letters (A–Z), digits or _.','Utilisez 3 à 24 lettres sans accent, chiffres ou _.','Usa de 3 a 24 letras sin tilde, números o _.'),
  invalid:t('Esse @ é inválido ou reservado. Escolha outro.','That @ is invalid or reserved. Choose another.','Ce @ est invalide ou réservé. Choisissez-en un autre.','Ese @ no es válido o está reservado. Elige otro.'),
  taken:t('Esse @ já está em uso. Escolha outro.','That @ is already in use. Choose another.','Ce @ est déjà utilisé. Choisissez-en un autre.','Ese @ ya está en uso. Elige otro.'),
  failed:t('Não consegui salvar seu @. Tente de novo.','Could not save your @. Please try again.','Impossible d’enregistrer votre @. Réessayez.','No se pudo guardar tu @. Inténtalo otra vez.'),
  wait:t('Aguarde um instante e tente novamente.','Wait a moment and try again.','Patientez un instant et réessayez.','Espera un momento e inténtalo otra vez.'),
  success:t('@ salvo. Você pode continuar o envio.','@ saved. You can continue your upload.','@ enregistré. Vous pouvez poursuivre l’envoi.','@ guardado. Puedes continuar el envío.')
 };
}
function handleField(w,value='',placeholder=''){
 return '<label>'+w.label+'<input type="text" name="handle" maxlength="25" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="profile-handle-hint" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'"></label><p class="feed-profile-help" id="profile-handle-hint">'+w.hint+'</p>';
}
function renderQuickHandle(t){
 const w=handleWords(t);
 return '<details class="quick-profile-handle" hidden><summary>'+w.edit+'</summary><form data-quick-handle data-invalid="'+esc(w.invalid)+'" data-taken="'+esc(w.taken)+'" data-error="'+esc(w.failed)+'" data-wait="'+esc(w.wait)+'" data-success="'+esc(w.success)+'">'+handleField(w)+'<button type="submit">'+w.save+'</button><p class="hint" role="status" aria-live="polite"></p></form></details>';
}
function initQuickHandle(){
 const form=document.querySelector('[data-quick-handle]');
 if(!form)return;
 const detail=form.closest('details'), field=form.elements.namedItem('handle'), status=form.querySelector('[role=status]'), submit=form.querySelector('button');
 const api='/api/comunidade/meu-perfil';
 let saving=false;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(saving)return;
  const raw=field.value.trim();
  if(!/^@?[A-Za-z0-9_]{3,24}$/.test(raw)){status.textContent=form.dataset.invalid;return;}
  saving=true;submit.disabled=true;status.textContent='';
  try{
   const res=await fetch(api,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:raw})});
   const data=await res.json();
   if(!res.ok){
    status.textContent=data.error==='handle_taken'?form.dataset.taken:data.error==='handle_invalid'?form.dataset.invalid:res.status===429?form.dataset.wait:form.dataset.error;
   }else{field.value='@'+data.handle;status.textContent=form.dataset.success;}
  }catch{status.textContent=form.dataset.error;}
  finally{saving=false;submit.disabled=false;}
 });
 fetch(api,{credentials:'same-origin'}).then(res=>res.ok?res.json():null).then(data=>{
  if(!data)return;
  field.value=data.handle?'@'+data.handle:'';
  field.placeholder='@'+data.defaultHandle;
  detail.hidden=false;
 }).catch(()=>{});
}
function renderEditor(t,profile){
 const w=handleWords(t);
 const edit=t('Editar perfil','Edit profile','Modifier le profil','Editar perfil');
 const name=t('Nome público','Display name','Nom public','Nombre público');
 const bio=t('Bio','Bio','Bio','Biografía');
 const site=t('Link do seu site','Website link','Lien de votre site','Enlace a tu sitio');
 const photo=t('Foto de perfil','Profile photo','Photo de profil','Foto de perfil');
 const remove=t('Remover foto atual','Remove current photo','Supprimer la photo actuelle','Quitar foto actual');
 const save=t('Salvar perfil','Save profile','Enregistrer le profil','Guardar perfil');
 const hint=t('Só o que você colocar aqui aparece no seu perfil público. Seu e-mail da conta não é exibido.','Only the details you add here appear on your public profile. Your account email is not displayed.','Seules les informations ajoutées ici apparaissent sur votre profil public. Votre adresse e-mail de connexion ne s’affiche pas.','Solo lo que añadas aquí aparece en tu perfil público. El correo de tu cuenta no se muestra.');
 const failed=t('Não consegui salvar. Confira os campos e tente de novo.','Could not save. Check the fields and try again.','Enregistrement impossible. Vérifiez les champs et réessayez.','No se pudo guardar. Revisa los campos e inténtalo de nuevo.');
 const badPhoto=t('Escolha uma foto JPEG, PNG ou WebP de até 12 MB.','Choose a JPEG, PNG or WebP photo up to 12 MB.','Choisissez une photo JPEG, PNG ou WebP de 12 Mo maximum.','Elige una foto JPEG, PNG o WebP de hasta 12 MB.');
 const badLink=t('Coloque um site válido com HTTPS, por exemplo: https://exemplo.com.','Enter a valid HTTPS website, for example: https://example.com.','Saisissez un site en HTTPS, par exemple : https://exemple.fr.','Introduce un sitio HTTPS válido, por ejemplo: https://ejemplo.com.');
 const wait=t('Salvando…','Saving…','Enregistrement…','Guardando…');
 const success=t('Perfil salvo.','Profile saved.','Profil enregistré.','Perfil guardado.');
 return '<details class="feed-profile-editor"><summary class="feed-button">'+edit+'</summary><form data-profile-editor data-handle-invalid="'+esc(w.invalid)+'" data-handle-taken="'+esc(w.taken)+'" data-rate="'+esc(w.wait)+'" data-error="'+esc(failed)+'" data-bad-photo="'+esc(badPhoto)+'" data-bad-link="'+esc(badLink)+'" data-wait="'+esc(wait)+'" data-success="'+esc(success)+'"><p class="feed-profile-help">'+hint+'</p>'+
 '<label>'+name+'<input name="name" maxlength="60" autocomplete="nickname" value="'+esc(profile.customName)+'" placeholder="'+esc(profile.name||'')+'"></label>'+
 handleField(w,profile.handle?'@'+profile.handle:'','@'+profile.id.slice(0,10))+
 '<label>'+bio+'<textarea name="bio" maxlength="240" rows="3">'+esc(profile.bio)+'</textarea></label>'+
 '<label>'+site+'<input name="website" maxlength="500" inputmode="url" autocomplete="url" placeholder="https://…" value="'+esc(profile.website)+'"></label>'+
 '<label>'+photo+'<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>'+
 (profile.hasAvatar?'<label class="feed-profile-remove"><input type="checkbox" name="removePhoto"> '+remove+'</label>':'')+
 '<button type="submit" class="feed-button feed-profile-save">'+save+'</button><p class="feed-profile-help" role="status" aria-live="polite"></p></form></details>';
}
function initEditor(){
 const form=document.querySelector('[data-profile-editor]');
 if(!form)return;
 const photo=form.elements.namedItem('photo'), remove=form.elements.namedItem('removePhoto');
 const status=form.querySelector('[role=status]'), submit=form.querySelector('button[type=submit]');
 let saving=false;
 async function resize(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('photo');
  const src=URL.createObjectURL(file), image=new Image();
  try{
   image.src=src;await image.decode();
   const canvas=document.createElement('canvas'), edge=320;
   canvas.width=canvas.height=edge;
   const ctx=canvas.getContext('2d',{alpha:false}), w=image.naturalWidth,h=image.naturalHeight, size=Math.min(w,h);
   if(!ctx||!size||w*h>50_000_000)throw Error('photo');
   ctx.fillStyle='#252027';ctx.fillRect(0,0,edge,edge);
   ctx.drawImage(image,(w-size)/2,(h-size)/2,size,size,0,0,edge,edge);
   const payload=canvas.toDataURL('image/jpeg',.78).split(',')[1];
   if(!payload||payload.length>131072)throw Error('photo');
   return payload;
  }catch{throw Error('photo');}finally{URL.revokeObjectURL(src);}
 }
 photo.addEventListener('change',()=>{if(remove&&photo.files.length)remove.checked=false;});
 remove?.addEventListener('change',()=>{if(remove.checked)photo.value='';});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(saving)return;
  const get=n=>form.elements.namedItem(n).value.trim();
  const data={name:get('name'),bio:get('bio'),website:get('website'),removePhoto:!!remove?.checked};
  if(get('handle')){
   if(!/^@?[A-Za-z0-9_]{3,24}$/.test(get('handle'))){status.textContent=form.dataset.handleInvalid;return;}
   data.handle=get('handle');
  }
  if(data.website){
   try{
    const x=data.website;
    if(/^[a-z][a-z\d+.-]*:/i.test(x)&&!/^https:\/\//i.test(x))throw Error();
    const u=new URL(/^https:\/\//i.test(x)?x:'https://'+x);
    if(u.protocol!=='https:'||!u.hostname.includes('.')||u.username||u.password||u.port)throw Error();
   }catch{status.textContent=form.dataset.badLink;return;}
  }
  saving=true;submit.disabled=true;const label=submit.textContent;submit.textContent=form.dataset.wait;status.textContent='';
  try{
   if(photo.files.length)data.photo=await resize(photo.files[0]);
   const res=await fetch('/api/comunidade/meu-perfil',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
   if(!res.ok){
    const failure=await res.json().catch(()=>({}));
    throw Error(res.status===415||res.status===413?'photo':res.status===429?'rate':failure.error||'request');
   }
   status.textContent=form.dataset.success;location.reload();
  }catch(err){
   status.textContent=err.message==='photo'?form.dataset.badPhoto:err.message==='handle_taken'?form.dataset.handleTaken:err.message==='handle_invalid'?form.dataset.handleInvalid:err.message==='rate'?form.dataset.rate:form.dataset.error;
   saving=false;submit.disabled=false;submit.textContent=label;
  }
 });
}
const PROFILE_CSS=`
.feed-avatar{overflow:hidden}.feed-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.feed-profile-bio{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;max-width:48ch;margin:.8rem auto 0;color:#e5dce1}
.feed-profile-site{display:inline-block;margin:.7rem auto 0;color:#ffb1b8;text-decoration:underline;overflow-wrap:anywhere;max-width:100%}
.feed-profile-editor{margin:1rem auto 0;text-align:center;max-width:500px;min-width:0}
.feed-profile-editor summary{list-style:none;display:inline-flex;cursor:pointer;background:#ff565e;color:#161116;font-weight:800;min-height:44px;align-items:center}
.feed-profile-editor summary::-webkit-details-marker{display:none}
.feed-profile-editor form{display:grid;gap:12px;padding:14px;margin-top:12px;text-align:left;background:#151419;border:1px solid #474048;border-radius:14px}
.feed-profile-editor label{min-width:0;display:grid;gap:5px;font-weight:650;font-size:14px}
.feed-profile-editor input:not([type=checkbox]),.feed-profile-editor textarea{box-sizing:border-box;width:100%;min-width:0;max-width:100%;border:1px solid #575057;border-radius:8px;padding:10px;background:#1f1b22;color:#fff;font:inherit;font-weight:400}
.feed-profile-editor textarea{resize:vertical}
.feed-profile-editor input[type=file]{font-size:13px;color:#ddd4db}
.feed-profile-editor .feed-profile-remove{display:flex;align-items:center;gap:8px}
.feed-profile-editor .feed-profile-save{background:#ff565e;color:#161116;font-weight:800;min-height:44px;justify-content:center;text-align:center}
.feed-profile-help{margin:0;color:#cfc4ce;font-size:13px;line-height:1.5}.feed-profile-help:empty{display:none}
`;
module.exports={renderEditor,initEditor,renderQuickHandle,initQuickHandle,PROFILE_CSS};
