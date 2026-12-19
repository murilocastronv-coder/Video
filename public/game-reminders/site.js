(()=>{
'use strict';
if(window.WebToApk)for(const card of document.querySelectorAll('.store-footer'))card.remove();
const ui=document.querySelector('[data-site-reminders]');if(!ui)return;
const lang=(document.documentElement.lang||'pt').slice(0,2);
const strings={
 pt:['Quer receber novidades do Murilo Arts?','Receba lembretes no celular para voltar ao site. Você pode desligar quando quiser.','Ativar notificações','Agora não','Notificações','Desativar notificações','Lembretes ativados neste aparelho.','Notificações desativadas.','Permissão recusada. Você pode mudar nas configurações do aparelho.','Abra muriloarts.art no Chrome do celular para ativar.','Não deu para confirmar. Tente novamente.','Os lembretes dos jogos já estão ativos neste aparelho.'],
 en:['Want updates from Murilo Arts?','Get phone reminders to come back. Turn them off any time.','Enable notifications','Not now','Notifications','Turn off notifications','Reminders are on for this device.','Notifications are off.','Permission denied. You can change it in device settings.','Open muriloarts.art in Chrome on your phone to enable them.','Could not confirm. Please try again.','Game reminders are already on for this device.'],
 fr:['Envie de recevoir les nouveautés Murilo Arts ?','Recevez des rappels sur votre téléphone. Désactivez-les à tout moment.','Activer les notifications','Pas maintenant','Notifications','Désactiver les notifications','Rappels activés sur cet appareil.','Notifications désactivées.','Permission refusée. Vous pouvez la modifier dans les réglages.','Ouvrez muriloarts.art dans Chrome sur votre téléphone.','Impossible de confirmer. Réessayez.','Les rappels de jeu sont déjà activés sur cet appareil.'],
 es:['¿Quieres recibir novedades de Murilo Arts?','Recibe recordatorios en el teléfono. Puedes desactivarlos cuando quieras.','Activar notificaciones','Ahora no','Notificaciones','Desactivar notificaciones','Recordatorios activados en este dispositivo.','Notificaciones desactivadas.','Permiso denegado. Puedes cambiarlo en los ajustes.','Abre muriloarts.art en Chrome en tu teléfono.','No se pudo confirmar. Inténtalo otra vez.','Los recordatorios de juegos ya están activos en este dispositivo.']
};
const locale=Object.hasOwn(strings,lang)?lang:'pt',copy=strings[locale],decisionKey='murilo-site-reminder-choice-v1';
const b=window.MuriloNativeReminders,app=Boolean(window.WebToApk),nativeCap=!!b?.supported();
const webCap=!app&&Boolean(window.isSecureContext&&navigator.serviceWorker&&window.PushManager&&window.Notification);
const panel=document.createElement('section'),title=document.createElement('strong'),about=document.createElement('p'),row=document.createElement('div'),action=document.createElement('button'),skip=document.createElement('button'),opener=document.createElement('button'),status=document.createElement('small');
panel.className='murilo-reminders murilo-invite';panel.setAttribute('aria-label',copy[4]);
opener.className='murilo-reminders-opener';opener.type=action.type=skip.type='button';
title.textContent=copy[0];about.textContent=copy[1];opener.textContent=copy[4];skip.textContent=copy[3];status.setAttribute('role','status');
row.className='murilo-reminders-actions';row.append(action,skip);panel.append(title,about,row,status);const chrome=b?.chromeLink?.(locale);if(chrome)panel.append(chrome);ui.append(opener,panel);ui.hidden=false;
let choice='',config=null,reg=null,busy=false,registered=!!b?.siteScheduled?.(),gameActive=!!b?.scheduled?.(),initialized=false;
try{choice=localStorage.getItem(decisionKey)||'';}catch{}
panel.hidden=!!choice;opener.hidden=!choice;
function mark(v){choice=v;try{localStorage.setItem(decisionKey,v);}catch{}}
function refresh(message){
 action.textContent=registered?copy[5]:copy[2];
 action.disabled=busy||gameActive||!registered&&!((nativeCap)||(webCap&&config&&reg));
 if(chrome)chrome.hidden=nativeCap&&message!==copy[9]&&message!==copy[10];
 status.textContent=message??(gameActive?copy[11]:registered?copy[6]:!nativeCap&&!webCap?copy[9]:'');
}
function open(){panel.hidden=false;opener.hidden=true;}
function close(){panel.hidden=true;opener.hidden=false;}
skip.addEventListener('click',()=>{if(!choice)mark('later');close();});
opener.addEventListener('click',open);
async function call(method,data){
 const r=await fetch('/api/game-reminders',{method,credentials:'same-origin',cache:'no-store',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 if(!r.ok)throw Error('request');return r.json();
}
function activation(r){
 if(r.active)return Promise.resolve(r);
 return new Promise((resolve,reject)=>{
  const w=r.installing||r.waiting;if(!w)return reject(Error('worker'));
  const check=()=>{if(w.state==='activated'){clearTimeout(timer);w.removeEventListener('statechange',check);resolve(r);}else if(w.state==='redundant'){clearTimeout(timer);w.removeEventListener('statechange',check);reject(Error('worker'));}};
  const timer=setTimeout(()=>{w.removeEventListener('statechange',check);reject(Error('worker'));},7000);w.addEventListener('statechange',check);check();
 });
}
async function prepare(){
 if(!webCap||initialized)return;initialized=true;
 try{
  config=await call('GET');registered=config.registered&&config.kind==='site';gameActive=config.registered&&config.kind==='game';
  if(!choice&&(registered||gameActive)){mark('enabled');close();}
  if(registered)call('POST',{action:'visit',lang:locale}).catch(()=>{});
  if(!gameActive)reg=await activation(await navigator.serviceWorker.register('/game-reminders/sw.js',{scope:'/game-reminders/'}));
  refresh(registered&&Notification.permission==='denied'?copy[8]:null);
 }catch{initialized=false;refresh(copy[10]);}
}
opener.addEventListener('click',prepare);
action.addEventListener('click',async()=>{
 if(busy||gameActive)return;busy=true;refresh();let msg;
 try{
  if(nativeCap||app&&registered){
   const result=registered?await b.disableSite():await b.enableSite(locale);
   registered=b.siteScheduled();gameActive=b.scheduled();
   if(result.ok){mark(registered||gameActive?'enabled':'later');msg=gameActive?copy[11]:registered?copy[6]:copy[7];}
   else{if(result.status==='denied')mark('later');msg=result.status==='denied'?copy[8]:result.status==='unsupported'?copy[9]:copy[10];}
  }else if(webCap&&registered){
   const result=await call('DELETE');const sub=!result.remaining&&await reg?.pushManager.getSubscription();if(sub)await sub.unsubscribe().catch(()=>false);registered=false;mark('later');msg=copy[7];
  }else if(webCap&&config?.key&&reg){
   if(await Notification.requestPermission()!=='granted'){mark('later');msg=copy[8];}
   else{
    const b64=config.key.replace(/-/g,'+').replace(/_/g,'/'),key=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
    const prior=await reg.pushManager.getSubscription(),sub=prior||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    try{await call('POST',{action:'enable-site',lang:locale,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,optIn:true,sub:sub.toJSON()});}
    catch(e){if(!prior)await sub.unsubscribe().catch(()=>{});throw e;}
    registered=true;mark('enabled');msg=copy[6];
   }
  }
 }catch{msg=copy[10];}finally{busy=false;refresh(msg);}
});
if(!choice&&(registered||gameActive)){mark('enabled');close();}
refresh();
if(!choice||choice==='enabled')prepare();
})();
