(()=>{
'use strict';
const text={
pt:['Discussão','Fechar discussão','Reagir','Gostei','Não gostei','Sorriso','Comentários','Ainda não há comentários.','Entre ou crie uma conta para reagir e comentar.','Entrar ou criar conta','Escreva um comentário','Inserir um sorriso','Enviar comentário','Comentário enviado para revisão.','Em revisão','Membro','Você','Remover','Aprovar','Ocultar','Carregando…','Não foi possível carregar a discussão.','Não foi possível enviar. Tente de novo.','Espere um pouco antes de tentar novamente.','Escreva até 400 caracteres, sem links ou dados de contato.','Comentário removido.','Comentário atualizado.'],
en:['Discussion','Close discussion','React','Like','Dislike','Smile','Comments','No comments yet.','Sign in or create an account to react and comment.','Sign in or create an account','Write a comment','Insert a smile','Post comment','Comment submitted for review.','Under review','Member','You','Remove','Approve','Hide','Loading…','Could not load the discussion.','Could not submit. Try again.','Wait a little before trying again.','Write up to 400 characters without links or contact details.','Comment removed.','Comment updated.'],
fr:['Discussion','Fermer la discussion','Réagir','J’aime','Je n’aime pas','Sourire','Commentaires','Pas encore de commentaires.','Connectez-vous ou créez un compte pour réagir et commenter.','Se connecter ou créer un compte','Écrire un commentaire','Insérer un sourire','Envoyer le commentaire','Commentaire envoyé pour examen.','En cours d’examen','Membre','Vous','Supprimer','Approuver','Masquer','Chargement…','Impossible de charger la discussion.','Envoi impossible. Réessayez.','Patientez un peu avant de réessayer.','Écrivez au plus 400 caractères, sans lien ni coordonnées.','Commentaire supprimé.','Commentaire mis à jour.'],
es:['Conversación','Cerrar conversación','Reaccionar','Me gusta','No me gusta','Sonrisa','Comentarios','Todavía no hay comentarios.','Entra o crea una cuenta para reaccionar y comentar.','Entrar o crear una cuenta','Escribe un comentario','Insertar una sonrisa','Publicar comentario','Comentario enviado a revisión.','En revisión','Miembro','Tú','Eliminar','Aprobar','Ocultar','Cargando…','No se pudo cargar la conversación.','No se pudo enviar. Inténtalo otra vez.','Espera un poco antes de intentarlo otra vez.','Escribe hasta 400 caracteres, sin enlaces ni datos de contacto.','Comentario eliminado.','Comentario actualizado.']
};
const locale=(document.documentElement.lang||'pt').split('-')[0];
const [topic,closeLabel,reactLabel,likeLabel,dislikeLabel,smileLabel,commentsLabel,empty,authHint,authLabel,writeLabel,insertLabel,sendLabel,submitted,pending,member,you,remove,approve,hide,loading,loadError,changeError,rateError,bodyError,deleted,reviewed]=text[locale]||text.pt;
const rt={
pt:['Li e aceito as regras da comunidade.','Ler regras','Denunciar comentário','Bloquear autor','Denúncia enviada à curadoria.','Autor bloqueado nesta conta.','Denunciado','Denúncias'],
en:['I have read and accept the community rules.','Read rules','Report comment','Block author','Report sent to moderation.','Author blocked for this account.','Reported','Reports'],
fr:['J’ai lu et j’accepte le règlement.','Lire le règlement','Signaler le commentaire','Bloquer l’auteur','Signalement envoyé à la modération.','Auteur bloqué pour ce compte.','Signalé','Signalements'],
es:['He leído y acepto las reglas de la comunidad.','Leer las reglas','Denunciar comentario','Bloquear al autor','Denuncia enviada a moderación.','Autor bloqueado para esta cuenta.','Denunciado','Denuncias']
};
const [acceptText,rulesText,reportText,blockText,reportedText,blockedText,reportedMark,reportsText]=rt[locale]||rt.pt;
const make=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const button=(value,cls,label)=>{const n=make('button',cls,value);n.type='button';if(label)n.setAttribute('aria-label',label);return n};
if(typeof HTMLDialogElement==='undefined')return;
const dialog=make('dialog','catalog-social-dialog');dialog.setAttribute('aria-labelledby','catalog-social-title');
const head=make('header','catalog-social-header'),headline=make('div'),eyebrow=make('p','catalog-social-kicker',topic),title=make('h2','catalog-social-title');
title.id='catalog-social-title';
const close=button('×','catalog-social-close',closeLabel);
headline.append(eyebrow,title);head.append(headline,close);
const body=make('div','catalog-social-body'),reactions=make('div','catalog-social-reactions');
reactions.setAttribute('role','group');reactions.setAttribute('aria-label',reactLabel);
const extra={pt:['Amei','Engraçado','Surpresa','Fogo','Aplausos'],en:['Love','Funny','Surprise','Fire','Applause'],fr:['J’adore','Drôle','Surprise','Feu','Applaudissements'],es:['Me encanta','Divertido','Sorpresa','Fuego','Aplausos']};
const extraKeys=['love','laugh','wow','fire','clap'];
const labels={like:likeLabel,dislike:dislikeLabel,smile:smileLabel,...Object.fromEntries(extraKeys.map((k,i)=>[k,(extra[locale]||extra.pt)[i]]))};
const icons={like:'👍',dislike:'👎',smile:'🙂',love:'❤️',laugh:'😂',wow:'😮',fire:'🔥',clap:'👏'};
const reactButtons={};
for(const key of Object.keys(labels)){
 const b=button('','catalog-social-reaction',labels[key]),ic=make('span','catalog-social-emoji',icons[key]),count=make('span','catalog-social-count','—');
 ic.setAttribute('aria-hidden','true');count.setAttribute('aria-hidden','true');b.append(ic,count);b.setAttribute('aria-pressed','false');
 b.addEventListener('click',()=>update('react',{reaction:state?.myReaction===key?null:key}));reactButtons[key]={b,count};reactions.append(b);
}
const guest=make('div','catalog-social-guest'), sign=button(authLabel,'catalog-social-primary');
guest.append(make('p','',authHint),sign);guest.hidden=true;
const status=make('p','catalog-social-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
const commentsHeading=make('h3','catalog-social-subtitle',commentsLabel), comments=make('ul','catalog-social-comments');
const form=make('form','catalog-social-form'), field=make('textarea'), length=make('span','catalog-social-length','0 / 400'), tools=make('div','catalog-social-form-tools'), addSmile=button('🙂','catalog-social-secondary',insertLabel), send=button(sendLabel,'catalog-social-primary');
field.rows=3;field.maxLength=400;field.required=true;field.placeholder=writeLabel;field.setAttribute('aria-label',writeLabel);
const consent=make('label','catalog-social-consent');const accepted=make('input');accepted.type='checkbox';accepted.required=true;
const policy=make('a','catalog-social-rules',rulesText);policy.href='/regras-da-comunidade?lang='+encodeURIComponent(locale);policy.target='_blank';policy.rel='noopener';
consent.append(accepted,make('span','',acceptText+' '),policy);
send.type='submit';tools.append(addSmile,length,send);form.append(field,consent,tools);form.hidden=true;
body.append(reactions,guest,status,commentsHeading,comments,form);dialog.append(head,body);document.body.append(dialog);

let active=null,state=null,serial=0,busy=false;
const fmt=new Intl.NumberFormat(locale);
function requestAccount(){
 const opener=active?.trigger;
 dialog.close();
 document.dispatchEvent(new CustomEvent('catalog:account-request',{detail:{trigger:opener}}));
}
close.addEventListener('click',()=>dialog.close());
sign.addEventListener('click',requestAccount);
dialog.addEventListener('close',()=>{active=null;state=null;busy=false;++serial;});
function lengthChanged(){length.textContent=field.value.length+' / 400';}
field.addEventListener('input',lengthChanged);
addSmile.addEventListener('click',()=>{
 const a=field.selectionStart,b=field.selectionEnd;
 if(field.value.length-(b-a)+2>400)return;
 field.setRangeText('🙂',a,b,'end');lengthChanged();field.focus();
});
function render(){
 guest.hidden=!state||state.signedIn===true;
 form.hidden=!state||state.signedIn!==true;
 comments.replaceChildren();
 for(const [key,{b,count}] of Object.entries(reactButtons)){
  const value=Number(state?.counts?.[key]);
  const shown=state&&Number.isFinite(value)&&value>=0?fmt.format(Math.floor(value)):'—';
  count.textContent=shown;
  b.setAttribute('aria-label',labels[key]+(shown==='—'?'':': '+shown));
  b.setAttribute('aria-pressed',String(state?.myReaction===key));
  b.disabled=busy||!state;
 }
 send.disabled=busy;
 if(!state)return;
 const items=Array.isArray(state.comments)?state.comments:[];
 if(!items.length){comments.append(make('li','catalog-social-empty',empty));return;}
 for(const item of items){
  if(typeof item?.body!=='string')continue;
  const li=make('li','catalog-social-comment'),meta=make('div','catalog-social-meta');
  meta.append(make('strong','',item.mine===true?you:member));
  if(item.status==='pending')meta.append(make('span','catalog-social-pending',pending));
  if(item.reports>0&&state.moderator)meta.append(make('span','catalog-social-pending',reportsText+': '+String(item.reports)));
  const when=new Date(item.createdAt);
  if(item.createdAt&&!Number.isNaN(when.valueOf())){
   const time=make('time','',new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(when));time.dateTime=when.toISOString();meta.append(time);
  }
  li.append(meta,make('p','catalog-social-comment-body',item.body));
  const opts=make('div','catalog-social-actions');
  const id=typeof item.id==='string'&&/^[1-9][0-9]{0,20}$/.test(item.id)?item.id:null;
  function action(label,fn){const b=button(label,'catalog-social-secondary');b.disabled=busy;b.addEventListener('click',fn);opts.append(b);}
  if(id&&item.mine===true)action(remove,()=>update('delete',{id}));
  if(id&&state.signedIn&&item.mine!==true&&item.status==='approved'){
   if(!item.reported)action(reportText,()=>update('report',{id}));
   else opts.append(make('span','catalog-social-pending',reportedMark));
   if(item.canBlock!==false)action(blockText,()=>update('block',{id}));
  }
  if(id&&state.moderator===true){
   if(item.status==='pending')action(approve,()=>update('review',{id,decision:'approve'}));
   if(item.status==='approved'||item.status==='pending')action(hide,()=>update('review',{id,decision:'hide'}));
  }
  if(opts.childNodes.length)li.append(opts);
  comments.append(li);
 }
}
async function load(){
 if(!active)return;
 const token=++serial,key=active.key;
 busy=true;status.textContent=loading;render();
 try{
  const res=await fetch('/api/catalogo/social?key='+encodeURIComponent(key),{credentials:'same-origin',cache:'no-store'});
  if(!res.ok)throw Error();
  const data=await res.json();
  if(token===serial){state=data;status.textContent='';}
 }catch{if(token===serial){state=null;status.textContent=loadError;}}
 finally{if(token===serial){busy=false;render();}}
}
async function update(action,extra){
 if(busy||!active||!state)return;
 if(state.signedIn!==true&&!(action==='review'&&state.moderator===true)){requestAccount();return;}
 const token=++serial,key=active.key;
 busy=true;status.textContent='';render();
 try{
  const res=await fetch('/api/catalogo/social',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,action,...extra})});
  if(token!==serial)return;
  if(res.status===401){requestAccount();return;}
  if(!res.ok){
   const data=await res.json().catch(()=>({}));
   if(token===serial)status.textContent=res.status===429||data.error==='rate'?rateError:action==='comment'&&data.error==='comment'?bodyError:changeError;
   return;
  }
  const data=await res.json();
  if(token!==serial)return;
  state=data;
  if(action==='comment'){field.value='';lengthChanged();status.textContent=submitted;}
  if(action==='delete')status.textContent=deleted;
  if(action==='review')status.textContent=reviewed;
  if(action==='report')status.textContent=reportedText;
  if(action==='block')status.textContent=blockedText;
 }catch{if(token===serial)status.textContent=changeError;}
 finally{if(token===serial){busy=false;render();}}
}
form.addEventListener('submit',ev=>{ev.preventDefault();const body=field.value.trim();if(body.length>0&&body.length<=400)update('comment',{body,accepted:accepted.checked});else status.textContent=bodyError;});
document.addEventListener('click',ev=>{
 const trigger=ev.target instanceof Element?ev.target.closest('button[data-social-key]'):null;
 if(!trigger||dialog.open)return;
 const key=trigger.dataset.socialKey;
 if(!/^[a-f0-9]{32}$/.test(key||''))return;
 active={key,trigger};state=null;field.value='';lengthChanged();title.textContent=trigger.dataset.socialTitle||topic;
 dialog.showModal();load();
});
document.addEventListener('catalog:account-ready',()=>{if(dialog.open)load();});
})();
