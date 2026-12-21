import {start,update,colors,yaw,scale,quality} from './scene.js'
const $=q=>document.querySelector(q),btn=(id,fn)=>$('#'+id).onclick=fn
const world=await (await fetch('/aurora/world')).json()
start(world)
const keys=new Set(),queue=[],dialog=$('dialog'),radar=$('#radar').getContext('2d')
let state,token=localStorage.auroraToken,stick=[0,0],seq=-1,timer,mode='',audio,volume=Number(localStorage.emAudio??.15)
function sound(f=500){
 if(!volume||!audio)return
 let o=audio.createOscillator(),v=audio.createGain()
 o.frequency.value=f;v.gain.value=volume;v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17)
 o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+.18)
}
document.addEventListener('pointerdown',()=>{audio??=new AudioContext()})
document.addEventListener('click',e=>{if(e.target.closest('button'))sound()})
function flash(msg){
 $('output').textContent=msg;$('output').style.opacity=1
 clearTimeout(timer);timer=setTimeout(()=>$('output').style.opacity=0,3000)
}
function send(action,value){if(queue.length<5)queue.push({action,value})}
for(let id of ['auto','attack','magic','capture','dodge'])btn(id,()=>send(id))
btn('plus',()=>scale(-1));btn('minus',()=>scale(1))
onkeydown=e=>{
 if(dialog.open)return
 keys.add(e.code)
 let action={Space:'attack',KeyQ:'magic',KeyE:'capture',ShiftLeft:'dodge',KeyF:'auto'}[e.code]
 if(action){e.preventDefault();if(!e.repeat)send(action)}
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();release()}
const pad=$('#stick')
function move(e){
 let box=pad.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,z=e.clientY-box.top-box.height/2
 let size=Math.max(box.width*.34,Math.hypot(x,z))
 stick=[x/size,z/size]
 $('#nub').style.transform='translate('+stick[0]*65+'%,'+stick[1]*65+'%)'
}
function release(){stick=[0,0];$('#nub').style.transform=''}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);move(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
pad.onpointerup=pad.onpointercancel=release
function map(d){
 const ctx=radar
 function dot(x,z,r,col){
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(120+4.4*x,120+4.4*z,r,0,7);ctx.fill()
 }
 dot(0,0,121,'#569d82')
 ctx.fillStyle='#38775e';ctx.fillRect(40,20,160,200)
 ctx.fillStyle='#d2c898';ctx.fillRect(114,20,12,200)
 for(let z of [5,-9,-18])ctx.fillRect(55,116+4.4*z,130,9)
 for(let [x,z] of world.houses){ctx.fillStyle='#723a44';ctx.fillRect(110+x*4.4,110+z*4.4,20,20)}
 d.wild.forEach(([x,z],i)=>{if(d.me.respawn[i]<=d.time)dot(x,z,6,colors[i])})
 for(let p of d.peers)dot(p.x,p.z,6,'#abfdff')
 let p=d.me
 dot(p.x,p.z,10,'#14283d');dot(p.x,p.z,7,'white')
 dot(p.x-3*Math.sin(yaw),p.z-3*Math.cos(yaw),4,'#ffec8a')
}
function text(id,v){let a=$('#'+id);if(a.textContent!==String(v))a.textContent=v}
function paint(d){
 let p=d.me,b=p.battle
 text('name',p.name);text('level','Nv. '+p.level)
 text('wallet','● '+p.gold+'　◇ '+p.crystals)
 text('buddy',world.names[p.active]+(p.level>=3?' ✦':'')+' · '+Math.ceil(p.hp)+' PV')
 for(let [id,val] of Object.entries({life:p.hp,power:p.energy,xp:100*p.xp/(40*p.level)}))$('#'+id).style.width=Math.min(100,val)+'%'
 text('status',(d.peers.length+1)+' online')
 text('quest',p.mission?'✦  Guardião da vila · '+p.owned.length+'/10':'✦  Primeiro vínculo · '+Math.min(3,p.wins)+'/3 vitórias')
 $('#target').hidden=!b
 if(b){
  text('foe',world.names[b.i]);text('element',world.elements[b.i])
  $('#enemy').style.width=100*b.hp/b.max+'%'
  text('count',b.hp+' PV · Golpe em '+Math.ceil(b.next-d.time)+' s')
 }
 $('#capture small').textContent=b?d.chance+'%':'Vínculo'
 $('#auto').classList.toggle('on',p.auto)
 $('#magic').disabled=p.energy<35
 $('#dodge').disabled=!b||d.time<p.roll
 $('#capture').disabled=!p.crystals
 if(seq!==p.seq){seq=p.seq;flash(p.msg);sound(840)}
 if(state&&p.cast!==state.me.cast)sound(190+25*p.active)
 if(mode==='chat'&&dialog.open){
  let log=$('#log'),str=d.chat.join('\n')||'Nenhuma mensagem na vila.'
  if(log.textContent!==str){log.textContent=str;log.scrollTop=log.scrollHeight}
 }
 map(d);state=d;update(d)
}
function open(id,title,html){
 mode=id;keys.clear();text('title',title);$('#panel').innerHTML=html;dialog.showModal()
}
btn('close',()=>dialog.close())
btn('quest',()=>open('quest','O despertar dos Eternais','<p>Mira — “O Eclipse Negro silenciou os sinos da vila. Encontre um Eterno que ainda ouça o nosso chamado.”</p><p>Vença 3 encontros e capture ao menos uma criatura. Você recebe 100 de ouro e 60 XP automaticamente.</p><p>Aproxime-se e ataque. Quanto menor a vida, maior a chance de vínculo. AUTO busca e tenta capturar espécies novas.</p><p>Espaço · Ataque<br>Q · Magia (35 de energia)<br>E · Captura<br>Shift · Esquiva<br>F · AUTO</p>'))
btn('bag',()=>{
 if(!state)return
 let p=state.me
 open('bag','Equipe e mochila','<p>'+p.xp+' / '+p.level*40+' XP · '+Math.floor(p.energy)+' de energia<br>'+(p.level>=3?'Forma astral ativa · +4 de ataque':'Evolução astral no nível 3')+'</p><div id="list"></div><p>'+p.gold+' ouro · '+p.crystals+' cristais de vínculo</p><button id="buy">Comprar 3 cristais · 10 ouro</button> <button id="home">Voltar à vila e curar</button>')
 world.names.forEach((name,i)=>{
  let el=document.createElement('button')
  el.disabled=!p.owned.includes(i);el.textContent=(p.active===i?'✦ ':'')+name+' · '+world.elements[i]
  el.style.color=colors[i];el.onclick=()=>{send('pick',i);dialog.close()};$('#list').append(el)
 })
 $('#buy').disabled=p.gold<10
 for(let a of ['buy','home'])btn(a,()=>{send(a);dialog.close()})
})
btn('chat',()=>{
 open('chat','Chat da vila','<p id="log"></p><form class="row"><input placeholder="Mensagem" maxlength="100" required><button>Enviar</button></form>')
 $('form').onsubmit=e=>{e.preventDefault();send('chat',$('input').value);$('input').value=''}
})
const q=Number(localStorage.emQ??1);quality(q)
btn('prefs',()=>{
 open('prefs','Murilo Arts · Vila Aurora','<p>Nome do guardião (fora de combate)</p><form class="row"><input maxlength="16" required><button>Salvar</button></form><p>Qualidade gráfica</p><select><option>Baixa</option><option>Média</option><option>Alta</option><option>Ultra</option></select><p>Volume dos efeitos</p><input id="vol" type="range" min="0" max=".4" step=".01"><p>Conta de convidado vinculada a este navegador. Até 24 h de coleta offline.</p><a style="color:#ffdb91" href="/eternal-monsters-online?classico=1">Campanha clássica · progresso separado</a>')
 $('input').value=state?.me.name||''
 $('form').onsubmit=e=>{e.preventDefault();send('name',$('input').value);dialog.close()}
 $('select').selectedIndex=Number(localStorage.emQ??1)
 $('select').onchange=e=>quality(localStorage.emQ=e.target.selectedIndex)
 $('#vol').value=volume;$('#vol').oninput=e=>{volume=+e.target.value;localStorage.emAudio=volume;sound()}
})
async function sync(){
 let x=stick[0]+keys.has('KeyD')-keys.has('KeyA'),z=stick[1]+keys.has('KeyS')-keys.has('KeyW'),n=Math.max(1,Math.hypot(x,z))
 let wait=135
 try{
  let res=await fetch('/aurora/sync',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(6000),
   body:JSON.stringify({token,x:(x*Math.cos(yaw)+z*Math.sin(yaw))/n,z:(z*Math.cos(yaw)-x*Math.sin(yaw))/n,...queue.shift()})})
  if(!res.ok)throw Error(res.status)
  let d=await res.json()
  if(token!==d.token)localStorage.auroraToken=token=d.token
  paint(d)
 }catch(e){console.error(e);text('status','Reconectando…');wait=1500}
 setTimeout(sync,document.hidden?2500:wait)
}
sync()
