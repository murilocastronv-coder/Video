(()=>{
 'use strict';
 const L={
  pt:['Entrar','Criar conta','Enviar link','Enviando…','Não foi possível concluir. Tente novamente.','E-mail ou senha incorretos.','Este e-mail já tem conta. Entre com sua senha.','Se houver uma conta com esse e-mail, você receberá instruções.','Salvar','Salvo','Guardado na sua lista.','Removido da sua lista.','A lista já atingiu o limite de 200 obras.','Esta obra não está mais disponível.'],
  en:['Sign in','Create account','Send link','Sending…','Could not finish. Please try again.','Incorrect email or password.','This email already has an account. Sign in with your password.','If this email has an account, you will receive instructions.','Save','Saved','Added to your list.','Removed from your list.','Your list has reached 200 works.','This work is no longer available.'],
  fr:['Se connecter','Créer un compte','Envoyer le lien','Envoi…','Impossible de terminer. Réessayez.','E-mail ou mot de passe incorrect.','Cette adresse possède déjà un compte. Connectez-vous.','Si cette adresse possède un compte, vous recevrez les instructions.','Enregistrer','Enregistré','Ajouté à votre liste.','Retiré de votre liste.','Votre liste contient déjà 200 œuvres.','Cette œuvre n’est plus disponible.'],
  es:['Iniciar sesión','Crear cuenta','Enviar enlace','Enviando…','No se pudo completar. Inténtalo de nuevo.','Correo o contraseña incorrectos.','Este correo ya tiene una cuenta. Inicia sesión.','Si existe una cuenta con ese correo, recibirás instrucciones.','Guardar','Guardado','Añadido a tu lista.','Quitado de tu lista.','Tu lista ya ha alcanzado las 200 obras.','Esta obra ya no está disponible.']
 };
 const lang=document.documentElement.lang.split('-')[0];
 const [log,sign,reset,busyLabel,err,wrong,exists,sent,save,saved,added,removed,capacity,missing]=L[lang]||L.pt;
 const $=id=>document.getElementById(id);
 const dialog=$('catalog-account-dialog'), form=$('catalog-account-form'), message=$('catalog-account-error'), submit=$('catalog-account-submit'), notice=$('catalog-action-status');
 if(!dialog||!form)return;
 const name=form.elements.name,email=form.elements.email,password=form.elements.password;
 let mode='login',pending=null,keys=new Set(),busy=false,requestId=0,timer;
 const api=async(path,data)=>{
  const response=await fetch(path,{cache:'no-store',credentials:'same-origin',...(data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});
  const result=await response.json().catch(()=>({})); return {status:response.status,ok:response.ok,result};
 };
 const dashboard=!!document.querySelector('[data-library-page]');
 const announce=s=>{if(!notice)return;notice.hidden=false;notice.textContent=s;clearTimeout(timer);timer=setTimeout(()=>{notice.hidden=true;},3200);};
 const show=s=>{message.textContent=s;message.hidden=!s;};
 function setMode(m){
  mode=['login','signup','reset'].includes(m)?m:'login';const signing=mode==='signup', resetting=mode==='reset';
  $('catalog-account-name').hidden=!signing;name.required=signing;
  $('catalog-account-pass').hidden=resetting;password.required=!resetting;password.minLength=signing?8:0;password.autocomplete=signing?'new-password':'current-password';
  $('catalog-account-hint').hidden=!signing;
  submit.textContent=signing?sign:resetting?reset:log;
  document.querySelectorAll('.account-choice button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accountMode===mode)));show('');
 }
 function open(m){setMode(m);if(!dialog.open)dialog.showModal();(mode==='signup'?name:email).focus();}
 function paint(){
  document.querySelectorAll('button[data-save-key]').forEach(b=>{
   const active=keys.has(b.dataset.saveKey);b.setAttribute('aria-pressed',String(active));const word=b.querySelector('span');if(word)word.textContent=active?saved:save;
  });
 }
 async function refresh(){
  const my=++requestId;
  try{const r=await api('/api/catalogo/lista');if(my!==requestId)return;if(r.ok){keys=new Set(r.result.keys);paint();}else if(r.status===401){keys.clear();paint();}}catch{}
 }
 async function toggle(key,force){
  if(busy||!(/^[a-f0-9]{32}$/).test(key))return;
  busy=true;++requestId;
  const shouldSave=force??!keys.has(key);
  try{
   const r=await api('/api/catalogo/lista',{key,saved:shouldSave});
   if(r.status===401){pending=key;open('login');return;}
   if(!r.ok){announce(r.status===409?capacity:r.status===404?missing:err);return;}
   keys=new Set(r.result.keys);paint();announce(shouldSave?added:removed);
   if(dashboard&&!shouldSave){
    const cards=[...document.querySelectorAll('[data-library-entry]')].filter(el=>el.dataset.libraryEntry===key);
    for(const item of cards){
     const shel=item.closest('[data-library-section]'),kind=shel?.dataset.librarySection;
     item.remove();
     if(!shel)continue;
     const count=shel.querySelectorAll('[data-library-entry]').length;
     const counter=document.querySelector('[data-library-count="'+kind+'"]');if(counter)counter.textContent=count;
     if(!count){const groups=shel.querySelector('.library-list');if(groups)groups.hidden=true;const empty=shel.querySelector('.library-empty');if(empty)empty.hidden=false;}
    }
   }
  }catch{announce(err);}
  finally{busy=false;}
 }
 dialog.addEventListener('close',()=>{password.value='';show('');pending=null;});
 document.addEventListener('catalog:account-request',()=>open('login'));
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-account-open'))open(b.dataset.accountOpen);
  else if(b.hasAttribute('data-account-mode'))setMode(b.dataset.accountMode);
  else if(b.hasAttribute('data-save-key'))toggle(b.dataset.saveKey);
  else if(b.hasAttribute('data-account-logout')){
   b.disabled=true;try{const r=await api('/api/sair',{});if(r.ok||r.status===401)location.reload();else throw 0;}catch{b.disabled=false;announce(err);}
  }
 });
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(submit.disabled)return;submit.disabled=true;submit.textContent=busyLabel;show('');
  const chosen=mode;
  try{
   const data={email:email.value.trim()};
   if(mode!=='reset'){data.password=password.value;if(mode==='signup')data.name=name.value.trim();}
   const path=mode==='signup'?'/api/cadastro':mode==='reset'?'/api/senha/pedir':'/api/login';
   const r=await api(path,data);
   if(!r.ok){if(r.status===409&&chosen==='signup'){setMode('login');show(exists);password.focus();}else show(r.status===401?wrong:err);return;}
   if(chosen==='reset'){show(sent);return;}
   const next=pending;pending=null;form.reset();dialog.close();document.dispatchEvent(new CustomEvent('catalog:account-ready'));
   if(next)await toggle(next,true);
   if(dashboard)location.reload();else refresh();
  }catch{show(err);}
  finally{submit.disabled=false;submit.textContent=mode==='signup'?sign:mode==='reset'?reset:log;}
 });
 paint();refresh();
})();
