(() => {
'use strict';
const $=id=>document.getElementById(id);
const S=window.EternalStory,L=document.body.dataset.eternalLocale||'pt';
const T={
pt:['Seu progresso de convidado é salvo neste navegador. Entre na conta para criar um perfil online separado.','Perfil online conectado. Presença no mapa é opcional.','Online no Vale','WebGL 2 indisponível. Ative a aceleração gráfica ou abra num aparelho compatível para jogar em 3D.','O mundo não carregou. Tente atualizar.','Digite um nome de 2 a 24 caracteres e escolha uma criatura.','Falha de conexão. Tente novamente.','Quase lá: chegue mais perto.','Observar','Acalmar','Oferecer alimento','Usar Núcleo de Vínculo','Recuar','Encontro selvagem','A criatura relaxou um pouco.','Vínculo estabelecido. Criatura adicionada à coleção!','O Núcleo só funciona com vínculo suficiente.','Siga até a praça para falar com Lira.','Coleta registrada','Retome o diálogo voltando até Lira.','Núcleos','Sem nomes reais: seu apelido do jogo aparece para os demais.','Perfil de convidado','Use WASD ou as setas. Espaço para pular, Shift para correr. Arraste a cena para girar a câmera.','Encontre a criatura do mapa. Vença o combate e forme um vínculo.','Primeira captura concluída. Explore o Vale e conheça as outras criaturas.','A criatura espera outra ação.','Conectando…','Não foi possível registrar o progresso.','O encontro terminou. Aproxime-se para começar outro.'],
en:['Guest progress is saved in this browser. Sign in to create a separate online profile.','Online profile connected. Showing your presence is optional.','Online in the valley','WebGL 2 is unavailable. Enable graphics acceleration or use a compatible device to play in 3D.','The world did not load. Try refreshing.','Choose a creature and enter a name of 2 to 24 characters.','Connection failed. Try again.','Move a little closer.','Observe','Soothe','Offer food','Use a Bond Core','Back away','Wild encounter','The creature is a little calmer.','Bond formed. Creature added to your collection!','A stronger bond is required for the Core to work.','Go to the plaza to speak to Lira.','Collected','Return to Lira to continue the dialogue.','Cores','Your game nickname, not your real name, is shown to others.','Guest profile','Use WASD or arrows. Space jumps and Shift runs. Drag the scene to rotate the camera.','Find the map’s creature. Win the battle and form a bond.','First capture complete. Explore the valley to meet the other creatures.','The creature is waiting for a different action.','Connecting…','Could not save your progress.','The encounter ended. Approach again to start another.'],
fr:['La progression en invité reste dans ce navigateur. Connectez-vous pour créer un profil en ligne distinct.','Profil en ligne connecté. L’affichage de votre présence est facultatif.','En ligne dans la vallée','WebGL 2 est indisponible. Activez l’accélération graphique ou utilisez un appareil compatible pour jouer en 3D.','Le monde ne s’est pas chargé. Actualisez la page.','Choisissez une créature et saisissez un nom de 2 à 24 caractères.','Connexion impossible. Réessayez.','Rapprochez-vous encore un peu.','Observer','Apaiser','Offrir de la nourriture','Utiliser un Noyau de Lien','Reculer','Rencontre sauvage','La créature se calme.','Lien créé. La créature rejoint votre collection !','Renforcez votre lien avant d’utiliser un Noyau.','Allez sur la place pour parler à Lira.','Collecte enregistrée','Retournez voir Lira pour reprendre le dialogue.','Noyaux','Les autres voient votre pseudonyme de jeu, pas votre nom réel.','Profil invité','Utilisez ZQSD ou les flèches. Espace pour sauter, Maj pour courir. Faites glisser la scène pour tourner la caméra.','Trouvez la créature de la carte. Remportez le combat et créez un lien.','Première capture réussie. Explorez la vallée pour rencontrer les autres créatures.','La créature attend une autre action.','Connexion…','La progression n’a pas pu être enregistrée.','La rencontre s’est terminée. Rapprochez-vous pour en commencer une autre.'],
es:['El progreso de invitado se guarda en este navegador. Inicia sesión para crear un perfil en línea independiente.','Perfil en línea conectado. Mostrar tu presencia es opcional.','En línea en el valle','WebGL 2 no está disponible. Activa la aceleración gráfica o usa un dispositivo compatible para jugar en 3D.','El mundo no se cargó. Actualiza la página.','Elige una criatura y escribe un nombre de 2 a 24 caracteres.','Conexión fallida. Inténtalo otra vez.','Acércate un poco más.','Observar','Calmar','Ofrecer comida','Usar un Núcleo de Vínculo','Retroceder','Encuentro salvaje','La criatura se tranquiliza.','¡Vínculo creado! La criatura se añadió a tu colección.','El Núcleo necesita un vínculo más fuerte.','Ve a la plaza para hablar con Lira.','Recolección registrada','Vuelve con Lira para continuar el diálogo.','Núcleos','Los demás ven tu apodo de juego, no tu nombre real.','Perfil de invitado','Usa WASD o las flechas. Espacio para saltar, Mayús para correr. Arrastra la escena para girar la cámara.','Encuentra a la criatura del mapa. Gana el combate y crea un vínculo.','Primera captura completada. Explora el valle para conocer a las demás criaturas.','La criatura espera una acción distinta.','Conectando…','No se pudo guardar tu progreso.','El encuentro terminó. Acércate para empezar otro.']
}[L];
const starts=['pyrax','aquaryn','sylvor','voltari','nocthyr'], targets={lira:[0,4],braseiro:[-20,-15],marujo:[18,-21],ramal:[26,7],centelha:[-27,12],sussurro:[10,-33]};
const wildNames={lira:'Élia',braseiro:'Braseiro',marujo:'Marujo',ramal:'Ramal',centelha:'Centelha',sussurro:'Sussurro'};
const k='eternal-monsters-preview-1', node=(tag,text)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;return a;};
const loc=o=>typeof o==='string'?o:o?.[L]??o?.pt??'';
const say=(t)=>$('em-status').textContent=t;
let profile=null,encounter=null,stage=0,guest=false,online=false,world=null,near=null,quest=null,progress={};
let pos={x:0,z:12},peers=[],moving=null,dialogLock=false,run=false,opening=false;
const keys=new Set();
const stick={id:null,x:0,z:0};
let portrait=false,adventure=null;
function makeButton(txt,fn){const b=node('button',txt);b.type='button';b.addEventListener('click',fn);return b;}
function nameOf(id){return S?.starters?.find(s=>s.id===id)?.name??wildNames[id]??id;}
function avatarName(name){return String(name??'').trim().normalize('NFC').replace(/\s+/gu,' ').slice(0,24);}
function coords(p){return Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.abs(p.x)<=45&&Math.abs(p.z)<=45;}
function saveGuest(){
 if(!guest||!profile)return;
 try{localStorage.setItem(k,JSON.stringify({profile:{...profile,...pos},progress}));}catch{say(T[28]);}
}
function restoreGuest(){
 try{
  const a=JSON.parse(localStorage.getItem(k)||'null'),p=a?.profile;
  if(!p||!starts.includes(p.starter)||!coords(p)||avatarName(p.name).length<2)return null;
  const creatures=Array.isArray(p.creatures)?p.creatures.filter(c=>starts.includes(c.species)||Object.hasOwn(wildNames,c.species)).slice(0,20).map(c=>({species:c.species,quantity:Math.max(1,Math.min(20,Number(c.quantity)||1))})): [];
  return {profile:{name:avatarName(p.name),starter:p.starter,x:p.x,z:p.z,cores:Math.max(0,Math.min(30,Number(p.cores)||0)),creatures,seq:0},progress:a.progress||{}};
 }catch{return null;}
}
async function request(op,data){
 const r=await fetch('/api/eternal/'+op,{credentials:'same-origin',cache:'no-store',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 let j={};try{j=await r.json();}catch{}
 if(!r.ok||j.error){const e=new Error(j.error||('http_'+r.status));e.status=r.status;e.details=j;throw e;}return j;
}
function replaceResult(r){
 if(r.profile)profile=r.profile;
 if(Object.hasOwn(r,'encounter'))encounter=r.encounter;
 collect();
}
const I={
 pt:['Expedições Idle','Envie sua equipe para coletar recursos enquanto estiver fora. Os ganhos começam em 5 min e acumulam por até 24 h.','Prado dos Sinos','Margem de Aether','Crista de Vidro','Iniciar expedição','Resgatar recompensas','Em expedição','Ouro','XP','Ervas','Conchas','Cristais','Inventário','Aguarde a primeira coleta.','Recompensas recebidas','Não foi possível atualizar a expedição.','Tentar novamente','Tempo acumulado','min'],
 en:['Idle expeditions','Send your team to collect resources while you’re away. Earnings start after 5 min and accumulate for up to 24 h.','Bellflower Meadow','Aether Riverbank','Glass Ridge','Start expedition','Claim rewards','On expedition','Gold','XP','Herbs','Shells','Crystals','Inventory','Wait for the first collection.','Rewards received','Could not update the expedition.','Try again','Accumulated time','min'],
 fr:['Expéditions automatiques','Envoyez votre équipe récolter des ressources pendant votre absence. Les gains commencent après 5 min et s’accumulent jusqu’à 24 h.','Prairie des clochettes','Rive d’Aether','Crête de verre','Lancer une expédition','Récupérer les récompenses','En expédition','Or','XP','Herbes','Coquillages','Cristaux','Inventaire','Attendez la première récolte.','Récompenses reçues','Impossible de mettre à jour l’expédition.','Réessayer','Temps accumulé','min'],
 es:['Expediciones automáticas','Envía a tu equipo a recoger recursos en tu ausencia. Las ganancias comienzan en 5 min y se acumulan hasta 24 h.','Pradera de las campanas','Ribera de Aether','Cresta de cristal','Iniciar expedición','Recoger recompensas','En expedición','Oro','XP','Hierbas','Conchas','Cristales','Inventario','Espera a la primera recolección.','Recompensas recibidas','No se pudo actualizar la expedición.','Reintentar','Tiempo acumulado','min']
}[L]||[];
const idleRoutes=['meadow','river','ridge'], idleItems=['gold','xp','herbs','shells','crystals'];
let idleTimer;
function bootIdle(){
 const el=$('em-idle');
 if(guest||!profile||!el||idleTimer)return;
 el.hidden=false;
 const title=node('h2',I[0]),hint=node('p',I[1]),inv=node('p'),job=node('p'),output=node('p'), controls=node('div');
 const route=node('select'), routeLabel=node('label',I[0]+' ');
 idleRoutes.forEach((value,i)=>{const a=node('option',I[2+i]);a.value=value;route.append(a);});
 routeLabel.append(route);
 const start=node('button',I[5]),claim=node('button',I[6]),retry=node('button',I[17]);
 for(const b of [start,claim,retry])b.type='button';
 output.setAttribute('role','status');
 controls.className='controls';controls.append(routeLabel,start,claim,retry);
 el.replaceChildren(title,hint,inv,job,controls,output);
 let pending=false,state=null;
 const nf=new Intl.NumberFormat({'pt':'pt-BR','en':'en','fr':'fr','es':'es'}[L]||'pt-BR');
 const amount=(x,i)=>I[8+i]+' '+nf.format(x);
 function draw(){
  const e=state?.expedition;
  inv.textContent=state?I[13]+': '+idleItems.map((k,i)=>amount(state.inventory[k],i)).join(' · '):'';
  job.textContent=e?I[7]+': '+I[2+idleRoutes.indexOf(e.route)]+' · '+I[18]+': '+Math.floor(e.estimate.duration/60000)+' '+I[19]:'';
  routeLabel.hidden=!!e;start.hidden=!!e;claim.hidden=!e;
  start.disabled=route.disabled=pending||!state;
  claim.disabled=pending||!e||!e.estimate.steps;
  if(e&&!e.estimate.steps)job.textContent+=' · '+I[14];
 }
 async function refresh(op='idle',data){
  if(pending)return;
  pending=true;retry.hidden=true;draw();
  try{
   state=await request(op,data);
   if(state.report){
    const r=state.report;
    output.textContent=I[15]+': '+amount(r.gold,0)+' · '+amount(r.xp,1)+' · '+amount(r.materials,idleItems.indexOf(r.material))+' · '+Math.floor(r.duration/60000)+' '+I[19];
   }else if(op==='idle-start')output.textContent='';
   else if(output.textContent===I[16])output.textContent='';
  }catch{output.textContent=I[16];retry.hidden=false;}
  finally{pending=false;draw();}
 }
 start.addEventListener('click',()=>refresh('idle-start',{route:route.value}));
 claim.addEventListener('click',()=>{if(state?.expedition)refresh('idle-claim',{id:state.expedition.id});});
 retry.addEventListener('click',()=>refresh());
 idleTimer=setInterval(()=>{if(!document.hidden)refresh();},15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 refresh();
}

function collect(){
 if(!profile)return;
 $('em-alias').textContent=profile.name+' · '+nameOf(profile.starter);
 const list=(profile.creatures||[]).map(c=>node('li',nameOf(c.species)+' × '+c.quantity));
 const core=profile.cores??profile.inventory?.cores;
 if(Number.isFinite(core))list.push(node('li',T[20]+': '+core));
 $('em-roster').replaceChildren(...list);
 const mission=$('em-quest');mission.textContent=progress.firstCapture?T[25]:progress.lira?T[24]:mission.dataset.first;
}
function updateMap(){
 const c=$('em-map'),g=c.getContext('2d');if(!g)return;g.clearRect(0,0,100,100);
 const xy=(x,z)=>[10+(x+45)/90*80,10+(z+45)/90*80];g.strokeStyle='#547068';g.lineWidth=1;
 for(let i=10;i<=90;i+=20){g.beginPath();g.moveTo(i,8);g.lineTo(i,92);g.moveTo(8,i);g.lineTo(92,i);g.stroke();}
 function pip(x,z,r,color){g.fillStyle=color;g.beginPath();g.arc(...xy(x,z),r,0,Math.PI*2);g.fill();}
 for(const [id,p] of Object.entries(targets))pip(...p,2.4,id==='lira'?'#ffcf70':'#b0e8bf');
 for(const p of peers)if(coords(p))pip(p.x,p.z,2.1,'#93b7ff');pip(pos.x,pos.z,3.8,'#fff5b3');
}
function moveUpdate({x,z}){
 if(!coords({x,z}))return;pos={x,z};updateMap();
}
function setNear(id){near=Object.hasOwn(targets,id)?id:null;$('em-interact').disabled=!near;$('em-interact').title=near?nameOf(near):T[7];adventure?.onNear(near);}
function updateInput(){
 const lock=dialogLock||adventure?.isModal();
 const x=stick.id===null?(keys.has('right')?1:0)-(keys.has('left')?1:0):stick.x;
 const z=stick.id===null?(keys.has('down')?1:0)-(keys.has('up')?1:0):stick.z;
 if(portrait&&!lock&&Math.hypot(x,z)>.01){
  world?.setPortrait(false);portrait=false;paintToggle($('em-portrait'),false);
 }
 world?.setInput({x:lock?0:x,z:lock?0:z,run:!lock&&(run||keys.has('run'))});
}
function err(e){
 const code=e?.message??'';
 return /position|distance|far|range|near/.test(code)?T[7]:/bond|core/.test(code)?T[16]:/turn|action|prompt/.test(code)?T[26]:/expired|not_found|encounter/.test(code)?T[29]:T[6];
}
async function sendMove(){
 if(!profile||guest||dialogLock||moving)return moving;
 const dx=pos.x-profile.x,dz=pos.z-profile.z,len=Math.hypot(dx,dz);if(len<.15)return;
 const scale=Math.min(1,7.5/len), stamp=profile.seq+1;
 moving=request('move',{x:Math.round((profile.x+dx*scale)*100)/100,z:Math.round((profile.z+dz*scale)*100)/100,seq:stamp}).then(replaceResult).catch(e=>{
  const corrected=e.details?.position??e.details?.profile;if(corrected){profile={...profile,...corrected};if(coords(corrected)&&Math.hypot(pos.x-corrected.x,pos.z-corrected.z)>12){pos={x:corrected.x,z:corrected.z};world?.setPosition(pos.x,pos.z);}}
  else if(e.status===401)say(T[6]);
 }).finally(()=>{moving=null;});
 return moving;
}
async function bootWorld(){
 if(opening||world||!profile)return;opening=true;
 $('em-profile').hidden=true;$('em-play').hidden=false;
 try{
  const c=$('em-canvas');if(!window.WebGL2RenderingContext)throw new Error('webgl');
  const m=await import('/cartas/eternal-world.js?v=4');
  world=m.mount(c,{onChange:moveUpdate,onNear:setNear,onError:()=>say(T[3])});
  pos={x:profile.x,z:profile.z};world.setPosition(pos.x,pos.z);world.setStarter(profile.starter);world.setQuality($('em-quality').value);updateMap();
  window.addEventListener('pagehide',e=>{saveGuest();if(!e.persisted){try{world?.dispose();}catch{}}});
  $('em-live').textContent=guest?T[22]:'';
  $('em-online').hidden=guest;
  if(!guest||document.body.dataset.eternalMode!=='guest')say(guest?T[0]:T[1]);$('em-canvas').title=T[23];
  collect();bootIdle();
  if(guest&&window.EternalAdventure)adventure=window.EternalAdventure.mount({locale:L,world,targets,profile,progress,position:()=>pos,loc,nameOf,save:()=>{collect();saveGuest();},changePosition:(x,z)=>{pos={x,z};world.setPosition(x,z);updateMap();},updateInput,blocked:()=>dialogLock||stage>0,openCapture:openSoloCapture,completeIntro,notify:fieldNotice});
  $('em-play').scrollIntoView({block:'start'});
 }catch(e){say(/webgl/i.test(String(e))?T[3]:T[4]);$('em-profile').hidden=false;$('em-play').hidden=true;}finally{opening=false;}
}
function genericDialog(title,text){const d=$('em-dialog');$('em-dialog-title').textContent=title;$('em-dialog-text').textContent=text;$('em-choices').replaceChildren();dialogLock=true;resetStick();updateInput();if(!d.open)d.showModal();}
function showQuest(source,nodeId){
 const record=source?.nodes?.[nodeId];if(!record)return;
 quest=source;
 genericDialog((loc(record.speaker)||'Élia')+' · '+loc(source.title),loc(record.text));
 $('em-meter').hidden=true;
 const list=$('em-choices');
 for(const ch of record.choices||[]){
  if(ch.effects?.starter&&ch.effects.starter!==profile.starter)continue;
  list.append(makeButton(loc(ch.label),()=>{
   if(ch.effects)progress.flags={...progress.flags,...ch.effects};
   showQuest(source,ch.next);saveGuest();
  }));
 }
 if(!record.choices?.length){progress[source.id]=record.outcome||true;if(source===S.episode)progress.lira=true;collect();saveGuest();}
}
function openLore(){
 const list=[S.episode,...(S.sideQuests||[])];
 if(!progress.lira){showQuest(S.episode,S.episode.start);return;}
 genericDialog('Élia',loc(S.npcs?.find(n=>n.id==='elia')?.greeting)||T[17]);$('em-meter').hidden=true;
 for(const q of list)$('em-choices').append(makeButton(loc(q.title),()=>showQuest(q,q.start)));
}
const moveNames=['observe','calm','offer','capture','flee'];
function captureDialog(){
 if(!encounter)return;
 genericDialog(T[13]+' · '+nameOf(encounter.species),T[8+Math.max(0,moveNames.indexOf(encounter.prompt))]);
 const meter=$('em-meter');meter.hidden=false;meter.value=encounter.bond;
 for(const [i,action] of moveNames.entries()){
  const b=makeButton(T[8+i],()=>bond(action));b.disabled=action!=='flee'&&action!==encounter.prompt;$('em-choices').append(b);
 }
}
async function bond(action){
 if(!encounter||stage)return;stage=1;
 for(const b of $('em-choices').querySelectorAll('button'))b.disabled=true;
 try{
  if(guest){
   if(action==='flee'){encounter=null;$('em-dialog').close();return;}
   if(action!==encounter.prompt)return;
   if(action==='capture'){
    if(profile.cores<1){profile.cores=3;saveGuest();say(T[20]+': '+profile.cores);captureDialog();return;}
    profile.cores--;const sp=encounter.species, entry=profile.creatures.find(c=>c.species===sp);if(entry)entry.quantity++;else profile.creatures.push({species:sp,quantity:1});encounter=null;progress.firstCapture=true;saveGuest();collect();$('em-dialog').close();say(T[15]);fieldNotice(T[15]);adventure?.playEffect('capture');return;
   }
   const i=moveNames.indexOf(action);encounter.turn++;encounter.bond=[28,64,100][i];encounter.prompt=moveNames[i+1];
  }else{
   const r=await request('bond',{id:encounter.id,turn:encounter.turn,action});replaceResult(r);
   if(r.captured){progress.firstCapture=true;collect();$('em-dialog').close();say(T[15]);fieldNotice(T[15]);adventure?.playEffect('capture');return;}
   if(!encounter){$('em-dialog').close();return;}
  }
  captureDialog();
 }catch(e){say(err(e));if(e.details?.encounter)encounter=e.details.encounter;if(encounter)captureDialog();}finally{stage=0;}
}
function completeIntro(){
 let id=S.episode.start,node;
 for(let i=0;i<24;i++){
  node=S.episode.nodes[id];if(!node)break;
  const choice=(node.choices||[]).find(c=>!c.effects?.starter||c.effects.starter===profile.starter);
  if(!choice)break;
  if(choice.effects)progress.flags={...progress.flags,...choice.effects};
  id=choice.next;
 }
 progress[S.episode.id]=node?.outcome||true;progress.lira=true;collect();saveGuest();
}
function openSoloCapture(id){
 encounter={species:id,target:id,bond:0,prompt:'observe',turn:0};
 captureDialog();
}
async function interact(){
 if(!near||stage||dialogLock||adventure?.isModal())return;
 if(near==='lira'){openLore();return;}
 if(!progress.lira){say(T[17]);fieldNotice(T[17]);return;}
 if(guest&&adventure?.handleInteract(near))return;
 const target=near;if(!guest)await sendMove();stage=1;
 try{
  if(guest){encounter={species:target,target,bond:0,prompt:'observe',turn:0};}
  else replaceResult(await request('encounter',{seq:profile.seq,target}));
  captureDialog();
 }catch(e){say(err(e));}finally{stage=0;}
}
function stopDialog(){
 if(encounter&&!guest){const old=encounter;request('bond',{id:old.id,turn:old.turn,action:'flee'}).then(replaceResult).catch(()=>{});}
 encounter=null;quest=null;dialogLock=false;updateInput();
}
$('em-dialog').addEventListener('close',stopDialog);
$('em-close').addEventListener('click',()=>$('em-dialog').close());
function gameAction(button,action){
 // Touch actions use their own pointer, so a second finger can jump or
 // interact while the first is holding the movement stick.
 let lastDirect=-Infinity;
 button.addEventListener('pointerdown',e=>{
  if((e.pointerType!=='touch'&&e.pointerType!=='pen')||e.button!==0||button.disabled)return;
  e.preventDefault();lastDirect=performance.now();action();
 });
 button.addEventListener('click',e=>{
  if(e.detail&&performance.now()-lastDirect<550&&(e.pointerType!=='mouse'||e.sourceCapabilities?.firesTouchEvents))return;
  action();
 });
}
gameAction($('em-interact'),interact);
gameAction($('em-jump'),()=>{world?.jump();adventure?.playEffect('jump');});
$('em-near').addEventListener('click',()=>world?.zoom(-220));$('em-far').addEventListener('click',()=>world?.zoom(220));
gameAction($('em-run'),()=>{run=!run;$('em-run').setAttribute('aria-pressed',String(run));updateInput();});
$('em-quality').addEventListener('change',e=>world?.setQuality(e.target.value));
const surface=$('em-stage'), fullButton=$('em-full'), portraitButton=$('em-portrait');
let fallbackFull=false, fullscreenBusy=false, fieldTimer;
function fieldNotice(text){
 const el=$('em-world-message');el.textContent=text;el.hidden=false;
 clearTimeout(fieldTimer);fieldTimer=setTimeout(()=>{el.hidden=true;},4200);
}
function paintToggle(button,enabled){
 const title=enabled?button.dataset.off:button.dataset.on;
 button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',title);button.title=title;
}
function realFullscreen(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function fullState(){
 const expanded=fallbackFull||realFullscreen()===surface;
 document.body.classList.toggle('em-full-open',expanded);
 surface.classList.toggle('em-screen-fill',fallbackFull);
 paintToggle(fullButton,expanded);
}
async function toggleFullscreen(){
 if(fullscreenBusy)return;
 fullscreenBusy=true;
 try{
  if(fallbackFull){fallbackFull=false;return;}
  if(realFullscreen()===surface){
   if(document.exitFullscreen)await document.exitFullscreen();
   else document.webkitExitFullscreen?.();
   return;
  }
  if(surface.requestFullscreen){
   try{await surface.requestFullscreen();if(realFullscreen()===surface)return;}catch{}
  }
  // iOS Safari and embedded WebViews may disallow element fullscreen.
  // Keep the entire game surface in the available viewport instead.
  fallbackFull=true;
 }finally{fullscreenBusy=false;fullState();}
}
fullButton.addEventListener('click',()=>{toggleFullscreen().catch(fullState);});
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,fullState);
portraitButton.addEventListener('click',()=>{
 if(!world?.togglePortrait)return;
 resetStick();keys.clear();updateInput();portrait=world.togglePortrait();paintToggle(portraitButton,portrait);
});
async function presence(active){
 if(guest||!profile)return;
 try{const x=await request('presence',{active});online=active;setPeers(x);$('em-online').textContent=active?$('em-online').dataset.stop:$('em-online').dataset.start;$('em-online').title=T[21];}
 catch{online=false;setPeers({});say(T[6]);}
}
function setPeers(x){peers=x.peers||[];world?.setPeers(peers);$('em-live').textContent=online&&Number.isFinite(x.count)?T[2]+': '+x.count:guest?T[22]:'';updateMap();}
$('em-online').addEventListener('click',()=>presence(!online));
let dragging=null;
const cv=$('em-canvas');
cv.addEventListener('pointerdown',e=>{if(dragging||e.button!==0)return;cv.setPointerCapture(e.pointerId);dragging={id:e.pointerId,x:e.clientX,y:e.clientY};});
cv.addEventListener('pointermove',e=>{if(dragging?.id===e.pointerId){world?.look(e.clientX-dragging.x,e.clientY-dragging.y);dragging.x=e.clientX;dragging.y=e.clientY;}});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(evt,e=>{if(dragging?.id===e.pointerId)dragging=null;});
cv.addEventListener('wheel',e=>{if(!world)return;e.preventDefault();world.zoom(e.deltaY);},{passive:false});
const joystick=$('em-joystick'), thumb=joystick.querySelector('.analog-thumb');
function stickPosition(e){
 const bounds=joystick.getBoundingClientRect();
 const radius=Math.min(bounds.width,bounds.height)*.32;
 const dx=e.clientX-(bounds.left+bounds.width/2), dy=e.clientY-(bounds.top+bounds.height/2);
 const dist=Math.hypot(dx,dy), visual=Math.min(1,radius/Math.max(.001,dist));
 const dead=radius*.16, strength=Math.min(1,Math.max(0,(dist-dead)/(radius-dead)));
 stick.x=dist>0?dx/dist*strength:0;stick.z=dist>0?dy/dist*strength:0;
 thumb.style.transform=`translate3d(${dx*visual}px,${dy*visual}px,0)`;
 updateInput();
}
function resetStick(e){
 if(stick.id===null||(e&&stick.id!==e.pointerId))return;
 const id=stick.id;stick.id=null;stick.x=stick.z=0;
 thumb.style.transform='';joystick.classList.remove('engaged');
 if(joystick.hasPointerCapture(id))joystick.releasePointerCapture(id);
 updateInput();
}
joystick.addEventListener('pointerdown',e=>{
 if(e.button!==0||stick.id!==null||dialogLock||adventure?.isModal())return;
 adventure?.manualOverride();
 e.preventDefault();stick.id=e.pointerId;joystick.setPointerCapture(e.pointerId);
 joystick.classList.add('engaged');stickPosition(e);
});
joystick.addEventListener('pointermove',e=>{if(stick.id===e.pointerId)stickPosition(e);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(ev,resetStick);
const directions={ArrowUp:'up',KeyW:'up',KeyZ:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',KeyQ:'left',ArrowRight:'right',KeyD:'right',ShiftLeft:'run',ShiftRight:'run'};
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&fallbackFull&&!dialogLock){e.preventDefault();toggleFullscreen().catch(fullState);return;}if(!world||dialogLock||adventure?.isModal()||/INPUT|SELECT|BUTTON|TEXTAREA/.test(e.target.tagName)||e.ctrlKey||e.altKey||e.metaKey)return;
 if(directions[e.code]){e.preventDefault();adventure?.manualOverride();keys.add(directions[e.code]);updateInput();}else if(e.code==='Space'){e.preventDefault();world.jump();adventure?.playEffect('jump');}else if(e.code==='KeyE'&&!e.repeat)interact();});
window.addEventListener('keyup',e=>{keys.delete(directions[e.code]);updateInput();});
window.addEventListener('blur',()=>{keys.clear();resetStick();updateInput();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();resetStick();updateInput();}});
setInterval(()=>{if(document.hidden||!world||!profile)return;if(guest)saveGuest();else sendMove();},1000);
setInterval(()=>{if(online&&!document.hidden)request('presence').then(setPeers).catch(()=>{});},2300);
setInterval(()=>{if(online&&!document.hidden)presence(true);},9000);
if(!S||!S.starters?.length){say(T[4]);return;}
for(const s of S.starters){
 const l=node('label');l.className='starter';const radio=node('input');radio.type='radio';radio.name='starter';radio.value=s.id;radio.required=true;l.append(radio,node('strong',s.name),node('p',loc(s.flavor)));$('em-starters').append(l);
}
$('em-create').addEventListener('submit',async e=>{
 e.preventDefault();if(stage)return;
 const data=new FormData(e.target),name=avatarName(data.get('name')),starter=data.get('starter');
 if(!starts.includes(starter)||!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} _-]{1,23}$/u.test(name)){say(T[5]);return;}
 stage=1;
 try{
  if(guest){profile={name,starter,x:0,z:12,seq:0,cores:5,creatures:[{species:starter,quantity:1}]};saveGuest();}
  else replaceResult(await request('profile',{name,starter}));
  await bootWorld();
 }catch(e){say(err(e));}finally{stage=0;}
});
function openGuest(showHelp){
 guest=true;
 const saved=restoreGuest();
 if(showHelp)say(T[0]);
 if(saved){profile=saved.profile;progress=saved.progress;bootWorld();}
}
if(document.body.dataset.eternalMode==='guest')openGuest(false);
else request('state').then(r=>{guest=false;replaceResult(r);if(profile)bootWorld();else say(T[1]);}).catch(()=>openGuest(true));
})();
