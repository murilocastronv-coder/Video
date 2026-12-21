import * as T from '/darkness/three.js'
import {stepPose,legPose} from './motion.mjs'
const clamp=T.MathUtils.clamp;
const lerp=T.MathUtils.lerp;
const smooth=T.MathUtils.smoothstep;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const material=(color,config={})=>new T.MeshStandardMaterial({color,roughness:.82,...config});
function place(parent,g,m,x=0,y=0,z=0,a=1,b=a,c=a,shadow=false) {
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;
}
function sculpt(profile, radial=22){
 // Elliptical sections with independent front and rear depths.
 const pos=[],uv=[],indices=[];
 for(let i=0;i<profile.length;i++){
   const [y,a,f,b,center=0]=profile[i];
   for(let j=0;j<=radial;j++){
     const angle=j/radial*Math.PI*2,c=Math.cos(angle);
     pos.push(Math.sin(angle)*a,y,center+c*(c>0?f:b));uv.push(j/radial,i/(profile.length-1));
     if(i&&j){const k=i*(radial+1)+j,j0=k-radial-1;indices.push(j0-1,j0,k,j0-1,k,k-1);}
   }
 }
 const mesh=new T.BufferGeometry();mesh.userData.uniqueAvatar=true;mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(indices);mesh.computeVertexNormals();
 // Weld the seam normals of the front-center edge without changing UVs.
 const ns=mesh.attributes.normal,q=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<profile.length;i++){const a=i*(radial+1),b=a+radial;
   q.fromBufferAttribute(ns,a);v.fromBufferAttribute(ns,b);q.add(v).normalize();ns.setXYZ(a,q.x,q.y,q.z);ns.setXYZ(b,q.x,q.y,q.z);}
 return mesh;
}
function ribbon(parent,mat,points,radius=.010){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>vec(x,y,z)));
 const mesh=new T.TubeGeometry(path,9,radius,6);mesh.userData.uniqueAvatar=true;return place(parent,mesh,mat);
}
function lock(parent,mat,points,width=.04,depth=.015){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>vec(x,y,z)));
 const frames=path.computeFrenetFrames(9,false),pos=[],index=[];
 for(let i=0;i<=9;i++){
   const t=i/9,p=path.getPointAt(t),n=frames.normals[i],b=frames.binormals[i];
   const w=Math.max(.017,Math.sin(Math.PI*(.17+.83*t)))*(1-t*.37);
   for(let j=0;j<7;j++){
     const k=j/7*Math.PI*2,p2=p.clone().addScaledVector(n,Math.sin(k)*width*w).addScaledVector(b,Math.cos(k)*depth*w);
     pos.push(p2.x,p2.y,p2.z);
     if(i){const r=i*7+j,s=i*7+(j+1)%7;index.push(r-7,r,s,r-7,s,s-7);}
   }
 }
 const o=new T.BufferGeometry();o.userData.uniqueAvatar=true;o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setIndex(index);o.computeVertexNormals();
 let a=place(parent,o,mat);
 if(points[0][1]>.08&&points[0][1]<.2)a.userData.strand=true;
 return a;
}
function avatar(parent,g,pale=false){
 const host=new T.Group();parent.add(host);
 const rig=new T.Group();host.add(rig);
 const skin=material(pale?0xe3b494:0xdc9873,{roughness:.64});
 const skinShade=material(pale?0xbe8069:0xa95d4c,{roughness:.71});
 const lip=material(pale?0xc77770:0xa95448,{roughness:.62});
 const dark=material(0x39212c,{roughness:.78});
 const hair=material(pale?0xc1ac95:0x37202b,{roughness:.59});
 const hairHi=material(pale?0xd2c3ad:0x613a37,{roughness:.57});
 const hairLo=material(pale?0x91857a:0x271c23,{roughness:.65});
 const iris=material(pale?0x638d79:0x14858d,{roughness:.30,emissive:pale?0x193731:0x2d1f15,emissiveIntensity:.07});
 const sclera=material(0xd3c0aa,{roughness:.35});
 const glint=new T.MeshBasicMaterial({color:0xffffff});
 const fabric=material(pale?0x624b68:0x155991,{roughness:.89});
 const trim=material(pale?0x887095:0x3784ac,{roughness:.84});
 const linen=material(pale?0xdfd1bf:0xc2b599,{roughness:.94});
 const hide=material(pale?0x543d56:0x553941,{roughness:.62});
 const trousers=material(pale?0x403748:0x38414d,{roughness:.79});
 const sole=material(0x2a2631,{roughness:.87});
 const gold=material(0xc3a069,{metalness:.55,roughness:.38});
 const capeTone=material(pale?0x785663:0xa71f38,{roughness:.86,side:T.DoubleSide});
 const capeEdge=material(pale?0xa78a92:0xffb351,{roughness:.88,side:T.DoubleSide});
 const figureShape=sculpt([
   [.770,.09,.08,.08], [.818,.175,.100,.105], [.900,.174,.101,.101],
   [.978,.161,.104,.108], [1.052,.168,.117,.112], [1.155,pale?.216:.235,.127,.123],
   [1.235,pale?.226:.245,.121,.113], [1.304,.159,.095,.089],[1.340,.080,.068,.066],
   [1.350,.001,.001,.001],
 ]);
 place(rig,figureShape,fabric,0,0,0,1,1,1,true);
 place(rig,g.oval,skin,0,1.314,0,.071,.104,.070);
 place(rig,g.oval,linen,0,1.304,.008,.102,.057,.086);
 const jacketHem=sculpt([[.781,.001,.001,.001],[.792,.188,.107,.116],[.828,.192,.117,.119],[.900,.174,.100,.113],[.912,.001,.001,.001]],18);
 place(rig,jacketHem,trim);
 for(const d of [-1,1]){
   ribbon(rig,linen,[[d*.106,1.301,.043],[d*.081,1.252,.103],[d*.047,1.195,.132],[d*.007,1.162,.138]],.016);
   ribbon(rig,trim,[[d*.144,1.284,.073],[d*.132,1.162,.106],[d*.103,.999,.101],[d*.151,.818,.105]],.007);
   ribbon(rig,hide,[[d*.126,.979,.109],[d*.138,.955,.105],[d*.162,.947,.081]],.010);
   place(rig,g.box,trim,d*.138,.912,.090,.071,.094,.035).rotation.z=d*.22;
 }
 ribbon(rig,hide,[[-.176,1.276,.065],[-.127,1.209,.115],[-.014,1.122,.141],[.071,1.030,.124],[.149,.927,.090]],.023);
 const shoulder=place(rig,g.box,gold,-.125,1.220,.132,.066,.049,.015);shoulder.rotation.z=.63;
 place(rig,g.oval,hide,0,.900,0,.194,.042,.118);
 place(rig,g.box,gold,.013,.900,.121,.081,.061,.024);
 place(rig,g.box,hide,.015,.901,.135,.041,.031,.013);
 place(rig,g.box,hide,.152,.873,.008,.085,.134,.083).rotation.z=.15;
 place(rig,g.box,trim,.172,.907,.042,.077,.050,.042).rotation.z=.15;
 const capeGeo=new T.PlaneGeometry(.53,.55,18,18);
 const cp=capeGeo.attributes.position;
 for(let i=0;i<cp.count;i++){
   const h=(.275-cp.getY(i))/.55,x=cp.getX(i);
   cp.setXYZ(i,x*(.66+h*.33),-h*.55,-.09-h*.080+Math.sin(x*30.+h*3.1)*(.012+h*.012));
 }
 capeGeo.computeVertexNormals();
 const cloak=place(rig,capeGeo,capeTone,0,1.249,-.092,1.17,1.55,1,true);
 const dye=[];
 for(let i=0;i<cp.count;i++){
   const row=Math.floor(i/19),col=i%19;
   const shade=(col===0||col===18||row===17||Math.abs(col-9)+Math.abs(row-12)===3)?capeEdge.color:capeTone.color;
   dye.push(shade.r,shade.g,shade.b);
 }
 capeGeo.setAttribute('color',new T.Float32BufferAttribute(dye,3));
 cloak.material=material(0xffffff,{vertexColors:true,side:T.DoubleSide});
 capeEdge.dispose();
 place(rig,g.oval,hide,0,1.143,-.119,.180,.165,.082,true);
 if(!pale){place(rig,g.oval,trim,0,1.168,-.171,.151,.093,.041);
   ribbon(rig,linen,[[-.115,1.19,-.202],[0,1.175,-.213],[.117,1.19,-.202]],.007);}
 const head=new T.Group();head.position.y=1.548;head.scale.set(1.15,1.15,1.16);rig.add(head);
 // Continuous cheek, orbital and nasal contours, with soft vascular colour.
 const outline=[[-.181,.002,.001,.001,.051],[-.165,.049,.062,.060,.028],
   [-.132,.086,.090,.082,.021],[-.086,.108,.107,.099,.009],
   [-.043,.126,.114,.111,.003],[.01,.131,.115,.120],[.07,.134,.119,.125],
   [.12,.119,.111,.121],[.16,.077,.074,.087],[.18,.002,.001,.001]];
 const sections=[];
 for(let i=1;i<outline.length;i++){
   const a=outline[i-1],b=outline[i];
   for(let j=0;j<7;j++)sections.push(a.map((v,k)=>lerp(v,b[k]||0,j/7)));
 }
 sections.push(outline.at(-1));
 const faceShape=sculpt(sections,80),pos=faceShape.attributes.position,tones=[];
 for(let i=0;i<pos.count;i++){
   const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
   const spot=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2))*smooth(z,.01,.075);
   const cheek=spot(.078,-.041,.039,.037),socket=spot(.055,.007,.038,.023);
   const nose=spot(0,-.046,.018,.017),wing=spot(.016,-.053,.009,.009);
   const bridge=spot(0,-.014,.016,.051),brow=spot(.056,.041,.045,.016);
   pos.setZ(i,z+.012*cheek-.008*socket+.011*brow+.024*bridge+.025*nose+.013*wing+.006*spot(0,-.097,.045,.024)+.009*spot(0,-.142,.042,.022));
   const warmth=cheek+.48*nose;
   tones.push(1-.15*socket,1-.23*warmth-.23*socket,1-.16*warmth-.16*socket);
 }
 faceShape.setAttribute('color',new T.Float32BufferAttribute(tones,3));faceShape.computeVertexNormals();
 // Average both normals where the UV columns meet after sculpting the nose.
 const normals=faceShape.attributes.normal
 for(let row=0;row<sections.length;row++){
   const j=row*81,n=vec().fromBufferAttribute(normals,j).add(vec().fromBufferAttribute(normals,j+80)).normalize()
   for(const k of [j,j+80])normals.setXYZ(k,n.x,n.y,n.z)
 }
 const complexion=skin.clone();complexion.vertexColors=true;
 place(head,faceShape,complexion,0,0,0,1,1,1,true);
 const eyes=[];
 for(const d of [-1,1]){
   place(head,g.oval,skin,d*.131,-.016,-.016,.025,.048,.021).rotation.z=-d*.19;
   place(head,g.oval,skinShade,d*.14,-.018,.001,.011,.029,.008);
   if(pale)place(head,g.oval,gold,d*.141,-.057,.011,.009,.014,.011);
   const eye=new T.Group();eye.position.set(d*.054,.006,.098);
   eye.rotation.y=d*.39;eye.rotation.z=d*.075;head.add(eye);
   const orb=new T.Group();orb.scale.set(1.13,1.39,1.08);eye.add(orb);eyes.push(orb);
   place(orb,g.oval,sclera,0,0,0,.030,.011,.009);
   place(orb,g.oval,iris,-d*.001,.001,.007,.013,.012,.004);
   place(orb,g.oval,dark,-d*.001,.001,.010,.006,.008,.002);
   place(orb,g.oval,glint,-.005,.004,.012,.0026,.0026,.001);
   ribbon(orb,hairLo,[[-.032,0,0],[-.016,.011,.006],[.011,.012,.008],[.032,.001,.001]],.0022);
   ribbon(orb,skin,[[-.032,0,0],[-.013,-.009,.006],[.015,-.009,.006],[.032,0,.001]],.0025);
   lock(head,hairLo,[[d*.023,.036,.122],[d*.051,pale?.051:.045,.118],[d*.077,.048,.105],[d*.098,.034,.084]],pale?.006:.008,.004);
   place(head,g.oval,skinShade,d*.011,-.058,.138,.005,.002,.003);
 }
 const mouth=new T.Group();mouth.position.set(0,-.097,.116);head.add(mouth);
 for(const d of [-1,1])lock(mouth,lip,[[0,.003,.003],[d*.012,.005,.003],[d*.024,.003,.001],[d*.036,.005,-.005]],.005,.004);
 place(mouth,g.oval,lip,0,-.004,.002,.029,.006,.005);
 ribbon(mouth,dark,[[-.035,.004,-.004],[-.016,0,.005],[0,.001,.006],[.016,0,.005],[.035,.004,-.004]],.0015);
 const hairs=sculpt([[-.074,.108,.009,.094,-.046],[-.015,.145,.096,.120,-.022],
   [.096,.153,.116,.128,-.009],[.136,.135,.121,.129,-.014],[.166,.098,.101,.104,-.024],[.184,.054,.064,.073,-.031],[.200,.001,.001,.001,-.034]],26);
 const cap=place(head,hairs,hair,0,0,0,1,1,1,true);
 // The hair cap sits farther back at the temples; front has separate swept locks.
 const hpos=cap.geometry.attributes.position;
 for(let i=0;i<hpos.count;i++)if(hpos.getY(i)<.110&&hpos.getZ(i)>.006){
   const f=T.MathUtils.smoothstep(hpos.getY(i),-.028,.110);
   hpos.setZ(i,T.MathUtils.lerp(hpos.getZ(i)*.14,hpos.getZ(i),f));
 }
 cap.geometry.computeVertexNormals();
 if(pale){
   lock(head,hairHi,[[-.012,.151,.089],[-.086,.145,.121],[-.129,.085,.104],[-.137,.012,.075],[-.124,-.082,.054]],.055,.031);
   lock(head,hair,[[-.004,.158,.092],[.064,.146,.119],[.114,.105,.104],[.136,.035,.072],[.134,-.067,.048]],.074,.031);
   lock(head,hairHi,[[.016,.159,.089],[.055,.153,.128],[.094,.130,.114],[.133,.075,.066]],.046,.028);
   const braid=new T.Group();braid.position.set(.079,.027,-.085);head.add(braid);
   for(let i=0;i<8;i++){
     let a=place(braid,g.oval,i%2?hair:hairHi,(i%2?.014:-.014)+i*.008,-i*.037,-.002-i*.004,.040-i*.002,.046-i*.0015,.031-i*.0012);
     a.rotation.z=(i%2?.62:-.62);
   }
   place(braid,g.oval,gold,.061,-.271,-.028,.023,.018,.024);
 }else{
   const strands=[
      [[.090,.153,.059],[.038,.171,.111],[-.058,.133,.143],[-.105,.050,.112]],
      [[.099,.151,.046],[.068,.183,.105],[-.013,.172,.139],[-.075,.114,.145]],
      [[.103,.142,.054],[.077,.161,.103],[.036,.145,.135],[.016,.099,.132]],
      [[.097,.137,.011],[.111,.132,.083],[.129,.077,.089],[.135,.005,.067]],
      [[-.078,.131,.041],[-.130,.112,.063],[-.145,.058,.056],[-.139,-.010,.041]],
      [[.080,.162,-.012],[.060,.193,-.048],[-.026,.187,-.072],[-.074,.114,-.115]],
   ];
   strands.forEach((s,i)=>lock(head,i%3===0?hairHi:hair,s,i===0?.080:.058,.035));
 }
 // Individually tapered strands break up the hairline and silhouette.
 for(const d of [-1,1])for(let i=0;i<6;i++){
   const k=i/5;
   lock(head,i%3?hair:hairHi,[[d*.021,.168,.075-k*.08],[d*.102,.159-k*.019,.107-k*.12],
     [d*(.134+.018*k),.093,.079-.128*k],[d*(.132+.017*k),.032-k*.096,.042-.134*k]],.012+.006*k,.008);
 }
 for(let i=0;i<8;i++){
   const k=i/7, d=pale&&i%2?1:-1;
   lock(head,i%3===0?hairHi:hair,[[pale?0:.09,.158,.085-k*.012],
     [d*.032,.173-k*.036,.118+k*.016],[d*(.079+k*.021),.145-k*.052,.134-k*.024],
     [d*(.099+.034*k),.086-.082*k,.12-.059*k]],.009,.006);
 }
 // Embroidered collar and clasp.
 for(const d of [-1,1]){
   ribbon(rig,gold,[[d*.106,1.304,.063],[d*.081,1.254,.119],[d*.047,1.195,.148],[d*.007,1.162,.154]],.003);
   ribbon(rig,trim,[[d*.066,1.307,.073],[d*.05,1.267,.101],[0,1.243,.126]],.009);
 }
 place(rig,g.ruby,gold,0,1.224,.139,.025,.038,.012);
 place(rig,g.ruby,iris,0,1.225,.148,.016,.026,.008);
 for(let k=0;k<6;k++){
   const u=k/5
   lock(head,k%2?hair:hairHi,[[.052,.171,.099],[.012-u*.071,.142,.156],
     [-.045-u*.060,.096+u*.026,.157-u*.035],[-.074-u*.055,.043+u*.044,.126-u*.048]],.014,.009)
 }
 const scarf=place(rig,g.oval,capeTone,0,1.31,0,.172,.062,.141);
 scarf.rotation.z=.09;
 place(rig,g.oval,gold,.12,1.283,.11,.031,.03,.015);
 const legs=[],arms=[];
 for(const d of [-1,1]){
   const leg=new T.Group();rig.add(leg);leg.position.set(d*.093,.799,0);legs.push(leg);
   place(leg,g.oval,trousers,0,-.155,0,.093,.233,.103,true);
   const shin=new T.Group();shin.position.y=-.305;leg.add(shin);leg.userData.shin=shin;
   place(shin,g.oval,trousers,0,-.115,0,.075,.170,.077,true);
   place(shin,g.oval,hide,0,-.290,.011,.078,.164,.078,true);
   const shoe=new T.Group();shoe.position.y=-.452;shin.add(shoe);leg.userData.shoe=shoe;
   place(shoe,g.oval,sole,0,0,.064,.084,.038,.141);
   place(shoe,g.oval,hide,0,.046,.066,.081,.063,.137,true);
   place(shoe,g.oval,trim,0,.081,.078,.069,.023,.090);
   place(shin,g.oval,trim,0,-.229,.015,.081,.023,.078);
   const arm=new T.Group();arm.position.set(d*.203,1.219,0);rig.add(arm);arms.push(arm);arm.rotation.z=d*.16;
   place(arm,g.oval,fabric,d*.018,-.095,0,.083,.147,.088,true);
   place(arm,g.oval,trim,d*.014,-.013,.019,.096,.047,.093);
   place(arm,g.oval,fabric,d*.035,-.230,.010,.069,.111,.072,true);
   place(arm,g.oval,hide,d*.043,-.313,.017,.066,.055,.064);
   place(arm,g.oval,gold,d*.043,-.332,.042,.053,.010,.047);
   const hand=place(arm,g.oval,skin,d*.045,-.378,.021,.050,.064,.058);
   hand.rotation.z=-d*.17;
   place(arm,g.oval,skin,d*.010,-.383,.038,.024,.044,.025);
   for(let j=0;j<3;j++)place(arm,g.oval,skin,d*(.033+j*.024),-.417+j*.005,.035,.017,.028,.025);
 }
 return {host,rig,legs,arms,cloak,head,eyes,detailed:true,phase:pale?2.16:.24};
}
function animateAvatar(a,t,speed,phase){
 const steps=[stepPose(phase,speed,0),stepPose(phase,speed,1)],blend=steps[0].strength;
 let bob=.009*Math.sin(t*2.7)*(1-blend)+.016*blend*(1-Math.cos(phase*Math.PI*4));
 for(const step of steps)if(step.grounded&&blend>0){
  const maxHip=Math.sqrt(.751*.751-step.stride*step.stride)+.047;
  bob=Math.min(bob,(maxHip-.799)*blend);
 }
 a.rig.position.y=bob;
 a.rig.rotation.x=blend*.065;
 a.rig.rotation.z=Math.sin(phase*Math.PI*2)*blend*.023;
 for(let i=0;i<2;i++){
  const step=steps[i],leg=a.legs[i],pose=legPose(step.stride,step.lift,.799+bob);
  leg.rotation.x=pose.hip;
  leg.userData.shin.rotation.x=pose.knee;
  leg.userData.shoe.rotation.x=-pose.hip-pose.knee-a.rig.rotation.x+(step.grounded?0:step.lift*.62);
  a.arms[i].rotation.x=step.arm;
 }
 a.cloak.rotation.x=-.14-blend*.35;
 if(a.detailed){
   const b=(t+a.phase)%4.8, blink=b>4.55?Math.max(.09,Math.abs(b-4.663)*8.8):1;
   a.head.rotation.x=Math.sin(t*1.41+a.phase)*.025;
   a.head.rotation.y=Math.sin(t*.89+a.phase)*.033;
   for(const e of a.eyes)e.scale.y=blink;
 }
}
const shapes={oval:new T.SphereGeometry(1,20,14),box:new T.BoxGeometry(),ruby:new T.OctahedronGeometry()}
export function makeHero(parent){
 const a=avatar(parent,shapes),host=a.host
 host.scale.setScalar(1.17)
 const cloth=a.cloak.geometry.attributes.position
 const moving=[cloth,...a.head.children.filter(o=>o.userData.strand).map(o=>o.geometry.attributes.position)]
 const rest=moving.map(p=>p.array.slice())
 let last=-1
 host.walk=(t,speed,phase,detail=true)=>{
  animateAvatar(a,t,speed,phase)
  const movement=Math.min(1,speed/4.5)
  if(!detail||t-last<.06)return
  last=t
  const breeze=Math.sin(t*2.7)*.55+.45*Math.sin(t*4.2)
  moving.forEach((v,j)=>{
   const src=rest[j]
   for(let i=0;i<v.count;i++){
    const x=src[3*i],y=src[3*i+1],z=src[3*i+2]
    if(!j){
     const u=-y/.55,wave=Math.sin(6*u-4*t+x*7)
     v.setXYZ(i,x+u*u*(.093*breeze+.038*wave),y+u*u*.045*(1+wave),z+u*(.038*wave-.09-movement*.06))
    }else{
     const u=Math.floor(i/7)/9, gust=Math.sin(t*5-j*.35-2*u)
     v.setXYZ(i,x+u*u*(breeze*.026+.009*gust),y+u*u*(.015+.013*gust+.026*movement),z+u*.009*gust)
    }
   }
   v.needsUpdate=true
  })
  a.cloak.geometry.computeVertexNormals()
 }
 return host
}
