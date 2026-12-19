(()=>{
'use strict';
const ui=document.querySelector('[data-game-reminders]');if(!ui)return;
const lang=(document.documentElement.lang||'pt').slice(0,2);
const strings={
 pt:['Lembrar do bônus diário','Desligar aviso do bônus diário','Aviso diário no celular, se houver bônus para resgatar.','Aviso do bônus ativado.','Aviso do bônus desativado.','Abra esta página no Chrome do celular se o app não oferecer lembretes.','Permissão de notificações desativada.','Não deu para confirmar o aviso.','Bônus diário disponível','Abra o Murilo Arts para resgatar o bônus.'],
 en:['Remind me about the daily bonus','Turn off daily bonus reminder','Daily phone alert when a bonus is available.','Daily bonus reminder is on.','Daily bonus reminder is off.','Open this page in Chrome on your phone if the app does not support reminders.','Notifications are blocked.','Could not confirm the reminder.','Daily bonus available','Open Murilo Arts to claim the bonus.'],
 fr:['Me rappeler le bonus du jour','Désactiver le rappel du bonus','Rappel sur le téléphone si un bonus est disponible.','Rappel du bonus activé.','Rappel du bonus désactivé.','Ouvrez cette page dans Chrome si votre app ne propose pas de rappels.','Les notifications sont bloquées.','Impossible de confirmer le rappel.','Bonus du jour disponible','Ouvrez Murilo Arts pour récupérer le bonus.'],
 es:['Recordarme el bono diario','Desactivar aviso del bono diario','Un aviso diario en el teléfono si hay un bono disponible.','Aviso del bono activado.','Aviso del bono desactivado.','Abre esta página en Chrome si la aplicación no admite recordatorios.','Notificaciones bloqueadas.','No se pudo confirmar el aviso.','Bono diario disponible','Abre Murilo Arts para recoger el bono.']
};
const locale=Object.hasOwn(strings,lang)?lang:'pt',copy=strings[locale],game=Number(ui.dataset.gameReminders)===1?1:0,bit=1<<game;
const b=window.WebToApk,hasNative=!!window.MuriloNativeReminders?.supported(),hasWeb=!b&&Boolean(window.isSecureContext&&navigator.serviceWorker&&window.PushManager&&window.Notification);
const keyName='murilo-daily-enabled-v1',dayMarker='murilo-daily-claimed-';
const button=document.createElement('button'),status=document.createElement('small'),box=document.createElement('div');
button.type='button';status.setAttribute('role','status');box.className='murilo-daily-reminder';box.hidden=true;box.append(button,status);const chrome=window.MuriloNativeReminders?.chromeLink?.(locale);if(chrome)box.append(chrome);ui.append(box);
const localDay=()=>new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function get(k){try{return localStorage.getItem(k);}catch{return null;}}
function put(k,v){try{localStorage.setItem(k,v);return true;}catch{return false;}}
function playedAlready(){return Date.now()-Number(get('murilo-played-for-reminders'))<14*86400000;}
let busy=false,config=null,reg=null,daily=hasNative?(Number(get(keyName))|0):0,played=playedAlready();
function claimed(){const day=localDay();return get(dayMarker+game)===day||(game===0?document.querySelector('#rDailyGift')?.dataset.dailyClaimed===day:window.SKY_DAILY_REWARD?.claimed()===true);}
function payload(action){return{action,game,lang:locale,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris'};}
async function call(data){
 const r=await fetch('/api/game-reminders',{credentials:'same-origin',cache:'no-store',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 if(!r.ok)throw Error('http');return r.json();
}
function render(message){
 box.hidden=!played&&!(daily&bit);
 button.textContent=daily&bit?copy[1]:copy[0];
 button.disabled=busy||!played&&!(daily&bit)||!(hasNative||hasWeb&&config&&(reg||daily&bit));
 if(chrome)chrome.hidden=hasNative&&message!==copy[5]&&message!==copy[7];
 status.textContent=message??(!hasNative&&!hasWeb?copy[5]:copy[2]);
}
function activated(r){
 if(r.active)return Promise.resolve(r);
 return new Promise((resolve,reject)=>{
  const w=r.installing||r.waiting;if(!w)return reject(Error('worker'));
  const check=()=>{if(w.state==='activated'){clearTimeout(timer);w.removeEventListener('statechange',check);resolve(r);}else if(w.state==='redundant'){clearTimeout(timer);w.removeEventListener('statechange',check);reject(Error('worker'));}};
  const timer=setTimeout(()=>{w.removeEventListener('statechange',check);reject(Error('worker'));},7000);w.addEventListener('statechange',check);check();
 });
}
let preparation=null;
function prepare(){
 if(!hasWeb)return Promise.resolve();
 return preparation??=(async()=>{
  config=await call();daily=config.daily;
  if(played||daily&bit)reg=await activated(await navigator.serviceWorker.register('/game-reminders/sw.js',{scope:'/game-reminders/'}));
  render();
 })().catch(()=>{preparation=null;render(copy[7]);});
}
const nativeId='murilo-daily-bonus-v1';
const gameName={pt:['A Chama Desperta','Guardiões do Céu Quebrado'],en:['The Flame Awakens','Guardians of the Broken Sky'],fr:['A Chama Desperta','Les Gardiens du Ciel Brisé'],es:['A Chama Desperta','Guardianes del Cielo Roto']};
function nativeSchedule(mask){
 if(!hasNative)return false;
 try{
  if(!mask){b.cancelNotification(nativeId);return !JSON.parse(b.getScheduledNotifications()).some(x=>x.id===nativeId);}
  if(b.getNotificationPermission()!=='granted')return false;
  const now=new Date(),date=localDay(),at=new Date(now);
  at.setHours(9,15,0,0);
  const allClaimed=[0,1].every(i=>(mask&(1<<i))===0||get(dayMarker+i)===date||(i===game&&claimed()));
  if(at<=now||allClaimed)at.setDate(at.getDate()+1);
  const title=mask===3?copy[8]:gameName[locale][mask===1?0:1]+' · '+copy[8];
  if(b.scheduleNotificationEx(nativeId,JSON.stringify({at:+at,repeat:'daily',title,body:copy[9],channel:'quiet',sound:'silent',silent:true,openApp:false,alarm:false}))!==true)return false;
  const entry=JSON.parse(b.getScheduledNotifications()).find(x=>x.id===nativeId);
  return !!entry&&entry.repeat==='daily'&&Number(entry.trigger)===+at&&entry.notificationsEnabled!==false;
 }catch{return false;}
}
window.addEventListener('murilo:played',()=>{
 played=true;render();if(hasWeb&&!reg){preparation=null;prepare();}
});
window.addEventListener('murilo:daily-claimed',event=>{
 if(event.detail?.game!==game)return;
 put(dayMarker+game,localDay());
 if(hasNative&&daily){nativeSchedule(daily);}
 else if(hasWeb)call(payload('daily-claimed')).catch(()=>{});
});
button.addEventListener('click',async()=>{
 if(busy||!played&&!(daily&bit))return;
 busy=true;render();let message=copy[7];
 try{
  const disable=Boolean(daily&bit);
  if(hasNative){
   if(!disable&&b.getNotificationPermission()==='default'&&typeof window.Notification?.requestPermission==='function')await window.Notification.requestPermission();
   if(!disable&&b.getNotificationPermission()!=='granted'){message=copy[6];return;}
   const next=disable?daily&~bit:daily|bit;
   if(nativeSchedule(next)){
    if(put(keyName,String(next))){daily=next;message=copy[disable?4:3];}
    else{nativeSchedule(daily);}
   }else{nativeSchedule(daily);}
  }else if(hasWeb&&disable){
   const response=await call(payload('daily-disable'));daily&=~bit;
   if(!response.remaining){const sub=await reg?.pushManager.getSubscription();if(sub)await sub.unsubscribe().catch(()=>false);}
   message=copy[4];
  }else if(hasWeb&&reg&&config?.key){
   if(await Notification.requestPermission()!=='granted'){message=copy[6];return;}
   const b64=config.key.replace(/-/g,'+').replace(/_/g,'/'),key=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
   const prior=await reg.pushManager.getSubscription(),sub=prior||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
   try{await call({...payload('daily-enable'),sub:sub.toJSON(),optIn:true,claimedToday:claimed()});}
   catch(e){if(!prior)await sub.unsubscribe().catch(()=>{});throw e;}
   daily|=bit;message=copy[3];
  }
 }catch{}finally{busy=false;render(message);}
});
render();if(played||hasWeb)prepare();
})();
