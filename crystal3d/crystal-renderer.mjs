import {
 WebGLRenderer, Scene, OrthographicCamera, Color, Group, Mesh, InstancedMesh, PlaneGeometry, BufferGeometry,
 Float32BufferAttribute, Shape, ExtrudeGeometry, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial,
 HemisphereLight, DirectionalLight, PointLight, SRGBColorSpace, ACESFilmicToneMapping, Matrix4, Vector3, DoubleSide
} from 'three';

// Palette follows the 1–7 piece indices. Cell coordinates remain completely independent of GL.
const palette=[0x4abde8,0x1ac9a5,0x876cff,0xe68c47,0xdc609f,0x6094ff,0xdaca53];
const tints=[0x121c2c,0x19192e,0x101f2d,0x242035,0x1b2b30,0x21233a];
const SIDE=8;
const now=()=>performance.now();
const mid=id=>[id%SIDE+.5,-Math.floor(id/SIDE)-.5];

function bevelRect(w,h,r,depth,bevel,segments){
 const x=w/2,y=h/2,s=new Shape();
 s.moveTo(-x+r,-y);
 s.lineTo(x-r,-y); s.quadraticCurveTo(x,-y,x,-y+r);
 s.lineTo(x,y-r);  s.quadraticCurveTo(x,y,x-r,y);
 s.lineTo(-x+r,y); s.quadraticCurveTo(-x,y,-x,y-r);
 s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
 return new ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:segments,curveSegments:2,steps:1});
}

function facetGeometry(){
 // Subtle diagonal crown on the flat polished upper surface.
 const g=new BufferGeometry();
 const c=.315,o=.27,h=.335,z=.236;
 const pos=[],rgb=[];
 const put=(p,k)=>{pos.push(p[0],p[1],z);rgb.push(k,k,k);};
 const f=(a,b,c,k)=>{put(a,k);put(b,k);put(c,k);};
 const v=[[-c,-o],[-o,-c],[o,-c],[c,-o],[c,o],[o,c],[-o,c],[-c,o],[.095,.035]];
 for(let i=0;i<8;i++)f(v[i],v[(i+1)%8],v[8],[.53,.39,.45,.58,.86,1,.81,.62][i]);
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(rgb,3));
 return g;
}

export function create(canvas){
 if(!canvas||!canvas.getContext)return null;
 let renderer;
 try{
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'default',preserveDrawingBuffer:false});
  if(!context)return null;
  renderer=new WebGLRenderer({canvas,context,alpha:false,antialias:true,powerPreference:'default'});
 }catch{return null;}
 renderer.outputColorSpace=SRGBColorSpace;
 renderer.toneMapping=ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.2;
 const scene=new Scene(), camera=new OrthographicCamera(0,8,0,-8,.1,40);
 scene.background=new Color(tints[0]);
 camera.position.set(0,0,10);
 camera.lookAt(0,0,0);

 scene.add(new HemisphereLight(0xdce9ff,0x52729d,1.8));
 const key=new DirectionalLight(0xffe6d2,3.8);key.position.set(-4,7,10);scene.add(key);
 const rim=new DirectionalLight(0xa6c8ff,2.4);rim.position.set(9,-9,4);scene.add(rim);
 const glowLight=new PointLight(0xb76adf,65,16,2);glowLight.position.set(6,-7,4.2);scene.add(glowLight);

 const allG=[],allM=[];
 const geo=g=>(allG.push(g),g),mat=m=>(allM.push(m),m);
 const boardGeometry=geo(new PlaneGeometry(8,8));
 const slabMaterial=mat(new MeshStandardMaterial({color:0x111a2b,metalness:.22,roughness:.72}));
 const slab=new Mesh(boardGeometry,slabMaterial);slab.position.set(4,-4,-.23);scene.add(slab);
 const trayGeo=geo(bevelRect(.86,.86,.06,.02,.018,1));
 const trayMaterial=mat(new MeshStandardMaterial({color:0xffffff,metalness:.18,roughness:.76}));
 const wells=new InstancedMesh(trayGeo,trayMaterial,64);
 const matrix=new Matrix4(),c=new Color();
 function wellColors(n){
  for(let i=0;i<64;i++){
   const [x,y]=mid(i);
   const shift=(i+i%8*3)%11/220;
   c.setHex(tints[n]).multiplyScalar(1.48+shift+(Math.floor(i/8)%2===i%2?.13:0));
   matrix.makeTranslation(x,y,-.10);
   wells.setMatrixAt(i,matrix);wells.setColorAt(i,c);
  }
  wells.instanceMatrix.needsUpdate=true;
  if(wells.instanceColor)wells.instanceColor.needsUpdate=true;
 }
 wellColors(0);scene.add(wells);

 const gemGeo=geo(bevelRect(.72,.72,.07,.155,.069,2));
 const facets=geo(facetGeometry());
 const crowns=palette.map(k=>mat(new MeshBasicMaterial({color:new Color(k).lerp(new Color(0xe4f8ff),.48),vertexColors:true,transparent:true,opacity:.18,depthWrite:false,side:DoubleSide})));
 const gems=palette.map(k=>mat(new MeshPhysicalMaterial({color:k,metalness:.12,roughness:.25,clearcoat:1,clearcoatRoughness:.22,reflectivity:.45,sheen:.40,sheenRoughness:.65,sheenColor:new Color(k).lerp(new Color(0xa8c6fe),.42),emissive:k,emissiveIntensity:.13})));
 const previews=palette.map(k=>mat(new MeshStandardMaterial({color:k,emissive:k,emissiveIntensity:.72,roughness:.62,transparent:true,opacity:.50,depthWrite:false})));
 const invalid=mat(new MeshStandardMaterial({color:0xdf365d,emissive:0xd9244c,emissiveIntensity:.65,transparent:true,opacity:.59,depthWrite:false}));
 const particleGeo=geo(new PlaneGeometry(.13,.13));
 const particleM=palette.map(k=>mat(new MeshBasicMaterial({color:new Color(k).lerp(new Color(0xffffff),.44),transparent:true,opacity:.86,depthWrite:false})));

 const tileNodes=[],ghostNodes=[],bursts=[];
 for(let i=0;i<64;i++){
  const [x,y]=mid(i);
  const grp=new Group(),gem=new Mesh(gemGeo,gems[0]),facet=new Mesh(facets,crowns[0]);
  grp.position.set(x,y,0);grp.add(gem,facet);grp.visible=false;scene.add(grp);
  tileNodes.push({grp,gem,facet});
  const ghost=new Mesh(gemGeo,previews[0]);
  ghost.position.set(x,y,.10);ghost.scale.set(.93,.93,.53);ghost.visible=false;ghost.renderOrder=3;scene.add(ghost);ghostNodes.push(ghost);
 }
 for(let p=0;p<48;p++){const mesh=new Mesh(particleGeo,particleM[0]);mesh.visible=false;mesh.renderOrder=5;scene.add(mesh);bursts.push(mesh);}
 const liveBurst=[];
 const lastBoard=new Int8Array(64),lastGhost=new Int8Array(64),placed=new Float64Array(64);
 let themeIdx=0,frame=0,dead=false,lost=false,painted=false,observer;
 let lastW=0,lastH=0,lastRatio=0;
 function resize(){
  const {clientWidth:w,clientHeight:h}=canvas;
  if(w<2||h<2)return false;
  const ratio=Math.min(1.85,window.devicePixelRatio||1);
  if(w===lastW&&h===lastH&&ratio===lastRatio)return false;
  lastW=w;lastH=h;lastRatio=ratio;
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);return true;
 }
 function render(t){
  if(dead||lost)return;
  frame=0;resize();
  let active=false;
  for(let i=0;i<64;i++){
   if(!lastBoard[i])continue;
   const node=tileNodes[i].grp,age=(t-placed[i])/240;
   if(age<1){
    const p=Math.max(0,age);
    const smooth=1-(1-p)*(1-p);
    const scale=.73+.27*smooth+.086*Math.sin(p*6.28)*(1-p);
    node.scale.set(scale,scale,1+.11*(1-p));node.position.z=.19*(1-smooth);active=true;
   }else{node.scale.set(1,1,1);node.position.z=0;}
  }
  for(const p of liveBurst){
   const f=(t-p.time)/340;
   if(f>=1){p.mesh.visible=false;p.done=true;continue;}
   const q=Math.max(0,f);
   p.mesh.position.set(p.x+p.vx*q,p.y+p.vy*q-.12*q*q,.38+q*.5);
   p.mesh.rotation.z=p.rot+q*3.1;
   p.mesh.scale.setScalar(Math.max(.02,1.32*(1-q)));
   active=true;
  }
  for(let i=liveBurst.length-1;i>=0;i--)if(liveBurst[i].done)liveBurst.splice(i,1);
  renderer.render(scene,camera);
  if(active)frame=requestAnimationFrame(render);
 }
 function burst(i,k,t){
  const [x,y]=mid(i);
  for(let n=0;n<3;n++){
   const mesh=bursts.find(v=>!v.visible);
   if(!mesh)break;
   const a=(i*.371+n*2.094),speed=.29+(i%5)*.069;
   mesh.visible=true;mesh.material=particleM[k-1];
   liveBurst.push({mesh,time:t,x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,rot:a,done:false});
  }
 }
 function update(board,ghost,theme){
  if(dead||lost)return false;
  const raw=typeof theme==='object'?theme?.world??theme?.index:theme;
  const n=Number(raw);
  const next=Number.isFinite(n)?Math.abs(Math.trunc(n))%tints.length:0;
  let changed=!painted||resize();
  if(next!==themeIdx){themeIdx=next;scene.background.setHex(tints[next]);slabMaterial.color.setHex(tints[next]);wellColors(next);changed=true;}
  const t=now();
  for(let i=0;i<64;i++){
   const k=Math.max(0,Math.min(7,Number(board?.[i])||0))|0;
   const h=Math.max(-7,Math.min(7,Number(ghost?.[i])||0))|0;
   if(lastBoard[i]!==k){
    const node=tileNodes[i];changed=true;
    if(painted&&lastBoard[i]&&!k)burst(i,lastBoard[i],t);
    node.grp.visible=!!k;
    if(k){
     node.gem.material=gems[k-1];node.facet.material=crowns[k-1];
     placed[i]=painted?t:t-1000;
    }
    lastBoard[i]=k;
   }
   if(lastGhost[i]!==h){
    changed=true;
    const g=ghostNodes[i];g.visible=!!h;if(h)g.material=h<0?invalid:previews[h-1];
    lastGhost[i]=h;
   }
  }
  if(changed&&!frame)frame=requestAnimationFrame(render);
  painted=true;
  return true;
 }
 function contextLost(e){e.preventDefault();lost=true;if(frame)cancelAnimationFrame(frame);frame=0;}
 function contextBack(){if(dead)return;lost=false;if(!frame)frame=requestAnimationFrame(render);}
 canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextBack);
 if(typeof ResizeObserver==='function'){observer=new ResizeObserver(()=>{if(!dead&&!lost&&resize()&&!frame)frame=requestAnimationFrame(render);});observer.observe(canvas);}
 return {
  draw:update,
  dispose(){
   if(dead)return;dead=true;if(frame)cancelAnimationFrame(frame);
   observer?.disconnect();canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextBack);
   allG.forEach(g=>g.dispose());allM.forEach(m=>m.dispose());renderer.dispose();
  }
 };
}
if(typeof window!=='undefined')window.CRYSTAL_3D=Object.freeze({create});
