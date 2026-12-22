import * as T from '/darkness/three.js'
import {makeHero} from './guardian.js'
import {track,receive,advance,stepPose} from './motion.mjs'
import {renderProfile,blocked} from './performance.mjs'
export const colors=['#45dbec','#96de48','#ff7749','#52986d','#7479f8','#a7eaff','#ffce3c','#f899d4','#9765d6','#db4665']
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,160)
const touch=window.matchMedia('(pointer: coarse)').matches,lowPower=(navigator.hardwareConcurrency||8)<=4
const r=new T.WebGLRenderer({antialias:!touch,canvas:document.querySelector('#view')})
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
scene.background=new T.Color(0x9addff)
scene.fog=new T.Fog(0xc3ebf2,19,64)
const sun=new T.DirectionalLight(0xffedc4,2.1)
sun.position.set(-15,27,10)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,far:80})
sun.shadow.mapSize.set(1024,1024)
sun.shadow.bias=-.0006
const ambient=new T.HemisphereLight(0xfffdff,0xd1bb93,1.65)
scene.add(sun,ambient)
const skies=[0x9addff,0x80b6c3,0x8977bf,0x404671,0xffac88,0x8be4f1]
const weatherLook={
 clear:[0x9addff,0xd1efff,2.1,19,64],
 mist:[0xadc4bd,0xadc4bd,1.3,7,31],
 rain:[0x657a90,0x768ba0,1.05,9,38],
 golden:[0xf8a879,0xe7b597,1.8,15,51],
 night:[0x303c69,0x384670,.75,12,43]
}
const personalAura=new T.Mesh(new T.RingGeometry(.62,.73,32),new T.MeshBasicMaterial({color:0xaaeecc,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}))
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
personalAura.rotation.x=-Math.PI/2;personalAura.visible=false;scene.add(personalAura)
const rainGeometry=new T.BufferGeometry(),rainArray=new Float32Array(150*6)
const rainAttribute=new T.BufferAttribute(rainArray,3).setUsage(T.DynamicDrawUsage)
rainGeometry.setAttribute('position',rainAttribute)
const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xafdbff,transparent:true,opacity:.58,depthWrite:false}))
rain.frustumCulled=false;rain.visible=false;scene.add(rain)
const rainSeeds=Array.from({length:150},(_,i)=>[((i*37)%151)/151,((i*73)%151)/151,((i*23)%151)/151])
const light=[0xffedc4,0xffe6b9,0xc0cfff,0x92adff,0xffc583,0xffecd4]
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
const land=group(scene),wood=0x663747,cream=0xffefca,navy=0x22304a,mint=0x22b4b1
let seed=735
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function house(x,z,i){
 let g=group(land,x,0,z),roof=[0xc84a39,0x34659a,0x278892][i%3]
 g.rotation.y=x<0?.45:-.45
 m(g,'box',cream,0,1.58,0,4,3.16,3.6)
 for(let a of [-1,1]){
  m(g,'box',roof,a*1.21,3.78,0,3.05,.29,4.7).rotation.z=-a*.59
  m(g,'box',wood,a*1.21,3.66,0,3.1,.18,4.74).rotation.z=-a*.59
  for(let b of [-1,1])m(g,'box',wood,1.94*a,1.5,1.78*b,.21,3.2,.22)
  m(g,'box',wood,1.29*a,1.62,1.82,.94,1.25,.12)
  m(g,'box',0xffc054,1.29*a,1.62,1.91,.73,1,.09)
  m(g,'box',wood,1.29*a,1.62,2,.08,1,.08)
  m(g,'box',wood,1.29*a,1.62,2,.75,.08,.08)
  m(g,'box',wood,1.29*a,.98,2,.99,.25,.49)
  for(let j=-1;j<=1;j++)m(g,'rock',j?0xe4557c:0xffae33,1.29*a+j*.29,1.17,2.12,.17)
 }
 m(g,'cone',cream,0,3.72,0,2.12,1.44,2.08)
 m(g,'box',wood,0,1,1.84,1.1,2.15,.16)
 m(g,'orb',0xffc756,.33,1,1.95,.088)
 m(g,'box',wood,0,2.95,0,4.2,.2,3.8)
 m(g,'box',0x94545a,1.36,4,-.8,.61,2,.6)
 m(g,'box',wood,1.36,4.96,-.8,.77,.24,.77)
}
function terrain(world){
 world.houses.forEach(([x,z],i)=>house(x,z,i))
 m(land,'box',0x85c869,0,-.55,0,38,1,46)
 m(land,'box',0x34b9d1,0,-1.2,0,120,1,120)
 for(let j=0;j<175;j++)m(land,'box',0x91f5f4,rand()*90-45,-.69,rand()*90-45,rand()*2,.02,.1)
 m(land,'box',0xe8c892,0,-.055,0,4,.038,46)
 for(let z of [5,-9,-18])m(land,'box',0xe8c892,0,-.06,z,30,.04,3)
 for(let j=0;j<110;j++)m(land,'rod',j%3?0xf9dba7:0xd9b481,rand()*3.7-1.85,-.03,rand()*45-22.5,.12+rand()*.28,.018,.14)
 for(let j=0;j<76;j++){
  let a=j*2.4,x=Math.cos(a),z=Math.sin(a),d=35+rand()*22,h=6+rand()*18
  m(land,'cone',j%2?0x6498a0:0x7297aa,x*d,h*.5-2,z*d,9,h,9)
  m(land,'cone',0xf3ffff,x*d,h*.84-1.96,z*d,2.95,h*.33,2.95)
  if(j%3==0)for(let k=0;k<4;k++)m(land,'orb',0xffffff,x*d+k*2,11+rand()*3,z*d,4,2,2)
  let u=j%2?(j%4==1?18:-18):rand()*35-17.5,v=j%2?rand()*44-22:(j%4?22:-22)
  let tree=group(land,u,0,v),s=.6+rand()*.85
  tree.scale.setScalar(s)
  m(tree,'rod',wood,0,1,0,.24,2.7,.24)
  for(let k=0;k<3;k++){
   if(j%3)m(tree,'cone',[0x16786a,0x279b76,0x51be7e][k],0,2+k,0,1.78-k*.27,2.9,1.78-k*.27)
   else m(tree,'rock',[0xe97991,0xf6a3ac,0xffbbba][k],k*.79-.8,2.8+rand(),0,1.67)
  }
 }
 for(let j=0;j<840;j++){
  let x=rand()*36-18,z=rand()*44-22
  if(Math.abs(x)<2.12||[5,-9,-18].some(v=>Math.abs(v-z)<1.6))continue
  m(land,'cone',j%2?0x55ad57:0xb1de5f,x,.085,z,.095,.35,.1).rotation.z=.34
  if(j%3==0)m(land,'rock',[0xffcf3c,0xffffff,0xfc7083][j%5%3],x,.24,z,.095)
 }
 // Batch scenery into shared geometry draws.
 land.updateMatrixWorld(true)
 const batches=new Map(),paint=new T.MeshStandardMaterial({color:0xffffff,roughness:.8})
 land.traverse(o=>{
  if(!o.isMesh)return
  const key=o.geometry.id
  const existing=batches.get(key)
  if(existing)existing.push(o);else batches.set(key,[o])
 })
 // Six shared geometries, one material; colors are stored per instance.
 for(const a of batches.values()){
  const b=new T.InstancedMesh(a[0].geometry,paint,a.length)
  a.forEach((v,i)=>{b.setMatrixAt(i,v.matrixWorld);b.setColorAt(i,v.material.color)})
  b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true;b.computeBoundingSphere()
  b.castShadow=b.receiveShadow=true;scene.add(b)
 }
 land.clear()
}
function guardian(coat){
 let g=group(scene),body=group(g,0,.83),legs=[],arms=[]
 const skin=0xffc29b,hair=0x422739
 m(body,'orb',coat,0,.19,0,.33,.46,.23)
 m(body,'rod',navy,0,-.045,0,.307,.13,.24)
 m(body,'orb',skin,0,.8,0,.345,.39,.336)
 m(body,'orb',hair,0,.99,-.07,.399,.336,.38)
 m(body,'orb',hair,0,.81,-.19,.385,.386,.24)
 m(body,'orb',0xf4493b,0,.51,0,.36,.097,.32)
 m(body,'box',0xffb442,0,.18,-.265,.46,.5,.21)
 m(body,'box',wood,0,.23,-.38,.49,.11,.06)
 m(body,'gem',cream,0,.21,-.428,.09)
 for(let i of [-1,1]){
  m(body,'orb',navy,i*.129,.785,.309,.043,.071,.032)
  m(body,'orb',hair,i*.293,.965,.16,.098,.233,.164).rotation.z=i*.36
  m(body,'orb',hair,i*.118,1.071,.254,.133,.16,.103).rotation.z=i*.48
  let leg=group(g,i*.155,.76),arm=group(body,i*.32,.4)
  m(leg,'rod',navy,0,-.29,0,.124,.59,.13)
  m(leg,'orb',wood,0,-.605,.053,.155,.16,.218)
  m(arm,'orb',coat,0,-.188,0,.123,.291,.136)
  m(arm,'orb',skin,0,-.474,0,.103,.125,.11)
  legs.push(leg);arms.push(arm)
 }
 g.walk=(t,speed,phase)=>{
  let pace=0
  for(let i=0;i<legs.length;i++){
   const step=stepPose(phase,speed,i);pace=step.strength
   legs[i].rotation.x=-2.05*step.stride
   arms[i].rotation.x=step.arm
  }
  body.position.y=.83+.009*Math.sin(t*3)+.025*pace*(1-Math.cos(phase*Math.PI*4))
 }
 return g
}
const pupils=new T.MeshStandardMaterial({color:0x101324,roughness:.16})
const iris=new T.MeshStandardMaterial({color:0x227e90,roughness:.24})
const sphere=new T.SphereGeometry(1,32,24)
const highlight=new T.MeshBasicMaterial({color:0xffffff})
function bead(p,material,x,y,z,w,h,d){
 const o=new T.Mesh(sphere,material);o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
}
function beast(i){
 const eyes=[],fins=[]
 let g=group(scene),a=group(g,0,.61),col=colors[i],accent=[0xff8e80,0xffda49,0xffba39,0xdac26f,0x66dcff,0xe3fcff,0x4c3f56,0xffe6f4,0xa0e7fd,0xffc154][i],feet=[]
 let width=[.61,.48,.48,.69,.65,.49,.43,.48,.44,.55][i]
 const shell=m(a,'orb',col,0,0,0,width,.55,.49);shell.geometry=sphere;shell.material.roughness=.38
 m(a,'orb',cream,0,-.19,.196,width*.8,.339,.33).geometry=sphere
 for(let k of [-1,1]){
  const eye=group(a,k*.21,.074,.445);eyes.push(eye);eye.rotation.y=k*.31
  bead(eye,pupils,0,0,0,.093,.122,.061)
  bead(eye,iris,0,-.007,.019,.081,.105,.054)
  bead(eye,pupils,0,.009,.038,.068,.084,.047)
  bead(eye,highlight,-.022,.052,.079,.019,.021,.012)
  bead(eye,highlight,.021,-.039,.078,.008,.008,.006)
  for(let n=0;n<3;n++){
   const u=.085+.073*n,v=.345-.025*n
   const depth=.49*Math.sqrt(1-(u/width)**2-(v/.55)**2)
   m(a,'orb',cream,k*u,v,depth,.024-.004*n)
  }
  m(a,'orb',0xf68887,k*.309,-.043,.394,.071,.036,.051)
  feet.push(m(a,'orb',accent,k*.231,-.461,.12,.169,.145,.213))
  if([0,4,8,9].includes(i))for(let j=0;j<3;j++)
  {
   const fin=m(a,i===9?'gem':'orb',accent,k*(width+.055),.21-j*.145,-.07,.092,.29+j*.03,.09)
   fins.push([fin,-k*(.72+j*.51)])
   m(fin,'orb',cream,0,.18,.88,.23,.7,.13)
  }
  if([1,3,7].includes(i))m(a,i===7?'gem':'orb',accent,.185*k,.58,0,.156,.39,.144).rotation.z=-k*.67
  if([2,5,6,9].includes(i))m(a,'cone',accent,k*.296,.57,0,.154,i===5?.78:.49,.162).rotation.z=-k*.31
  if(i===4||i===8)m(a,'orb',accent,k*.39,-.22,-.41,.2,.11,.43)
 }
 if(i===3)m(a,'rock',0x4a7961,0,.15,-.21,.69,.55,.41)
 if(i===2||i===6||i===9)m(a,'gem',accent,0,.29,.425,.078,.115,.057)
 const smile=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.068,-.068,.501],[0,-.087,.511],[.068,-.068,.501]].map(p=>new T.Vector3(...p))),12,.007,6),pupils)
 a.add(smile)
 let halo=m(a,'gem',0xffd859,0,1.09,0,.16,.26,.16)
 g.animate=(t,evolved=false)=>{
  eyes.forEach(e=>e.scale.y=1-.96*Math.pow(Math.max(0,Math.cos(t*1.65+i-2)),125))
  fins.forEach(([f,z],n)=>f.rotation.z=z+.085*Math.sin(3*t+n*.53))
  a.scale.y=1+.026*Math.sin(t*2.5+i)
  a.position.y=.615+Math.abs(Math.sin(t*3+i))*(i===8?.35:.089)
  feet.forEach((f,j)=>f.position.z=.12+Math.sin(t*6+j*Math.PI)*.085)
  a.rotation.z=.049*Math.sin(t*3+i);halo.visible=evolved;halo.rotation.y=t*3
 }
 return g
}
const player=makeHero(scene),playerWings=wings(player),others=new Map(),animals=colors.map((_,i)=>beast(i)),ally=colors.map((_,i)=>beast(i))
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
const sparks=new T.BufferGeometry(),pts=[]
for(let i=0;i<185;i++)pts.push(rand()*34-17,rand()*4,rand()*40-20)
sparks.setAttribute('position',new T.Float32BufferAttribute(pts,3))
const motes=new T.Points(sparks,new T.PointsMaterial({color:0xffefb4,size:.055,transparent:true,opacity:.87}))
scene.add(motes)
export let yaw=0
let zoom=6.4,pitch=.305,drag,last=0,data,lastUpdate,drawCost=0
let viewDx=0,viewDz=0,lastPressure=0,pressure=0,control=()=>null
export function movementInput(get){control=get}
let playerMotion=null
const aim=new T.Vector3(),foeAim=new T.Vector3(),projection=new T.Vector3()
const peerMotion=new Map(),npcMotion=new Map(),npcLabels=new Map()
// Three shared draws for the crowd, rather than a full guardian model per NPC.
const crowdSkin=new T.MeshStandardMaterial({color:0xffffff,roughness:.8})
const crowdBody=new T.InstancedMesh(geo.orb,crowdSkin,35*3),crowdLimbs=new T.InstancedMesh(geo.box,crowdSkin,35*4)
for(const batch of [crowdBody,crowdLimbs]){batch.count=0;batch.castShadow=false;batch.receiveShadow=false;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch)}
const poseRoot=new T.Object3D(),posePart=new T.Object3D(),poseMatrix=new T.Matrix4(),npcColor=new T.Color()
const npcCoats=[0x4abf98,0x927cdd,0xd18c45,0x4c9fbc,0xc45c7a]
function crowdPart(batch,idx,col,x,y,z,sx,sy,sz,rot=0){
 posePart.position.set(x,y,z);posePart.scale.set(sx,sy,sz);posePart.rotation.set(rot,0,0);posePart.updateMatrix()
 poseMatrix.multiplyMatrices(poseRoot.matrix,posePart.matrix);batch.setMatrixAt(idx,poseMatrix);batch.setColorAt(idx,npcColor.setHex(col))
}
function renderCrowd(npcs,wild,ms,dt,now){
 let nb=0,nl=0
 const crowd=npcs.map(q=>({q,d:Math.hypot(q.x-player.position.x,q.z-player.position.z)})).filter(a=>a.d<profile.distance).sort((a,b)=>a.d-b.d)
 const labels=new Set()
 for(const [index,{q}] of crowd.entries()){
  const o=npcMotion.get(q.id);if(!o)continue
  const target=q.battle===null?null:wild[q.battle]
  advance(o,ms,dt,target?Math.atan2(target[0]-o.x,target[1]-o.z):null)
  poseRoot.position.set(o.x,0,o.z);poseRoot.rotation.set(0,o.heading,0);poseRoot.updateMatrix()
  const coat=npcCoats[q.color]||npcCoats[0],swing=now-q.cast<.45&&now>=q.cast?Math.sin((now-q.cast)/.45*Math.PI):0
  crowdPart(crowdBody,nb++,coat,0,1.04,0,.32,.43,.22)
  crowdPart(crowdBody,nb++,0xffc29b,0,1.62,0,.29,.32,.285)
  crowdPart(crowdBody,nb++,0x493543,0,1.82,-.045,.32,.21,.3)
  for(const [i,sign] of [-1,1].entries()){
   const step=stepPose(o.phase,o.speed,i)
   crowdPart(crowdLimbs,nl++,0x26374a,sign*.15,.38+step.lift,step.stride,.2,.72,.21,-step.stride*.8)
   crowdPart(crowdLimbs,nl++,coat,sign*.40,.94,.06+(sign===1?swing*.27:0),.18,.54,.2,step.arm+(sign===1?-swing*1.35:0))
  }
  if(index<10){
   let label=npcLabels.get(q.id)
   if(!label){label=document.createElement('span');label.className='label npc-label';document.body.append(label);npcLabels.set(q.id,label)}
   labels.add(q.id);projection.set(o.x,2.1,o.z).project(camera);label.hidden=Math.abs(projection.z)>1||Math.abs(projection.x)>1.2||Math.abs(projection.y)>1.2
   label.style.left=(projection.x+1)*50+'%';label.style.top=(1-projection.y)*50+'%'
   const str='NPC · '+q.name+(q.battle!==null?' ⚔':'');if(label.textContent!==str)label.textContent=str
  }
 }
 for(const [id,label] of npcLabels)if(!labels.has(id)){label.remove();npcLabels.delete(id)}
 crowdBody.count=nb;crowdLimbs.count=nl
 for(const batch of [crowdBody,crowdLimbs]){batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true}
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
 data=d;lastUpdate=stamp
}
export function start(world){
 terrain(world)
 function render(ms){
  requestAnimationFrame(render)
  if(!data||document.hidden||ms-last<(drawCost>20?30:16.1))return
  const started=performance.now()
  const frameTime=last?ms-last:16.7
  let dt=Math.min(.1,frameTime/1000);last=ms
  if(frameTime<150)pressure+=(frameTime-pressure)*.06
  if(choice==='auto'&&ms-lastPressure>4000&&pressure>24&&pixelBoost>.73){
   pixelBoost=Math.max(.72,pixelBoost-.09);resize();lastPressure=ms
  }
  let {me:p,time,wild,peers}=data,t=ms/1000,b=p.battle,now=time+(ms-lastUpdate)/1000
  const chapter=world.campaign.chapters[p.story.index],act=chapter?.act??5
  const climate=data.weather?.id,look=weatherLook[climate]
  scene.background.setHex(look?.[0]??skies[act]);scene.fog.color.setHex(look?.[1]??skies[act])
  scene.fog.near=look?.[3]??19;scene.fog.far=look?.[4]??64
  sun.color.setHex(climate==='golden'?0xffc583:climate==='night'?0x92adff:light[act])
  sun.intensity=look?.[2]??(act===3?1.12:2.1)
  ambient.color.setHex(climate==='night'||climate==='rain'?0xbad1ff:0xfffdff)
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
  motes.position.y=.35*Math.sin(t*.86);motes.position.x=.5*Math.sin(t*.47)
  signal.visible=chapter?.kind==='visit'&&!p.story.done&&!b
  if(signal.visible){
   signal.position.set(chapter.target[0],.025,chapter.target[1])
   halo.position.y=jewel.position.y=1.5+Math.sin(t*2)*.13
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
    let o=guardian(0xce4263);o.wings=wings(o)
    let label=document.createElement('span');label.className='label';document.body.append(label);o.label=label;others.set(q.id,o)
   }
   const o=others.get(q.id),nearby=Math.hypot(q.x-player.position.x,q.z-player.position.z)<profile.distance
   o.visible=nearby;if(!nearby){o.label.hidden=true;continue}
   follow(o,peerMotion.get(q.id));o.wings.show(wingKind(q.badge,q.kit),t)
   const pos=projection.copy(o.position);pos.y=2.35;pos.project(camera)
   o.label.hidden=Math.abs(pos.z)>1||Math.abs(pos.x)>1.2||Math.abs(pos.y)>1.2;o.label.textContent=(q.badge==='tides'?'♛ ':q.badge?'✦ ':'')+q.name
   o.label.style.left=(pos.x+1)*50+'%';o.label.style.top=(1-pos.y)*50+'%'
  }
  for(const [id,motion] of peerMotion)if(!peers.some(v=>v.id===id)){
   const o=others.get(id);if(o){o.label.remove();scene.remove(o);others.delete(id)}peerMotion.delete(id)
  }
  renderCrowd(data.npcs||[],wild,ms,dt,now)
  const {x,z}=player.position;aim.set(x,1,z)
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
  buddy.animate(t,p.level>=3)
  buddy.rotation.y=player.rotation.y
  player.rotation.z+=( (now<p.shield?.42:0)-player.rotation.z)*(1-Math.exp(-dt*15))
  ring.visible=false;bolt.visible=false
  animals.forEach((o,i)=>{
   o.scale.setScalar(b?.boss&&b.i===i?1.55:1)
   const location=wild[i]
   if(!location){o.visible=false;return}
   let [u,v]=location
   o.visible=b?.i===i||(p.respawn[i]<=time&&Math.hypot(x-u,z-v)<profile.distance)
   if(!o.visible)return
   o.position.set(u,0,v);o.animate(t)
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
  let dist=zoom*(b?.boss?1.18:1)*Math.max(1,Math.min(1.95,(b?1.13:.64)/camera.aspect))
  for(let j=.6;j<dist;j+=.25){
   let u=aim.x+j*Math.sin(yaw)*Math.cos(pitch),v=aim.z+j*Math.cos(yaw)*Math.cos(pitch)
   if(aim.y+j*Math.sin(pitch)<5&&world.houses.some(([a,h])=>Math.abs(u-a)<2.62&&Math.abs(v-h)<2.62)){dist=j;break}
  }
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
