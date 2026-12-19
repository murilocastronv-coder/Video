(() => {
'use strict';
const $=id=>document.getElementById(id);
const mk=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a;};
const labels={
 pt:{history:'História',auto:'Automático',pause:'Pausar automático',sound:'Som',mute:'Silenciar',area:'Mapa',goal:'Objetivo',progress:'Mapas concluídos',team:'Criatura ativa',close:'Voltar',go:'Viajar',next:'Próximo mapa',already:'Mapa concluído',saved:'Progresso salvo neste navegador.',attack:'Ataque',power:'Poder',guard:'Defender',heal:'Recuperar',run:'Recuar',hp:'Vida',energy:'Energia',wild:'Encontro selvagem',alarm:'A criatura selvagem atacou!',choose:'Escolha sua ação.',strike:'A criatura prepara um ataque.',heavy:'Vem um golpe forte. Defender ajuda.',brace:'A criatura está se protegendo.',recover:'A criatura recupera o fôlego.',won:'Vitória!',lost:'Sua equipe recuou. Você pode tentar de novo.',capture:'Criar vínculo',captured:'Criatura adicionada à equipe!',done:'Campanha concluída!',damage:'Dano',healing:'Cura',round:'Turno',traveling:'Seguindo a trilha…',noRoute:'O caminho automático está bloqueado. Mova alguns passos e tente de novo.',intro:'Primeiro, fale com Élia na praça.',more:'Mais criaturas aguardam no próximo mapa.',grant:'Recompensa',retry:'Tentar de novo',free:'Explore no seu ritmo. Os mapas abrem após vencer o encontro principal.',needsCore:'Você ficou sem Núcleos de Vínculo.',care:'Preparando a equipe para nova tentativa…'},
 en:{history:'Story',auto:'Auto',pause:'Pause auto',sound:'Sound',mute:'Mute',area:'Map',goal:'Objective',progress:'Maps completed',team:'Active creature',close:'Back',go:'Travel',next:'Next map',already:'Map completed',saved:'Progress is saved in this browser.',attack:'Attack',power:'Power',guard:'Guard',heal:'Recover',run:'Retreat',hp:'Health',energy:'Energy',wild:'Wild encounter',alarm:'The wild creature attacked!',choose:'Choose an action.',strike:'The creature is preparing an attack.',heavy:'A heavy hit is coming. Guarding helps.',brace:'The creature is shielding itself.',recover:'The creature is catching its breath.',won:'Victory!',lost:'Your team retreated. You can try again.',capture:'Form a bond',captured:'Creature added to your team!',done:'Campaign complete!',damage:'Damage',healing:'Healing',round:'Round',traveling:'Following the trail…',noRoute:'The automatic route is blocked. Move a few steps and try again.',intro:'First talk to Élia in the plaza.',more:'More creatures await in the next map.',grant:'Reward',retry:'Try again',free:'Explore at your pace. New maps unlock after the main encounter.',needsCore:'You are out of Bond Cores.',care:'Preparing the team for another attempt…'},
 fr:{history:'Histoire',auto:'Auto',pause:'Mettre en pause',sound:'Son',mute:'Couper le son',area:'Carte',goal:'Objectif',progress:'Cartes terminées',team:'Créature active',close:'Retour',go:'Voyager',next:'Carte suivante',already:'Carte terminée',saved:'La progression est enregistrée dans ce navigateur.',attack:'Attaque',power:'Pouvoir',guard:'Défense',heal:'Récupérer',run:'Se retirer',hp:'Vie',energy:'Énergie',wild:'Rencontre sauvage',alarm:'La créature sauvage attaque !',choose:'Choisissez votre action.',strike:'La créature prépare une attaque.',heavy:'Un coup puissant arrive. Défendez-vous.',brace:'La créature se protège.',recover:'La créature reprend son souffle.',won:'Victoire !',lost:'Votre équipe a battu en retraite. Vous pouvez réessayer.',capture:'Créer un lien',captured:'Créature ajoutée à votre équipe !',done:'Campagne terminée !',damage:'Dégâts',healing:'Soin',round:'Tour',traveling:'Sur la piste…',noRoute:'Le chemin automatique est bloqué. Déplacez-vous un peu puis réessayez.',intro:'Parlez d’abord à Élia sur la place.',more:'D’autres créatures vous attendent sur la carte suivante.',grant:'Récompense',retry:'Réessayer',free:'Explorez à votre rythme. Les cartes se débloquent après la rencontre principale.',needsCore:'Vous n’avez plus de Noyaux de Lien.',care:'L’équipe se prépare pour un nouvel essai…'},
 es:{history:'Historia',auto:'Automático',pause:'Pausar automático',sound:'Sonido',mute:'Silenciar',area:'Mapa',goal:'Objetivo',progress:'Mapas completados',team:'Criatura activa',close:'Volver',go:'Viajar',next:'Siguiente mapa',already:'Mapa completado',saved:'El progreso se guarda en este navegador.',attack:'Ataque',power:'Poder',guard:'Defender',heal:'Recuperar',run:'Retirarse',hp:'Vida',energy:'Energía',wild:'Encuentro salvaje',alarm:'¡La criatura salvaje atacó!',choose:'Elige tu acción.',strike:'La criatura prepara un ataque.',heavy:'Se acerca un golpe fuerte. Defiéndete.',brace:'La criatura se está cubriendo.',recover:'La criatura recupera el aliento.',won:'¡Victoria!',lost:'Tu equipo se retiró. Puedes intentarlo otra vez.',capture:'Crear un vínculo',captured:'¡Criatura añadida a tu equipo!',done:'¡Campaña completada!',damage:'Daño',healing:'Curación',round:'Turno',traveling:'Siguiendo el sendero…',noRoute:'La ruta automática está bloqueada. Muévete unos pasos y vuelve a intentarlo.',intro:'Primero habla con Élia en la plaza.',more:'Más criaturas te esperan en el mapa siguiente.',grant:'Recompensa',retry:'Intentar de nuevo',free:'Explora a tu ritmo. Los mapas se desbloquean tras vencer el encuentro principal.',needsCore:'No te quedan Núcleos de Vínculo.',care:'Preparando al equipo para otro intento…'}
};
const wilds=['braseiro','marujo','ramal','centelha','sussurro'];
const bounded=(n,min,max,fallback=min)=>Number.isInteger(n)?Math.min(max,Math.max(min,n)):fallback;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=a=>({x:a[0],z:a[1]});
function pathTo(start,goal,clear){
 const N=61,h=1.5,base=-45,pos=n=>Math.max(0,Math.min(N-1,Math.round((n-base)/h)));
 const w=id=>({x:base+(id%N)*h,z:base+Math.floor(id/N)*h}), at=(x,z)=>z*N+x;
 const src=at(pos(start.x),pos(start.z)), queue=[src], prev=new Int32Array(N*N).fill(-2);
 prev[src]=-1;
 const steps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 for(let i=0;i<queue.length;i++){
  const cur=queue[i], curW=w(cur);
  if(dist(curW,goal)<2.5){
   const out=[];let k=cur;
   while(k!==src&&k>=0){out.push(w(k));k=prev[k];}
   return out.reverse();
  }
  const x=cur%N,z=Math.floor(cur/N);
  for(const [a,b] of steps){
   const nx=x+a,nz=z+b,id=at(nx,nz);
   if(nx<0||nz<0||nx>=N||nz>=N||prev[id]!==-2)continue;
   const dest=w(id);
   if(!clear(dest.x,dest.z)||!clear((curW.x+dest.x)/2,(curW.z+dest.z)/2))continue;
   if(a&&b&&(!clear(curW.x,dest.z)||!clear(dest.x,curW.z)))continue;
   prev[id]=cur;queue.push(id);
  }
 }
 return null;
}
function mount({locale,world,targets,profile,progress,position,loc,nameOf,save,changePosition,updateInput,blocked,openCapture,completeIntro,notify}){
 const R=window.EternalRegions,C=window.EternalCombat;
 if(!Array.isArray(R)||R.length!==30||!C||typeof world.setRegion!=='function')return null;
 const L=labels[locale]||labels.pt, hud=$('em-adventure-tools'), summary=$('em-adventure-summary');
 const story=$('em-adventure-dialog'), modal=$('em-battle-dialog'), audio=window.EternalAudio.create();
 const max=R.length-1, src=progress.adventure||{};
 const done=new Set(Array.isArray(src.done)?src.done.filter(i=>Number.isInteger(i)&&i>=0&&i<=max):[]);
 let unlocked=0;while(unlocked<max&&done.has(unlocked))unlocked++;
 let region=bounded(src.region,0,unlocked), team=owned(src.team)?src.team:profile.starter;
 let auto=false,battle=null,turn=null,turnTimer=0,hpView=null,lastTarget='',pausedUntil=0,nextAction=0,tracer=[],goalKey='',lastPlan=0,lastTrack=null,stuckSince=0;
 let lastAmbush='',closeAfter=0,captureUsed=false,localXp=bounded(src.xp,0,1e9),localGold=bounded(src.gold,0,1e9), timer;
 const current=()=>R[region], canAuto=()=>!document.hidden&&auto&&!story.open&&!blocked();
 function owned(id){return typeof id==='string'&&profile.creatures.some(c=>c.species===id&&c.quantity>0);}
 function store(){progress.adventure={region,done:[...done],team,xp:localXp,gold:localGold};save();}
 function textButton(label,fn,cls){const b=mk('button',label,cls);b.type='button';b.addEventListener('click',fn);return b;}
 function stopMove(){world.setInput({x:0,z:0});tracer=[];goalKey='';lastTrack=null;stuckSince=0;}
 function stateOfSound(){
  const p=position(), x=current();
  if(battle&&battle.status==='active')audio.location('battle',region);
  else if(region===0&&Math.abs(p.x)<9&&Math.abs(p.z-5)<15)audio.location('village',0);
  else audio.location(region===0?'wild':x.biome,region);
 }
 const historyButton=textButton(L.history,openStory);
 const autoButton=textButton(L.auto,()=>{setAuto(!auto);});
 const soundButton=textButton(L.sound,async()=>{if(soundButton.disabled)return;soundButton.disabled=true;const on=await audio.toggle();soundButton.disabled=false;soundButton.setAttribute('aria-pressed',String(on));soundButton.textContent=on?L.mute:L.sound;stateOfSound();});
 autoButton.setAttribute('aria-pressed','false');soundButton.setAttribute('aria-pressed','false');
 hud.replaceChildren(historyButton,autoButton,soundButton);hud.hidden=false;summary.hidden=false;
 function setAuto(enabled,note=''){
  auto=!!enabled;autoButton.textContent=auto?L.pause:L.auto;autoButton.setAttribute('aria-pressed',String(auto));
  if(!auto)stopMove();else if(story.open)story.close();
  if(note)stamp.textContent=note;
  if(battle)renderBattle();
 }
 const stamp=mk('p',null,'campaign-status');
 stamp.setAttribute('aria-live','polite');
 function renderSummary(){
  const r=current(), head=mk('div',null,'campaign-line');
  head.append(mk('h2',L.area+' '+(region+1)+'/'+R.length+' · '+loc(r.title)),textButton(L.history,openStory));
  summary.replaceChildren(head,mk('p',L.goal+': '+loc(r.objective)),mk('p',L.progress+': '+done.size+'/'+R.length+' · XP '+localXp+' · '+['Ouro','Gold','Or','Oro'][['pt','en','fr','es'].indexOf(locale)]+' '+localGold),stamp);
 }
 function openStory(){
  if(modal.open||blocked())return;
  if(auto)stopMove();
  const r=current(), h=mk('h2',L.area+' '+(region+1)+' · '+loc(r.title)), body=mk('p',loc(r.story)), objective=mk('p',L.goal+': '+loc(r.objective));
  story.setAttribute('aria-label',h.textContent);
  const mapLabel=mk('label',L.area+' '), select=mk('select');
  R.forEach((v,i)=>{const o=mk('option',(i+1)+' · '+loc(v.title));o.value=String(i);o.disabled=i>unlocked;o.selected=i===region;select.append(o);});
  mapLabel.append(select);
  const to=textButton(L.go,()=>{const n=Number(select.value);story.close();travel(n);});
  const teamLabel=mk('label',L.team+' '), crew=mk('select');
  profile.creatures.forEach(c=>{const o=mk('option',nameOf(c.species));o.value=c.species;o.selected=c.species===team;crew.append(o);});
  teamLabel.append(crew);crew.addEventListener('change',()=>{if(owned(crew.value)){team=crew.value;world.setStarter(team);store();}});
  const mapRow=mk('div',null,'campaign-line');mapRow.append(mapLabel,to);
  const buttons=mk('div',null,'campaign-line');buttons.append(textButton(auto?L.pause:L.auto,()=>{story.close();setAuto(!auto);},'primary'),textButton(L.close,()=>story.close()));
  story.replaceChildren(h,body,objective,mapRow,teamLabel,mk('p',L.free),buttons);
  if(!story.open)story.showModal();
  updateInput();
 }
 function travel(index,{initial=false}={}){
  if(!Number.isInteger(index)||index<0||index>unlocked)return false;
  const changed=index!==region;
  region=index;
  if(initial||changed){
   stopMove();lastAmbush='';lastTarget='';pausedUntil=performance.now()+800;
   world.setRegion(region);
   if(!initial){changePosition(0,12);notify?.(L.area+' '+(region+1)+' · '+loc(current().title));pausedUntil=performance.now()+1500;}
   world.setStarter(team);
   stateOfSound();
  }
  stamp.textContent=changed?loc(current().story):'';
  renderSummary();store();return true;
 }
 function syncBattleScreen(){
  const panel=$('em-stage');
  panel.classList.toggle('em-in-battle',!!battle);
 }
 function closeBattle({retreat=false}={}){
  if(!battle)return;
  if(retreat){
   pausedUntil=performance.now()+2300;
   if(auto)setAuto(false);
  }
  clearTimeout(turnTimer);turn=null;hpView=null;
  battle=null;stopMove();world.setBattle?.(false,lastTarget);syncBattleScreen();
  if(modal.open)modal.close();
  stateOfSound();updateInput();renderSummary();
 }
 function startBattle(target,{ambush=false}={}){
  if(battle||blocked()||story.open||!wilds.includes(target))return false;
  stopMove();lastTarget=target;lastAmbush=target;captureUsed=false;closeAfter=0;
  battle=C.newBattle({starter:team,target,region,seed:Math.floor(Math.random()*4294967296)});
  if(!battle)return false;
  hpView={player:battle.playerHp,enemy:battle.enemyHp};
  nextAction=performance.now()+700;syncBattleScreen();world.setBattle?.(true,target);stateOfSound();
  if(ambush)audio.effect('ambush');
  renderBattle(ambush?L.alarm:'');
  modal.showModal();updateInput();return true;
 }
 function meter(name,hp,maxHp,cls){
  const el=mk('div',null,'battle-meter '+cls);
  const bar=mk('progress');bar.max=maxHp;bar.value=hp;bar.setAttribute('aria-label',L.hp+' · '+name);
  el.append(mk('strong',name),bar,mk('small',L.hp+' '+hp+'/'+maxHp));return el;
 }
 const statusNode=(s)=>mk('p',s,'battle-status');
 function renderBattle(message=''){
  if(!battle)return;
  const sheet=mk('div',null,'battle-sheet');
  const title=mk('h2',battle.status==='won'?L.won:battle.status==='lost'?L.lost:L.wild);
  const meters=mk('div',null,'battle-meters');
  meters.append(meter(nameOf(team),hpView?.player??battle.playerHp,battle.playerMaxHp,'allied'),meter(nameOf(lastTarget),hpView?.enemy??battle.enemyHp,battle.enemyMaxHp,'wild'));
  sheet.append(title,meters);
  const commands=mk('div',null,'battle-actions');
  if(battle.status==='active'){
   const t=statusNode(message||L[battle.telegraph?.id]||L.choose);t.setAttribute('role','status');
   sheet.append(mk('p',L.round+' '+battle.round+' · '+L.energy+' '+battle.energy+'/'+battle.maxEnergy,'battle-round'),t);
   if(!turn&&battle.events?.length){
    const hits=battle.events.filter(e=>e.kind==='damage'||e.kind==='heal').map(e=>(e.actor==='player'?nameOf(team):nameOf(lastTarget))+' · '+(e.kind==='damage'?L.damage:L.healing)+' '+e.amount);
    if(hits.length)sheet.append(mk('small',hits.join('  |  '),'battle-events'));
   }
   for(const action of ['attack','power','guard','heal']){
    const b=textButton(L[action],()=>act(action),action==='power'?'primary':'');
    if(turn||(typeof C.canAct==='function'&&!C.canAct(battle,action)))b.disabled=true;
    commands.append(b);
   }
   commands.append(textButton(auto?L.pause:L.auto,()=>setAuto(!auto)),textButton(L.run,()=>closeBattle({retreat:true})));
  }else if(battle.status==='won'){
   sheet.append(statusNode(message||(done.size===R.length?L.done:L.more)));
   const c=textButton(L.capture,()=>{const target=lastTarget;captureUsed=true;closeBattle();openCapture(target);});
   c.disabled=captureUsed;
   commands.append(c);
   if(region<unlocked)commands.append(textButton(L.next,()=>{const n=region+1;closeBattle();travel(n);},'primary'));
   commands.append(textButton(L.close,()=>closeBattle()));
  }else{
   if(message)sheet.append(statusNode(message));
   commands.append(textButton(L.retry,()=>{const target=lastTarget;closeBattle();startBattle(target);},'primary'),textButton(L.close,()=>closeBattle({retreat:true})));
  }
  sheet.append(commands);
  const focus=modal.contains(document.activeElement)?[...modal.querySelectorAll('button')].indexOf(document.activeElement):-1;
  modal.setAttribute('aria-label',title.textContent);modal.replaceChildren(sheet);
  if(focus>=0){
   const keep=modal.querySelectorAll('button')[focus];
   if(keep&&!keep.disabled)keep.focus({preventScroll:true});
  }
 }
 function act(action){
  if(turn||!battle||battle.status!=='active')return;
  const prev=battle,next=C.step(prev,action);if(!next||next===prev)return;
  const token={};turn=token;nextAction=Infinity;
  renderBattle('');
  const finish=()=>{
   if(turn!==token)return;
   clearTimeout(turnTimer);turn=null;battle=next;nextAction=performance.now()+105;
   hpView={player:next.playerHp,enemy:next.enemyHp};
   let result='';
   if(next.status==='won'){
    const r=current();
    if(lastTarget===r.encounter&&!done.has(region)){
     done.add(region);while(unlocked<max&&done.has(unlocked))unlocked++;
     localGold+=r.reward.gold;localXp+=r.reward.xp;
     profile.cores=Math.min(30,(profile.cores||0)+1);
     result=L.grant+': +'+r.reward.xp+' XP / +'+r.reward.gold;
     store();renderSummary();
    }
    audio.effect('win');stateOfSound();closeAfter=performance.now()+950;
   }else if(next.status==='lost'){
    audio.effect('lose');stateOfSound();closeAfter=performance.now()+1300;
    if(auto)result=L.care;
   }
   renderBattle(result);
  };
  const cue=e=>{
   if(turn!==token)return;
   if(e.kind==='damage'||e.kind==='heal'){
    const idx=e.kind==='heal'?e.actor:e.actor==='player'?'enemy':'player';
    const side=modal.querySelector(idx==='enemy'?'.wild':'.allied');
    const bar=side?.querySelector('progress');
    const amount=e.kind==='damage'?-e.amount:e.amount;
    hpView[idx]=Math.max(0,Math.min(idx==='enemy'?next.enemyMaxHp:next.playerMaxHp,hpView[idx]+amount));
    if(bar){bar.value=hpView[idx];side.querySelector('small').textContent=L.hp+' '+bar.value+'/'+bar.max;}
   }
   audio.effect(e.kind==='damage'?(e.move==='heavy'||e.move==='power'?'power-hit':'hit'):e.kind);
  };
  const duration=world.playBattleTurn?.(next.events,{elements:[prev.playerElement,prev.enemyElement],brace:prev.telegraph?.id==='brace',onCue:cue,onDone:finish});
  if(duration)turnTimer=setTimeout(finish,duration+420);
  else {audio.effect(action);finish();}
 }
 modal.addEventListener('cancel',e=>{e.preventDefault();closeBattle({retreat:true});});
 story.addEventListener('close',updateInput);
 function onNear(id){
  if(id!==lastAmbush)lastAmbush='';
  if(!progress.lira||auto||performance.now()<pausedUntil||id===lastAmbush||done.has(region))return;
  if(id===current().encounter&&!story.open&&!blocked())startBattle(id,{ambush:true});
 }
 function autoCapture(){
  if(captureUsed||owned(lastTarget))return;
  if(!profile.cores){stamp.textContent=L.needsCore;return;}
  profile.cores--;profile.creatures.push({species:lastTarget,quantity:1});progress.firstCapture=true;
  captureUsed=true;store();audio.effect('capture');stamp.textContent=L.captured;
 }
 function walkTo(goal,id,t){
  const p=position();
  if(dist(p,goal)<2.8){stopMove();return true;}
  if(lastTrack&&dist(p,lastTrack)<.16){
   if(!stuckSince)stuckSince=t;
   if(t-stuckSince>8500){setAuto(false,L.noRoute);return false;}
  }else{stuckSince=0;lastTrack={...p};}
  if(goalKey!==id||t-lastPlan>3500){
   tracer=pathTo(p,goal,(x,z)=>world.canWalk(x,z));
   goalKey=id;lastPlan=t;
   if(!tracer){setAuto(false,L.noRoute);return false;}
  }
  while(tracer?.length&&dist(p,tracer[0])<.9)tracer.shift();
  const next=tracer?.[0]||goal;
  world.moveToward(next.x,next.z,false);
  return false;
 }
 let defeats=0;
 function pulse(){
  const t=performance.now();
  if(document.hidden){if(auto)world.setInput({x:0,z:0});return;}
  stateOfSound();
  if(!auto&&!battle&&!story.open&&!blocked()){
   const target=current().encounter;
   if(dist(position(),point(targets[target]))<3.6)onNear(target);
   else if(lastAmbush===target)lastAmbush='';
  }
  if(!canAuto())return;
  if(battle){
   if(battle.status==='active'&&t>=nextAction)act(C.autoAction(battle));
   else if(battle.status==='won'&&t>=closeAfter){
    defeats=0;autoCapture();
    const jump=region<unlocked;
    closeBattle();
    if(jump)travel(region+1);else if(done.size===R.length)setAuto(false,L.done);
   }else if(battle.status==='lost'&&t>=closeAfter){
    if(++defeats>2)setAuto(false,L.lost);
    else {
     const target=lastTarget, element=C.SPECIES[target]?.element;
     const ranked=profile.creatures.map(c=>c.species).filter(id=>C.SPECIES[id]&&id!==team)
       .sort((a,b)=>C.multiplier(C.SPECIES[b].element,element)-C.multiplier(C.SPECIES[a].element,element));
     if(ranked.length){team=ranked[0];world.setStarter(team);store();}
     closeBattle();startBattle(target);
    }
   }
   return;
  }
  if(t<pausedUntil)return;
  if(done.has(region)){if(region<unlocked)travel(region+1);else if(done.size===R.length)setAuto(false,L.done);return;}
  stamp.textContent=L.traveling;
  if(!progress.lira&&region===0){if(walkTo(point(targets.lira),'elia',t))completeIntro();return;}
  const target=current().encounter;
  if(walkTo(point(targets[target]),target,t))startBattle(target,{ambush:true});
 }
 function handleInteract(id){
  if(battle||story.open)return true;
  if(!progress.lira||!wilds.includes(id))return false;
  if(id===current().encounter&&!done.has(region)){startBattle(id);return true;}
  return false;
 }
 function manualOverride(){if(auto&&!battle)setAuto(false);}
 function playEffect(id){audio.effect(id);}
 travel(region,{initial:true});
 timer=setInterval(pulse,135);
 window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(timer);stopMove();}});
 return {onNear,handleInteract,manualOverride,playEffect,isModal:()=>!!battle||story.open};
}
window.EternalAdventure={mount};
})();
