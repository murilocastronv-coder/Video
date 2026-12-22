// Vila Aurora: island, sea, sky, houses and plants. Static scenery is merged or
// instanced and its shade is painted on the ground, so phones draw little.
import * as T from '/darkness/three.js'
import {builder,random,shapes,tube,glowTexture,clearing,clearAt} from './build3d.js'
const noise=`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`
const finish='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>'
// top, horizon, sun colour, sun power, ambient power, fog near, fog far, cloud colour, cloud amount, night
const looks={
 clear:[0x2f8fe0,0xbfe6f5,0xfff0cf,2.7,1.75,30,92,0xffffff,.50,0],
 mist:[0x9fb9b9,0xd3dfd6,0xf4f0dc,1.5,1.95,9,46,0xe9efe9,.75,0],
 rain:[0x4b6078,0x91a5b3,0xcfdcea,1.15,1.65,14,58,0x7d8c9a,.95,.1],
 golden:[0x6d6fb5,0xffc18c,0xffb469,2.8,1.45,24,84,0xffd9ba,.55,.12],
 night:[0x0b1440,0x3c4f8c,0x9db8ff,1.15,1.35,20,78,0x4a5a92,.42,1]
}
const color=n=>new T.Color(n)
const ISLAND=[21.6,25.6]
const shore=(x,z)=>{
 const r=6,a=Math.abs(x)-ISLAND[0]+r,b=Math.abs(z)-ISLAND[1]+r
 return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-r+.55*Math.sin(x*.55+z*.2)+.45*Math.sin(z*.62-x*.3)
}
const crossings=[5,-9,-18]
const onPath=(x,z,pad=0)=>Math.abs(x)<2+pad||(Math.abs(x)<15+pad&&crossings.some(v=>Math.abs(z-v)<1.5+pad))
export function makeScenery(scene,world,{rich=1}={}){
 const rand=random(735),time={value:0},night={value:0},glow=glowTexture()
 const near=(x,z,r)=>world.houses.some(([a,b])=>Math.hypot(x-a,z-b)<r)
 const span=(a,b)=>a+rand()*(b-a)
 function mesh(geometry,material){const m=new T.Mesh(geometry,material);m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);return m}
 const painted=new T.MeshLambertMaterial({vertexColors:true})
 painted.onBeforeCompile=s=>{s.uniforms.clearAt=clearAt;s.fragmentShader='uniform float clearAt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',clearing+'#include <opaque_fragment>')}
 // ---------- plants that sway together ----------
 function swaying(amount,flat=false){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:flat?T.DoubleSide:T.FrontSide})
  m.onBeforeCompile=s=>{
   s.uniforms.uTime=time
   s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 vec2 root=instanceMatrix[3].xz;
 float gust=sin(uTime*1.6+root.x*.42+root.y*.33)+.5*sin(uTime*3.3+root.x*1.1-root.y*.7);
 float bend=${amount.toFixed(3)}*position.y*position.y;
 transformed.x+=gust*bend;transformed.z+=gust*bend*.55;
 #endif`)
   if(flat)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  }
  m.customProgramCacheKey=()=>'sway'+amount+flat
  return m
 }
 const dummy=new T.Object3D(),tint=new T.Color()
 function scatter(geometry,material,items){
  const m=new T.InstancedMesh(geometry,material,items.length)
  items.forEach((v,i)=>{
   dummy.position.set(v.x,v.y||0,v.z);dummy.rotation.set(0,v.r||0,0)
   dummy.scale.set(v.s,v.h||v.s,v.s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
   m.setColorAt(i,tint.set(v.c??0xffffff))
  })
  m.computeBoundingSphere();scene.add(m);return m
 }
 // ---------- where everything stands ----------
 const trees=[[],[],[]]
 function plant(x,z,s){
  const k=rand(),kind=k<.42?0:k<.72?1:2
  trees[kind].push({x,z,s,h:s*span(.92,1.15),r:rand()*6.3,c:[0xffffff,0xf1ffe6,0xfff3e2][Math.floor(rand()*3)]})
 }
 for(let z=-23;z<=23;z+=2.9)for(const side of [-1,1])plant(side*span(18.9,20.2),z+span(-.7,.7),span(.82,1.25))
 for(let x=-16;x<=16;x+=3.1)if(Math.abs(x)>3.4)for(const side of [-1,1])plant(x+span(-.6,.6),side*span(22.7,24),span(.8,1.2))
 // Painted ground: grass, sand, footpaths and baked shade.
 const W=64,H=72,px=rich?22:16,ground=document.createElement('canvas')
 ground.width=W*px;ground.height=H*px
 const g=ground.getContext('2d')
 g.scale(px,px);g.translate(W/2,H/2)
 g.fillStyle='#e9d59c';g.fillRect(-32,-36,W,H)
 function blob(x,z,r,css,sx=1){
  g.save();g.translate(x,z);g.scale(sx,1)
  const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,css);q.addColorStop(1,css.replace(/[\d.]+\)$/,'0)'))
  g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);g.restore()
 }
 function outline(inset){
  g.beginPath()
  for(let i=0;i<=160;i++){
   const a=i/160*Math.PI*2;let lo=0,hi=40
   for(let k=0;k<14;k++){const m=(lo+hi)/2;if(shore(Math.cos(a)*m,Math.sin(a)*m)<-inset)lo=m;else hi=m}
   g.lineTo(Math.cos(a)*lo,Math.sin(a)*lo)
  }
  g.closePath()
 }
 g.save();outline(1.35);g.fillStyle='#b9c46a';g.fill();outline(1.75);g.fillStyle='#6fb052';g.fill();g.clip()
 for(let i=0;i<620;i++)blob(span(-22,22),span(-26,26),span(.6,2.6),['rgba(150,205,88,.34)','rgba(64,140,74,.30)','rgba(189,214,104,.26)','rgba(46,120,82,.24)'][i%4])
 g.restore()
 function road(x,z,w,h){
  for(const [pad,css] of [[.34,'rgba(150,140,82,.55)'],[.12,'#cfae79'],[-.14,'#dec08c']]){
   g.fillStyle=css;g.beginPath()
   const n=60,edge=[]
   for(let i=0;i<=n;i++)edge.push([x-pad+(w+2*pad)*i/n,z-pad+.12*Math.sin(i*1.9+z)])
   for(let i=0;i<=n;i++)edge.push([x+w+pad+.12*Math.sin(i*1.7+x),z-pad+(h+2*pad)*i/n])
   for(let i=n;i>=0;i--)edge.push([x-pad+(w+2*pad)*i/n,z+h+pad+.12*Math.sin(i*2.3+z)])
   for(let i=n;i>=0;i--)edge.push([x-pad+.12*Math.sin(i*2.1+x),z-pad+(h+2*pad)*i/n])
   edge.forEach(p=>g.lineTo(...p));g.closePath();g.fill()
  }
 }
 for(const z of crossings)road(-15,z-1.5,30,3)
 road(-2,-24.4,4,48.8)
 g.fillStyle='#dec08c';for(const z of crossings)g.fillRect(-2.6,z-1.3,5.2,2.6)
 g.beginPath();g.arc(0,5,3.5,0,7);g.fill()
 for(let i=0;i<260;i++){const x=span(-15,15),z=span(-24,24);if(onPath(x,z,-.4))blob(x,z,span(.3,1),i%2?'rgba(166,122,74,.22)':'rgba(255,236,190,.26)')}
 for(const [x,z] of world.houses){blob(x+1.1,z-.7,4.3,'rgba(28,46,60,.62)');blob(x,z,3.4,'rgba(28,46,60,.5)')}
 for(const v of trees.flat())blob(v.x+.7,v.z-.45,1.9*v.s,'rgba(22,52,52,.52)',1.15)
 const map=new T.CanvasTexture(ground);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const land=new T.PlaneGeometry(W,H,64,72);land.rotateX(-Math.PI/2)
 {const p=land.attributes.position
  for(let i=0;i<p.count;i++){const d=shore(p.getX(i),p.getZ(i)),k=T.MathUtils.smoothstep(d,-1.5,4.6);p.setY(i,-2.2*k)}
  land.computeVertexNormals()}
 const soil=new T.MeshLambertMaterial({map})
 soil.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 vGround;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGround=position.xz;')
  s.fragmentShader='varying vec2 vGround;'+noise+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat grit=.6*noise(vGround*5.)+.4*noise(vGround*17.);diffuseColor.rgb*=.84+.32*grit;')
 }
 mesh(land,soil).receiveShadow=true
 // Cobbles as real geometry stay crisp when the camera is close.
 {const slab=new T.CylinderGeometry(.86,1,.09,7,1),items=[]
  slab.computeVertexNormals()
  const lay=(x,z)=>{if(rand()<.82)items.push({x:x+span(-.07,.07),z:z+span(-.07,.07),y:.004,s:span(.21,.29),h:.6,r:rand()*6,c:[0xe6d3ad,0xcdb48c,0xd9c9ac,0xbfa67f,0xd2c3b4][Math.floor(rand()*5)]})}
  const step=rich?.6:.72
  for(let z=-23.6;z<24;z+=step)for(let x=-1.65,k=0;x<=1.66;x+=step,k++)lay(x+(Math.round(z/step)%2?.12:-.12),z)
  for(const v of crossings)for(let x=-14.4;x<14.6;x+=step)if(Math.abs(x)>2)for(let z=v-1.1;z<v+1.2;z+=step)lay(x,z)
  scatter(slab,new T.MeshLambertMaterial(),items).receiveShadow=true}
 // ---------- grass and flowers ----------
 {const blades=new T.BufferGeometry(),p=[],n=[],cc=[],r=random(91)
  const base=color(0x3f8f45),tip=color(0xc4e568)
  for(let i=0;i<5;i++){
   const a=i*1.26+r(),x=Math.cos(a)*.11*r(),z=Math.sin(a)*.11*r(),h=.24+r()*.2,w=.035,lean=.1
   const u=Math.cos(a+1.57)*w,v=Math.sin(a+1.57)*w,mx=x+Math.cos(a)*lean*.4,mz=z+Math.sin(a)*lean*.4
   const q=[[x-u,0,z-v],[x+u,0,z+v],[mx-u*.7,h*.55,mz-v*.7],[mx+u*.7,h*.55,mz+v*.7],[x+Math.cos(a)*lean,h,z+Math.sin(a)*lean]]
   for(const k of [0,1,2,1,3,2,2,3,4]){p.push(...q[k]);n.push(0,1,0);tint.copy(base).lerp(tip,q[k][1]/.4);cc.push(tint.r,tint.g,tint.b)}
  }
  blades.setAttribute('position',new T.Float32BufferAttribute(p,3));blades.setAttribute('normal',new T.Float32BufferAttribute(n,3));blades.setAttribute('color',new T.Float32BufferAttribute(cc,3))
  const items=[],want=[2600,5200,9000][rich]
  for(let i=0;i<want*1.8&&items.length<want;i++){
   const x=span(-20,20),z=span(-24,24)
   if(shore(x,z)>-1.9||onPath(x,z,.26)||near(x,z,2.7)||Math.hypot(x,z-5)<3.6)continue
   items.push({x,z,s:span(.8,1.35),h:span(.7,1.35),r:rand()*6,c:[0xffffff,0xe9ffd0,0xd5f3c8,0xfff6c8][i%4]})
  }
  scatter(blades,swaying(1.1,true),items).receiveShadow=true
  const flower=builder();flower.add(tube([[0,0,0],[.02,.2,0],[0,.36,.02]],.012,.009,3,1),0x4d9448,[0,0,0])
  for(let k=0;k<5;k++){const a=k*1.2566;flower.add('gem',0xffffff,[Math.cos(a)*.066,.37,Math.sin(a)*.066],[.068,.018,.046],[0,-a,.28])}
  flower.add('gem',0xffd24a,[0,.385,0],[.036,.028,.036])
  const beds=[],tones=[0xff7f9d,0xffffff,0xffd257,0xb58cff,0xff9f5e,0x8fd0ff]
  for(let i=0;i<34*(rich+1);i++){
   const x=span(-18,18),z=span(-22,22),tone=tones[i%6]
   for(let k=0;k<5;k++){const u=x+span(-.7,.7),v=z+span(-.7,.7);if(!onPath(u,v,.3)&&!near(u,v,2.6)&&shore(u,v)<-2)beds.push({x:u,z:v,s:span(.75,1.2),r:rand()*6,c:tone})}
  }
  scatter(flower.done(),swaying(.7),beds)}
 // ---------- trees ----------
 function leaves(b,r,at,size,dark,light,count){
  const ball=shapes.low.clone(),p=ball.attributes.position,q=ball.attributes.normal,v=new T.Vector3()
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();q.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(1+.09*Math.sin(v.x*7+at[0]*9)+.08*Math.sin(v.y*6+v.z*5));p.setXYZ(i,v.x,v.y,v.z)}
  ball.boundingBox=null;b.add(ball,dark,at,size,[0,r()*6,0],light)
  for(let i=0;i<count;i++){
   const a=r()*6.283,y=r()*1.7-.7,k=Math.sqrt(Math.max(0,1-y*y));v.set(Math.cos(a)*k,y,Math.sin(a)*k)
   b.add('gem',light,[at[0]+v.x*size[0],at[1]+v.y*size[1],at[2]+v.z*size[2]],[.17,.05,.13],[r()*3,r()*3,r()*3],light)
  }
 }
 const bark=0x6b4636,barkTop=0x9a6b4c
 function roundTree(dark,light,seed){
  const b=builder(),r=random(seed)
  b.add(tube([[0,0,0],[.05,.8,.02],[-.05,1.6,0],[.05,2.4,0]],.27,.13,7,6),bark,[0,0,0],1,[0,0,0],barkTop)
  b.add(tube([[0,1.35,0],[.4,1.8,.1],[.75,2.15,.2]],.1,.05,5,4),barkTop,[0,0,0])
  b.add(tube([[0,1.2,0],[-.4,1.7,-.1],[-.7,2.1,-.1]],.1,.05,5,4),barkTop,[0,0,0])
  for(const a of [0,2.1,4.2])b.add(tube([[0,.16,0],[Math.cos(a)*.24,.07,Math.sin(a)*.24],[Math.cos(a)*.48,-.03,Math.sin(a)*.48]],.1,.04,5,3),bark,[0,0,0])
  for(const [x,y,z,s] of [[0,3.05,0,1.12],[.85,2.6,.25,.82],[-.82,2.55,-.1,.86],[.1,2.5,.8,.78],[-.1,2.55,-.8,.8],[.25,3.7,-.1,.74]])leaves(b,r,[x,y,z],[s,s*.84,s],dark,light,9)
  return b.done()
 }
 function pine(){
  const b=builder();b.add('taper',bark,[0,.5,0],[.2,1.1,.2],[0,0,0],barkTop)
  for(let i=0;i<5;i++){
   const w=1.42-i*.25,h=1.25-i*.1,c=new T.ConeGeometry(1,1,16,1,true),p=c.attributes.position
   for(let j=0;j<p.count;j++)if(p.getY(j)<0){const k=j%2?1.08:.8;p.setX(j,p.getX(j)*k);p.setZ(j,p.getZ(j)*k);p.setY(j,j%2?-.57:-.44)}
   c.computeVertexNormals();b.add(c,[0x1d6f63,0x23806a,0x2b9170,0x3aa378,0x54b985][i],[0,1.25+i*.66,0],[w,h,w],[0,i*.7,0],0x8edc9d)
  }
  return b.done()
 }
 const bush=swaying(.009)
 scatter(roundTree(0x2f8a4c,0xa5dc62,11),bush,trees[0])
 scatter(roundTree(0xdc6f98,0xffd3dd,29),bush,trees[1])
 scatter(pine(),bush,trees[2])
 // ---------- houses ----------
 const homes=builder(),panes=builder(),lamps=[],smoke=[]
 const gable=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-1.98,0),new T.Vector2(1.98,0),new T.Vector2(0,1.9)]),{depth:3.5,bevelEnabled:false})
 const arch=new T.CylinderGeometry(1,1,1,16,1,false,-Math.PI/2,Math.PI);arch.rotateX(-Math.PI/2);arch.computeBoundingBox()
 const beam=0x6a4233,beamTop=0x8a5a43
 world.houses.forEach(([x,z],i)=>{
  const m=new T.Matrix4().makeRotationY(x<0?.45:-.45).setPosition(x,0,z)
  const put=(s,c,at,size,turn,top)=>homes.add(s,c,at,size,turn,top,m)
  const [roof,roofB,trim]=[[0xd2543f,0xef8258,0x2f8f8a],[0x3d72b4,0x6aa6dc,0xd9684e],[0x2c948f,0x5cc7b0,0xe09a3c]][i%3]
  put('box',0x8f8d92,[0,.24,0],[4.2,.5,3.8],undefined,0xb5b1ae)
  for(let k=0;k<17;k++){const s=k%2?1:-1;put('rock',[0xa9a5a6,0xc4bdb3,0x918f98][k%3],[-2+k*.25,.22+.1*s,1.92],[.16,.12,.06],[0,0,k])}
  put('box',0xecd4a6,[0,1.72,0],[4,2.5,3.6],undefined,0xfff3d6)
  put(gable,0xf7e6c0,[0,2.95,-1.75],1,undefined,0xffeecb)
  for(const a of [-1,1]){
   // Overlapping, individually tinted tiles.
   for(let row=0;row<7;row++)for(let k=0;k<8;k++){
    const d=.17+row*.42,t=rand();tint.set(roof).lerp(color(roofB),t*.75)
    put('box',tint.getHex(),[a*(d*.725),5.03-d*.69,-2.1+k*.6],[.47,.1,.57],[0,0,-a*(.76-.1)])
   }
   put('box',beam,[a*1.16,3.86,2.42],[3.25,.2,.12],[0,0,-a*.76],beamTop)
   put('box',beam,[a*1.16,3.86,-2.42],[3.25,.2,.12],[0,0,-a*.76],beamTop)
   for(const b of [-1,1])put('box',beam,[1.95*a,1.68,1.76*b],[.24,2.6,.24],undefined,beamTop)
   put('box',beam,[a*.92,1.6,1.83],[.13,2.3,.1],undefined,beamTop)
   put('box',beam,[a*.72,3.5,1.8],[.12,1.45,.1],[0,0,a*.72],beamTop)
   // Front window, shutters and flowers.
   put('box',beam,[a*1.42,1.78,1.85],[.82,1.05,.12]);panes.add('box',0xffffff,[a*1.42,1.78,1.9],[.64,.87,.08],undefined,0xffffff,m)
   put('box',beamTop,[a*1.42,1.78,1.95],[.05,.9,.05]);put('box',beamTop,[a*1.42,1.78,1.95],[.66,.05,.05])
   for(const q of [-1,1])put('box',trim,[a*1.42+q*.5,1.78,1.91],[.2,1,.06],[0,q*.25,0])
   put('box',0x8a5a43,[a*1.42,1.14,2.02],[.95,.2,.32],undefined,0xa9704f)
   for(let k=0;k<6;k++)put('low',[0xff6f91,0xffd257,0xffffff,0xff9455,0xc18cff,0x5fae58][(k+i)%6],[a*1.42-.38+k*.152,1.3+.04*(k%2),2.04],[.1,.1,.1])
   // Side windows.
   put('box',beam,[a*2.02,1.8,-.4],[.1,.95,.95]);panes.add('box',0xffffff,[a*2.05,1.8,-.4],[.08,.78,.78],undefined,0xffffff,m)
   put('box',beamTop,[a*2.1,1.8,-.4],[.05,.05,.8]);put('box',beamTop,[a*2.1,1.8,-.4],[.05,.8,.05])
  }
  put('box',beam,[0,2.94,1.84],[4.15,.2,.14],undefined,beamTop);put('box',beam,[0,2.94,-1.84],[4.15,.2,.14],undefined,beamTop)
  put('box',beam,[0,5.02,0],[.3,.22,5],undefined,beamTop)
  put('rod',beam,[0,3.72,1.8],[.36,.1,.36],[Math.PI/2,0,0]);panes.add('rod',0xffffff,[0,3.72,1.84],[.27,.08,.27],[Math.PI/2,0,0],0xffffff,m)
  // Arched door with step and lantern.
  put('box',beam,[0,1.1,1.86],[1.2,1.6,.14]);put(arch,beam,[0,1.88,1.86],[.6,.52,.14])
  put('box',trim,[0,1.06,1.92],[.96,1.5,.12]);put(arch,trim,[0,1.8,1.92],[.48,.44,.12])
  for(const k of [-.24,0,.24])put('box',beam,[k,1.2,1.985],[.025,1.7,.02])
  put('low',0xffd36b,[.32,1.05,2.02],.06);put('box',0xb5b1ae,[0,.1,2.3],[1.5,.2,.7],undefined,0xd6d0c6)
  put('box',0x3b3540,[.78,2.2,2],[.05,.05,.34]);put('box',0x3b3540,[.78,2.16,2.16],[.16,.04,.16])
  const at=(a,b,c)=>new T.Vector3(a,b,c).applyMatrix4(m)
  panes.add('box',0xffffff,[.78,2.03,2.16],[.13,.2,.13],undefined,0xffffff,m);lamps.push([at(.78,2.03,2.2),.95])
  lamps.push([at(-1.42,1.8,2.15),1.3],[at(1.42,1.8,2.15),1.3])
  put('box',0x9b6a62,[1.25,4.35,-.9],[.62,1.9,.62],undefined,0xc18e7c);put('box',0x6f4b4b,[1.25,5.32,-.9],[.78,.16,.78])
  smoke.push(at(1.25,5.5,-.9))
  for(let k=0;k<9;k++)put('low',k%3?0x4f9f52:0x82c565,[-2.02+.07*(k%2),.5+k*.27,1.5-.13*(k%3)],[.17,.2,.24])
  put('rod',0x8a5a43,[-1.85,.34,2.35],[.27,.6,.27],undefined,0xb47d57);put('low',0x5fae58,[-1.85,.72,2.35],[.36,.26,.36],undefined,0xa5dc62)
 })
 // Street lamps, fences, crates and signs beside the paths.
 for(const z of [-21,-14.6,-5.2,1.2,9.8,15.6,21])for(const a of [-1,1]){
  const x=a*2.62
  homes.add('taper',0x34303c,[x,.15,z],[.17,.3,.17]);homes.add('rod',0x3f3a48,[x,1.25,z],[.055,2.2,.055])
  homes.add(tube([[0,2.3,0],[-a*.05,2.62,0],[-a*.34,2.62,0]],.04,.035,5,6),0x3f3a48,[x,0,z])
  homes.add('cone',0x34303c,[x-a*.36,2.55,z],[.2,.16,.2]);panes.add('low',0xffffff,[x-a*.36,2.37,z],[.12,.15,.12])
  lamps.push([new T.Vector3(x-a*.36,2.37,z),1.9])
 }
 for(let z=-22;z<22;z+=2)for(const a of [-1,1]){
  homes.add('box',0xd7b384,[a*18.35,.38,z],[.13,.78,.13],undefined,0xf3dcb2)
  for(const y of [.32,.58])homes.add('box',0xe2c497,[a*18.35,y,z+1],[.07,.09,2.02])
 }
 for(const [x,z] of [[4.9,8.2],[-5.3,-11.2],[13.2,-13.6],[-13.4,9.2]]){
  homes.add('box',0xa9744e,[x,.33,z],.66,[0,.3,0],0xcf9a6a);homes.add('box',0x8f5f42,[x+.78,.26,z+.2],.52,[0,-.4,0],0xbd865c)
  homes.add('rod',0x9a5c3d,[x-.6,.42,z-.3],[.3,.84,.3],undefined,0xc78a5b)
 }
 for(let i=0;i<54;i++){
  const a=rand()*6.283;let r=18;while(shore(Math.cos(a)*r,Math.sin(a)*r)<.4)r+=.4
  homes.add('rock',0x7c8590,[Math.cos(a)*r,-.55,Math.sin(a)*r],[span(.35,1),span(.3,.85),span(.35,1)],[rand()*3,rand()*3,0],0xc3ccca)
 }
 // The Tide Bell: a lighthouse on its own rock, straight up the main road.
 {const X=-7,Z=-42,at=(x,y,z)=>[X+x,y,Z+z]
  for(let i=0;i<15;i++){const a=i*2.4,r=.7+i*.34;homes.add('rock',0x56636f,at(Math.cos(a)*r,-.6+(15-i)*.09,Math.sin(a)*r),[2.3,1.6,2.1],[i,i*2,0],0x9fb3aa)}
  for(let i=0;i<6;i++)homes.add(new T.CylinderGeometry(1.55-.13*(i+1),1.55-.13*i,1.9,18),i%2?0xd8574a:0xfff4dd,at(0,2.1+i*1.9,0),1,undefined,i%2?0xea7a5f:0xffffff)
  homes.add('rod',0x4b3b44,at(0,12.6,0),[1.35,.22,1.35]);panes.add('rod',0xffffff,at(0,13.35,0),[.6,1.2,.6])
  for(let i=0;i<6;i++){const a=i*Math.PI/3;homes.add('rod',0x4b3b44,at(Math.cos(a)*.95,13.35,Math.sin(a)*.95),[.06,1.4,.06])}
  homes.add('cone',0x2f6f9b,at(0,14.75,0),[1.45,1.4,1.45],undefined,0x66b2d6);homes.add('low',0xffcf60,at(0,15.6,0),.2)
  homes.add(new T.LatheGeometry([[0,.95],[.28,.92],[.42,.6],[.5,.25],[.74,0]].map(p=>new T.Vector2(...p)),16),0xb98231,at(3.1,3.3,1.2),1.25,undefined,0xffda7c)
  for(const a of [-1,1])homes.add('box',beam,at(3.1+a*1.25,2.6,1.2),[.22,4.6,.22],undefined,beamTop)
  homes.add('box',beam,at(3.1,4.9,1.2),[3.1,.26,.3],undefined,beamTop)
  lamps.push([new T.Vector3(X,13.4,Z),7])
 }
 // Pier, boat and lily pads at the southern beach.
 for(let i=0;i<9;i++)homes.add('box',i%2?0xb98b60:0xa57850,[-9,-.02,25.2+i*.62],[2.2,.12,.55])
 for(let i=0;i<4;i++)for(const a of [-1,1])homes.add('rod',0x7a5640,[-9+a*1.05,-.45,25.6+i*1.5],[.11,1.7,.11],undefined,0xa57850)
 const boat=builder()
 {const hull=new T.SphereGeometry(1,16,8,0,Math.PI*2,Math.PI/2,Math.PI/2)
  boat.add(hull,0x9c4f3b,[0,.25,0],[.8,.62,1.8],undefined,0xe08a5a);boat.add('rod',0xc99a68,[0,.2,0],[.68,.08,1.6])
  boat.add('rod',0x7a5640,[0,1.3,-.2],[.05,2.2,.05])
  const sail=new T.BufferGeometry();sail.setAttribute('position',new T.Float32BufferAttribute([0,.6,0,0,2.3,0,0,.6,1.35, 0,.6,0,0,.6,1.35,0,2.3,0],3));sail.computeVertexNormals();boat.add(sail,0xfff0d6,[0,0,-.15],1,undefined,0xffffff)}
 const skiff=new T.Mesh(boat.done(),painted);scene.add(skiff)
 mesh(homes.done(),painted).receiveShadow=true
 const paneMaterial=new T.MeshBasicMaterial({color:0x9fd4e6,fog:true});paneMaterial.onBeforeCompile=s=>{s.uniforms.clearAt=clearAt;s.fragmentShader='uniform float clearAt;\n'+s.fragmentShader.replace('#include <opaque_fragment>','if(vFogDepth<clearAt)discard;\n#include <opaque_fragment>')};mesh(panes.done(),paneMaterial)
 // ---------- lights, smoke and drifting particles ----------
 function points(list,sizes,material){
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(list.flatMap(v=>[v.x,v.y,v.z]),3));q.setAttribute('size',new T.Float32BufferAttribute(sizes,1))
  const p=new T.Points(q,material);p.frustumCulled=false;scene.add(p);return p
 }
 const scale={value:600}
 const lampMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{map:{value:glow},night,scale,uTime:time},
  vertexShader:'attribute float size;uniform float scale,uTime;varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=(.92+.08*sin(uTime*7.+position.x*9.))*smoothstep(3.5,8.,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=min(260.,size*scale/-p.z);}',
  fragmentShader:'uniform sampler2D map;uniform float night;varying float f;void main(){gl_FragColor=vec4(vec3(1.,.68,.30)*texture2D(map,gl_PointCoord).a*f*night*.58,1.);\n'+finish+'\n}'})
 const lampPoints=points(lamps.map(v=>v[0]),lamps.map(v=>v[1]),lampMaterial)
 const drift=(count,vertex,fragment,extra={},blending=T.NormalBlending)=>points(Array.from({length:count},()=>new T.Vector3(rand(),rand(),rand())),Array(count).fill(1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending,uniforms:{map:{value:glow},uTime:time,night,scale,center:{value:new T.Vector3()},...extra},
  vertexShader:'attribute float size;uniform float uTime,scale,night;uniform vec3 center;varying float a;varying float spin;varying vec3 tone;void main(){vec3 s=position,q;float px;'+vertex+'vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(26.,px*scale/-p.z);}',
  fragmentShader:'uniform sampler2D map;uniform float night;varying float a;varying float spin;varying vec3 tone;void main(){'+fragment+finish+'\n}'}))
 const petals=drift(rich?70:36,
  `float k=fract(s.y-uTime*(.035+.03*s.x));q=vec3(mod(s.x*26.+uTime*.7-center.x,26.)-13.+center.x+.6*sin(uTime+s.z*20.),k*7.,mod(s.z*26.-center.z,26.)-13.+center.z);px=.1;a=smoothstep(0.,.1,k)*(1.-night*.6);spin=uTime*2.+s.x*30.;tone=mix(vec3(1.,.55,.70),vec3(1.,.86,.88),s.z);`,
  'vec2 u=gl_PointCoord-.5;float c=cos(spin),n=sin(spin);u=vec2(c*u.x-n*u.y,n*u.x+c*u.y);float d=length(u*vec2(1.,1.9+.8*sin(spin*1.3)));if(d>.48)discard;gl_FragColor=vec4(tone*(1.-night*.55),a*.95);')
 const flies=drift(rich?60:30,
  `q=vec3(mod(s.x*30.-center.x,30.)-15.+center.x+sin(uTime*.7+s.y*20.),.35+s.y*2.4+.3*sin(uTime*1.1+s.x*30.),mod(s.z*30.-center.z,30.)-15.+center.z+cos(uTime*.6+s.x*20.));px=mix(.10,.3,night);a=(.35+.65*sin(uTime*2.2+s.x*40.)*sin(uTime*2.2+s.x*40.))*mix(.35,1.,night);spin=0.;tone=mix(vec3(1.,.93,.66),vec3(.85,1.,.42),night);`,
  'gl_FragColor=vec4(tone*texture2D(map,gl_PointCoord).a*a,1.);',{},T.AdditiveBlending)
 const puffs=points(smoke.flatMap((v,i)=>Array.from({length:5},(_,k)=>new T.Vector3(v.x,v.y,v.z))),smoke.flatMap((v,i)=>[0,.2,.4,.6,.8].map(k=>k+i*.07)),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:glow},uTime:time,scale,tone:{value:color(0xffffff)}},
  vertexShader:'attribute float size;uniform float uTime,scale;varying float a;void main(){float k=fract(size+uTime*.09);vec3 q=position+vec3(k*1.4+.2*sin(uTime+size*9.),k*2.8,k*.5);a=.42*(1.-k)*smoothstep(0.,.12,k);vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(200.,(.55+k*1.5)*scale/-p.z);}',
  fragmentShader:'uniform sampler2D map;uniform vec3 tone;varying float a;void main(){gl_FragColor=vec4(tone,texture2D(map,gl_PointCoord).a*a);\n'+finish+'\n}'}))
 // Lighthouse beam
 const cone=new T.ConeGeometry(4.2,46,20,1,true);cone.translate(0,-23,0);cone.rotateZ(Math.PI/2)
 const beamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{night},
  vertexShader:'varying float k;void main(){k=abs(position.x)/46.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float night;varying float k;void main(){gl_FragColor=vec4(vec3(1.,.9,.62)*pow(1.-k,2.)*.085*night,1.);\n'+finish+'\n}'})
 const beams=new T.Group();beams.position.set(-7,13.4,-42);for(const a of [0,Math.PI]){const q=new T.Mesh(cone,beamMaterial);q.rotation.y=a;beams.add(q)}scene.add(beams)
 // ---------- sky, sea and mountains ----------
 const sunAt=new T.Vector3(-15,27,10).normalize(),glare=new T.Vector3(-.45,.32,-.83).normalize()
 const sky={top:{value:color(looks.clear[0])},horizon:{value:color(looks.clear[1])},cloud:{value:color(looks.clear[7])},amount:{value:.5},night,uTime:time,sun:{value:color(looks.clear[2])},glare:{value:glare}}
 const dome=new T.Mesh(new T.SphereGeometry(140,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:sky,
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,horizon,cloud,sun,glare;uniform float amount,night,uTime;varying vec3 d;'+noise+`
 float fbm(vec2 p){return .55*noise(p)+.28*noise(p*2.1+3.)+.17*noise(p*4.3+9.);}
 void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 col=mix(horizon,top,pow(min(1.,h*1.55),.62));
 float s=max(dot(v,glare),0.);col+=sun*(.30*pow(s,14.)+.9*smoothstep(.9975,.9984,s))*(1.-.45*amount);
 if(night>.05){vec2 g=v.xz/(v.y+.35)*34.;float r=hash(floor(g));vec2 f=fract(g)-.5;col+=night*step(.93,r)*smoothstep(.16,.0,length(f))*(.55+.45*sin(uTime*2.+r*90.))*smoothstep(.03,.3,h);}
 vec2 p=v.xz/(h+.16)*1.15+vec2(uTime*.012,0.);float n=fbm(p),c=smoothstep(1.-amount*.72,1.12-amount*.55,n+.12)*smoothstep(.01,.16,h);
 col=mix(col,mix(cloud*.80,cloud*1.06,smoothstep(.0,.35,n-fbm(p+vec2(.10,.13))+.17)),c*.9);
 gl_FragColor=vec4(col,1.);\n`+finish+'\n}'}))
 dome.frustumCulled=false;dome.renderOrder=-5;scene.add(dome)
 const sea=new T.Mesh(new T.PlaneGeometry(300,300),new T.ShaderMaterial({uniforms:{...sky,fogNear:{value:30},fogFar:{value:90}},
  vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'uniform vec3 top,horizon,sun,glare;uniform float night,uTime,fogNear,fogFar;varying vec3 w;'+noise+`
 float shore(vec2 p){vec2 q=abs(p)-vec2(${ISLAND[0].toFixed(2)},${ISLAND[1].toFixed(2)})+6.;return length(max(q,0.))+min(max(q.x,q.y),0.)-6.+.55*sin(p.x*.55+p.y*.2)+.45*sin(p.y*.62-p.x*.3);}
 void main(){vec2 p=w.xz;float t=uTime;vec3 v=normalize(cameraPosition-w);float dist=length(cameraPosition-w);
 float a=noise(p*.55+vec2(t*.35,t*.2)),b=noise(p*1.3-vec2(t*.5,-t*.28));vec3 n=normalize(vec3((a-.5)*.55+(b-.5)*.35,1.,(b-.5)*.5+(a-.5)*.3));
 float d=shore(p)+.35*(a-.5);float shallow=exp(-max(d,0.)*.24);
 vec3 deep=mix(vec3(.012,.19,.36),vec3(.008,.035,.13),night),clear=mix(vec3(.10,.66,.66),vec3(.03,.16,.30),night);
 vec3 col=mix(deep,clear,shallow);float fres=pow(1.-max(dot(v,n),0.),3.2);col=mix(col,mix(horizon,top,.35),fres*.72);
 col+=(.10+.10*shallow)*smoothstep(.56,.72,a*b*2.)*mix(horizon,vec3(1.),.4);
 float sp=max(dot(reflect(-v,n),glare),0.);col+=sun*pow(sp,60.)*1.5;
 float wave=sin(d*2.1-t*1.25+a*3.)*.5+.5;float foam=smoothstep(.78,.96,wave)*smoothstep(4.2,.6,d)+smoothstep(1.5,.7,d);foam*=smoothstep(.22,.62,b+.25*shallow);
 col=mix(col,mix(vec3(.96,1.,1.),vec3(.45,.56,.8),night),clamp(foam,0.,1.)*.85);
 col=mix(col,horizon,smoothstep(fogNear,fogFar*1.15,dist));gl_FragColor=vec4(col,1.);\n`+finish+'\n}'}))
 sea.rotation.x=-Math.PI/2;sea.position.y=-.55;scene.add(sea)
 {const b=builder(),r=random(57)
  for(let i=0;i<26;i++){
   const a=i/26*6.283+r()*.12,d=92+r()*26,h=11+r()*15,w=20+r()*14,q=new T.CylinderGeometry(.004,1,1,18,9),p=q.attributes.position
   for(let j=0;j<p.count;j++){const y=p.getY(j)+.5,a=Math.atan2(p.getZ(j),p.getX(j)),k=1+(.20*Math.sin(a*3+i)+.13*Math.sin(a*5+y*7+i*2)+.07*Math.sin(a*9+y*15))*(1-y);p.setX(j,p.getX(j)*k);p.setZ(j,p.getZ(j)*k);p.setY(j,Math.pow(y,1.35)-.5+.03*Math.sin(a*4+y*11+i)*(1-y))}
   q.computeVertexNormals()
   b.add(q,0x3f7f78,[Math.cos(a)*d,h/2-2,Math.sin(a)*d],[w,h,w],[0,r()*6,0],0xf4fbff)
  }
  const ridge=new T.Mesh(b.done(),new T.ShaderMaterial({vertexColors:true,uniforms:{horizon:sky.horizon,night},
   vertexShader:'varying vec3 c,n;varying float y;void main(){c=color;n=normal;y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 horizon;uniform float night;varying vec3 c,n;varying float y;void main(){float l=.55+.62*max(dot(normalize(n),normalize(vec3(-.6,.6,.5))),0.);gl_FragColor=vec4(mix(c*l*mix(1.,.16,night),horizon,mix(.94,.42,smoothstep(-1.,20.,y))),1.);\n'+finish+'\n}'}))
  ridge.frustumCulled=false;scene.add(ridge)}
 // ---------- light ----------
 const sun=new T.DirectionalLight(0xffffff,2.7),ambient=new T.HemisphereLight(0xffffff,0x8fae7a,1.7)
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:70});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0008;sun.shadow.normalBias=.03
 scene.add(sun,sun.target,ambient);scene.fog=new T.Fog(looks.clear[1],30,92)
 let shown=null;const now=Array.from(looks.clear),warm=color(0xffcf7a),day=color(0x9fd4e6),mix=color(0)
 const state=[0,1,2,7].map(k=>color(looks.clear[k]))
 return {looks,
  update(t,dt,climate,x,z,pixels,camera){
   const want=looks[climate]||looks.clear,k=shown===null?1:1-Math.exp(-dt*.8);shown=climate
   ;[0,1,2,7].forEach((n,i)=>state[i].lerp(mix.set(want[n]),k))
   for(const n of [3,4,5,6,8,9])now[n]+=(want[n]-now[n])*k
   time.value=t;night.value=now[9];scale.value=pixels
   sky.top.value.copy(state[0]);sky.horizon.value.copy(state[1]);sky.sun.value.copy(state[2]);sky.cloud.value.copy(state[3]);sky.amount.value=now[8]
   scene.fog.color.copy(state[1]);scene.fog.near=now[5];scene.fog.far=now[6]
   sea.material.uniforms.fogNear.value=now[5];sea.material.uniforms.fogFar.value=now[6]
   sun.color.copy(state[2]);sun.intensity=now[3];ambient.intensity=now[4];ambient.color.set(0xffffff).lerp(state[0],.28+.3*now[9]);ambient.groundColor.set(0x9fb487).lerp(mix.set(0x33406e),now[9])
   sun.position.set(x-15,27,z+10);sun.target.position.set(x,0,z)
   paneMaterial.color.copy(day).lerp(warm,Math.min(1,now[9]*1.2+(climate==='golden'?.6:climate==='rain'?.5:0)))
   lampPoints.visible=now[9]>.04;beams.visible=now[9]>.04;beams.rotation.y=t*.35
   petals.material.uniforms.center.value.set(x,0,z);flies.material.uniforms.center.value.set(x,0,z)
   puffs.material.uniforms.tone.value.copy(state[3]).lerp(mix.set(0xffffff),.4)
   skiff.position.set(-6.7,-.45+.07*Math.sin(t*1.1),28.2);skiff.rotation.set(.03*Math.sin(t*.9),.25+.05*Math.sin(t*.4),.05*Math.sin(t*1.3))
   dome.position.copy(camera.position)
  }}
}
