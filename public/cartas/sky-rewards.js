(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.SKY_REWARDS=api;
})(globalThis,function(){
 'use strict';
 const STORE='murilo-sky-rewards-v1', n=(v,lo,hi)=>Number.isInteger(v)?Math.min(hi,Math.max(lo,v)):lo;
 const locales=['pt','en','fr','es'];
 const colors=['#acf4f7','#a1ffc8','#ffce87','#baaeff','#c6dbff','#ff9c9b','#ffc39c','#b2f6d4','#fff39b','#d5a5ff'];
 const worlds=[
  ['Farol das Nuvens','Cloud Lighthouse','Phare des nuages','Faro de las Nubes'],
  ['Jardim de Hélices','Propeller Garden','Jardin des hélices','Jardín de Hélices'],
  ['Porto das Pipas','Kite Harbor','Port des cerfs-volants','Puerto de las Cometas'],
  ['Cânion dos Ecos','Echo Canyon','Canyon des échos','Cañón de los Ecos'],
  ['Estaleiro Lunar','Lunar Shipyard','Chantier lunaire','Astillero Lunar'],
  ['Mar de Tempestades','Sea of Storms','Mer des tempêtes','Mar de las Tormentas'],
  ['Ilha Invisível','Invisible Island','Île invisible','Isla Invisible'],
  ['Oficina dos Relógios','Clock Workshop','Atelier des horloges','Taller de Relojes'],
  ['Ponte do Amanhecer','Dawn Bridge','Pont de l’aube','Puente del Amanecer'],
  ['Coração do Céu','Heart of the Sky','Cœur du ciel','Corazón del Cielo']
 ];
 const relics=[
  {id:'first',glyph:'✦',c:['#d9fcff','#72d9f9'],name:['Faísca do Viajante','Traveler’s Spark','Étincelle du voyageur','Chispa del Viajero'],gate:0},
  ...worlds.map((name,i)=>({id:'relic-'+(i+1),glyph:['☀','❀','◆','◈','☾','ϟ','◌','✹','✺','♢'][i],c:[colors[i],'#fff4d8'],name,gate:i+1})),
  {id:'crown',glyph:'✵',c:['#ffe6ab','#fe9fc2','#bcf3ff'],name:['Coroa do Céu','Crown of the Sky','Couronne du ciel','Corona del Cielo'],gate:11}
 ];
 const trails=[
  ['boreal','❄',['#91ddff','#b3bbff'],30,['Brisa Boreal','Boreal Breeze','Brise boréale','Brisa Boreal']],
  ['comet','☄',['#ffd98f','#ff916f'],60,['Cauda de Cometa','Comet Tail','Queue de comète','Cola de Cometa']],
  ['glow','❋',['#9afb9a','#44ffda'],100,['Verde Luminoso','Luminous Green','Vert lumineux','Verde Luminoso']],
  ['twilight','✶',['#debcff','#f083d9'],155,['Rastro do Crepúsculo','Twilight Trail','Traînée du crépuscule','Estela del Crepúsculo']],
  ['nova','✧',['#ff81b3','#ffc7ea','#ffda7c'],230,['Supernova Rosa','Pink Supernova','Supernova rose','Supernova Rosa']],
  ['prism','✵',['#ffab9f','#ffef9f','#acffe2','#b9acff'],360,['Prisma Celeste','Sky Prism','Prisme céleste','Prisma Celeste']]
 ].map(([id,glyph,c,price,name])=>({id,glyph,c,price,name}));
 const catalog=[...relics,...trails],byId=new Map(catalog.map(x=>[x.id,x]));
 const DAILY=15;
 const dayLocal=(date=new Date())=>[date.getFullYear(),date.getMonth()+1,date.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
 const okDay=k=>typeof k==='string'&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(k)&&dayLocal(new Date(k+'T12:00:00'))===k;
 const empty=()=>({runs:{},purchased:[],equipped:null,bonusDays:[],migrated:false});
 function normalize(raw){
  const next=empty();if(!raw||typeof raw!=='object')return next;
  for(let ch=1;ch<=200;ch++){
   const r=raw.runs?.[ch];if(!r||!Number.isInteger(r.stars)||r.stars<1)continue;
   next.runs[ch]={stars:n(r.stars,1,3),cells:n(r.cells,0,3),sparks:n(r.sparks,0,24)};
  }
  if(Array.isArray(raw.purchased))next.purchased=trails.filter(i=>raw.purchased.includes(i.id)).map(x=>x.id);
  if(byId.has(raw.equipped))next.equipped=raw.equipped;
  next.migrated=raw.migrated===true;
  if(Array.isArray(raw.bonusDays))next.bonusDays=[...new Set(raw.bonusDays.slice(0,36525).filter(k=>okDay(k)&&k<=dayLocal()))].sort();
  if(next.equipped&&!owns(next,byId.get(next.equipped)))next.equipped=null;
  return next;
 }
 function reward(run){
  if(!run)return 0;
  return 10+2*(run.stars-1)+2*run.cells+Math.floor(run.sparks/3);
 }
 function totals(state){
  const clears=Array(10).fill(0);
  let earned=0,finished=0;
  for(const [ch,r] of Object.entries(state.runs)){finished++;clears[Math.floor((+ch-1)/20)]++;earned+=reward(r);}
  const spent=state.purchased.reduce((sum,id)=>sum+byId.get(id).price,0);
  earned+=(state.bonusDays?.length||0)*DAILY;
  return {clears,finished,earned,spent,balance:Math.max(0,earned-spent)};
 }
 function owns(state,item,all=totals(state)){
  if(item.price)return state.purchased.includes(item.id);
  return item.gate===0?all.finished>=1:item.gate===11?all.finished===200:all.clears[item.gate-1]===20;
 }
 function backfill(state,done){
  const s=normalize(state);if(s.migrated)return s;
  for(let ch=1;ch<=200;ch++){
   const stars=done?.[ch]?.stars;if(!Number.isInteger(stars)||stars<1||stars>3)continue;
   const old=s.runs[ch];if(!old||stars>old.stars)s.runs[ch]={stars,cells:old?.cells||0,sparks:old?.sparks||0};
  }
  s.migrated=true;return s;
 }
 function settle(state,chapter,score){
  const s=normalize(state);
  if(!Number.isInteger(chapter)||chapter<1||chapter>200)return {state:s,coins:0,unlocked:[]};
  const existing=s.runs[chapter],prev=existing||{stars:1,cells:0,sparks:0};
  const up={stars:Math.max(prev.stars,n(score?.stars,1,3)),cells:Math.max(prev.cells,n(score?.cells,0,3)),sparks:Math.max(prev.sparks,n(score?.sparks,0,24))};
  const old=totals(s);
  s.runs[chapter]=up;const next=totals(s);
  const unlocked=relics.filter(x=>owns(s,x,next)&&!(x.gate===0?old.finished>=1:x.gate===11?old.finished===200:old.clears[x.gate-1]===20)).map(x=>x.id);
  return {state:s,coins:reward(up)-reward(existing),unlocked};
 }
 function claimDaily(state,now=new Date()){
  const s=normalize(state),today=dayLocal(now);
  if(!okDay(today)||today>dayLocal()||s.bonusDays.includes(today))return {state:s,coins:0};
  s.bonusDays.push(today);return {state:s,coins:DAILY};
 }
 const dailyWords={
  pt:['Bônus diário','Resgatar 15 moedas','Resgatado hoje','Renova à meia-noite no seu horário.','Bônus diário recebido: +15 moedas.'],
  en:['Daily bonus','Claim 15 coins','Claimed today','Resets at midnight in your time zone.','Daily bonus claimed: +15 coins.'],
  fr:['Bonus quotidien','Récupérer 15 pièces','Récupéré aujourd’hui','Se renouvelle à minuit, heure locale.','Bonus quotidien récupéré : +15 pièces.'],
  es:['Bono diario','Reclamar 15 monedas','Reclamado hoy','Se renueva a medianoche, hora local.','Bono diario reclamado: +15 monedas.']
 };
 const messages={
  pt:['Inventário','Moedas do céu','Moedas ganhas jogando. Sem compras com dinheiro.','Relíquias','Oficina de rastros','Equipar','Equipado','Trocar por','Faltam moedas','Fechar','Conclua um capítulo','Conclua os 20 capítulos deste mundo','Conclua os 200 capítulos','Sem rastro','Novas relíquias','Não há moedas suficientes.','Comprado e equipado.','Rastro equipado.','Desbloqueado','O inventário é salvo neste navegador.','Ganhe moedas ao terminar fases e melhorar estrelas, células ou faíscas. Os rastros são só visuais.','Jogo oficial da Murilo Arts','Publicado pela Murilo Arts','Sem rastro equipado.','A página está sem espaço para salvar. Nenhuma moeda foi usada.'],
  en:['Inventory','Sky Coins','Earned by playing. No purchases with real money.','Relics','Trail Workshop','Equip','Equipped','Unlock for','Not enough coins','Close','Complete one chapter','Complete all 20 chapters in this world','Complete all 200 chapters','No trail','New relics','Not enough coins.','Unlocked and equipped.','Trail equipped.','Unlocked','Inventory is saved in this browser.','Earn coins by clearing chapters and improving stars, cells, or sparks. Trails are cosmetic only.','Official Murilo Arts game','Published by Murilo Arts','Trail unequipped.','Unable to save: browser storage is full. No coins were spent.'],
  fr:['Inventaire','Pièces du ciel','Gagnées en jouant. Aucun achat en argent réel.','Reliques','Atelier des traînées','Équiper','Équipé','Débloquer pour','Pièces insuffisantes','Fermer','Terminez un chapitre','Terminez les 20 chapitres de ce monde','Terminez les 200 chapitres','Sans traînée','Nouvelles reliques','Vous n’avez pas assez de pièces.','Débloqué et équipé.','Traînée équipée.','Débloqué','L’inventaire est enregistré dans ce navigateur.','Gagnez des pièces en terminant des chapitres et en améliorant vos étoiles, cellules ou étincelles. Les traînées sont uniquement visuelles.','Jeu officiel de Murilo Arts','Publié par Murilo Arts','Traînée retirée.','Impossible d’enregistrer : stockage du navigateur plein. Aucune pièce dépensée.'],
  es:['Inventario','Monedas del cielo','Se ganan jugando. Sin compras con dinero real.','Reliquias','Taller de estelas','Equipar','Equipado','Desbloquear por','Faltan monedas','Cerrar','Completa un capítulo','Completa los 20 capítulos de este mundo','Completa los 200 capítulos','Sin estela','Nuevas reliquias','No tienes suficientes monedas.','Desbloqueado y equipado.','Estela equipada.','Desbloqueado','El inventario se guarda en este navegador.','Gana monedas al completar capítulos y mejorar estrellas, células o chispas. Las estelas son solo visuales.','Juego oficial de Murilo Arts','Publicado por Murilo Arts','Estela retirada.','No se puede guardar: el almacenamiento del navegador está lleno. No se gastaron monedas.']
 };
 function mount({done,locale='pt',onOpen}={}){
  const l=Object.hasOwn(messages,locale)?locale:'pt',L=locales.indexOf(l),m=messages[l],daily=dailyWords[l];
  const d=globalThis.document, format=new Intl.NumberFormat(l);
  const read=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'null');}catch{return null;}};
  // Backfill only progress that predates this mount, never the clear in flight.
  const legacy=done?Object.fromEntries(Object.entries(done).map(([k,v])=>[k,{stars:v?.stars}])):{};
  let state=backfill(read(),legacy),dialog=null,last=null,panel=null,status=null,rewardEl=null,opener=null,inMemoryOnly=false;
  const dailyClaimed=()=>normalize(read()||state).bonusDays.includes(dayLocal());
  const textItem=i=>i.name[L];
  function saveState(next){
   try{localStorage.setItem(STORE,JSON.stringify(next));inMemoryOnly=false;state=next;return true;}catch{return false;}
  }
  try{const before=read();if(JSON.stringify(before)!==JSON.stringify(state))saveState(state);}catch{}
  const withState=fn=>{
   const queue=globalThis.navigator?.locks;
   if(queue&&typeof queue.request==='function')return queue.request(STORE,()=>fn(backfill(inMemoryOnly?state:read()||state,legacy)));
   return Promise.resolve(fn(backfill(inMemoryOnly?state:read()||state,legacy)));
  };
  function announce(s){if(status)status.textContent=s;}
  function el(tag,css,txt){
   const z=d.createElement(tag);if(css)z.className=css;if(txt!==undefined)z.textContent=txt;return z;
  }
  function button(label,css){
   const z=el('button',css,label);z.type='button';return z;
  }
  function updateButtons(){
   const value=totals(state).balance;
   for(const b of d.querySelectorAll('[data-sky-rewards-open]')){
    const ready=!state.bonusDays.includes(dayLocal());
    b.textContent=m[0]+' · ◉ '+format.format(value)+(ready?' · 🎁':'');b.setAttribute('aria-label',m[0]+' · '+format.format(value)+' '+m[1]+(ready?' · '+daily[0]:''));
    b.dataset.dailyClaimed=String(!ready);
   }
  }
  function renderReward(result){
   if(!rewardEl)return;
   if(!result||!result.coins&&!result.unlocked.length){rewardEl.hidden=true;rewardEl.textContent='';return;}
   const parts=[];
   if(result.coins)parts.push('+ '+format.format(result.coins)+' '+m[1].toLocaleLowerCase(l));
   if(result.unlocked.length)parts.push(m[14]+': '+result.unlocked.map(id=>textItem(byId.get(id))).join(' · '));
   rewardEl.textContent=parts.join(' • ');rewardEl.hidden=false;
  }
  function draw(){
   updateButtons();
   if(!panel||!dialog.open&&!dialog.hasAttribute('data-open'))return;
   const all=totals(state),active=d.activeElement?.dataset?.rewardId;
   const lead=el('div','sky-reward-summary');
   lead.append(el('strong','sky-reward-coin','◉ '+format.format(all.balance)),el('span','',m[1]),el('p','sky-reward-note',m[20]),el('p','sky-reward-note',m[19]));
   const bonus=el('div','sky-reward-bonus'),claimed=state.bonusDays.includes(dayLocal());
   const claimButton=button(claimed?daily[2]:daily[1],'sky-reward-plain');claimButton.disabled=claimed;claimButton.dataset.rewardId='daily';claimButton.addEventListener('click',claimToday);
   bonus.append(el('strong','','🎁 '+daily[0]),el('small','',daily[3]),claimButton);lead.append(bonus);
   const clear=button(m[13],'sky-reward-plain');
   clear.disabled=!state.equipped;clear.dataset.rewardId='none';clear.addEventListener('click',()=>choose(null));lead.append(clear);
   const makeGroup=(items,title)=>{
    const section=el('section','sky-reward-group'),heading=el('h3','',title),list=el('ul','sky-reward-grid');section.append(heading,list);
    for(const i of items){
     const isOwned=owns(state,i,all),selected=isOwned&&state.equipped===i.id;
     const row=el('li','sky-reward-card'+(selected?' equipped':'')),glyph=el('span','sky-reward-glyph',i.glyph);glyph.setAttribute('aria-hidden','true');
     const name=el('strong','',textItem(i)),info=el('small','',isOwned?m[18]:i.price?'◉ '+format.format(i.price):i.gate===0?m[10]:i.gate===11?m[12]:m[11]+' · '+all.clears[i.gate-1]+'/20');
     row.append(glyph,name,info);
     if(isOwned||i.price){
      const label=selected?m[6]:isOwned?m[5]:all.balance<i.price?m[8]:m[7]+' ◉ '+format.format(i.price);
      const b=button(label,'sky-reward-plain');b.disabled=selected||!isOwned&&all.balance<i.price;b.dataset.rewardId=i.id;b.setAttribute('aria-label',label+' · '+textItem(i));
      b.addEventListener('click',()=>choose(i.id));row.append(b);
     }
     list.append(row);
    }
    return section;
   };
   panel.replaceChildren(lead,makeGroup(relics,m[3]),makeGroup(trails,m[4]));
   if(active){
    const same=[...panel.querySelectorAll('[data-reward-id]')].find(x=>x.dataset.rewardId===active&&!x.disabled);
    if(same)same.focus({preventScroll:true});else panel.focus({preventScroll:true});
   }
  }
  function choose(id){
   withState(s=>{
    const item=byId.get(id),all=totals(s);
    if(id===null){
     s.equipped=null;if(!saveState(s)){announce(m[24]);return;}
     draw();announce(m[23]);return;
    }
    if(!item)return;
    const was=owns(s,item,all);
    if(!was&&(!item.price||all.balance<item.price)){state=s;draw();announce(m[15]);return;}
    if(!was)s.purchased.push(id);
    s.equipped=id;if(!saveState(s)){announce(m[24]);return;}
    draw();announce(was?m[17]:m[16]);
   }).catch(()=>announce(m[24]));
  }
  function claimToday(){
   withState(s=>{
    const result=claimDaily(s);
    if(!result.coins){state=s;draw();return;}
    if(!saveState(result.state)){announce(m[24]);return;}
    draw();announce(daily[4]);
    globalThis.dispatchEvent?.(new CustomEvent('murilo:daily-claimed',{detail:{game:1}}));
   }).catch(()=>announce(m[24]));
  }
  function close(){
   if(!dialog)return;
   if(dialog.open&&dialog.close)dialog.close();
   dialog.removeAttribute('data-open');dialog.hidden=true;
   opener?.focus({preventScroll:true});opener=null;
  }
  function open(from){
   if(!dialog)return;
   opener=from;state=backfill(inMemoryOnly?state:read()||state,legacy);dialog.hidden=false;
   onOpen?.();
   const fs=d.fullscreenElement;if(fs&&!fs.contains(dialog))fs.append(dialog);else if(!fs&&dialog.parentNode!==d.body)d.body.append(dialog);
   try{if(dialog.showModal&&!dialog.open)dialog.showModal();else if(!dialog.open)dialog.setAttribute('data-open','');}catch{dialog.setAttribute('data-open','');}
   draw();announce('');dialog.querySelector('.sky-reward-close')?.focus({preventScroll:true});
  }
  if(d?.querySelector('[data-sky-rewards-open]')){
   rewardEl=d.getElementById('sky-result-reward');
   dialog=el('dialog','sky-reward-dialog');dialog.setAttribute('aria-labelledby','sky-reward-title');dialog.hidden=true;
   const header=el('header','sky-reward-head'),title=el('h2','',m[0]),end=button(m[9],'sky-reward-close');
   title.id='sky-reward-title';end.addEventListener('click',close);header.append(title,end);
   status=el('p','sky-reward-status');status.setAttribute('role','status');
   panel=el('div','sky-reward-panel');panel.tabIndex=-1;dialog.append(header,status,panel);d.body.append(dialog);
   dialog.addEventListener('close',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
   dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
   d.addEventListener('fullscreenchange',()=>{if(!dialog.hidden)close();});
   for(const b of d.querySelectorAll('[data-sky-rewards-open]')){b.hidden=false;b.addEventListener('click',()=>open(b));}
   globalThis.addEventListener?.('storage',e=>{if(e.key===STORE){state=backfill(inMemoryOnly?state:read(),legacy);draw();}});
   d.addEventListener('visibilitychange',()=>{if(!d.hidden){state=backfill(inMemoryOnly?state:read()||state,legacy);draw();}});
   updateButtons();
   globalThis.SKY_DAILY_REWARD=Object.freeze({claimed:dailyClaimed});
  }
  function claim(chapter,score){
   last=chapter;renderReward(null);
   return withState(s=>{
    const r=settle(s,chapter,score);
    if(!saveState(r.state)){state=r.state;inMemoryOnly=true;}
    if(last===chapter)renderReward(r);
    draw();return r;
   }).catch(()=>null);
  }
  function clearFeedback(){last=null;renderReward(null);}
 function trail(seq=0){const item=byId.get(state.equipped);if(!item)return null;return item.c[seq%item.c.length];}
  return {claim,clearFeedback,trail,isOpen:()=>Boolean(dialog&&!dialog.hidden)};
 }
 return {mount,normalize,totals,reward,backfill,settle,owns,catalog,claimDaily,dayLocal};
});
