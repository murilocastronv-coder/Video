'use strict';
const T=require('three');
const {createSkyModels}=require('./sky3d_models.cjs');
const {createSkyWorld}=require('./sky3d_world.cjs');
const {createSoftware}=require('./sky3d_software.cjs');

const S=24, baseY=470;
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
const blend=(a,b,t)=>a+(b-a)*t;
const coord=(x,y)=>[x/S,(baseY-y)/S];
function procedural(seed){let s=seed|0;return ()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296;};}
function create(canvas){
 const mobile=matchMedia('(pointer:coarse)').matches;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let renderer;
 try{
  renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance',stencil:false,depth:true,failIfMajorPerformanceCaveat:false});
 }catch{return createSoftware(T,canvas,createSkyModels(T),createSkyWorld(T));}
 const view=canvas.parentElement;
 renderer.domElement.className='sky-webgl';renderer.domElement.setAttribute('aria-hidden','true');
 view.insertBefore(renderer.domElement,view.querySelector('.toast'));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.2;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 let broken=false,loaded=false;
 function fallback(){broken=true;canvas.style.opacity='';renderer.domElement.remove();view.dataset.renderer='2d';}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();},{once:true});
 const scene=new T.Scene();
 const cam=new T.OrthographicCamera(-16,16,12.5,-12.5,.1,230);
 const light=new T.DirectionalLight('#fff0cb',3.4);
 light.castShadow=true;
 light.shadow.mapSize.set(mobile?768:1024,mobile?768:1024);
 light.shadow.bias=-.00043;light.shadow.normalBias=.045;light.shadow.radius=2;
 light.shadow.camera.left=-16;light.shadow.camera.right=16;light.shadow.camera.top=13;light.shadow.camera.bottom=-13;light.shadow.camera.near=.3;light.shadow.camera.far=86;
 const ambient=new T.HemisphereLight('#c6e8ff','#7d678a',2.45);
 const rim=new T.DirectionalLight('#adfaff',1.0);rim.position.set(-11,6,-18);
 scene.add(light,light.target,ambient,rim);
 const fog=new T.FogExp2('#6996b0',.016);
 scene.fog=fog;
 const current=new T.Group();scene.add(current);
 const makers=createSkyModels(T), world=createSkyWorld(T);

 const actors=new Map();
 function getActor(who,hero){
  const k=who+hero;if(actors.has(k))return actors.get(k);
  const a=hero?makers.createPipo():makers.createLina();
  a.traverse(o=>{if(o.isMesh){o.castShadow=who==='me'&&o.material?.transparent!==true;o.receiveShadow=true;}});
  a.visible=false;actors.set(k,a);scene.add(a);return a;
 }
 getActor('me',0);getActor('me',1);
 const contactCanvas=document.createElement('canvas');contactCanvas.width=128;contactCanvas.height=128;
 const sc=contactCanvas.getContext('2d');const dark=sc.createRadialGradient(64,64,3,64,64,60);
 dark.addColorStop(0,'rgba(9,17,29,.63)');dark.addColorStop(.33,'rgba(14,22,32,.42)');dark.addColorStop(1,'rgba(10,18,31,0)');
 sc.fillStyle=dark;sc.fillRect(0,0,128,128);
 const shadowTex=new T.CanvasTexture(contactCanvas);
 const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,opacity:.8});
 const contact=new T.Mesh(new T.PlaneGeometry(3.2,2.1),shadowMat);contact.rotation.x=-Math.PI/2;scene.add(contact);
 const peerContact=new T.Mesh(contact.geometry,shadowMat.clone());peerContact.rotation.x=contact.rotation.x;peerContact.material.opacity=.55;scene.add(peerContact);

 const sky=document.createElement('canvas');sky.width=512;sky.height=512;
 const skyTex=new T.CanvasTexture(sky);skyTex.colorSpace=T.SRGBColorSpace;
 scene.background=skyTex;
 const cloudTex=(()=>{
  const w=256,d=new Uint8Array(w*w*4),R=procedural(3153), grid=Array.from({length:64*64},()=>R());
  const samp=(x,y,f)=>{x*=f;y*=f;const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy;
    return blend(blend(grid[(iy&63)*64+(ix&63)],grid[(iy&63)*64+((ix+1)&63)],a),blend(grid[((iy+1)&63)*64+(ix&63)],grid[((iy+1)&63)*64+((ix+1)&63)],a),b);};
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const X=(x+.5)/w,Y=(y+.5)/w;let blob=0;
   for(const [a,b,c,e] of [[.25,.55,.19,.16],[.45,.45,.27,.25],[.64,.52,.24,.20],[.79,.61,.15,.13],[.52,.62,.34,.12]])blob=Math.max(blob,1-Math.hypot((X-a)/c,(Y-b)/e));
   const variation=(samp(X,Y,7)-.46)*.37+(samp(X,Y,23)-.47)*.19+(samp(X,Y,59)-.45)*.13;
   const envelope=clamp(Math.min(X,1-X,Y,1-Y)*17,0,1);
   const v=clamp((blob+variation)*1.62,0,1)*envelope,A=(y*w+x)*4;
   const c=clamp(222+35*(1-Y)+17*variation,204,255);
   d[A]=clamp(c+6,0,255);d[A+1]=c;d[A+2]=clamp(c+10,0,255);d[A+3]=255*v;
  }
  const tex=new T.DataTexture(d,w,w,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
 })();
 const clouds=[];
 const bg=new T.Group();scene.add(bg);
 const cloudMat=new T.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,opacity:.30,toneMapped:false});
 const rand=procedural(270);
 for(let i=0;i<32;i++){
  const m=cloudMat.clone();m.opacity=.19+rand()*.41;
  const s=new T.Sprite(m);s.scale.set(15+rand()*22,6+rand()*9,1);
  const band=i%4;
  const x=(i*8+rand()*10),y=-11+band*6.4+rand()*4,z=-8-band*9-rand()*12;
  s.position.set(x,y,z);bg.add(s);clouds.push({s,x,y,z,band});
 }
 const farIsles=[];
 const farRock=new T.IcosahedronGeometry(1,2), farGrass=new T.SphereGeometry(1,15,7);
 const deepMat=new T.MeshStandardMaterial({color:'#3c607e',roughness:1}), canopy=new T.MeshStandardMaterial({color:'#5aa69d',roughness:.96});
 const farRand=procedural(3198);
 for(let i=0;i<12;i++){
  const width=3+farRand()*5,lower=2+farRand()*4,depth=2+farRand()*3,a=new T.Group();
  const r=new T.Mesh(farRock,deepMat);r.scale.set(width,lower,depth);r.position.y=-lower*.35;a.add(r);
  const top=new T.Mesh(farGrass,canopy);top.scale.set(width*.9,.4+farRand()*.9,depth*.9);top.position.y=lower*.44;a.add(top);
  a.rotation.y=farRand()*Math.PI;
  const x=i*15,y=-9+farRand()*11,z=-26-farRand()*24;
  a.position.set(x,y,z);bg.add(a);farIsles.push({a,x,y,z});
 }
 const orbit=new T.PointLight('#4ffad9',11,14,2);scene.add(orbit);
 const itemGroup=new T.Group();scene.add(itemGroup);
 const items=[],hazards=[],trail=new T.Group();scene.add(trail);
 const crystal=new T.OctahedronGeometry(1,0),ringGeo=new T.TorusGeometry(.78,.021,7,30);
 const ringMat=new T.MeshBasicMaterial({color:'#b8fff6',transparent:true,opacity:.52,depthWrite:false});
 const cellMat=new T.MeshStandardMaterial({color:'#ffd28d',emissive:'#ff943a',emissiveIntensity:.75,roughness:.24,metalness:.18});
 const sparkMat=new T.MeshStandardMaterial({color:'#a7fff5',emissive:'#3bcadd',emissiveIntensity:1.04,roughness:.3,metalness:.15});
 const hullGeo=new T.SphereGeometry(1,14,9), eyeGeo=new T.SphereGeometry(1,11,8);
 const hullMat=new T.MeshStandardMaterial({color:'#60234a',metalness:.6,roughness:.34});
 const eyesMat=new T.MeshStandardMaterial({color:'#ffe2a4',emissive:'#ff5573',emissiveIntensity:1.9,roughness:.25});
 const armMat=new T.MeshStandardMaterial({color:'#ab939c',metalness:.65,roughness:.32});
 const lineGeo=new T.BufferGeometry();const lineArr=new Float32Array(6);lineGeo.setAttribute('position',new T.BufferAttribute(lineArr,3));
 const line=new T.Line(lineGeo,new T.LineBasicMaterial({color:'#b1ffe5',transparent:true,opacity:.92}));line.frustumCulled=false;scene.add(line);
 const grappler=new T.Mesh(new T.CylinderGeometry(.036,.036,1,7),new T.MeshBasicMaterial({color:'#63ffd7'}));grappler.frustumCulled=false;scene.add(grappler);
 const particleGeo=new T.SphereGeometry(.07,6,5);
 const particleMat=new T.MeshBasicMaterial({color:'#fff1ad'});
 const glow=new T.InstancedMesh(particleGeo,particleMat,150);glow.count=0;glow.frustumCulled=false;scene.add(glow);
 const stamp=new T.Object3D(),col=new T.Color(),up=new T.Vector3(0,1,0),direction=new T.Vector3();
 let level=0,levelMesh=null,px=0,pw=0,ph=0;
 let frameAvg=17,slow=0,lastDraw=0,dpr=0;
 const limitDpr=mobile?1.45:1.8;
 function resize(){
  const wanted=Math.min(devicePixelRatio||1,limitDpr,slow>50?1.06:9);
  const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);if(w===pw&&h===ph&&dpr===wanted)return;
  pw=w;ph=h;dpr=wanted;renderer.setPixelRatio(dpr);renderer.setSize(pw,ph,true);
 }
 function backdrop(stage){
  const g=sky.getContext('2d'),[night,dusk,dawn,grass,rock]=stage.theme;
  const grad=g.createLinearGradient(0,0,0,512);grad.addColorStop(0,night);grad.addColorStop(.56,dusk);grad.addColorStop(.88,dawn);grad.addColorStop(1,rock);
  g.fillStyle=grad;g.fillRect(0,0,512,512);
  const x=385,y=145;const sun=g.createRadialGradient(x,y,5,x,y,119);
  sun.addColorStop(0,'#fff8df');sun.addColorStop(.135,'#fff4d8ec');sun.addColorStop(.37,'#ffeaca72');sun.addColorStop(1,'#ffecb700');
  g.fillStyle=sun;g.fillRect(0,0,512,512);
  const rand=procedural(stage.world*9871+912);
  for(let i=0;i<320;i++){g.fillStyle='rgba(236,245,255,'+(rand()*.13)+')';const j=rand()*512,k=rand()*512,r=rand()*1.25;g.fillRect(j,k,r,r);}
  skyTex.needsUpdate=true;
  const duskColor=new T.Color(dusk),fogColor=duskColor.clone().lerp(new T.Color(dawn),.27);
  fog.color.copy(fogColor);deepMat.color.set(rock).lerp(fogColor,.28);canopy.color.set(grass).lerp(fogColor,.33);
  for(const a of clouds){a.s.material.color.set(dawn).lerp(new T.Color('#ffffff'),.62);}
  light.color.set(dawn).lerp(new T.Color('#fff5d5'),.54);rim.color.set(grass).lerp(new T.Color('#ddeeff'),.56);
 }
 function detach(){
  if(!levelMesh)return;current.remove(levelMesh);
  if(world.dispose){world.dispose(levelMesh);return;}
  const geometry=new Set(),mats=new Set(),textures=new Set();
  levelMesh.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
  geometry.forEach(v=>v.dispose());mats.forEach(v=>v.dispose());textures.forEach(v=>v.dispose());
 }
 function makeItem(it){
  const a=new T.Group(),[x,y]=coord(it.x,it.y);
  a.position.set(x,y,.23);
  const m=new T.Mesh(crystal,it.cell?cellMat:sparkMat);m.scale.setScalar(it.cell ? .57 : .28);m.scale.y*=1.33;a.add(m);
  if(it.cell){const r=new T.Mesh(ringGeo,ringMat);r.rotation.x=Math.PI*.35;a.add(r);}
  itemGroup.add(a);items.push({a,m,it,base:y});
 }
 function makeHazard(h){
  const a=new T.Group(),n=h.boss?1.35:1;
  const hull=new T.Mesh(hullGeo,hullMat);hull.scale.set(.74*n,.42*n,.55*n);a.add(hull);
  const eye=new T.Mesh(eyeGeo,eyesMat);eye.position.set(.13*n,.01*n,.50*n);eye.scale.set(.27*n,.21*n,.12*n);a.add(eye);
  for(const d of [-1,1]){const m=new T.Mesh(eyeGeo,armMat);m.position.set(d*.68*n,.05*n,0);m.rotation.z=d*.22;m.scale.set(.43*n,.095*n,.27*n);a.add(m);}
  itemGroup.add(a);hazards.push({a,h});
 }
 function setStage(stage){
  detach();itemGroup.clear();items.length=0;hazards.length=0;level=stage.ch;
  backdrop(stage);
  levelMesh=world.createStage(stage);if(!levelMesh?.isObject3D)throw Error('geometry');
  current.add(levelMesh);
  stage.items.forEach(makeItem);stage.hazards.forEach(makeHazard);
 }
 function actor(who,p,tm){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)){for(const [k,a] of actors)if(k.startsWith(who))a.visible=false;return;}
  const hero=p.hero===1?1:0,a=getActor(who,hero);const alt=actors.get(who+(1-hero));if(alt)alt.visible=false;
  a.visible=!(who==='me'&&p.inv>0&&Math.floor(tm*14)%2>0);
  const [x,y]=coord(p.x,p.y);if(who==='peer'){if(!a.userData.previous||Math.abs(x-a.position.x)>7||Math.abs(y-a.position.y)>5){a.position.set(x,y,-.55);a.userData.previous=true;}else{a.position.x=blend(a.position.x,x,.37);a.position.y=blend(a.position.y,y,.37);}}
  else a.position.set(x,y,.36);
  const target=(p.face===-1?-1:1)*(hero ? .82 : 1.02);
  a.rotation.y=blend(a.rotation.y,target,.24);
  makers.pose(a,p,tm);
 }
 function plate(mesh,p,stage,z){
  if(!p||!Number.isFinite(p.x)){mesh.visible=false;return;}
  const a=stage.platforms.find(q=>p.x>=q.x&&p.x<=q.x+q.w&&p.y<=q.y+17);
  if(!a){mesh.visible=false;return;}
  const delta=a.y-p.y;mesh.visible=delta<105;mesh.position.set(p.x/S,(baseY-a.y)/S+.042,z);
  mesh.scale.setScalar(clamp(1+delta*.011,1,2.1));mesh.material.opacity=clamp(.65-delta*.005,0,.68);
 }
 function draw(w,h,state,t){
  if(broken)return false;
  try{
   const ms=performance.now();if(lastDraw&&ms-lastDraw<125){frameAvg=blend(frameAvg,ms-lastDraw,.014);slow=clamp(slow+(frameAvg>28?1:-.42),0,100);}lastDraw=ms;
   resize();if(level!==state.stage.ch)setStage(state.stage);
   px=(state.cam+w*.5)/S;const cy=(baseY-h*.50)/S;
   const hw=w/(2*S),hh=h/(2*S);
   cam.left=-hw;cam.right=hw;cam.top=hh;cam.bottom=-hh;cam.updateProjectionMatrix();
   cam.position.set(px,cy+4.1,42);
   cam.lookAt(px,cy,0);
   light.position.set(px-12,cy+19,19);light.target.position.set(px+2,cy-2,0);
   for(const o of levelMesh.children){
    const bounds=o.userData.boundsX;
    if(Array.isArray(bounds)&&bounds.length===2)o.visible=bounds[1]>=px-hw-7&&bounds[0]<=px+hw+7;
   }
   world.update?.(levelMesh,t);
   for(const {a,x,y,z} of farIsles){a.position.x=px+((x-px*.31+275)%180)-90;a.position.y=y;a.position.z=z;}
   for(const {s,x,y,z,band} of clouds){
    s.position.x=px+((x-px*(.58-band*.12)+279+(reduced?0:t*(.6+band*.12)))%198)-99;
    s.position.y=y+(reduced?0:Math.sin(t*.15+band+x)*.54);s.position.z=z;
   }
   for(const {a,m,it,base} of items){
    a.visible=!state.items.has(it.id)&&Math.abs(a.position.x-px)<hw+4;
    if(a.visible){a.position.y=base+Math.sin(t*3+it.id)*.15;m.rotation.y=t*2+it.id*.37;m.rotation.z=.12;}
   }
   for(const {a,h:o} of hazards){
    a.position.set((o.x+Math.sin(t*1.52+o.seed)*o.span)/S,(baseY-(o.y+Math.sin(t*4+o.seed)*4))/S,.20);
    a.visible=Math.abs(a.position.x-px)<hw+3;a.rotation.z=Math.sin(t*3+o.seed)*.12;a.rotation.y=Math.sin(t*1.52+o.seed)*.18;
   }
   actor('me',state.me,t);actor('peer',state.peer?.ready?state.peer:null,t);
   plate(contact,state.me,state.stage,.33);plate(peerContact,state.peer?.ready?state.peer:null,state.stage,-.55);
   orbit.position.set(state.me.x/S,(baseY-state.me.y)/S+3.1,2.1);orbit.intensity=state.me.dash>0?14:3;
   line.visible=grappler.visible=Boolean(state.me.rope&&state.me.dash>.04);
   if(line.visible){
    const [x1,y1]=coord(state.me.x,state.me.y-29),[x2,y2]=coord(state.me.rope.x,state.me.rope.y);
    lineArr.set([x1,y1,.56,x2,y2,.2]);lineGeo.attributes.position.needsUpdate=true;
    direction.set(x2-x1,y2-y1,-.36);grappler.position.set((x1+x2)/2,(y1+y2)/2,.38);grappler.scale.y=direction.length();grappler.quaternion.setFromUnitVectors(up,direction.normalize());
   }
   const list=state.particles;
   glow.count=Math.min(150,list.length);
   for(let i=0;i<glow.count;i++){const p=list[i];stamp.position.set(p.x/S,(baseY-p.y)/S,.82);stamp.scale.setScalar(clamp(p.life*1.2,.15,1)*p.r*.75);stamp.updateMatrix();glow.setMatrixAt(i,stamp.matrix);glow.setColorAt(i,col.set(p.color));}
   if(glow.count){glow.instanceMatrix.needsUpdate=true;if(glow.instanceColor)glow.instanceColor.needsUpdate=true;}
   renderer.render(scene,cam);
   if(!loaded){loaded=true;canvas.style.opacity='0';view.dataset.renderer='3d';}
   return true;
  }catch(error){console.warn('Sky WebGL fallback:',error?.message);fallback();return false;}
 }
 return {draw,resize};
}
globalThis.SKY_3D={create};
