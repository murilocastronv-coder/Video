(()=>{
'use strict';
const ui=document.querySelector('[data-game-reminders]');if(!ui)return;
const lang=(document.documentElement.lang||'pt').slice(0,2);
const strings={
 pt:['Lembretes dos jogos','Ativar no celular','Desativar lembretes','Um aviso a cada 2 horas durante o dia, alternando os dois jogos.','Jogue um pouco para liberar os lembretes.','Lembretes ativados neste aparelho.','Lembretes desativados.','A permissão de notificações está desativada neste aparelho.','Abra esta página no Chrome do celular para ativar os lembretes.','Não consegui confirmar a alteração. Tente novamente.','O Android pode entregar o aviso com atraso.'],
 en:['Game reminders','Enable on this device','Turn off reminders','One daytime alert every two hours, alternating both games.','Play for a bit to unlock reminders.','Reminders are on for this device.','Reminders are off.','Notifications are blocked on this device.','Open this page in Chrome on your phone to enable reminders.','Could not confirm the change. Please retry.','Android may deliver the notification late.'],
 fr:['Rappels de jeu','Activer sur ce téléphone','Désactiver les rappels','Un rappel toutes les deux heures en journée, en alternant les deux jeux.','Jouez un peu pour accéder aux rappels.','Les rappels sont activés sur cet appareil.','Les rappels sont désactivés.','Les notifications sont bloquées sur cet appareil.','Ouvrez cette page dans Chrome sur votre téléphone pour activer les rappels.','Impossible de confirmer la modification. Réessayez.','Android peut livrer le rappel en retard.'],
 es:['Recordatorios de juego','Activar en el teléfono','Desactivar recordatorios','Un aviso cada dos horas durante el día, alternando los dos juegos.','Juega un poco para desbloquear los recordatorios.','Los recordatorios están activos en este dispositivo.','Los recordatorios están desactivados.','Las notificaciones están bloqueadas en este dispositivo.','Abre esta página en Chrome en tu teléfono para activar los recordatorios.','No se pudo confirmar el cambio. Inténtalo de nuevo.','Android puede entregar el aviso con retraso.']
};
const locale=Object.hasOwn(strings,lang)?lang:'pt',copy=strings[locale],game=Number(ui.dataset.gameReminders)===1?1:0;
const title=document.createElement('strong'),about=document.createElement('p'),button=document.createElement('button'),status=document.createElement('small');
title.textContent=copy[0];about.textContent=copy[3];status.setAttribute('role','status');button.type='button';
ui.append(title,about,button,status);ui.hidden=false;
const native=window.MuriloNativeReminders,app=Boolean(window.WebToApk),nativeCap=!!native?.supported();
const chrome=native?.chromeLink?.(locale);if(chrome)ui.append(chrome);
const webCap=!app&&Boolean(window.isSecureContext&&navigator.serviceWorker&&window.PushManager&&window.Notification);
const keyName='murilo-played-for-reminders';
let played=false,busy=false,active=nativeCap&&native.enabled(),registered=!!native?.scheduled?.(),config=null,reg=null,prepareTask=null;
try{played=Date.now()-Number(localStorage.getItem(keyName))<14*86400000;}catch{}
function refresh(message){
 button.textContent=registered?copy[2]:copy[1];
 button.disabled=busy||!registered&&(!played||!(nativeCap||(webCap&&config&&reg)));
 if(chrome)chrome.hidden=nativeCap&&message!==copy[8]&&message!==copy[9];
 status.textContent=message??(active?copy[5]:!nativeCap&&!webCap?copy[8]:!played?copy[4]:'');
}
function payload(action){return {action,game,lang:locale,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris'};}
async function call(method,data){
 const r=await fetch('/api/game-reminders',{method,credentials:'same-origin',cache:'no-store',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 if(!r.ok)throw Error('request');return r.json();
}
function activation(registration){
 if(registration.active)return Promise.resolve(registration);
 return new Promise((resolve,reject)=>{
  const w=registration.installing||registration.waiting;if(!w)return reject(Error('worker'));
  const check=()=>{if(w.state==='activated'){clearTimeout(timer);w.removeEventListener('statechange',check);resolve(registration);}else if(w.state==='redundant'){clearTimeout(timer);w.removeEventListener('statechange',check);reject(Error('worker'));}};
  const timer=setTimeout(()=>{w.removeEventListener('statechange',check);reject(Error('worker'));},7000);w.addEventListener('statechange',check);check();
 });
}
function prepare(){
 if(!webCap)return Promise.resolve();
 return prepareTask??=(async()=>{
  config=await call('GET');registered=config.registered&&config.kind==='game';active=registered&&config.active&&Notification.permission==='granted';
  if(played||config.registered){
   reg=await activation(await navigator.serviceWorker.register('/game-reminders/sw.js',{scope:'/game-reminders/'}));
   if(registered&&!await reg.pushManager.getSubscription())active=false;
  }
  refresh(registered&&Notification.permission==='denied'?copy[7]:null);
 })().catch(()=>{prepareTask=null;refresh(copy[9]);});
}
let sentPlay=false;
async function onPlay(){
 played=true;try{localStorage.setItem(keyName,String(Date.now()));}catch{}
 refresh();
 if(!webCap||sentPlay)return;sentPlay=true;
 if(!reg){prepareTask=null;await prepare();}
 if(config?.registered){
  try{await call('POST',payload('played'));active=registered&&Notification.permission==='granted'&&!!(await reg?.pushManager.getSubscription());refresh();}catch{}
 }
}
window.addEventListener('murilo:played',onPlay);
button.addEventListener('click',async()=>{
 if(busy||(!played&&!registered))return;
 busy=true;refresh();let msg;
 try{
  if(nativeCap||app&&registered){
   const result=registered?await native.disable():await native.enable(game===0?'flame':'sky',locale);
   active=native.enabled();registered=native.scheduled();
   msg=result.ok?(active?copy[5]+(result.precision==='inexact'?' '+copy[10]:''):copy[6]):result.status==='denied'?copy[7]:result.status==='unsupported'?copy[8]:copy[9];
  }else if(webCap&&registered){
   const result=await call('DELETE');const sub=!result.remaining&&await reg?.pushManager.getSubscription();if(sub)await sub.unsubscribe().catch(()=>false);registered=active=false;msg=copy[6];
  }else if(webCap&&reg&&config?.key){
   if(await Notification.requestPermission()!=='granted')msg=copy[7];
   else{
    const b64=config.key.replace(/-/g,'+').replace(/_/g,'/');const key=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
    const prior=await reg.pushManager.getSubscription();
    const sub=prior||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    try{await call('POST',{...payload('enable'),optIn:true,sub:sub.toJSON()});}
    catch(e){if(!prior)await sub.unsubscribe().catch(()=>{});throw e;}
    registered=active=true;msg=copy[5];
   }
  }
 }catch{msg=copy[9];}finally{busy=false;refresh(msg);}
});
refresh();prepare();
})();
