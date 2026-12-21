import * as T from './three.js'
const $=q=>document.querySelector(q), scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.08,120)
const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.setPixelRatio(Math.min(1.45,devicePixelRatio))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
onresize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};onresize()
scene.background=new T.Color(0x9295c8);scene.fog=new T.FogExp2(0x726f94,.042)
scene.add(new T.HemisphereLight(0xcadbff,0xa36e65,1.05))
const moon=new T.DirectionalLight(0xa6caff,3.3)
moon.position.set(-12,23,-14);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.normalBias=.027
Object.assign(moon.shadow.camera,{left:-20,right:20,top:21,bottom:-21,far:70})
scene.add(moon)
let fill=new T.DirectionalLight(0xffcf9a,1.6);fill.position.set(6,7,9);scene.add(fill)
const geo={box:new T.BoxGeometry(),orb:new T.SphereGeometry(1,14,10),spike:new T.ConeGeometry(1,1,7),rock:new T.DodecahedronGeometry(),rod:new T.CylinderGeometry(.8,1,1,10),gem:new T.OctahedronGeometry()}
function mat(color,metalness=0,roughness=.85){return new T.MeshStandardMaterial({color,roughness,metalness})}
const iron=mat(0x495877,.53,.28),gold=mat(0xe4a553,.49,.35),cloth=mat(0x931833),dark=mat(0x211c2c),stone=mat(0x67637a),wood=mat(0x463237),skin=mat(0x6a3647),silver=mat(0xdbeeff,.45,.21),roof=mat(0x34304a)
const shine=c=>new T.MeshBasicMaterial({color:c}),fire=shine(0xffb243),ice=shine(0x8cfaff),red=shine(0xff3821)
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function mesh(g,k,m,x,y,z,w,h=w,d=w){let a=new T.Mesh(geo[k],m);a.position.set(x,y,z);a.scale.set(w,h,d);a.castShadow=!m.isMeshBasicMaterial;a.receiveShadow=true;g.add(a);return a}
const town=group(scene)
let seed=2456
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const tex=document.createElement('canvas');tex.width=tex.height=512
let ctx=tex.getContext('2d')
ctx.fillStyle='#322e39';ctx.fillRect(0,0,512,512)
for(let j=0;j<14;j++)for(let i=-1;i<8;i++){
 let tone=27+random()*17
 ctx.fillStyle='hsl(252 8% '+tone+'%)';ctx.beginPath();ctx.roundRect(i*64+j%2*32,j*512/14,62,34,4+random()*5);ctx.fill()
}
for(let i=0;i<40000;i++){ctx.fillStyle=random()>.5?'#15102029':'#cbdafd17';ctx.fillRect(random()*512,random()*512,2,2)}
let tile=new T.CanvasTexture(tex);tile.colorSpace=T.SRGBColorSpace;tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(10,16);tile.anisotropy=4
let road=mat(0xffffff,.07,.55);road.map=road.bumpMap=tile;road.bumpScale=.1
mesh(town,'box',road,0,-.17,0,28,.32,46)
const flameTexture=document.createElement('canvas');flameTexture.width=flameTexture.height=64
ctx=flameTexture.getContext('2d');let grad=ctx.createRadialGradient(32,32,0,32,32,32)
grad.addColorStop(0,'#fff');grad.addColorStop(.24,'#ffffff60');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
const lightMap=new T.CanvasTexture(flameTexture)
function aura(g,x,y,z,color,size){
 let s=new T.Sprite(new T.SpriteMaterial({map:lightMap,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 s.position.set(x,y,z);s.scale.setScalar(size);g.add(s);return s
}
const torches=[]
for(let d of [-1,1]){
 for(let z of [-11,-3,5,13]){
  let house=group(town,d*8,0,z);house.rotation.y=-d*Math.PI/2
  mesh(house,'box',stone,0,2,0,6,4,5)
  for(let k of [-1,1]){
   mesh(house,'box',roof,k*1.72,5.06,0,4.52,.32,6).rotation.z=-k*.64
   mesh(house,'box',wood,k*2.88,2,2.52,.23,4,.2)
   mesh(house,'box',wood,k*1.42,3.02,2.53,.81,1.33,.16)
   mesh(house,'box',fire,k*1.42,3.02,2.63,.65,1.15,.04)
   mesh(house,'box',wood,k*1.42,3.02,2.68,.083,1.2,.06)
   mesh(house,'box',wood,k*1.42,3.02,2.68,.72,.08,.06)
   mesh(house,'box',wood,k*1.52,1,2.55,.14,3.38,.13).rotation.z=-k*1.02
   mesh(house,'box',wood,k*1.46,4.98,2.56,3.78,.18,.17).rotation.z=-k*.64
  }
  for(let j=0;j<8;j++)mesh(house,'box',wood,0,4.13+j*.27,0,6-j*.72,.28,5)
  mesh(house,'box',wood,0,1.99,2.58,6,.22,.21)
  mesh(house,'box',dark,0,1.06,2.59,1.44,2.13,.14)
  mesh(house,'box',stone,1.9,5.35,-1,.76,3,.78)
  let x=d*4.4
  mesh(town,'rod',wood,x,1,z,.091,2,.091)
  mesh(town,'rod',iron,x,1.88,z,.23,.33,.23)
  mesh(town,'spike',fire,x,2.22,z,.151,.61,.151)
  torches.push(aura(scene,x,2.23,z,0xff6820,2.9))
  if(z==5||z==-11){let l=new T.PointLight(0xff6123,26,8);l.position.set(x-d*.48,2.34,z);scene.add(l)}
 }
 for(let z of [-18,19]){
  let tower=group(town,5*d,0,z)
  mesh(tower,'rod',stone,0,4,0,2,8,2)
  mesh(tower,'spike',roof,0,10,0,2.35,5.5,2.35)
  mesh(tower,'spike',gold,0,12.83,0,.15,1.1,.15)
  for(let j=0;j<6;j++)mesh(tower,'box',dark,0,j*1.33,.01,3.12,.17,3.12)
  mesh(tower,'box',cloth,0,5,-Math.sign(z)*1.83,1.16,4.1,.13)
  mesh(tower,'gem',gold,0,5.5,-Math.sign(z)*1.96,.38,.76,.1)
 }
}
for(let z of [-18,19]){mesh(town,'box',dark,0,2.8,z,7,6,1.3);for(let i=-3;i<=3;i++)mesh(town,'box',stone,i,6,z,.6,.81,1.4)}
for(let j=0;j<76;j++){
 let a=j*2.4,r=26+random()*13,h=6+random()*18
 mesh(town,'spike',roof,Math.sin(a)*r,h/2-2,Math.cos(a)*r,5,h,5)
}
for(let i=0;i<130;i++)mesh(town,'rock',stone,(i%2?1:-1)*(3.85+random()*1.7),.02,random()*32-16,random()*.32,.14,random()*.36)
town.updateMatrixWorld(true)
let batches={}
town.traverse(a=>{if(a.isMesh)(batches[a.geometry.id+'_'+a.material.id]??=[]).push(a)})
for(let list of Object.values(batches)){
 let a=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
 list.forEach((v,i)=>a.setMatrixAt(i,v.matrixWorld));a.castShadow=list[0].castShadow;a.receiveShadow=true;scene.add(a)
}
town.clear()
let portal=group(scene,0,2.38,-17)
for(let radius of [1.8,2.15]){
 let a=new T.Mesh(new T.TorusGeometry(radius,.032,5,64),red);portal.add(a)
}
for(let i=0;i<12;i++)mesh(portal,'gem',fire,1.97*Math.sin(i*.524),1.97*Math.cos(i*.524),0,.085,.19,.085).rotation.z=-i*.524
aura(portal,0,0,0,0xff3215,8)
let glow=new T.PointLight(0xff2200,68,11);glow.position.set(0,2,-15);scene.add(glow)
function actor(monster,boss=false){
 const root=group(scene),body=group(root,0,.93),legs=[],arms=[]
 const armor=monster?(boss?gold:skin):iron,edge=monster?dark:gold
 mesh(body,'rod',dark,0,.06,0,.25,.5,.195)
 mesh(body,'orb',armor,0,.37,0,.34,.36,.226)
 mesh(body,'rod',edge,0,.06,0,.277,.093,.22)
 mesh(body,'gem',edge,0,.402,.218,.14,.21,.045)
 mesh(body,'gem',monster?red:ice,0,.42,.254,.056,.104,.021)
 mesh(body,'orb',dark,0,.83,0,.21,.26,.195)
 mesh(body,'orb',armor,0,.93,0,.226,.177,.22)
 mesh(body,'gem',edge,0,.84,.195,.04,.235,.047)
 for(let d of [-1,1]){
  mesh(body,'box',monster?red:ice,d*.083,.824,.191,.103,.024,.021).rotation.z=d*.18
  mesh(body,'gem',armor,d*.128,.742,.143,.092,.146,.069)
  if(monster)mesh(body,'spike',boss?red:gold,d*.227,1.105,0,.104,.52,.109).rotation.z=-d*.68
  let leg=group(root,d*.151,.91);legs.push(leg)
  mesh(leg,'rod',dark,0,-.221,0,.127,.48,.123)
  mesh(leg,'rod',armor,0,-.612,0,.121,.4,.131)
  mesh(leg,'gem',edge,0,-.449,.102,.127,.158,.095)
  mesh(leg,'orb',dark,0,-.805,.055,.139,.11,.214)
  let arm=group(body,d*.334,.538,0);arms.push(arm)
  mesh(arm,'rod',dark,0,-.243,0,.103,.45,.1)
  mesh(arm,'orb',edge,0,-.042,0,.206,.14,.225)
  mesh(arm,'orb',armor,0,.012,0,.208,.153,.226)
  mesh(arm,'rod',armor,0,-.46,.043,.125,.23,.129).rotation.x=-.3
  mesh(arm,'orb',dark,0,-.62,.105,.106,.12,.113)
  if(monster)for(let k=0;k<3;k++)mesh(arm,'spike',edge,k*.055,-.73,.19,.052,.42,.05).rotation.x=2.3
 }
 let sword=group(arms[0],0,-.62,.129);sword.rotation.x=1.2
 if(!monster){
  mesh(sword,'box',gold,0,.15,0,.51,.077,.081)
  mesh(sword,'gem',silver,0,.77,0,.103,1.016,.043)
  mesh(sword,'box',ice,0,.78,.045,.02,1.1,.02)
  mesh(body,'spike',cloth,0,1.19,-.103,.114,.48,.148).rotation.x=-.8
  mesh(arms[1],'rod',gold,.136,-.41,.054,.4,.091,.52).rotation.z=1.57
  mesh(arms[1],'rod',iron,.19,-.41,.054,.35,.09,.46).rotation.z=1.57
  mesh(arms[1],'gem',gold,.245,-.41,.054,.064,.305,.154)
 }
 let cloak=mesh(body,'box',monster?dark:cloth,0,-.012,-.29,1,1,1);cloak.geometry=new T.PlaneGeometry(.61,1.21,16,10);let cp=cloak.geometry.attributes.position; for(let i=0;i<cp.count;i++){let x=cp.getX(i),y=cp.getY(i);cp.setXYZ(i,x*(1-y*.42),y+.14*Math.abs(x),.044*Math.cos(36*x+y*1.3))}cloak.geometry.computeVertexNormals();cloak.material=cloak.material.clone();cloak.material.side=T.DoubleSide;cloak.rotation.x=.22;root.free=()=>{cloak.material.dispose();cloak.geometry.dispose()}
 mesh(body,'gem',edge,0,.24,-.39,.12,.24,.055)
 root.scale.setScalar(boss?1.66:monster?.87:1)
 root.animate=(t,speed,attack)=>{
  let swing=Math.sin(attack*Math.PI)
  body.position.y=.93+.019*Math.sin(t*3)+speed*.04*Math.abs(Math.sin(t*9))
  body.rotation.y=swing*1.35;body.rotation.x=swing*.31
  legs.forEach((a,i)=>{a.rotation.x=(i?1:-1)*Math.sin(t*10)*speed*.59;arms[i].rotation.x=-a.rotation.x*.69-.27-(i?.2:1.61)*swing})
  cloak.rotation.x=.22+.055*Math.sin(t*4)+speed*.22
 }
 return root
}
let room=new URLSearchParams(location.search).get('sala')
const online=!!room, peers=new Map(),commands=[]
let snapshot=null,received=0,lastSeq=0,connected=false
const key='murilo.darkness.1',player=actor(false),hero=player.position
let save={kills:0,coins:0,rank:1,cycle:1,won:false,...online?{}:JSON.parse(localStorage.getItem(key)||'{}')}
let hp=100,mp=100,auto=false,angle=-.41,zoom=6,clock=0,next=0,healAt=0,burst=-2,cut=-2,last=0,foe,stick=[0,0],drag,ctxSound
const dialog=$('dialog'),keys=new Set()
function persist(){localStorage.setItem(key,JSON.stringify(save))}
function start(){
 hero.set(0,0,12);player.rotation.y=Math.PI
 if(foe){scene.remove(foe.obj);foe.obj.free()}
 foe=null
 if(save.won)return
 let n=save.kills,boss=n===3,max=(boss?185:54+12*n)+18*(save.cycle-1)
 let obj=actor(true,boss);obj.position.set([-1.6,-2,2,0][n],0,[5,0,-6,-13][n])
 foe={obj,max,hp:max,at:0,hit:-2,boss,name:['Vigia da Cinza','Ceifador','Carrasco','Rathor, o Sem-Rosto'][n]}
}
start()
const ring=new T.Mesh(new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({color:0xff9f40,side:T.DoubleSide,transparent:true}))
scene.add(ring);ring.rotation.x=-Math.PI/2
const wave=new T.Mesh(new T.TorusGeometry(1,.035,6,56),ice);scene.add(wave);wave.rotation.x=Math.PI/2
let timeout
function tell(s){$('output').textContent=s;clearTimeout(timeout);timeout=setTimeout(()=>$('output').textContent='',2400)}
document.onpointerdown=()=>ctxSound??=new AudioContext()
function sound(hz){
 if(!ctxSound)return
 let osc=ctxSound.createOscillator(),gain=ctxSound.createGain()
 osc.type='triangle';osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(hz*.28,ctxSound.currentTime+.26)
 gain.gain.value=.18;gain.gain.exponentialRampToValueAtTime(.001,ctxSound.currentTime+.28)
 osc.connect(gain);gain.connect(ctxSound.destination);osc.start();osc.stop(ctxSound.currentTime+.29)
}
function story(){
 dialog.innerHTML='<small>MURILO ARTS　 /　 CAPÍTULO I</small><h1>Eternal Darkness Online</h1><p>O sino de Véspera tocou treze vezes na noite em que Valthor voltou. Na última badalada, os mortos se levantaram e sua irmã, a ferreira Maela, desapareceu.</p><p>'+(save.won?'No elmo de Rathor você encontra um bilhete escrito por Maela. “Eu abri o portão. O que está preso aqui dentro é pior que Valthor.” A primeira relíquia, o Coração de Cinza, agora é sua.':'Na bigorna, uma frase gravada às pressas. “Derrube os três vigias. Tire a chave do peito de Rathor. Não confie na voz do sino.”')+'</p><p>WASD ou controle circular para mover. Arraste a cena para girar. Espaço ataca, Q usa Ruptura e E cura. AUTO persegue e enfrenta os inimigos.</p><button id="back">Voltar</button>'+(save.won?'<button id="again">Nova incursão +1</button>':'')
 $('#back').onclick=()=>dialog.close()
 if(save.won)$('#again').onclick=()=>{if(online){send('again');dialog.close();tell('Aguardando o grupo');return}save.cycle++;save.kills=0;save.won=false;persist();start();hp=mp=100;dialog.close()}
 dialog.showModal()
}
$('#story').onclick=story
$('#forge').onclick=()=>{
 let price=20*save.rank
 dialog.innerHTML='<small>FORJA DE MAELA</small><h1>Lâmina de Véspera</h1><p>Nível '+save.rank+' · '+(12+save.rank*5)+' de dano por corte</p><p>Você tem '+save.coins+' moedas. O reforço acrescenta 5 de dano ao corte e 10 à Ruptura.</p><button id="upgrade">Reforçar · '+price+' ouro</button><button id="back">Voltar</button>'
 $('#upgrade').disabled=save.coins<price
 $('#upgrade').onclick=()=>{if(online){send('upgrade');dialog.close();return}if(save.coins>=price){save.coins-=price;save.rank++;sound(940);persist();dialog.close();tell('Espada reforçada!')}}
 $('#back').onclick=()=>dialog.close();dialog.showModal()
}
const dist=()=>foe?hero.distanceTo(foe.obj.position):Infinity
function fight(skill=false){
 if(online){send(skill?'spell':'strike');return}
 if(!foe||clock<next||dialog.open)return
 if(dist()>(skill?5:2.55)){tell('Aproxime-se ou ative AUTO');return}
 if(skill&&mp<32)return
 player.lookAt(foe.obj.position)
 next=clock+(skill?.91:.58);cut=clock
 if(skill){mp-=32;burst=clock;wave.position.copy(hero);wave.position.y=.38}
 sound(skill?610:186)
 foe.hp-=(12+save.rank*5)*(skill?2:1)
 foe.hit=clock
 if(foe.hp<=0){
  let loot=foe.boss?90:24
  save.coins+=loot;save.kills++;save.won=foe.boss
  persist();tell(foe.name+' caiu · +'+loot+' ouro')
  let pos=hero.clone();start();hero.copy(pos);hp=Math.min(100,hp+20)
  if(save.won){auto=false;story()}
 }
}
function heal(){
 if(online){send('heal');return}
 if(mp>=23&&clock>=healAt&&hp<100){mp-=23;hp=Math.min(100,hp+42);healAt=clock+5;sound(860);tell('Luz de Véspera · +42 PV')}
}
$('#auto').onclick=()=>{if(online){send('auto');return}auto=!auto;sound(440)}
$('#strike').onclick=()=>fight();$('#spell').onclick=()=>fight(true);$('#heal').onclick=heal
onkeydown=e=>{
 if(dialog.open)return
 keys.add(e.code)
 if(e.code==='Space'){e.preventDefault();fight()}
 if(e.code==='KeyQ')fight(true)
 if(e.code==='KeyE')heal()
}
onkeyup=e=>keys.delete(e.code)
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag!=null){angle-=(e.clientX-drag)*.009;drag=e.clientX}}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>zoom=T.MathUtils.clamp(zoom+e.deltaY*.005,4,9)
const pad=$('#pad')
function move(e){
 let r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2,n=Math.max(r.width*.32,Math.hypot(x,z))
 stick=[x/n,z/n];$('#dot').style.transform='translate('+stick[0]*65+'%,'+stick[1]*65+'%)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);move(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
pad.onpointerup=pad.onpointercancel=()=>{stick=[0,0];$('#dot').style.transform=''}
onblur=()=>{keys.clear();pad.onpointerup()}
function tick(dt){
 clock+=dt;mp=Math.min(100,mp+dt*6)
 let a=stick[0]+keys.has('KeyD')-keys.has('KeyA'),b=stick[1]+keys.has('KeyS')-keys.has('KeyW')
 let x=a*Math.cos(angle)+b*Math.sin(angle),z=b*Math.cos(angle)-a*Math.sin(angle)
 if(a||b)auto=false
 if(auto&&foe){
  if(dist()>1.95){x=foe.obj.position.x-hero.x;z=foe.obj.position.z-hero.z}
  else {if(hp<53)heal();fight(mp>=53)}
 }
 let speed=Math.hypot(x,z)
 if(speed>.04){
  hero.x=T.MathUtils.clamp(hero.x+dt*x*4.6/Math.max(1,speed),-3.85,3.85)
  hero.z=T.MathUtils.clamp(hero.z+dt*z*4.6/Math.max(1,speed),-15.5,15)
  player.rotation.y=Math.atan2(x,z)
 }
 player.animate(clock,Math.min(1,speed),Math.min(1,(clock-cut)*2.3))
 ring.visible=!!foe
 if(foe){
  let o=foe.obj,d=dist(),walk=d<5.4&&d>1.75
  if(walk)o.position.lerp(hero,dt*1.52/d)
  o.lookAt(hero)
  if(d>2.25)foe.at=0
  else if(!foe.at)foe.at=clock+1.24
  else if(clock>=foe.at){
   hp-=foe.boss?22:12;sound(94);foe.at=clock+1.6
   if(hp<=0){auto=false;hp=mp=100;start();tell('Você despertou na vila. Tente novamente.');return}
  }
  o.animate(clock,walk?.8:0,foe.at?Math.max(0,(.54-(foe.at-clock))/0.54):0)
  o.rotation.x=-.3*Math.max(0,1-(clock-foe.hit)*4)
  ring.position.copy(o.position);ring.position.y=.028;ring.scale.setScalar(foe.boss?1.12:.72)
  ring.material.color.set(foe.at&&foe.at-clock<.65?0xff2211:0xffb640)
 }
 wave.visible=clock-burst<.5;wave.scale.setScalar((clock-burst)*10+.01)
 portal.rotation.z=clock*.19
 torches.forEach((s,i)=>s.scale.setScalar(2.8+.28*Math.sin(i+clock*12)))
}
function hud(){
 $('#hero').textContent='Cavaleiro · Nv. '+save.rank
 $('#stats').textContent=hp+' PV　 '+Math.floor(mp)+' MP　 '+save.coins+' OURO'
 $('#hp').style.width=hp+'%';$('#mp').style.width=mp+'%'
 $('#chapter').textContent='I　/　VÉSPERA　·　'+save.cycle
 $('#task').textContent=save.won?'Relíquia obtida · Abra o diário':save.kills===3?'Derrote Rathor no portão':'Elimine os vigias　'+save.kills+' / 3'
 $('aside').hidden=!foe
 if(foe){$('#enemy').textContent=foe.name+' · '+Math.ceil(dist())+' m';$('#life').style.width=100*foe.hp/foe.max+'%'}
 $('#auto').classList.toggle('on',auto);$('#auto').disabled=$('#strike').disabled=!foe
 $('#spell').disabled=mp<32||!foe;$('#heal').disabled=mp<23||clock<healAt||hp>=100
}
let acc=0
renderer.setAnimationLoop(ms=>{
 if(document.hidden||ms-last<24)return
 let dt=Math.min(.25,(ms-last)/1000);last=ms
 if(online)networkFrame(dt);else if(!dialog.open){acc+=dt;while(acc>=1/60){tick(1/60);acc-=1/60}}
 let aim=hero.clone();if(foe&&dist()<6)aim.lerp(foe.obj.position,.34)
 let radius=zoom*(camera.aspect<.9?1.23:1),dx=Math.sin(angle),dz=Math.cos(angle)
 if(Math.abs(dx)>.01)radius=Math.min(radius,Math.abs(((dx>0?5.25:-5.25)-aim.x)/dx))
 if(Math.abs(dz)>.01)radius=Math.min(radius,Math.abs(((dz>0?18:-16.7)-aim.z)/dz))
 camera.position.set(aim.x+radius*dx,1.9+radius*.37,aim.z+radius*dz)
 camera.lookAt(aim.x,1.02,aim.z);camera.updateMatrixWorld();labels();hud();renderer.render(scene,camera)
})
if(online)poll();else tell('Siga até o primeiro vigia ou toque em AUTO')

function send(action){if(connected&&commands.length<3)commands.push(action)}
function party(message=''){
 dialog.innerHTML='<small>MURILO ARTS　/　COOPERATIVO</small><h1>Grupo de Véspera</h1><p id="info"></p><p>Até quatro pessoas. O combate continua com os menus abertos. Ouro e melhorias pertencem à sessão. Salas expiram após 30 min sem jogadores ou ao reiniciar o serviço. O modo solo tem progresso separado.</p><div id="share"></div><button id="new">Criar sala</button><button id="close">Fechar</button>'
 $('#info').textContent=message||(online?'Compartilhe o link com os amigos. Qualquer pessoa com o link pode entrar.':'Crie uma sala e envie o link para seus amigos.')
 $('#new').onclick=()=>location.assign('?sala=nova')
 $('#close').onclick=()=>dialog.close()
 if(online){
  $('#new').insertAdjacentHTML('beforebegin','<button id="leave">Voltar ao solo</button>')
  $('#leave').onclick=()=>location.assign(location.pathname)
  if(connected){
   $('#share').innerHTML='<input id="invite" readonly><button id="copy">Copiar convite</button>'
   $('#invite').value=location.href
   $('#copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(location.href);$('#copy').textContent='Link copiado!'}
    catch{$('#invite').select();$('#copy').textContent='Selecione e copie o link'}
   }
  }
 }
 if(!dialog.open)dialog.showModal()
}
$('#party').onclick=()=>party()
const names=['Rubro','Safira','Jade','Âmbar']
const hues=[0x931833,0x265bee,0x198966,0xff920d]
function dress(obj,slot){
 const cape=obj.children[0].children.find(a=>a.geometry?.type==='PlaneGeometry')
 if(cape)cape.material.color.setHex(hues[slot])
}
function receive(d){
 const me=d.players.find(p=>p.slot===d.me)
 if(!snapshot||snapshot.me!==d.me){hero.set(me.x,0,me.z);dress(player,d.me)}
 if(save.kills!==d.kills||save.cycle!==d.cycle){
  const pos=hero.clone()
  save.kills=d.kills;save.cycle=d.cycle;save.won=!d.enemy
  start();hero.copy(pos)
  if(save.won&&!dialog.open)story()
 }
 if(foe&&d.enemy){foe.hp=d.enemy.hp;foe.max=d.enemy.max}
 if(d.seq!==lastSeq&&d.message)tell(d.message)
 lastSeq=d.seq
 if(snapshot&&me.cut!==snapshot.players.find(p=>p.slot===snapshot.me)?.cut)sound(me.cut===me.burst?610:186)
 if(snapshot&&me.hp<hp)sound(94)
 hp=me.hp;mp=d.mp;auto=me.auto;save.coins=d.coins;save.rank=me.rank
 for(let [slot,other] of peers)if(slot===d.me||!d.players.some(p=>p.slot===slot)){
  scene.remove(other.obj);other.obj.free();other.label.remove();peers.delete(slot)
 }
 for(let p of d.players)if(p.slot!==d.me&&!peers.has(p.slot)){
  let obj=actor(false),label=document.createElement('span')
  dress(obj,p.slot);obj.position.set(p.x,0,p.z)
  label.className='tag';document.body.appendChild(label);peers.set(p.slot,{obj,label})
 }
 $('#members').textContent=d.players.map(p=>(p.slot===d.me?'Você · ':'')+names[p.slot]+' '+p.hp+' PV'+(p.ready?' ✓':'')).join('\n')
 $('#party').textContent='Convidar · '+d.players.length+'/4'
 snapshot=d;received=performance.now()
}
async function poll(){
 if(!connected)$('#party').textContent='Conectando…'
 let wait=100
 try{
  let a=stick[0]+keys.has('KeyD')-keys.has('KeyA'),b=stick[1]+keys.has('KeyS')-keys.has('KeyW'),n=Math.max(1,Math.hypot(a,b))
  let x=(a*Math.cos(angle)+b*Math.sin(angle))/n,z=(b*Math.cos(angle)-a*Math.sin(angle))/n
  if(dialog.open||document.hidden)x=z=0
  let response=await fetch('./sync',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(6000),
   body:JSON.stringify({room:room==='nova'?null:room,token:sessionStorage.getItem('ed-'+room),x,z,action:commands.shift()})})
  if(!response.ok)throw Error(response.status)
  let d=await response.json()
  if(d.error){
   connected=false;$('#party').textContent='Grupo indisponível'
   party(d.error==='full'?'Sala cheia. Uma vaga é liberada após 30 segundos de desconexão.':d.error==='expired'?'Esta sala expirou. Crie outra e compartilhe o novo link.':'Servidor lotado. Tente novamente em breve.')
   return
  }
  let created=room==='nova'
  room=d.room;sessionStorage.setItem('ed-'+room,d.token)
  if(created)history.replaceState(null,'','?sala='+room)
  connected=true;receive(d)
  if(created)party('Sua sala está pronta. Copie o convite para jogar com amigos.')
 }catch(err){
  connected=false;commands.length=0;$('#party').textContent='Reconectando…';wait=1200
 }
 setTimeout(poll,document.hidden?1600:wait)
}
function labels(){
 for(let {obj,label} of peers.values()){
  let pos=obj.position.clone();pos.y=2.42;pos.project(camera)
  label.hidden=Math.abs(pos.z)>1||Math.abs(pos.x)>.96||Math.abs(pos.y)>.96
  label.style.left=(pos.x+1)*50+'%';label.style.top=(1-pos.y)*50+'%'
 }
}
function networkFrame(dt){
 if(!snapshot)return
 const d=snapshot,t=d.time+Math.min(350,performance.now()-received),e=d.enemy
 clock=t/1000;healAt=d.healAt/1000
 const follow=(o,p)=>{
  const v=new T.Vector3(p.x,0,p.z),gap=o.position.distanceTo(v)
  o.position.lerp(v,gap>4?1:1-Math.exp(-dt*12))
  return Math.min(1,gap*3)
 }
 wave.visible=false
 for(const p of d.players){
  const remote=peers.get(p.slot),obj=remote?.obj||player
  obj.rotation.y=p.angle
  obj.animate(clock,follow(obj,p),Math.min(1,(t-p.cut)*.0023))
  if(remote)remote.label.textContent=names[p.slot]+' · '+p.hp+' PV'
  if(t-p.burst<500){wave.visible=true;wave.position.copy(obj.position);wave.position.y=.38;wave.scale.setScalar((t-p.burst)*.01+.01)}
 }
 ring.visible=!!e
 if(e&&foe){
  const o=foe.obj,target=d.players.find(p=>p.slot===e.target)
  o.animate(clock,follow(o,e),e.at?T.MathUtils.clamp(1-(e.at-t)/540,0,1):0)
  if(target)o.lookAt(target.x,0,target.z)
  o.rotation.x=-.3*Math.max(0,1-(t-e.hit)*.004)
  ring.position.copy(o.position);ring.position.y=.028;ring.scale.setScalar(foe.boss?1.12:.72)
  ring.material.color.set(e.at&&e.at-t<650?0xff2211:0xffb640)
 }
 portal.rotation.z=clock*.19
 torches.forEach((s,i)=>s.scale.setScalar(2.8+.28*Math.sin(i+clock*12)))
}
