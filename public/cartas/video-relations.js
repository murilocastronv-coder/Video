(()=>{
'use strict';
if(typeof HTMLDialogElement==='undefined')return;
const lang=(document.documentElement.lang||'pt').split('-')[0];
const words={
 pt:['Conexões','Fechar conexões','Carregando…','Não foi possível carregar as conexões.','Entre ou crie uma conta para usar suas conexões.','Entrar ou criar conta','Pedidos recebidos','Amigos','Seguindo','Bloqueados','Nenhuma conexão nesta seção.','Perfil indisponível.','Seguir','Deixar de seguir','Adicionar amigo','Pedido enviado','Cancelar pedido','Aceitar','Recusar','Remover amigo','Bloquear','Desbloquear','Denunciar','Por que você quer denunciar?','Spam','Assédio','Conteúdo ou conduta de risco','Outro','Enviar denúncia','Cancelar','Denúncia enviada.','Bloquear este perfil? Isso remove a amizade e os vínculos de seguir.','Confirmar bloqueio','Não foi possível concluir. Tente novamente.','Aguarde antes de tentar novamente.','Ações deste perfil','Voltar às conexões','Segue você','Amizade aceita','Este perfil está bloqueado.','Bloqueio realizado.','Conexão atualizada.','Seu perfil','Seu pedido foi enviado.','Nenhum pedido recebido.'],
 en:['Connections','Close connections','Loading…','Could not load connections.','Sign in or create an account to use connections.','Sign in or create an account','Incoming requests','Friends','Following','Blocked','No connections in this section.','This profile is unavailable.','Follow','Unfollow','Add friend','Request sent','Cancel request','Accept','Decline','Remove friend','Block','Unblock','Report','Why are you reporting this profile?','Spam','Harassment','Unsafe content or behavior','Other','Submit report','Cancel','Report submitted.','Block this profile? This removes the friendship and following connections.','Confirm block','Could not finish. Try again.','Wait a little before trying again.','Profile actions','Back to connections','Follows you','Friendship accepted','This profile is blocked.','Profile blocked.','Connection updated.','Your profile','Your request was sent.','No incoming requests.'],
 fr:['Relations','Fermer les relations','Chargement…','Impossible de charger les relations.','Connectez-vous ou créez un compte pour gérer vos relations.','Se connecter ou créer un compte','Demandes reçues','Amis','Abonnements','Bloqués','Aucune relation dans cette section.','Ce profil est indisponible.','Suivre','Ne plus suivre','Ajouter en ami','Demande envoyée','Annuler la demande','Accepter','Refuser','Retirer des amis','Bloquer','Débloquer','Signaler','Pourquoi signalez-vous ce profil ?','Spam','Harcèlement','Contenu ou comportement dangereux','Autre','Envoyer le signalement','Annuler','Signalement envoyé.','Bloquer ce profil ? Cela supprime votre amitié et vos abonnements mutuels.','Confirmer le blocage','Impossible de terminer. Réessayez.','Patientez avant de réessayer.','Actions du profil','Retour aux relations','Vous suit','Amitié acceptée','Ce profil est bloqué.','Profil bloqué.','Relation mise à jour.','Votre profil','Demande envoyée.','Aucune demande reçue.'],
 es:['Conexiones','Cerrar conexiones','Cargando…','No se pudieron cargar las conexiones.','Entra o crea una cuenta para usar tus conexiones.','Entrar o crear una cuenta','Solicitudes recibidas','Amigos','Siguiendo','Bloqueados','No hay conexiones en esta sección.','Este perfil no está disponible.','Seguir','Dejar de seguir','Añadir amigo','Solicitud enviada','Cancelar solicitud','Aceptar','Rechazar','Eliminar amigo','Bloquear','Desbloquear','Denunciar','¿Por qué denuncias este perfil?','Spam','Acoso','Contenido o conducta peligrosa','Otro','Enviar denuncia','Cancelar','Denuncia enviada.','¿Bloquear este perfil? Se eliminará la amistad y se dejarán de seguir.','Confirmar bloqueo','No se pudo completar. Inténtalo otra vez.','Espera antes de intentarlo otra vez.','Acciones del perfil','Volver a conexiones','Te sigue','Amistad aceptada','Este perfil está bloqueado.','Perfil bloqueado.','Conexión actualizada.','Tu perfil','Se envió tu solicitud.','No hay solicitudes recibidas.']
};
const [heading,closeLabel,loading,loadError,guest,signIn,incoming,friends,following,blocked,empty,unavailable,follow,unfollow,addFriend,sent,cancelRequest,accept,decline,removeFriend,block,unblock,report,why,spam,harass,unsafe,other,sendReport,cancel,reportSent,blockQuestion,confirmBlock,failure,rate,actions,back,followsYou,accepted,blockedText,blockSent,updated,self,requestSent,emptyIncoming]=words[lang]||words.pt;
const idOk=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const btn=(text,handler,cls='video-rel-btn')=>{const b=make('button',cls,text);b.type='button';b.addEventListener('click',handler);return b};
const dialog=make('dialog','video-rel-dialog'), title=make('h2','video-rel-title'), sub=make('p','video-rel-kicker',heading);
title.id='video-rel-title';dialog.setAttribute('aria-labelledby',title.id);
const close=btn('×',()=>dialog.close(),'video-rel-close');close.setAttribute('aria-label',closeLabel);
const head=make('div','video-rel-head'), headings=make('div');headings.append(sub,title);head.append(headings,close);
const content=make('div','video-rel-content'), status=make('p','video-rel-status'), main=make('div','video-rel-main');
status.setAttribute('role','status');status.setAttribute('aria-live','polite');
content.append(status,main);dialog.append(head,content);document.body.append(dialog);

let trigger=null,view=null,model=null,seq=0,busy=false,error=null,panel=null,tab='incoming';
const tabs=[['incoming',incoming],['friends',friends],['following',following],['blocked',blocked]];
function requestAccount(){
 const opener=trigger;dialog.close();document.dispatchEvent(new CustomEvent('catalog:account-request',{detail:{trigger:opener}}));
}
function action(text,fn,kind=''){
 const e=btn(text,fn,'video-rel-btn'+(kind?' '+kind:''));e.disabled=busy;return e;
}
function typeLabel(x){return typeof x?.label==='string'&&x.label.trim()?x.label:unavailable;}
function addState(row,label){row.append(make('span','video-rel-state',label));}
function manage(){
 const rel=Array.isArray(model.relationships)?model.relationships.filter(x=>idOk(x?.id)):[];
 const ban=Array.isArray(model.blocked)?model.blocked.filter(x=>idOk(x?.id)):[];
 const lists={incoming:rel.filter(x=>x.friend==='received'),friends:rel.filter(x=>x.friend==='accepted'),following:rel.filter(x=>x.following===true),blocked:ban};
 const nav=make('div','video-rel-tabs');nav.setAttribute('role','group');nav.setAttribute('aria-label',heading);
 for(const [key,label] of tabs){
  const count=lists[key].length, e=action(label+(count?' · '+count:''),()=>{tab=key;panel=null;paint()});
  e.setAttribute('aria-pressed',String(tab===key));nav.append(e);
 }
 main.append(nav);
 const marks=lists[tab];
 if(!marks.length){main.append(make('p','video-rel-empty',tab==='incoming'?emptyIncoming:empty));return;}
 const list=make('ul','video-rel-list');
 for(const item of marks){
  const li=make('li','video-rel-list-row'), toolbar=make('div','video-rel-actions');
  if(tab==='incoming')toolbar.append(action(accept,()=>mutate(item.id,'accept'),'is-primary'),action(decline,()=>mutate(item.id,'remove')));
  if(tab==='friends')toolbar.append(action(removeFriend,()=>mutate(item.id,'remove')));
  if(tab==='following')toolbar.append(action(unfollow,()=>mutate(item.id,'unfollow')));
  if(tab==='blocked')toolbar.append(action(unblock,()=>mutate(item.id,'unblock')));
  li.append(make('strong','video-rel-person',typeLabel(item)),toolbar);list.append(li);
 }
 main.append(list);
}
function profile(){
 const id=view.id, selected=model.selected, wasBlocked=Array.isArray(model.blocked)&&model.blocked.some(x=>x.id===id);
 const toolbar=make('div','video-rel-actions');
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label',actions);
 if(model.me?.id===id){main.append(make('p','video-rel-empty',self));return;}
 if(!selected){
  main.append(make('p','video-rel-empty',wasBlocked?blockedText:unavailable));
  if(wasBlocked){toolbar.append(action(unblock,()=>mutate(id,'unblock')));main.append(toolbar);}
  return;
 }
 const markers=make('div','video-rel-markers');
 if(selected.followsMe===true)addState(markers,followsYou);
 if(selected.friend==='accepted')addState(markers,accepted);
 if(selected.friend==='sent')addState(markers,sent);
 if(selected.friend==='received')addState(markers,incoming);
 if(markers.childNodes.length)main.append(markers);
 toolbar.append(action(selected.following===true?unfollow:follow,()=>mutate(id,selected.following===true?'unfollow':'follow'),selected.following===true?'':'is-primary'));
 if(selected.friend==='received')toolbar.append(action(accept,()=>mutate(id,'accept'),'is-primary'),action(decline,()=>mutate(id,'remove')));
 else if(selected.friend==='accepted')toolbar.append(action(removeFriend,()=>mutate(id,'remove')));
 else if(selected.friend==='sent')toolbar.append(action(cancelRequest,()=>mutate(id,'remove')));
 else toolbar.append(action(addFriend,()=>mutate(id,'request')));
 toolbar.append(action(block,()=>{panel='block';paint();main.querySelector('.video-rel-confirm button')?.focus();},'is-subtle'),action(report,()=>{panel='report';paint();main.querySelector('select')?.focus();},'is-subtle'));main.append(toolbar);
 if(panel==='block'){
  const prompt=make('div','video-rel-confirm'), tools=make('div','video-rel-actions');tools.append(action(confirmBlock,()=>mutate(id,'block'),'is-danger'),action(cancel,()=>{panel=null;paint()}));
  prompt.append(make('p','',blockQuestion),tools);main.append(prompt);
 }
 if(panel==='report'){
  const prompt=make('form','video-rel-confirm'), select=make('select'), lbl=make('label','',why), tools=make('div','video-rel-actions'), go=action(sendReport,()=>{},'is-primary');
  select.name='reason';select.required=true;lbl.append(select);
  for(const [v,c] of Object.entries({spam,harassment:harass,unsafe,other})){const opt=make('option','',c);opt.value=v;select.append(opt);}
  go.type='submit';tools.append(go,action(cancel,()=>{panel=null;paint()}));prompt.append(lbl,tools);
  prompt.addEventListener('submit',e=>{e.preventDefault();mutate(id,'report',select.value)});main.append(prompt);
 }
}
function paint(){
 main.replaceChildren();
 if(error==='auth'){main.append(make('p','video-rel-empty',guest),action(signIn,requestAccount,'is-primary'));return;}
 if(!model)return;
 if(view.id){profile();main.append(action(back,()=>{view={id:null};title.textContent=heading;sub.hidden=true;panel=null;tab='incoming';load();},'is-subtle video-rel-back'));}else manage();
}
function callError(data,statusCode){
 if(statusCode===401){error='auth';model=null;status.textContent='';return;}
 status.textContent=statusCode===429||data?.error==='rate'?rate:statusCode===404?unavailable:failure;
}
async function load(){
 const n=++seq,id=view?.id;
 busy=true;model=null;status.textContent=loading;paint();
 try{
  const r=await fetch('/api/comunidade/conexoes'+(id?'?id='+encodeURIComponent(id):''),{credentials:'same-origin',cache:'no-store'});
  if(n!==seq)return;
  if(r.status===401){callError(null,401);return;}
  if(!r.ok)throw Error();
  const data=await r.json();if(n!==seq)return;model=data;status.textContent='';
 }catch{if(n===seq)status.textContent=loadError;}
 finally{if(n===seq){busy=false;paint();}}
}
async function mutate(id,action,reason){
 if(!idOk(id)||busy||!model)return;
 const n=++seq;
 busy=true;status.textContent='';for(const b of main.querySelectorAll('button'))b.disabled=true;
 try{
  const r=await fetch('/api/comunidade/conexoes',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,...(reason?{reason}:{})})});
  if(n!==seq)return;
  const data=await r.json().catch(()=>({}));if(n!==seq)return;
  if(!r.ok){callError(data,r.status);return;}
  model=data;panel=null;status.textContent=action==='report'?reportSent:action==='block'?blockSent:action==='request'?requestSent:updated;
 }catch{if(n===seq)status.textContent=failure;}
 finally{if(n===seq){busy=false;paint();}}
}
dialog.addEventListener('close',()=>{++seq;trigger=null;view=null;model=null;error=null;panel=null;busy=false});
document.addEventListener('click',e=>{
 const hit=e.target instanceof Element?e.target.closest('button[data-rel-manage],button[data-rel-user]'):null;
 if(!hit||dialog.open)return;
 const id=hit.dataset.relUser;
 if(id&&!idOk(id))return;
 trigger=hit;view={id:id||null};error=null;panel=null;tab='incoming';
 title.textContent=id?(hit.dataset.relTitle||heading):heading;
 sub.hidden=!id;
 dialog.showModal();load();
});
})();