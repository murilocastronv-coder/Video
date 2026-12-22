import * as T from '/darkness/three.js'
import {makeHero} from './guardian.js'
import {track,receive,advance,stepPose} from './motion.mjs'
import {renderProfile,blocked} from './performance.mjs'
import {glowTexture,clearAt} from './build3d.js'
import {makeScenery} from './scenery.js'
import {colors,makeBeast,makeCrowd,makeShade,makeEffects} from './creatures.js'
export {colors}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.15,320)
const touch=window.matchMedia('(pointer: coarse)').matches,lowPower=(navigator.hardwareConcurrency||8)<=4
const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',canvas:document.querySelector('#view')})
r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.04
let choice='auto',profile=renderProfile(choice),pixelBoost=1
const viewport={touch,lowPower}
export function quality(n){choice=n;pixelBoost=1;resize()}
function resize(){
 profile=renderProfile(choice,{...viewport,ratio:devicePixelRatio,width:innerWidth,height:innerHeight})
 r.setPixelRatio(profile.ratio*pixelBoost)
 r.shadowMap.enabled=profile.shadows
 r.shadowMap.type=T.PCFSoftShadowMap
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)
}
const wingGold=new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false})
const wingTide=new T.MeshBasicMaterial({color:0x7fdcff,transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false})
const feather=new T.CircleGeometry(1,14)
function wings(parent){
 const g=new T.Group(),sides=[];parent.add(g);g.position.set(0,1.32,-.3);g.visible=false
 for(const k of [-1,1]){
  const side=new T.Group();g.add(side);sides.push([side,k])
  for(const [angle,len] of [[.62,.62],[.12,.54],[-.4,.42]]){
   const f=new T.Mesh(feather,wingGold);f.scale.set(len*.62,.13,1)
   f.position.set(k*Math.cos(angle)*len*.66,Math.sin(angle)*len*.66,-.02);f.rotation.z=k*angle;side.add(f)
  }
 }
 g.show=(kind,t)=>{
  g.visible=!!kind;if(!kind)return
  const paint=kind==='tideWings'?wingTide:wingGold
  for(const [side,k] of sides){side.rotation.y=k*(.32+.2*Math.sin(t*3.2));for(const f of side.children)f.material=paint}
 }
 return g
}
const wingKind=(badge,kit)=>['auroraWings','tideWings'].includes(badge)?badge:kit?'auroraWings':null
const personalAura=new T.Mesh(new T.RingGeometry(.66,.78,40),new T.MeshBasicMaterial({color:0xaaeecc,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}))
personalAura.rotation.x=-Math.PI/2;personalAura.visible=false;scene.add(personalAura)
const rainGeometry=new T.BufferGeometry(),rainArray=new Float32Array(150*6)
const rainAttribute=new T.BufferAttribute(rainArray,3).setUsage(T.DynamicDrawUsage)
rainGeometry.setAttribute('position',rainAttribute)
const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xcfe9ff,transparent:true,opacity:.5,depthWrite:false}))
rain.frustumCulled=false;rain.visible=false;scene.add(rain)
const rainSeeds=Array.from({length:150},(_,i)=>[((i*37)%151)/151,((i*73)%151)/151,((i*23)%151)/151])
window.addEventListener('resize',resize)
quality('auto')
const geo={orb:new T.SphereGeometry(1,16,12),box:new T.BoxGeometry(),cone:new T.ConeGeometry(1,1,8),rock:new T.DodecahedronGeometry(),rod:new T.CylinderGeometry(1,1,1,12),gem:new T.OctahedronGeometry()}
const materials=new Map()
function group(p,x=0,y=0,z=0){
 let g=new T.Group();p.add(g);g.position.set(x,y,z);return g
}
function m(p,shape,col,x,y,z,w,h=w,d=w){
 if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.8}))
 let a=new T.Mesh(geo[shape],materials.get(col))
 a.position.set(x,y,z);a.scale.set(w,h,d);p.add(a);a.castShadow=a.receiveShadow=true;return a
}
const player=makeHero(scene),playerWings=wings(player),others=new Map(),animals=colors.map((_,i)=>makeBeast(scene,i)),ally=colors.map((_,i)=>makeBeast(scene,i))
const glow=glowTexture(),crowdMesh=makeCrowd(scene,47),shade=makeShade(scene,72,glow),effects=makeEffects(scene,glow,camera)
let scenery=null
const ring=new T.Mesh(new T.RingGeometry(.92,1,48),new T.MeshBasicMaterial({color:0xffcc37,side:T.DoubleSide}))
scene.add(ring);ring.rotation.x=-Math.PI/2
const bolt=m(scene,'gem',0xfffdb0,0,0,0,.26)
let portrait=false
document.querySelector('#portrait').onclick=()=>{
 portrait=!portrait
 document.body.classList.toggle('portrait',portrait)
 document.querySelector('#portrait').classList.toggle('on',portrait)
}
const signal=group(scene),seal=new T.Mesh(new T.RingGeometry(1.23,1.36,48),new T.MeshBasicMaterial({color:0xffdd66,side:T.DoubleSide}))
seal.rotation.x=-Math.PI/2;signal.add(seal)
const jewel=m(signal,'gem',0xffd24b,0,1.3,0,.24,.46,.24)
jewel.material=new T.MeshStandardMaterial({color:0xffd986,emissive:0xd6810a})
const halo=new T.Mesh(new T.TorusGeometry(.45,.027,6,36),seal.material)
signal.add(halo)
const conductor=group(scene)
m(conductor,'gem',0xc64075,0,1.35,0,1.28,1.45,1.28)
m(conductor,'gem',0xffd69a,0,1.42,.78,.42,.55,.18)
for(const side of [-1,1])m(conductor,'rock',0x22284b,side*.95,1.22,0,.62,.68,.6)
const checkpoint=new T.Mesh(new T.RingGeometry(.87,1.1,24),new T.MeshBasicMaterial({color:0xff7caa,side:T.DoubleSide,transparent:true,opacity:.8}))
checkpoint.rotation.x=-Math.PI/2;checkpoint.visible=false;scene.add(checkpoint)
const crown=group(scene)
for(let i=0;i<7;i++){
 const a=i*Math.PI*2/7
 m(crown,'gem',0xffce56,.42*Math.cos(a),0,.42*Math.sin(a),.092,.235,.092)
}
export let yaw=0
let zoom=6.4,pitch=.305,drag,last=0,data,lastUpdate,drawCost=0
let viewDx=0,viewDz=0,lastPressure=0,pressure=0,control=()=>null
export function movementInput(get){control=get}
let playerMotion=null
const aim=new T.Vector3(),foeAim=new T.Vector3(),projection=new T.Vector3()
const peerMotion=new Map(),npcMotion=new Map(),npcLabels=new Map()
// Characters right in front of the lens are skipped so they never hide the player.
const blocking=(x,z)=>!portrait&&Math.hypot(x-camera.position.x,z-camera.position.z)<clearAt.value*.92
// Drawn beside the player rather than through them; the server position is unchanged.
function aside(o){
 const dx=o.x-player.position.x,dz=o.z-player.position.z,d=Math.hypot(dx,dz)
 if(d>=1.05)return o
 const u=d>.05?dx/d:1,v=d>.05?dz/d:0
 return {...o,x:player.position.x+u*1.05,z:player.position.z+v*1.05}
}
function renderCrowd(npcs,wild,ms,dt,now){
 const crowd=npcs.map(q=>({q,d:Math.hypot(q.x-player.position.x,q.z-player.position.z)})).filter(a=>a.d<profile.distance).sort((a,b)=>a.d-b.d)
 const labels=new Set()
 for(const [index,{q}] of crowd.entries()){
  const real=npcMotion.get(q.id);if(!real)continue
  const target=q.battle===null?null:wild[q.battle]
  advance(real,ms,dt,target?Math.atan2(target[0]-real.x,target[1]-real.z):null)
  const o=aside(real);if(blocking(o.x,o.z))continue
  const swing=now-q.cast<.45&&now>=q.cast?Math.sin((now-q.cast)/.45*Math.PI):0
  const seed=Number(q.id.slice(4))||index
  crowdMesh.add(o,seed,q.color%5||0,[stepPose(o.phase,o.speed,0),stepPose(o.phase,o.speed,1)],swing,ms/1000)
  shade.add(o.x,o.z,1.25)
  if(index<10){
   let label=npcLabels.get(q.id)
   if(!label){label=document.createElement('span');label.className='label npc-label';document.body.append(label);npcLabels.set(q.id,label)}
   labels.add(q.id);projection.set(o.x,2.1,o.z).project(camera);label.hidden=Math.abs(projection.z)>1||Math.abs(projection.x)>1.2||Math.abs(projection.y)>1.2
   label.style.left=(projection.x+1)*50+'%';label.style.top=(1-projection.y)*50+'%'
   const str='NPC · '+q.name+(q.battle!==null?' ⚔':'');if(label.textContent!==str)label.textContent=str
  }
 }
 for(const [id,label] of npcLabels)if(!labels.has(id)){label.remove();npcLabels.delete(id)}
}
const canvas=r.domElement
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag){yaw-=(e.clientX-drag[0])*.008;pitch=Math.max(.07,Math.min(1.33,pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY]}}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
export function scale(v){zoom=Math.max(3,Math.min(15,zoom+v))}
canvas.onwheel=e=>scale(e.deltaY*.008)
export function update(d){
 const stamp=performance.now(),p=d.me
 if(!playerMotion)playerMotion=track(p.x,p.z,stamp)
 else receive(playerMotion,p.x,p.z,stamp,d.me.seq!==data?.me.seq&&d.me.msg?.startsWith('Vila Aurora • Vida'))
 for(const q of d.peers){
  const motion=peerMotion.get(q.id)
  if(motion)receive(motion,q.x,q.z,stamp)
  else peerMotion.set(q.id,track(q.x,q.z,stamp))
 }
 const seen=new Set()
 for(const q of d.npcs||[]){
  seen.add(q.id);const o=npcMotion.get(q.id)
  if(!o)npcMotion.set(q.id,track(q.x,q.z,stamp))
  else if(q.x!==o.tx||q.z!==o.tz){receive(o,q.x,q.z,stamp);o.duration=350}
 }
 for(const id of npcMotion.keys())if(!seen.has(id))npcMotion.delete(id)
 if(data)impact(data,d)
 data=d;lastUpdate=stamp
}
// Hits, captures and wounds are read from what the server reports.
function impact(old,d){
 const p=d.me,q=old.me,b=q.battle
 if(b){
  const at=old.wild[b.i];if(!at)return
  const [x,z]=at,same=p.battle&&p.battle.i===b.i
  if(same&&p.battle.hp<b.hp){effects.burst(x,.8,z,colors[p.active],16,2.6);effects.number(x,1.75,z,'-'+(b.hp-p.battle.hp),'')}
  if(!same&&p.catches>q.catches){effects.wave(x,z,0x9ff3ff);effects.burst(x,.7,z,0x8ff0ff,46,3.4);effects.number(x,1.9,z,'Vínculo!','bond')}
  else if(!same&&p.wins>q.wins){effects.wave(x,z,0xffd36b);effects.burst(x,.7,z,0xffd257,46,3.8);effects.number(x,1.9,z,'Vitória!','win')}
 }
 if(p.battle&&p.hp<q.hp-3){effects.burst(p.x,1,p.z,0xff5a4a,14,2.2);effects.number(p.x,2.3,p.z,'-'+Math.round(q.hp-p.hp),'hurt')}
}
export function start(world){
 scenery=makeScenery(scene,world,{rich:profile.preset>=2?2:profile.preset?1:0})
 function render(ms){
  requestAnimationFrame(render)
  if(!data||document.hidden||ms-last<(drawCost>20?30:16.1))return
  const started=performance.now()
  const frameTime=last?ms-last:16.7
  let dt=Math.min(.1,frameTime/1000);last=ms
  if(frameTime<150)pressure+=(frameTime-pressure)*.06
  if(choice==='auto'&&ms-lastPressure>2500&&pressure>24&&pixelBoost>.56){
   pixelBoost=Math.max(.55,pixelBoost-.11);resize();lastPressure=ms
  }
  let {me:p,time,wild,peers}=data,t=ms/1000,b=p.battle,now=time+(ms-lastUpdate)/1000
  const chapter=world.campaign.chapters[p.story.index]
  const climate=data.weather?.id
  scenery.update(t,dt,climate,p.x,p.z,r.domElement.height*1.12,camera)
  crowdMesh.begin();shade.begin()
  rain.visible=climate==='rain'
  rainGeometry.setDrawRange(0,profile.rain*2)
  if(rain.visible){
   for(let i=0;i<profile.rain;i++){
    const [u,v,w]=rainSeeds[i],h=8*((w+10000-t*.76)%1),k=i*6
    const x=p.x+(u-.5)*24+(.5-h*.04),z=p.z+(v-.5)*24
    rainArray[k]=x;rainArray[k+1]=h;rainArray[k+2]=z
    rainArray[k+3]=x+.13;rainArray[k+4]=h-.52;rainArray[k+5]=z+.04
   }
   rainAttribute.needsUpdate=true
  }
  signal.visible=chapter?.kind==='visit'&&!p.story.done&&!b
  if(signal.visible){
   signal.position.set(chapter.target[0],.025,chapter.target[1])
   halo.position.y=jewel.position.y=2.75+Math.sin(t*2)*.13
   halo.rotation.y=t; jewel.rotation.y=-t
  }
  crown.visible=!!b?.boss
  const mission=data.liveEvent, mark=mission?.status==='finished'||mission?.status==='complete'?null:mission?.race||mission?.invasion
  checkpoint.visible=!!mark
  if(mark){checkpoint.position.set(mark.x,.04,mark.z);checkpoint.material.opacity=.58+.24*Math.sin(t*5)}
  conductor.visible=!!mission?.invasion&&mission.status!=='complete'
  if(conductor.visible){conductor.position.set(mission.invasion.x,.3*Math.sin(t*2),mission.invasion.z);conductor.rotation.y=t*.7}
  let facing=null
  if(b&&wild[b.i]){
   const [u,v]=wild[b.i]
   facing=Math.atan2(u-playerMotion.x,v-playerMotion.z)
  }
  function follow(g,motion,facing=null){
   advance(motion,ms,dt,facing)
   g.position.set(motion.x,0,motion.z)
   g.rotation.y=motion.heading
   g.walk(t,motion.speed,motion.phase,profile.detail)
  }
  const intent=!b&&!p.auto&&ms-lastUpdate<650?control():null
  if(intent?.active)facing=Math.atan2(intent.x,intent.z)
  const wasX=player.position.x,wasZ=player.position.z
  follow(player,playerMotion,facing)
  // Visual-only walk lead; collision, combat and progress still use server positions.
  const blend=1-Math.exp(-dt*17)
  viewDx+=((intent?.active?intent.x*.52:0)-viewDx)*blend
  viewDz+=((intent?.active?intent.z*.52:0)-viewDz)*blend
  const vx=player.position.x+viewDx,vz=player.position.z+viewDz
  if(!blocked(vx,vz,world.houses))player.position.set(vx,0,vz)
  if(intent?.active&&!b&&playerMotion.speed<.5){
   const delta=Math.min(.15,Math.hypot(player.position.x-wasX,player.position.z-wasZ))
   player.walk(t,Math.min(5,delta/dt),playerMotion.phase+Math.hypot(viewDx,viewDz)/1.9,profile.detail)
  }
  for(const q of peers){
   if(!others.has(q.id)){
    const o=new T.Group();scene.add(o);o.wings=wings(o)
    let label=document.createElement('span');label.className='label';document.body.append(label);o.label=label;others.set(q.id,o)
   }
   const o=others.get(q.id),nearby=Math.hypot(q.x-player.position.x,q.z-player.position.z)<profile.distance
   o.visible=nearby;if(!nearby){o.label.hidden=true;continue}
   const pm=peerMotion.get(q.id);advance(pm,ms,dt);o.position.set(pm.x,0,pm.z);o.rotation.y=pm.heading
   crowdMesh.add(pm,parseInt(q.id.slice(0,4),16)||1,5,[stepPose(pm.phase,pm.speed,0),stepPose(pm.phase,pm.speed,1)],0,t);shade.add(pm.x,pm.z,1.35)
   o.wings.show(wingKind(q.badge,q.kit),t)
   const pos=projection.copy(o.position);pos.y=2.35;pos.project(camera)
   o.label.hidden=Math.abs(pos.z)>1||Math.abs(pos.x)>1.2||Math.abs(pos.y)>1.2;o.label.textContent=(q.badge==='tides'?'♛ ':q.badge?'✦ ':'')+q.name
   o.label.style.left=(pos.x+1)*50+'%';o.label.style.top=(1-pos.y)*50+'%'
  }
  for(const [id,motion] of peerMotion)if(!peers.some(v=>v.id===id)){
   const o=others.get(id);if(o){o.label.remove();scene.remove(o);others.delete(id)}peerMotion.delete(id)
  }
  renderCrowd(data.npcs||[],wild,ms,dt,now)
  crowdMesh.end()
  const {x,z}=player.position;aim.set(x,1,z);shade.add(x,z,1.35)
  const equipped=data.shop?.equipped??data.welcome?.equipped
  playerWings.show(wingKind(equipped,data.welcome?.kit),t)
  personalAura.visible=['aurora','tideRing','sunRing','moonRing','emberRing'].includes(equipped)
  personalAura.material.color.setHex(equipped==='tideRing'?0x67d9ff:equipped==='sunRing'?0xffd26b:equipped==='moonRing'?0xb78dff:equipped==='emberRing'?0xff6a49:0xaaeecc)
  if(personalAura.visible){personalAura.position.set(x,.055,z);personalAura.material.opacity=.56+.2*Math.sin(t*2.7)}
  let cast=Math.min(1,Math.max(0,(now-p.cast)*2)),jump=Math.sin(cast*Math.PI)
  let buddy=ally[p.active]
  ally.forEach((a,i)=>a.visible=i===p.active)
  buddy.position.set(x-1.13*Math.cos(yaw),jump*.62,z+1.13*Math.sin(yaw))
  buddy.scale.setScalar(p.level>=3?1.12:.84)
  buddy.animate(t,p.level>=3);shade.add(buddy.position.x,buddy.position.z,1.25)
  buddy.rotation.y=player.rotation.y
  player.rotation.z+=( (now<p.shield?.42:0)-player.rotation.z)*(1-Math.exp(-dt*15))
  ring.visible=false;bolt.visible=false
  animals.forEach((o,i)=>{
   o.scale.setScalar(b?.boss&&b.i===i?1.55:1)
   const location=wild[i]
   if(!location){o.visible=false;return}
   let [u,v]=location
   o.visible=b?.i===i||(p.respawn[i]<=time&&Math.hypot(x-u,z-v)<profile.distance)
   if(o.visible&&b?.i!==i&&blocking(u,v))o.visible=false
   if(!o.visible)return
   o.position.set(u,0,v);o.animate(t);shade.add(u,v,b?.boss&&b.i===i?2.5:1.6)
   o.rotation.y=Math.atan2(x-u,z-v)
   o.rotation.x=0
   if(b?.i===i){
    aim.lerp(new T.Vector3(u,1,v),.45)
    player.rotation.y=o.rotation.y+Math.PI
    buddy.lookAt(u,buddy.position.y,v)
    let lunge=Math.sin(Math.min(1,(now-b.enemy)*2)*Math.PI)
    o.position.lerp(player.position,.45*lunge)
    o.position.y=.42*lunge
    o.rotation.x=-jump*.45
    if(b.boss){
     crown.position.copy(o.position);crown.position.y+=2.68+Math.sin(t*3)*.07;crown.rotation.y=t
    }
    ring.visible=true;ring.position.set(u,.02,v)
    bolt.visible=cast<1;bolt.position.lerpVectors(buddy.position,o.position,cast);bolt.position.y+=.65
   }
  })
  shade.end();effects.update(dt)
  let dist=zoom*(b?.boss?1.18:1)*Math.max(1,Math.min(1.95,(b?1.13:.64)/camera.aspect))
  for(let j=.6;j<dist;j+=.25){
   let u=aim.x+j*Math.sin(yaw)*Math.cos(pitch),v=aim.z+j*Math.cos(yaw)*Math.cos(pitch)
   if(aim.y+j*Math.sin(pitch)<5&&world.houses.some(([a,h])=>Math.abs(u-a)<2.62&&Math.abs(v-h)<2.62)){dist=j;break}
  }
  clearAt.value=portrait?.5:Math.min(4,dist*.5)
  camera.position.set(aim.x+dist*Math.sin(yaw)*Math.cos(pitch),aim.y+dist*Math.sin(pitch),aim.z+dist*Math.cos(yaw)*Math.cos(pitch))
  if(portrait&&b)document.querySelector('#portrait').click()
  if(portrait){
   aim.set(x,1.74,z)
   const range=Math.max(1.25,.84/camera.aspect)*Math.max(.82,zoom/6.4)
   camera.position.set(x+Math.sin(player.rotation.y+yaw)*range,1.81,z+Math.cos(player.rotation.y+yaw)*range)
  }
  camera.lookAt(aim)
  r.render(scene,camera)
  drawCost+=(performance.now()-started-drawCost)*.08
 }
 requestAnimationFrame(render)
}
