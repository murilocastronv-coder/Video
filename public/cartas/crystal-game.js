(()=>{
'use strict';
const E=window.CRYSTAL_ENGINE;if(!E)return;
const lang=document.documentElement.dataset.crystalLanguage||'pt', el=id=>document.getElementById('cr-'+id);
const translations={
pt:['Arraste ou toque numa peça para começar.','Escolha uma peça primeiro.','Essa peça não cabe aí.','Encaixe válido','Sem espaço para as peças restantes.','Fase concluída!','Bônus diário concluído!','Fim da rodada','Próxima fase','Jogar de novo','Você limpou % linhas.','Novo recorde!','Desfeito.','Nenhum encaixe disponível.','Encaixe sugerido.','Infinito','Diário','Peça %','Fase %','Capítulos','Parabéns, você terminou a campanha!','Dica: toque na peça e depois em uma célula do tabuleiro.','Recomeçar','Tabuleiro reiniciado.','Todas as fases desbloqueadas aparecem aqui.'],
en:['Drag or tap a piece to start.','Choose a piece first.','That piece does not fit there.','Valid placement','No space for the remaining pieces.','Level complete!','Daily puzzle complete!','Round over','Next level','Play again','You cleared % lines.','New high score!','Undone.','No placement available.','Suggested placement.','Endless','Daily','Piece %','Level %','Chapters','You completed the whole campaign!','Tip: tap the piece, then a cell on the board.','Restart','Board reset.','All unlocked levels are shown here.'],
fr:['Glissez ou touchez une pièce pour commencer.','Choisissez d’abord une pièce.','Cette pièce ne rentre pas ici.','Placement valide','Pas de place pour les pièces restantes.','Niveau terminé !','Défi du jour terminé !','Partie terminée','Niveau suivant','Rejouer','Vous avez effacé % lignes.','Nouveau record !','Coup annulé.','Aucun placement possible.','Placement suggéré.','Infini','Quotidien','Pièce %','Niveau %','Chapitres','Vous avez terminé toute la campagne !','Astuce : touchez la pièce, puis une case.','Recommencer','Plateau réinitialisé.','Tous les niveaux débloqués sont affichés ici.'],
es:['Arrastra o toca una pieza para empezar.','Elige primero una pieza.','Esa pieza no cabe ahí.','Colocación válida','No hay espacio para las piezas restantes.','¡Nivel completado!','¡Desafío diario completado!','Fin de la partida','Siguiente nivel','Volver a jugar','Limpiaste % líneas.','¡Nuevo récord!','Movimiento deshecho.','No hay colocación disponible.','Colocación sugerida.','Infinito','Diario','Pieza %','Nivel %','Capítulos','¡Completaste toda la campaña!','Consejo: toca la pieza y luego una casilla.','Reiniciar','Tablero reiniciado.','Aquí aparecen los niveles desbloqueados.']
};
const L=translations[lang]||translations.pt, tr=(i,n)=>L[i].replace('%',n??''), nums=new Intl.NumberFormat(lang), key='murilo-crystal-v1';
const audioLabels={
 pt:['Música','Efeitos','Recorde','Combo ×%','Linha limpa!','Pronto para jogar offline neste aparelho.'],
 en:['Music','Effects','Best score','Combo ×%','Line cleared!','Ready to play offline on this device.'],
 fr:['Musique','Effets','Record','Combo ×%','Ligne effacée !','Prêt à jouer hors ligne sur cet appareil.'],
 es:['Música','Efectos','Récord','Combo ×%','¡Línea eliminada!','Listo para jugar sin conexión en este dispositivo.']
};
const A=audioLabels[lang]||audioLabels.pt;
const campaignVersion=2;
const clearedText=n=>n===1?A[4]:tr(10,n);
const colors=['','#79e5e5','#a582ff','#f0809e','#f2ca78','#94e8a4','#71aaff','#ff9d71'], blank=()=>Array(64).fill(0);
const canvas=el('canvas'), boardEl=el('board'), rack=el('rack'), result=el('result'), map=el('map-dialog'), scoreOut=el('score'), levelOut=el('level'), linesOut=el('lines'), status=el('status');
let save={open:1,stars:{},best:0,daily:{},mode:'campaign',active:null,sound:false,music:false};
try{const p=JSON.parse(localStorage.getItem(key));if(p&&Number.isInteger(p.open)&&p.open>=1&&p.open<=E.TOTAL){save={...save,...p,stars:p.stars&&typeof p.stars==='object'?p.stars:{},daily:p.daily&&typeof p.daily==='object'?p.daily:{}};}}catch{}
const today=()=>new Date().toISOString().slice(0,10), dailyNumber=()=>1+(Math.floor(Date.parse(today())/86400000)*1693)%E.TOTAL;
const format=n=>nums.format(n);
let mode='campaign', level=1, rules=campaignVersion, gen=null, state=null, selected=-1, cursor={x:3,y:3}, ghost=blank(), undo=null, ended=false, won=false, sound=!!save.sound,musicOn=!!save.music, audio=null,musicPlayer=null, pointer=null, mapPage=0, deferredResize=false;
let gpu=null, ctx=null, retry=false, flash=[], paintFrame=0, float=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{gpu=window.CRYSTAL_3D?.create(canvas)||null;}catch{}
function fallback(){
 if(ctx)return;
 ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx&&!retry){retry=true;const c=canvas.cloneNode();canvas.replaceWith(c);ctx=c.getContext('2d',{alpha:false});}
}
if(!gpu)fallback();
boardEl.dataset.renderer=gpu?'webgl':'software';
function paint(){
 paintFrame=0;
 if(!state)return;
 if(gpu){try{gpu.draw(state.board,ghost,gen?.world??0);return;}catch{gpu.dispose?.();gpu=null;boardEl.dataset.renderer='software';fallback();}}
 if(!ctx)return;
 const client=boardEl.clientWidth,px=Math.max(2,Math.round(client*Math.min(2,devicePixelRatio||1)));
 const c=ctx.canvas;if(c.width!==px||c.height!==px){c.width=px;c.height=px;}
 const now=performance.now(),size=px/8;
 ctx.fillStyle='#0b1020';ctx.fillRect(0,0,px,px);
 for(let i=0;i<64;i++){
  const x=(i%8)*size,y=Math.floor(i/8)*size,base=state.board[i],hint=ghost[i],edge=size*.055,rad=size*.12;
  const box=(xx,yy,ww,hh,r)=>{ctx.beginPath();ctx.roundRect(xx,yy,ww,hh,r);};
  const well=ctx.createLinearGradient(x,y,x+size*.7,y+size);well.addColorStop(0,'#0c1426');well.addColorStop(1,'#202e48');
  box(x+edge,y+edge,size-2*edge,size-2*edge,rad);ctx.fillStyle=well;ctx.fill();ctx.strokeStyle='#46567877';ctx.lineWidth=Math.max(1,size*.019);ctx.stroke();
  if(base||hint){
   const clr=hint<0?'#ec5d75':colors[base||hint],s=(hint&&!base)?0.84:0.88,dx=(1-s)*size/2,sz=size*s;
   ctx.save();ctx.globalAlpha=base?1:hint<0?.46:.61;
   box(x+dx,y+dx+size*.062,sz,sz-size*.026,rad*.87);ctx.fillStyle='#070d1d';ctx.fill();
   let grad=ctx.createLinearGradient(x,y+size*.09,x+size*.69,y+size*.91);grad.addColorStop(0,'#eefaff');grad.addColorStop(.31,clr);grad.addColorStop(1,'#202544');
   box(x+dx,y+dx,sz,sz-size*.039,rad);ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle=clr;ctx.stroke();
   ctx.beginPath();ctx.moveTo(x+size*.16,y+size*.19);ctx.lineTo(x+size*.48,y+size*.12);ctx.lineTo(x+size*.82,y+size*.23);ctx.lineTo(x+size*.48,y+size*.31);ctx.closePath();ctx.fillStyle='#ffffff38';ctx.fill();
   ctx.beginPath();ctx.moveTo(x+size*.18,y+size*.64);ctx.lineTo(x+size*.40,y+size*.32);ctx.lineTo(x+size*.45,y+size*.68);ctx.closePath();ctx.fillStyle='#ffffff16';ctx.fill();
   ctx.restore();
  }
 }
 if(!reduced&&flash.length&&now-flash[0].when<310){
  for(const z of flash){let alpha=Math.max(0,1-(now-z.when)/310);ctx.fillStyle='rgba(181,255,239,'+alpha*.42+')';ctx.fillRect(z.index%8*size,Math.floor(z.index/8)*size,size,size);}
  queuePaint();
 }else flash=[];
}
function queuePaint(){if(!paintFrame)paintFrame=requestAnimationFrame(paint);}
function useAudio(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
 audio??=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});
 return audio;
}
function musicSync(){
 if(!musicOn||document.hidden){musicPlayer?.stop();return;}
 if(!audio||!window.CRYSTAL_MUSIC)return;
 try{musicPlayer??=window.CRYSTAL_MUSIC.create(audio);musicPlayer.play(mode,mode==='endless'?0:gen?.world??0);}catch{}
}
function playSound(kind){
 if(!sound)return;try{
 if(!useAudio())return;
 const t=audio.currentTime, notes=kind==='clear'?[440,660,880]:kind==='invalid'?[190]:[330,440];
 notes.forEach((f,i)=>{const a=audio.createOscillator(),g=audio.createGain(),at=t+i*.034;a.frequency.value=f;a.type='sine';g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(kind==='invalid'?.025:.063,at+.013);g.gain.exponentialRampToValueAtTime(.0001,at+.19);a.connect(g);g.connect(audio.destination);a.start(at);a.stop(at+.205);});
 }catch{}
}
function store(){
 try{
  save.mode=mode;save.sound=sound;save.music=musicOn;
  save.active=state&&!ended?{mode,level,day:today(),board:state.board,lines:state.lines,score:state.score,combo:state.combo,placed:state.placed,rackFrom:state.rackFrom,rack:state.rack,seed:state.seed,version:rules}:null;
  localStorage.setItem(key,JSON.stringify(save));
 }catch{}
}
function say(s,kind=''){status.textContent=s;status.dataset.kind=kind;}
function newSeed(){return Math.floor(Math.random()*2147483647)+1;}
function launch(target='campaign',n=save.open,restore=false){
 if(result.open)result.close();if(map.open)map.close();
 pointer=null;dragOff();selected=-1;ghost=blank();undo=null;ended=false;won=false;flash=[];cursor={x:3,y:3};
 mode=target;level=target==='daily'?dailyNumber():Math.max(1,Math.min(E.TOTAL,n|0));
 const s=save.active,matching=restore&&s&&s.mode===mode&&s.level===level&&(mode!=='daily'||s.day===today());
 rules=matching&&(s.version!==campaignVersion)&&E.makeLevelLegacy?1:campaignVersion;
 gen=target==='endless'?null:rules===1?E.makeLevelLegacy(level):E.makeLevel(level);
 const seed=newSeed();
 state={board:gen?gen.board.slice():blank(),lines:0,score:0,combo:0,placed:0,seed,rackFrom:0,rack:(gen?gen.pieces.slice(0,3):(rules===1&&E.randomBatchLegacy?E.randomBatchLegacy(seed):E.randomBatch(seed))).map(x=>x||null)};
 if(matching&&Array.isArray(s.board)&&s.board.length===64&&s.board.every(x=>Number.isInteger(x)&&x>=0&&x<=7)&&Array.isArray(s.rack)&&s.rack.length<=3&&s.rack.every(x=>x===null||Number.isInteger(x?.color)&&x.color>=1&&x.color<=7&&Array.isArray(x.cells)&&x.cells.length<=9&&x.cells.every(c=>Array.isArray(c)&&c.length===2&&c.every(y=>Number.isInteger(y)&&y>=0&&y<=7))))state={board:s.board,lines:s.lines|0,score:s.score|0,combo:s.combo|0,placed:s.placed|0,seed:s.seed|0,rackFrom:s.rackFrom|0,rack:s.rack};
 document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));
 say(tr(0));update();musicSync();store();
}
function pieceMini(p){
 const mini=document.createElement('span');mini.className='cr-mini';
 const w=Math.max(...p.cells.map(c=>c[0]))+1,h=Math.max(...p.cells.map(c=>c[1]))+1;
 mini.style.setProperty('--w',w);mini.style.setProperty('--tile',colors[p.color]);mini.setAttribute('aria-hidden','true');
 const set=new Set(p.cells.map(([x,y])=>y*w+x));
 for(let j=0;j<w*h;j++){const q=document.createElement('i');if(set.has(j))q.className='cr-filled';mini.append(q);}
 return mini;
}
function updateRack(){
 rack.replaceChildren();
 for(let i=0;i<3;i++){
  const p=state.rack[i],b=document.createElement('button');b.type='button';b.className='cr-piece';b.dataset.slot=i;b.disabled=!p||ended;
  b.setAttribute('aria-label',tr(17,i+1));b.setAttribute('aria-pressed',String(i===selected&&!!p));
  if(p)b.append(pieceMini(p));
  rack.append(b);
 }
}
function dragOff(){if(float){float.remove();float=null;}}
function dragFloat(e){
 const p=state.rack[selected];if(!p)return;
 if(!float){float=document.createElement('span');float.className='cr-float';float.setAttribute('aria-hidden','true');float.append(pieceMini(p));document.body.append(float);}
 const cell=boardEl.clientWidth/8;
 float.style.setProperty('--sz',Math.max(14,cell-4)+'px');
 float.style.left=e.clientX+'px';float.style.top=(e.clientY-(e.pointerType!=='mouse'?Math.min(43,cell*.94):0)+cell*.5)+'px';
}

function rackPressed(){for(const b of rack.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.slot)===selected));}
function update(){
 levelOut.textContent=mode==='campaign'?format(level):mode==='daily'?tr(16):tr(15);
 linesOut.textContent=gen?format(state.lines)+'/'+gen.goal:format(state.lines);scoreOut.textContent=format(state.score);
 el('undo').disabled=!undo?.state||won;el('hint').disabled=ended;el('sound').setAttribute('aria-pressed',String(sound));el('music').setAttribute('aria-pressed',String(musicOn));
 const best=document.querySelector('[data-mode="endless"] span:last-child');if(best)best.textContent=A[2]+': '+format(save.best||0);
 updateRack();queuePaint();
}
function select(index){
 if(ended||!state.rack[index])return false;
 selected=index;rackPressed();say(tr(21));return true;
}
function cellFrom(e,dragging=false){
 const r=boardEl.getBoundingClientRect(),size=r.width/8;
 const touch=dragging&&e.pointerType!=='mouse',p=state.rack[selected],dims=p?Math.max(...p.cells.map(c=>c[0]))+1:1;
 return {x:Math.floor((e.clientX-r.left)/size-(dragging?(dims-1)/2:0)),y:Math.floor((e.clientY-r.top-(touch?Math.min(43,size*.94):0))/size)};
}
function hintAt(x,y){
 ghost=blank();const p=state.rack[selected];if(p){const ok=E.fits(state.board,p,x,y);for(const [dx,dy] of p.cells){let a=x+dx,b=y+dy;if(a>=0&&a<8&&b>=0&&b<8)ghost[b*8+a]=ok?p.color:-1;}}
 queuePaint();
}
function streak(indices){
 if(reduced||!indices.length)return;
 const root=el('sparks'), frag=document.createDocumentFragment(), t=performance.now();
 flash=indices.map(index=>({index,when:t}));
 for(const index of indices.slice(0,32))for(let k=0;k<2;k++){
  const p=document.createElement('i');p.className='cr-spark';
  p.style.setProperty('--x',((index%8+.5)*12.5)+'%');p.style.setProperty('--y',((Math.floor(index/8)+.5)*12.5)+'%');
  p.style.setProperty('--dx',(Math.random()*65-32)+'px');p.style.setProperty('--dy',(Math.random()*62-35)+'px');p.style.setProperty('--dot',colors[(index+k)%7+1]);frag.append(p);
 }
 root.replaceChildren(frag);setTimeout(()=>{if(flash.length===0||flash[0]?.when===t)root.replaceChildren();},470);
}
function stars(){
 if(!gen)return 0;
 const ideal=gen.witness.length;
 return state.placed<=ideal?3:state.placed===ideal+1?2:1;
}
function finish(success){
 ended=true;won=success;selected=-1;ghost=blank();
 const fresh=mode==='endless'&&state.score>save.best;if(fresh)save.best=state.score;
 let nStars=0;
 if(success&&gen){
  nStars=stars();
  if(mode==='campaign'){save.stars[level]=Math.max(save.stars[level]||0,nStars);save.open=Math.max(save.open,Math.min(E.TOTAL,level+1));}
  else {save.daily[today()]=Math.max(save.daily[today()]||0,nStars);for(const old of Object.keys(save.daily).sort().slice(0,-90))delete save.daily[old];}
 }
 const title=success?(mode==='daily'?tr(6):tr(5)):mode==='endless'?tr(7):tr(4);
 el('result-title').textContent=title;
 el('result-stars').textContent=nStars?'★'.repeat(nStars)+'☆'.repeat(3-nStars):'';
 el('result-text').textContent=[success&&mode==='campaign'&&level===E.TOTAL?tr(20):'',clearedText(state.lines),fresh?tr(11):''].filter(Boolean).join(' ');
 el('result-next').textContent=success&&mode==='campaign'&&level<E.TOTAL?tr(8):tr(9);
 el('result-retry').hidden=!(success&&mode==='campaign'&&level<E.TOTAL);
 el('result-undo').hidden=success||!undo?.state;
 update();store();
 if(!result.open){if(typeof result.showModal==='function')result.showModal();else result.setAttribute('open','');}
}
function move(x,y){
 if(ended)return false;const p=state.rack[selected];if(!p){say(tr(1),'bad');return false;}
 const m=E.apply(state.board,p,x,y);
 if(!m){say(tr(2),'bad');playSound('invalid');hintAt(x,y);return false;}
 const before={...state,board:state.board.slice(),rack:state.rack.slice()};if(!undo?.spent)undo={state:before,spent:false};
 state.board=m.board;state.rack[selected]=null;state.placed++;
 state.combo=m.lines?state.combo+1:0;state.lines+=m.lines;state.score+=p.cells.length+m.lines*30+Math.max(0,m.lines-1)*25+Math.max(0,state.combo-1)*15;
 selected=-1;ghost=blank();
 if(m.lines){streak(m.cleared);playSound('clear');say((state.combo>1?A[3].replace('%',format(state.combo))+' · ':'')+clearedText(m.lines),'good');}else{playSound('place');say(tr(0));}
 if(gen&&state.lines>=gen.goal){finish(true);return true;}
 if(!state.rack.some(Boolean)){
  state.rackFrom+=3;
  if(gen)state.rack=gen.pieces.slice(state.rackFrom,state.rackFrom+3).map(x=>x||null);
  else {state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;state.rack=rules===1&&E.randomBatchLegacy?E.randomBatchLegacy(state.seed):E.randomBatch(state.seed);}
 }
 if(!state.rack.some(Boolean)||!E.anyFit(state.board,state.rack.filter(Boolean))){finish(false);return true;}
 
 update();store();return true;
}
rack.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button[data-slot]');if(!b||e.button>0||!select(Number(b.dataset.slot)))return;
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false};
 try{rack.setPointerCapture(e.pointerId);}catch{}
});
rack.addEventListener('pointermove',e=>{
 if(!pointer||e.pointerId!==pointer.id)return;
 if(!pointer.drag&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>8)pointer.drag=true;
 if(pointer.drag){e.preventDefault();cursor=cellFrom(e,true);hintAt(cursor.x,cursor.y);dragFloat(e);}
});
rack.addEventListener('pointerup',e=>{
 if(!pointer||e.pointerId!==pointer.id)return;
 if(pointer.drag){dragOff();const a=cellFrom(e,true);if(a.x>=0&&a.y>=0&&a.x<8&&a.y<8)move(a.x,a.y);else{ghost=blank();queuePaint();}}
 pointer=null;
});
rack.addEventListener('pointercancel',()=>{pointer=null;dragOff();ghost=blank();queuePaint();});
rack.addEventListener('lostpointercapture',()=>{if(pointer){pointer=null;dragOff();ghost=blank();queuePaint();}});
rack.addEventListener('click',e=>{if(e.detail!==0)return;const b=e.target.closest('button[data-slot]');if(b){select(Number(b.dataset.slot));boardEl.focus({preventScroll:true});hintAt(cursor.x,cursor.y);}});
boardEl.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&selected>=0&&!ended){cursor=cellFrom(e);hintAt(cursor.x,cursor.y);}});
boardEl.addEventListener('pointerleave',()=>{if(!pointer){ghost=blank();queuePaint();}});
boardEl.addEventListener('pointerup',e=>{if(e.button>0||pointer)return;cursor=cellFrom(e);move(cursor.x,cursor.y);});
boardEl.addEventListener('keydown',e=>{
 const shift={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(shift){e.preventDefault();cursor.x=Math.max(0,Math.min(7,cursor.x+shift[0]));cursor.y=Math.max(0,Math.min(7,cursor.y+shift[1]));hintAt(cursor.x,cursor.y);}
 else if(['1','2','3'].includes(e.key)){e.preventDefault();select(+e.key-1);hintAt(cursor.x,cursor.y);}
 else if(e.key===' '||e.key==='Enter'){e.preventDefault();move(cursor.x,cursor.y);}
});
el('lang').addEventListener('change',e=>{store();location.assign(e.target.value);});
el('undo').addEventListener('click',()=>{
 if(!undo?.state||won)return;
 state=undo.state;undo={spent:true};ended=false;selected=-1;ghost=blank();if(result.open)result.close();say(tr(12));update();store();
});
el('hint').addEventListener('click',()=>{
 if(ended)return;
 let cand=null;
 if(gen&&gen.witness[state.placed]){
  const o=gen.witness[state.placed],i=o.index-state.rackFrom,p=state.rack[i];
  if(p&&E.fits(state.board,p,o.x,o.y))cand={i,x:o.x,y:o.y,c:99};
 }
 if(!cand)state.rack.forEach((p,i)=>{if(!p)return;for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const m=E.apply(state.board,p,x,y);if(!m)continue;
  const others=state.rack.filter((z,j)=>z&&i!==j);const c=m.lines*20+(others.length===0||E.anyFit(m.board,others)?8:0)-(x+y)*.03;
  if(!cand||c>cand.c)cand={i,x,y,c};
 }});
 if(!cand){say(tr(13),'bad');return;}
 select(cand.i);cursor={x:cand.x,y:cand.y};hintAt(cursor.x,cursor.y);say(tr(14),'good');
});
el('sound').addEventListener('click',()=>{sound=!sound;if(sound)playSound('place');el('sound').setAttribute('aria-pressed',String(sound));store();});
el('sound').textContent=A[1];
el('music').textContent=A[0];
el('music').addEventListener('click',()=>{musicOn=!musicOn;if(musicOn)try{useAudio();}catch{}musicSync();el('music').setAttribute('aria-pressed',String(musicOn));store();});
document.addEventListener('visibilitychange',musicSync);
window.addEventListener('pagehide',()=>musicPlayer?.stop());
window.addEventListener('pageshow',musicSync);
for(const event of ['click','keydown'])window.addEventListener(event,()=>{if(musicOn){try{useAudio();musicSync();}catch{}}},{once:true,passive:true});

document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(mode===b.dataset.mode&&!ended)return;launch(b.dataset.mode);}));
document.querySelectorAll('[data-dismiss]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.dismiss).close()));
const perPage=36,maxPage=Math.ceil(E.TOTAL/perPage)-1;
function renderMap(){
 el('page-name').textContent=tr(24);
 el('map-count').textContent=format(mapPage+1)+' / '+format(maxPage+1);
 el('map-prev').disabled=mapPage===0;el('map-next').disabled=mapPage===maxPage;const grid=el('map-grid');grid.replaceChildren();
 for(let i=mapPage*perPage+1;i<=Math.min(E.TOTAL,(mapPage+1)*perPage);i++){
  const b=document.createElement('button');b.type='button';b.textContent=format(i)+(save.stars[i]?' ★':'');b.disabled=i>save.open;b.setAttribute('aria-label',tr(18,i));if(save.stars[i])b.className='cr-completed';b.addEventListener('click',()=>launch('campaign',i));grid.append(b);
 }
}
function openMap(){if(result.open)result.close();mapPage=Math.floor((save.open-1)/perPage);renderMap();map.showModal();}
el('map').addEventListener('click',openMap);el('result-map').addEventListener('click',openMap);
el('map-prev').addEventListener('click',()=>{mapPage=Math.max(0,mapPage-1);renderMap();});
el('map-next').addEventListener('click',()=>{mapPage=Math.min(maxPage,mapPage+1);renderMap();});
el('result-next').addEventListener('click',()=>launch(mode,won&&mode==='campaign'&&level<E.TOTAL?level+1:level));
el('result-retry').addEventListener('click',()=>launch(mode,level));
el('result-undo').addEventListener('click',()=>el('undo').click());
el('reset').addEventListener('click',()=>{launch(mode,level);say(tr(23));});
boardEl.addEventListener('contextmenu',e=>e.preventDefault());
new ResizeObserver(queuePaint).observe(boardEl);
const activeMode=['campaign','endless','daily'].includes(save.active?.mode)?save.active.mode:'campaign';
launch(activeMode,save.active?.level??save.open,true);
if(window.navigator?.serviceWorker&&window.isSecureContext&&document.getElementById('cr-offline-worker')){
 const worker=document.getElementById('cr-offline-worker').getAttribute('href');
 navigator.serviceWorker.register(worker,{scope:location.pathname.replace(/\/$/,'')}).then(reg=>{
  const update=()=>{const text=el('offline');if(text&&reg.active)text.textContent=A[5];};
  if(reg.active)update();else (reg.installing||reg.waiting)?.addEventListener('statechange',update);
 }).catch(()=>{});
}

})();
