import * as T from 'three';

const COLORS={ember:0xff672d,tide:0x42cfff,grove:0x8cdf63,storm:0xffd953,umbra:0xbd78ff};
const clamp=(x)=>Math.max(0,Math.min(x,1));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const pulse=(t,a,b,c)=>ease((t-a)/(b-a))*(1-ease((t-b)/(c-b)));
const add=(scene,g,m,x=0,y=0,z=0)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);scene.add(a);return a;};
const standard=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.88,...extra});
const glow=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending});
const v=(x,y,z)=>new T.Vector3(x,y,z);

export function createBattleScene(geo,makeActor,idle,texture){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.08,52);
 scene.background=new T.Color(0x152634);scene.fog=new T.FogExp2(0x253d4a,.074);
 scene.add(new T.HemisphereLight(0xe4f6ff,0x596573,2.52));
 const key=new T.DirectionalLight(0xffe0b9,2.85);key.position.set(-4,7,5);scene.add(key);
 const rim=new T.DirectionalLight(0x739aff,3.8);rim.position.set(1,4,-6);scene.add(rim);
 const flare=new T.PointLight(0xffffff,0,6,2);scene.add(flare);
 const floorMat=standard(0x31416a,{map:texture,bumpMap:texture,bumpScale:.09});
 const stoneMat=standard(0x253355),goldMat=standard(0xe9aa58,{metalness:.39}),
  disk=new T.CylinderGeometry(5.5,5.75,.65,48),ground=new T.PlaneGeometry(90,90),
  pillar=new T.CylinderGeometry(.76,.87,1,6),ring=new T.TorusGeometry(1,.018,5,44),
  particleGeo=new T.IcosahedronGeometry(1,0),slashGeo=new T.TorusGeometry(1,.075,6,28,Math.PI*.83),
  coreGeo=new T.SphereGeometry(1,14,10),shieldGeo=new T.SphereGeometry(1,20,13,0,Math.PI*2,0,Math.PI*.72);
 add(scene,disk,floorMat,0,-.335,0);
 add(scene,ground,stoneMat,0,-.71,0).rotation.x=-Math.PI*.5;
 for(const r of [2.77,4.35,5.21]){const a=add(scene,ring,goldMat,0,.012,0);a.scale.setScalar(r);a.rotation.x=-Math.PI*.5;}
 for(let i=0;i<42;i++){
  const a=i/42*Math.PI*2, p=add(scene,geo.box,i%7===0?goldMat:stoneMat,Math.cos(a)*4.65,.002,Math.sin(a)*4.65);
  p.scale.set(.09,.025,i%7===0?.34:.17);p.rotation.y=-a+Math.PI*.5;
 }
 for(let i=0;i<14;i++){
  const a=i*.91,r=9+(i%4)*2.1,h=2.2+(i*17%11)*.53;
  const rock=add(scene,geo.boulder,stoneMat,Math.cos(a)*r,-.15,Math.sin(a)*r);rock.scale.set(2+(i%4),h,1.8+i%3);rock.rotation.y=i;
 }
 for(const x of [-6.4,-3.9,4.8,7.2]){
  const h=2.6+Math.abs(x)%2.3,z=-6.1-Math.abs(x)*.28;
  const col=add(scene,pillar,stoneMat,x,h*.5-.6,z);col.scale.set(.54,h,.54);
  add(scene,geo.box,goldMat,x,h-.55,z).scale.set(.85,.13,.86);
  const a=add(scene,geo.ruby,glow(0x66eaff,.94),x,h-.10,z);a.scale.set(.16,.29,.16);a.rotation.y=x;
 }
 // Aether gate. Single additive layer for the halo, no postprocessing pass.
 const halo=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;void main(){float r=length(p);
   float glow=pow(max(0.,1.-r),2.)+.5*exp(-abs(r-.41)*14.);
   gl_FragColor=vec4(mix(vec3(.48,.16,1.),vec3(.09,.8,1.),smoothstep(-.4,.4,p.y)),glow*.78);}`
 });
 const gate=new T.Group();scene.add(gate);gate.position.set(0,1.85,-5.7);gate.scale.setScalar(.87);
 add(gate,new T.PlaneGeometry(10,10),halo);
 const runes=glow(0x70efff,.81),sunlight=glow(0xffc870,.88);
 for(const radius of [1.71,2.04]){
   const band=add(gate,ring,runes);band.scale.set(radius,radius,.9);
 }
 for(let j=0;j<16;j++){
   const a=j*Math.PI/8;
   const glyph=add(gate,geo.ruby,j%4?runes:sunlight,1.88*Math.sin(a),1.88*Math.cos(a),.02);
   glyph.scale.set(j%4?.04:.10,j%4?.097:.26,.06);glyph.rotation.z=-a;
 }
 const sparks=new T.BufferGeometry(),dots=[];
 for(let i=1;i<=180;i++)dots.push(Math.sin(i*84)*8,(i*.377)%5,-2-(i%10)*.36);
 sparks.setAttribute('position',new T.Float32BufferAttribute(dots,3));
 const dust=new T.Points(sparks,new T.PointsMaterial({color:0xbafaff,size:.034,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(dust);
 // Soft-footed contact shadows remain available on low graphics settings.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
 const ctx=shadowCanvas.getContext('2d'),sh=ctx.createRadialGradient(32,32,1,32,32,32);
 sh.addColorStop(0,'rgba(0,0,0,.72)');sh.addColorStop(.51,'rgba(0,0,0,.46)');sh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=sh;ctx.fillRect(0,0,64,64);
 const shadowTex=new T.CanvasTexture(shadowCanvas),shadowGeo=new T.PlaneGeometry(2.25,2.25);
 const shadows=[0,1].map(()=>{const a=add(scene,shadowGeo,new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));a.rotation.x=-Math.PI*.5;return a;});
 const fx=new T.Group();scene.add(fx);
 const particles=Array.from({length:28},()=>add(fx,particleGeo,glow(0xffffff,0)));
 const orb=add(fx,coreGeo,glow(0xffffff,0)),shell=add(fx,coreGeo,glow(0xffffff,0)),arc=add(fx,slashGeo,glow(0xffffff,0)),
  wave=add(fx,ring,glow(0xffffff,0)),shield=add(fx,shieldGeo,glow(0x75d7ff,0));
 shield.material.side=T.DoubleSide;
 const wire=new T.BufferGeometry(),points=new Float32Array(14*3);
 wire.setAttribute('position',new T.BufferAttribute(points,3));
 const line=new T.Line(wire,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
 line.frustumCulled=false;fx.add(line);
 const colors=new T.Color(),origin=v(0,0,0),target=v(0,0,0),project=v(0,0,0);
 const actorRoot=new T.Group();scene.add(actorRoot);
 const homes=[v(-1.62,.026,.46),v(1.62,.026,-.46)];
 const direction=homes[1].clone().sub(homes[0]).normalize();
 let actors=[],sequence=null,defeated=-1,ready=false,region=0;
 const paint=(x,i,y,z,s,color,opacity)=>{
  x.visible=opacity>.018;if(!x.visible)return;
  x.position.set(i,y,z);x.scale.setScalar(s);x.material.color.set(color);x.material.opacity=clamp(opacity);
 };
 function hideFx(){for(const x of [...particles,orb,shell,arc,wave,shield,line])x.visible=false;flare.intensity=0;}
 function end(){
  sequence=null;ready=false;hideFx();
  const materials=new Set(), geometries=new Set();
  actorRoot.traverse(x=>{if(x.material)materials.add(x.material);if(x.geometry?.userData?.uniqueAvatar)geometries.add(x.geometry);});
  actorRoot.clear();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();actors=[];
 }
 function begin(player,enemy,zone){
  end();ready=true;region=zone?.id??0;defeated=-1;
  scene.background.set(zone?.fog??0x253d4a).lerp(colors.set(0x16133b),.94);
  scene.fog.color.copy(scene.background);
  actors=[makeActor(actorRoot,player),makeActor(actorRoot,enemy)];
  for(let i=0;i<2;i++){const a=actors[i];a.group.position.copy(homes[i]);a.group.rotation.y=Math.atan2(direction.x,direction.z)+(i?Math.PI:0);}
 }
 function play(events,{elements=[],brace=false,onCue=()=>{},onDone=()=>{}}={}){
  if(!ready||sequence)return 0;
  let at=0;
  const hasHit=events.some(e=>e.kind==='damage'&&e.actor==='player');
  const relevant=events.filter(e=>['guard','heal','damage'].includes(e.kind)&&!(hasHit&&e.actor==='enemy'&&e.kind==='guard'));
  const shots=relevant.map(e=>{
   const index=e.actor==='enemy'?1:0,other=1-index;
   const ranged=e.move==='power'||e.move==='heavy', shot=e.kind==='damage'?(ranged?'element':'lunge'):e.kind;
   const duration=shot==='element'?650:shot==='lunge'?500:shot==='heal'?490:320;
   const impact=shot==='element'?.63:shot==='lunge'?.49:.43;
   const data={e,index,other,shot,ranged,impact,at,duration,color:COLORS[elements[index]]??0xffffff,
    element:elements[index],blocked:(index===0?brace:events.some(x=>x.kind==='guard'&&x.actor==='player'))&&e.kind==='damage'};
   at+=duration;return data;
  });
  const loss=events.find(e=>e.kind==='outcome')?.result;
  if(loss)at+=270;
  sequence={started:performance.now(),shots,at,onCue,onDone,cue:0,loser:loss==='won'?1:loss==='lost'?0:-1};
  return Math.max(100,at);
 }
 function pose(a,i,t,reduced){
  idle(a,t+i*.17,.14);
  a.group.position.copy(homes[i]);a.group.rotation.z=0;a.rig.rotation.x=0;a.rig.rotation.z=0;
  if(defeated===i){a.rig.position.y=-.12;a.rig.rotation.z=i===1?.96:-.96;}
  if(reduced){a.head.rotation.x=a.head.rotation.y=0;a.rig.scale.y=1;a.rig.position.y=defeated===i?-.12:0;}
 }
 function tick(stamp,t,aspect,reduced,quality){
  if(!ready)return;
  gate.rotation.z=reduced?0:t*.093;
  dust.visible=quality>0;dust.position.y=reduced?0:Math.sin(t*.64)*.23;
  for(let i=0;i<2;i++)pose(actors[i],i,t,reduced);
  hideFx();
  let punch=0,tracking=0;
  if(sequence){
   const q=sequence,elapsed=Math.max(0,stamp-q.started);
   while(q.cue<q.shots.length&&elapsed>=q.shots[q.cue].at+q.shots[q.cue].duration*q.shots[q.cue].impact){
    const row=q.shots[q.cue++];q.onCue(row.e);
   }
   const a=q.shots.find(x=>elapsed>=x.at&&elapsed<x.at+x.duration);
   if(a){
    const {index:i,other:j,shot,element,color,impact,blocked}=a,p=clamp((elapsed-a.at)/a.duration);
    const fighter=actors[i],victim=actors[j],sign=i===0?1:-1;
    const wind=pulse(p,0,.22,impact),hit=pulse(p,impact-.025,impact+.095,1);
    origin.copy(homes[i]).addScaledVector(direction,sign*.59);origin.y=.94;
    target.copy(homes[shot==='heal'||shot==='guard'?i:j]);target.y=.77;
    if(shot==='lunge'){
     const rush=pulse(p,.15,impact,1),recoil=rush*(reduced?.65:2.13)-wind*.27;
     fighter.group.position.addScaledVector(direction,sign*recoil);
     fighter.rig.position.y+=rush*.29;
     fighter.rig.rotation.x=.24*wind-.25*rush;fighter.head.rotation.x+=.30*hit;
     for(const {a:leg,f} of fighter.legs)leg.rotation.x=f*.48*rush-.13*wind;
     const swipe=1-ease((p-impact)/.43);
     if(p>impact-.07){paint(arc,target.x-sign*.25,target.y+.14,target.z,.72+hit*.3,blocked?0x90d6f9:0xffb67d,swipe*.77);arc.rotation.set(.35,-sign*.40,sign*(.39+p*3.1));}
    }else if(shot==='element'){
     fighter.rig.rotation.x=wind*.29-hit*.17;fighter.head.rotation.x-=.33*wind;fighter.rig.position.y+=wind*.19;
     const u=ease((p-.27)/(impact-.27));
     project.copy(origin).lerp(target,u);project.y+=Math.sin(u*Math.PI)*(element==='tide'?.48:.23);
     if(p<impact+.087){
      const size=(.07+wind*.20+u*.16)*(element==='umbra'?1.14:1);
      paint(orb,project.x,project.y,project.z,size,0xffeee0,.9);paint(shell,project.x,project.y,project.z,size*1.65,color,.73);
      orb.scale.x*=element==='ember'?1.9:1;shell.scale.x*=element==='ember'?2.15:1;shell.scale.y*=element==='tide'?.74:1;
     }
     if(element==='storm'&&p>.27&&p<impact+.18){
      for(let k=0;k<14;k++){
       const f=k/13, r=Math.sin(f*Math.PI);
       points[k*3]=T.MathUtils.lerp(origin.x,target.x,f);points[k*3+1]=T.MathUtils.lerp(origin.y,target.y,f)+Math.sin(k*14.15+Math.floor(p*29))*r*.35;
       points[k*3+2]=T.MathUtils.lerp(origin.z,target.z,f)+Math.cos(k*11.6+Math.floor(p*29))*r*.45;
      }
      wire.attributes.position.needsUpdate=true;wire.setDrawRange(0,Math.max(2,Math.ceil(u*14)));line.visible=true;line.material.color.set(color);line.material.opacity=.95;
     }
     if(p>impact){paint(wave,target.x,.075,target.z,.23+ease((p-impact)/(1-impact))*1.28,color,hit*.82);wave.rotation.x=-Math.PI*.5;}
    }else if(shot==='guard'||blocked){
     fighter.rig.position.y-=.14*wind;
    }
    if(shot==='heal'){
     fighter.head.rotation.x=-.25*wind;
     paint(wave,target.x,.06,target.z,.57+p*.79,0x78edb4,Math.sin(p*Math.PI)*.84);wave.rotation.x=-Math.PI*.5;
    }
    if(shot==='guard'||(blocked&&p>impact-.07)){
     const pos=shot==='guard'?homes[i]:homes[j],f=shot==='guard'?Math.sin(p*Math.PI):hit;
     paint(shield,pos.x,.37,pos.z,.74+f*.23,0x69caff,f*.38);
     shield.scale.y*=1.24;
    }
    const contact=shot==='lunge'||shot==='element';
    if(contact){
     victim.group.position.addScaledVector(direction,sign*hit*(blocked?.18:.52));
     victim.rig.position.y+=hit*(blocked?.07:.25);victim.rig.rotation.x=-hit*(blocked?.11:.32);
     victim.head.rotation.x-=hit*.27;victim.glow.emissiveIntensity+=hit*.9;
     punch=hit*(shot==='element'?1:.67);
    }
    tracking=sign*(shot==='lunge'?pulse(p,.1,impact,1)*.31:wind*.22);
    const n=reduced?10:quality===0?16:28;
    for(let k=0;k<n;k++){
     const a0=k*2.39996, b=(k%7+1)/7, f=clamp((p-impact)/(1-impact));
     const xp=shot==='element'&&p<impact;
     const center=xp?project:target;
     const radius=xp?.13+b*.39:shot==='heal'?.31+b*.48:(.1+f*1.08)*b;
     const alpha=xp?wind*.7+.45*ease((p-.27)/.15):shot==='heal'?Math.sin(p*Math.PI)*.88:hit*(1-f*.5);
     const orbit=a0+(element==='umbra'?p*9:p*2);
     const py=shot==='heal'?.15+p*(.77+b)+Math.sin(a0)*.20:element==='grove'&&!xp?.06+hit*(.3+b*1.15):center.y+(k%2?1:-1)*radius*.54+hit*.28;
     const fxColor=shot==='heal'?0x71edaa:blocked?0x8addff:shot==='lunge'?(k%3?0xffc187:0xf9eccc):k%5?color:0xfff1d7;
     const o=particles[k];
     paint(o,center.x+Math.cos(orbit)*radius,py,center.z+Math.sin(orbit)*radius,.035+b*.062,fxColor,alpha);
     if(o.visible){o.rotation.set(a0+p*4,p*9,k);o.scale.y*=element==='ember'||element==='grove'?2.1:element==='tide'?.81:1.32;}
    }
    if(!reduced){flare.position.copy(shot==='element'&&p<impact?project:target);flare.color.set(blocked?0x70c9ff:shot==='lunge'?0xffaa67:color);flare.intensity=wind*.64+hit*5.2;}
   }else if(q.loser>=0){
    const down=ease((elapsed-(q.at-270))/270), loser=actors[q.loser];
    loser.rig.rotation.z=(q.loser?.96:-.96)*down;loser.rig.position.y-=down*.14;
    if(down>=1)defeated=q.loser;
   }
   if(elapsed>=q.at){sequence=null;q.onDone();}
  }
  for(let i=0;i<2;i++){shadows[i].position.set(actors[i].group.position.x,.022,actors[i].group.position.z);shadows[i].material.opacity=defeated===i?.63:.90;}
  const zoom=Math.max(1,1.08/aspect), hit=reduced?0:punch, swing=reduced?0:tracking;
  camera.aspect=aspect;
  camera.position.set(-.21+swing+Math.sin(t*46)*hit*.035,2.04*zoom+hit*.05,6.75*zoom-hit*.22);
  camera.lookAt(swing*.62,.75,0);camera.updateProjectionMatrix();
 }
 function dispose(){
  end();const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry&&!Object.values(geo).includes(o.geometry))geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  for(const g of geometries)g.dispose(); for(const m of materials)m.dispose();shadowTex.dispose();
 }
 return {scene,camera,begin,end,play,tick,dispose};
}
