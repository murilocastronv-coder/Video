import * as T from '/darkness/three.js'
import {makeHero} from './guardian.js'
export const colors=['#45dbec','#96de48','#ff7749','#52986d','#7479f8','#a7eaff','#ffce3c','#f899d4','#9765d6','#db4665']
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,160)
const mobile=matchMedia('(pointer:coarse)').matches
const r=new T.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance',canvas:document.querySelector('#view')})
r.outputColorSpace=T.SRGBColorSpace
r.shadowMap.autoUpdate=false
r.shadowMap.type=T.PCFSoftShadowMap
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
const light=[0xffedc4,0xffe6b9,0xc0cfff,0x92adff,0xffc583,0xffecd4]
// Resolution budget caps actual GPU pixels, regardless of device pixel density.
const presets=[
 {dpr:.70,pixels:320e3,frames:40,mobileShadows:false,desktopShadows:false},
 {dpr:1.00,pixels:540e3,frames:48,mobileShadows:false,desktopShadows:true},
 {dpr:1.32,pixels:940e3,frames:56,mobileShadows:true,desktopShadows:true},
 {dpr:1.80,pixels:1600e3,frames:60,mobileShadows:true,desktopShadows:true}
]
export const defaultQuality=mobile?0:1
let preset=presets[defaultQuality],resolution=1
let frameAverage=0, measured=0, slowWindows=0, fastWindows=0
function resetBudget(){frameAverage=0;measured=0;slowWindows=0;fastWindows=0}
export function quality(n){
 preset=presets[Number(n)]??presets[defaultQuality]
 resolution=1;resetBudget()
 r.shadowMap.enabled=mobile?preset.mobileShadows:preset.desktopShadows
 r.shadowMap.needsUpdate=r.shadowMap.enabled
 resize()
}
function resize(){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 // Avoid setPixelRatio/setSize reallocations when nothing changed.
 const dpr=Math.min(devicePixelRatio||1,preset.dpr,Math.sqrt(preset.pixels/(w*h)))*resolution
 if(r.getPixelRatio()!==dpr)r.setPixelRatio(dpr)
 r.setSize(w,h)
}
function sampleFrame(dt){
 if(dt<=0||dt>350){resetBudget();return}
 frameAverage+=dt;measured++
 if(measured<36)return
 const ms=frameAverage/measured;frameAverage=0;measured=0
 const target=1000/preset.frames
 slowWindows=ms>target*1.48?slowWindows+1:0
 fastWindows=ms<target*1.17?fastWindows+1:0
 if(slowWindows>=2&&resolution>.64){resolution=Math.max(.64,resolution-.12);slowWindows=0;resize()}
 else if(fastWindows>=4&&resolution<1){resolution=Math.min(1,resolution+.08);fastWindows=0;resize()}
}
window.addEventListener('resize',resize)
quality(defaultQuality)
const geo={orb:new T.SphereGeometry(1,16,12),box:new T.BoxGeometry(),cone:new T.ConeGeometry(1,1,8),rock:new T.DodecahedronGeometry(),rod:new T.CylinderGeometry(1,1,1,12),gem:new T.OctahedronGeometry()}
const materials=new Map()
function group(p,x=0,y=0,z=0){
 let g=new T.Group();p.add(g);g.position.set(x,y,z);return g
}
function materialFor(col){
 if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:.76}))
 return materials.get(col)
}
function m(p,shape,col,x,y,z,w,h=w,d=w){
 let a=new T.Mesh(geo[shape],materialFor(col))
 a.position.set(x,y,z);a.scale.set(w,h,d);p.add(a);a.receiveShadow=true;return a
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
 // First use generates compact static batches; skip the tiny geometry in the
 // once-rendered shadow pass and keep terrain out of per-frame matrix updates.
 land.updateMatrixWorld(true)
 const batches=new Map()
 land.traverse(o=>{
  if(!o.isMesh)return
  const p=o.getWorldPosition(new T.Vector3())
  const large=o.scale.y>.20&&o.scale.x>.20&&p.y>.20&&p.y<8&&Math.abs(p.x)<22&&Math.abs(p.z)<26
  const key=o.geometry.id+'-'+o.material.id+'-'+Number(large)
  if(!batches.has(key))batches.set(key,{large,items:[]})
  batches.get(key).items.push(o)
 })
 for(const {large,items} of batches.values()){
  const b=new T.InstancedMesh(items[0].geometry,items[0].material,items.length)
  items.forEach((v,i)=>b.setMatrixAt(i,v.matrixWorld))
  b.castShadow=large;b.receiveShadow=true;b.matrixAutoUpdate=false;scene.add(b)
 }
 land.removeFromParent();land.clear()
 r.shadowMap.needsUpdate=r.shadowMap.enabled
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
 g.walk=(t,v)=>{legs.forEach((l,i)=>{l.rotation.x=(i?1:-1)*Math.sin(t*11)*.69*v;arms[i].rotation.x=-l.rotation.x});body.position.y=.83+Math.sin(t*3)*.016+v*.046*Math.abs(Math.sin(t*11))}
 return g
}
const pupil=new T.MeshBasicMaterial({color:0x101324})
const highlight=new T.MeshBasicMaterial({color:0xfff9dd})
const eyeGeo=new T.SphereGeometry(1,10,7)
const markings={crest:0xffd859}
const species=[
 // Lumiri, Florim, Brasejo, Musgote, Pluvia, Frísio, Faísca, Miral, Vesper, Dracora
 {w:.38,h:.39,d:.49,y:.53,eye:.32,accent:0xb8fdff,shadow:0x16758e},
 {w:.31,h:.33,d:.48,y:.53,eye:.42,accent:0xd9f4a1,shadow:0x32773d},
 {w:.32,h:.39,d:.50,y:.51,eye:.33,accent:0xffd27a,shadow:0xa43c39},
 {w:.55,h:.36,d:.55,y:.39,eye:.43,accent:0xf4cb81,shadow:0x28543f},
 {w:.35,h:.41,d:.53,y:.56,eye:.34,accent:0xa6c8ff,shadow:0x3e48a1},
 {w:.30,h:.37,d:.40,y:.51,eye:.27,accent:0xe9f9ff,shadow:0x4f90bb},
 {w:.33,h:.31,d:.49,y:.47,eye:.40,accent:0xfff39e,shadow:0x76504b},
 {w:.29,h:.39,d:.43,y:.65,eye:.54,accent:0xfce6ff,shadow:0xaa4587},
 {w:.32,h:.36,d:.42,y:.76,eye:.67,accent:0xe5b2ff,shadow:0x53327e},
 {w:.38,h:.43,d:.53,y:.56,eye:.36,accent:0xffbf57,shadow:0x691b4a},
]
const groundShadow = new T.MeshBasicMaterial({color:0x173635,opacity:.22,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
const groundDisc = new T.CircleGeometry(1,14)
function shade(g,w,d) {
 const o=new T.Mesh(groundDisc,groundShadow)
 o.rotation.x=-Math.PI*.5;o.scale.set(w,d,1);o.position.y=.028;g.add(o)
 return o
}
function bead(p,mat,x,y,z,w,h,d){
 const o=new T.Mesh(eyeGeo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
}
function tilted(p,shape,col,x,y,z,w,h,d,az=0,ax=0){
 const o=m(p,shape,col,x,y,z,w,h,d);o.rotation.set(ax,0,az);return o
}
function beast(i){
 const f=species[i],base=colors[i],accent=f.accent,dark=f.shadow,eyes=[],limbs=[],wings=[]
 const g=group(scene),a=group(g,0,f.y),tail=group(a,0,-.015,-f.d*.78)
 g.visible=false
 shade(g,f.w*1.35,f.d*.95)
 const body=(shape,c,x,y,z,w,h,d,rz=0,rx=0)=>tilted(a,shape,c,x,y,z,w,h,d,rz,rx)
 const ears=(d,h=.29,col=accent)=>tilted(a,'cone',col,d*.19,f.h*.99,.19,.12,h,.10,-d*.40)
 const legs=(d,z,r=.13,q=.22)=>{
  const leg=group(a,d*f.w*.62,-f.h*.5,z)
  m(leg,'orb',dark,0,-q*.4,0,r,q,r);m(leg,'orb',accent,0,-q*.9,r*.55,r,.076,r*1.14)
  limbs.push(leg)
 }
 const membrane=(d,offset,c=accent)=>{
  const fin=group(a,d*f.w*.76,.13,-.11)
  const wing=tilted(fin,'gem',c,d*.252,.065,0,.39,.15,.13,d*offset)
  tilted(fin,'gem',dark,d*.338,.095,-.031,.235,.093,.067,d*offset)
  wings.push({fin,d,offset})
  return wing
 }
 body('orb',base,0,0,i===3?-.10:-.065,f.w,f.h,f.d)
 body('orb',accent,0,-f.h*.39,f.d*.62,f.w*.56,f.h*.49,f.d*.38)
 const face=group(a,0,f.h*.46,f.d*.62)
 m(face,'orb',base,0,.026,0,f.w*.71,f.h*.65,f.d*.55)
 if([0,2,4,5,6,9].includes(i))m(face,'orb',accent,0,-.045,.22,f.w*.51,f.h*.26,i===4||i===9?.19:.115)
 if(i===2||i===5||i===6)bead(face,pupil,0,-.004,.321,.037,.021,.022)
 const glass=materialFor(accent)
 for(const d of [-1,1]){
  const eye=group(face,d*f.w*.37,.064,f.d*.43);eye.rotation.y=d*.39;eyes.push(eye)
  bead(eye,pupil,0,0,.002,.078,.099,.039)
  bead(eye,glass,0,-.003,.027,.059,.079,.03)
  const slit=[2,4,6,9].includes(i)
  bead(eye,pupil,0,.006,.052,slit?.023:.040,.059,.023)
  bead(eye,highlight,-.016,.031,.072,.013,.017,.007)
  if(i===0){ears(d,.19,accent).rotation.x=.35;body('gem',accent,d*.38,.015,-.03,.22,.07,.29,d*.32);legs(d,.13,.115,.16)}
  if(i===1){ears(d,.28);body('gem',0x66af4f,d*.294,.15,-.055,.112,.29,.06,-d*.72);legs(d,.23);legs(d,-.30,.12,.19)}
  if(i===2){ears(d,.19,dark);for(let n=0;n<3;n++)body('cone',n%2?dark:base,d*(.253+n*.039),.055+n*.084,.05-n*.08,.11,.26,.12,-d*.8);legs(d,.23);legs(d,-.27)}
  if(i===3){body('rock',0x416b43,d*.245,.19,-.18,.34,.29,.42);for(let n=0;n<3;n++)body('gem',accent,d*(.18+n*.10),.419-n*.06,-.22+n*.04,.076,.109,.063,-d*.21);legs(d,.29,.16,.105);legs(d,-.31,.16,.105)}
  if(i===4){membrane(d,.31,0xb1b5ff);ears(d,.36,dark);body('gem',accent,d*.29,-.15,-.09,.08,.23,.16,d*.66);legs(d,.18,.10,.17)}
  if(i===5){body('orb',accent,d*.14,.55,.16,.108,.334,.084,-d*.30);body('orb',dark,d*.15,.56,.248,.055,.22,.035,-d*.30);legs(d,.07,.137,.17);legs(d,-.23,.161,.14)}
  if(i===6){ears(d,.32,dark);body('gem',accent,d*.27,.08,.021,.076,.18,.031,d*.68);legs(d,.18,.095,.16);legs(d,-.28,.116,.16)}
  if(i===7){membrane(d,.59,0xffbcf3);body('gem',accent,d*.23,.47,.12,.101,.207,.13,-d*.44);body('gem',dark,d*.28,-.055,-.24,.103,.15,.073,d*.31)}
  if(i===8){membrane(d,.74,dark).scale.set(.50,.21,.18);body('cone',accent,d*.21,.48,.12,.123,.35,.103,-d*.28);body('gem',accent,d*.273,-.13,-.14,.074,.19,.088,d*.49)}
  if(i===9){membrane(d,.56,0xcc4c57).scale.set(.45,.22,.20);ears(d,.40,accent);body('cone',dark,d*.25,.325,-.285,.095,.27,.12,-d*.52);legs(d,.27,.15,.19);legs(d,-.26,.15,.20)}
 }
 if(i===0){tilted(tail,'orb',base,0,.022,-.19,.114,.102,.28,0,-.24);tilted(tail,'gem',accent,0,.11,-.406,.24,.087,.20)}
 if(i===1){tilted(tail,'gem',base,0,.13,-.24,.20,.16,.37,0,.33);tilted(tail,'gem',accent,0,.22,-.46,.125,.11,.19)}
 if(i===2){tilted(tail,'orb',dark,0,.09,-.23,.095,.098,.29,0,.40);tilted(tail,'cone',base,0,.235,-.42,.133,.31,.152,-.35,-.65);tilted(tail,'gem',accent,.035,.329,-.48,.081,.17,.073,-.24)}
 if(i===3)tilted(tail,'orb',dark,0,0,-.24,.117,.102,.23)
 if(i===4)for(const d of [-1,1])tilted(tail,'gem',accent,d*.09,.065,-.36,.18,.087,.285,d*.66)
 if(i===5)tilted(tail,'orb',accent,0,.052,-.07,.143,.160,.148)
 if(i===6)for(let k=0;k<3;k++)tilted(tail,'box',k===1?dark:accent,(k%2)*.12,.09+k*.132,-.18-k*.124,.15,.28,.10,k%2?.79:-.74,-.31)
 if(i===7||i===8)for(let k=0;k<3;k++)tilted(tail,'gem',k===1?dark:accent,(k-1)*.12,-.05,-.13-k*.11,.07,.10,.16,k*.49)
 if(i===9){tilted(tail,'orb',dark,0,.03,-.20,.12,.07,.35);tilted(tail,'gem',accent,0,.105,-.485,.11,.088,.16)}
 if([4,7,8,9].includes(i))m(face,'gem',accent,0,.22,.13,.070,.119,.060)
 if(i===3)tilted(a,'gem',base,0,.48,-.235,.123,.153,.143,-.26)
 const evolution=m(a,'gem',markings.crest,0,f.h+f.h*.84+.215,0,.11,.19,.11)
 // Meshes sharing a transform parent remain independently posed by their groups,
 // but same-color material + geometry siblings use one instanced draw.
 function batch(node){
  const childGroups=node.children.filter(o=>o.isGroup)
  const candidates=new Map()
  for(const o of node.children){
   if(!o.isMesh||o===evolution||o.material.transparent||o.children.length)continue
   const key=o.geometry.id+'-'+o.material.id+'-'+o.receiveShadow
   if(!candidates.has(key))candidates.set(key,[])
   candidates.get(key).push(o)
  }
  for(const list of candidates.values()){
   if(list.length<2)continue
   const o=list[0],mesh=new T.InstancedMesh(o.geometry,o.material,list.length)
   list.forEach((part,j)=>{part.updateMatrix();mesh.setMatrixAt(j,part.matrix);part.removeFromParent()})
   mesh.receiveShadow=o.receiveShadow;node.add(mesh)
  }
  childGroups.forEach(batch)
 }
 batch(g)
 g.animate=(t,evolved=false)=>{
  a.position.y=f.y+Math.abs(Math.sin(t*3+i))*(i===7||i===8?.13:.041)
  a.rotation.z=.026*Math.sin(t*2.7+i)
  a.scale.y=1+.022*Math.sin(t*2.5+i)
  const blink=1-.96*Math.pow(Math.max(0,Math.cos(t*1.65+i-2)),125)
  for(const e of eyes)e.scale.y=blink
  for(let n=0;n<limbs.length;n++)limbs[n].rotation.x=.094*Math.sin(t*5+n*2.3)
  for(const {fin,d,offset} of wings){fin.rotation.z=d*(.135*Math.sin(t*4.1)+offset*.23);fin.rotation.x=.171*Math.cos(t*3.1)}
  tail.rotation.y=.118*Math.sin(t*3+i)
  evolution.visible=evolved
  if(evolved)evolution.rotation.y=t*3
 }
 return g
}
const player=makeHero(scene),others=new Map(),animals=[],ally=[]
shade(player,.34,.26)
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
let zoom=6.4,pitch=.305,drag,frame=0,last=0,next=0,data,lastUpdate,initialized=false
const projected=new T.Vector3(),aim=new T.Vector3(),focus=new T.Vector3()
const viewport=new T.Frustum(),viewProjection=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.7)
let labelsAt=0
const canvas=r.domElement
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag){yaw-=(e.clientX-drag[0])*.008;pitch=Math.max(.07,Math.min(1.33,pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY]}}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
export function scale(v){zoom=Math.max(3,Math.min(15,zoom+v))}
canvas.onwheel=e=>scale(e.deltaY*.008)
export function update(d){data=d;lastUpdate=performance.now()}
export function start(world){
 terrain(world)
 let seenAct=-1
 function render(ms){
  frame=0
  if(document.hidden)return
  frame=requestAnimationFrame(render)
  if(!data||ms<next-.6)return
  const elapsed=last?ms-last:0
  const dt=elapsed?Math.min(.1,elapsed/1000):1/40
  last=ms;sampleFrame(elapsed)
  const step=1000/preset.frames
  next=Math.max(next+step,ms-step*.35)
  let {me:p,time,wild,peers}=data,t=ms/1000,b=p.battle,now=time+(ms-lastUpdate)/1000
  const chapter=world.campaign.chapters[p.story.index],act=chapter?.act??5
  if(act!==seenAct){
   seenAct=act
   scene.background.setHex(skies[act]);scene.fog.color.copy(scene.background)
   sun.color.setHex(light[act]);sun.intensity=act===3?1.12:2.1
   ambient.color.setHex(act===3?0xa9bfff:0xfffdff)
  }
  motes.position.y=.35*Math.sin(t*.86);motes.position.x=.5*Math.sin(t*.47)
  signal.visible=chapter?.kind==='visit'&&!p.story.done&&!b
  if(signal.visible){
   signal.position.set(chapter.target[0],.025,chapter.target[1])
   halo.position.y=jewel.position.y=1.5+Math.sin(t*2)*.13
   halo.rotation.y=t; jewel.rotation.y=-t
  }
  crown.visible=!!b?.boss
  if(!initialized){player.position.set(p.x,0,p.z);player.rotation.y=.27;initialized=true}
  function follow(g,x,z){
   let dx=x-g.position.x,dz=z-g.position.z,v=Math.hypot(dx,dz)
   if(v>.04)g.rotation.y=Math.atan2(dx,dz)
   const f=v>6?1:1-Math.exp(-dt*12)
   g.position.x+=dx*f;g.position.z+=dz*f
   if(g.visible)g.walk(t,Math.min(1,v*3),preset.frames)
  }
  follow(player,p.x,p.z)
  for(let q of peers){
   if(!others.has(q.id)){
    let o=guardian(0xce4263);o.position.set(q.x,0,q.z)
    let label=document.createElement('span');label.className='label';document.body.append(label);o.label=label;others.set(q.id,o)
   }
   let o=others.get(q.id)
   bounds.center.set(q.x,1,q.z)
   o.visible=viewport.intersectsSphere(bounds)
   follow(o,q.x,q.z)
   if(o.label.textContent!==q.name)o.label.textContent=q.name
  }
  for(let [id,o] of others)if(!peers.some(v=>v.id===id)){o.label.remove();scene.remove(o);others.delete(id)}
  const {x,z}=player.position
  aim.set(x,1,z)
  let cast=Math.min(1,Math.max(0,(now-p.cast)*2)),jump=Math.sin(cast*Math.PI)
  const buddy=ally[p.active]??(ally[p.active]=beast(p.active))
  for(const a of ally)if(a)a.visible=a===buddy
  buddy.position.set(x-1.13*Math.cos(yaw),jump*.62,z+1.13*Math.sin(yaw))
  buddy.scale.setScalar(p.level>=3?1.12:.84)
  buddy.animate(t,p.level>=3)
  buddy.rotation.y=player.rotation.y
  player.rotation.z=now<p.shield?.42:0
  ring.visible=false;bolt.visible=false
  wild.forEach(([u,v],i)=>{
   const opponent=b?.i===i
   // Keep the battle target and near-canvas creatures; never alter server positions.
   bounds.center.set(u,1,v)
   const visible=(opponent||viewport.intersectsSphere(bounds)||!next)&&p.respawn[i]<=time
   let o=animals[i]
   if(!visible){if(o)o.visible=false;return}
   o??=animals[i]=beast(i)
   o.visible=true;o.scale.setScalar(b?.boss&&opponent?1.55:1)
   o.position.set(u,0,v);o.animate(t)
   o.rotation.y=Math.atan2(x-u,z-v)
   o.rotation.x=0
   if(opponent){
    aim.lerp(focus.set(u,1,v),.45)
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
  camera.lookAt(aim);camera.updateMatrixWorld()
  viewport.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  if(ms>=labelsAt){
   labelsAt=ms+85
   for(const o of others.values()){
    const pos=projected.copy(o.position);pos.y=2.35;pos.project(camera)
    o.label.hidden=!o.visible||Math.abs(pos.z)>1||Math.abs(pos.x)>1.1||Math.abs(pos.y)>1.1
    if(!o.label.hidden){
     o.label.style.left=(pos.x+1)*50+'%';o.label.style.top=(1-pos.y)*50+'%'
    }
   }
  }
  r.render(scene,camera)
 }
 function resume(){
  if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;return}
  if(!frame){last=0;next=0;resetBudget();frame=requestAnimationFrame(render)}
 }
 document.addEventListener('visibilitychange',resume)
 resume()
}
