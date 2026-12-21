import * as T from 'three';
import {createBattleScene} from './battle-scene.mjs';
export const MAP=Object.freeze({
 spawn:{x:0,z:12},lira:{x:0,z:4},
 braseiro:{x:-20,z:-15,starter:'pyrax'},marujo:{x:18,z:-21,starter:'aquaryn'},
 ramal:{x:26,z:7,starter:'sylvor'},centelha:{x:-27,z:12,starter:'voltari'},
 sussurro:{x:10,z:-33,starter:'nocthyr'},
});
const starterPalette={
 pyrax:[0xec5321,0xe29d64,0x542a24,0xffa65e],
 aquaryn:[0x188fac,0x94c2b9,0x274b53,0x6aedea],
 sylvor:[0x698070,0xb7b386,0x344c3a,0xb9ed78],
 voltari:[0x8881bd,0xced4ec,0x434a7d,0xffe58c],
 nocthyr:[0x63517d,0xb88eab,0x353048,0xcda5ff],
 braseiro:[0x7f3e34,0xd18d67,0x442d36,0xff8549],
 marujo:[0x3179ce,0x9fc8d0,0x35475d,0x94d8ff],
 ramal:[0x7c714c,0xd0b077,0x4c3f31,0xc7ea7e],
 centelha:[0x70619c,0xe3bc8c,0x4b3b58,0xffca78],
 sussurro:[0x53476c,0x957ba9,0x2d233e,0xeca5e9],
};
const palette={grassA:0x66af68,grassB:0x26806a,grassC:0xacc951,trail:0xefbd81,stones:0x777e81,soft:0xd9c8a9};
const rand=s=>()=>{s=(Math.imul(s,1664525)+1013904223)|0;return(s>>>0)/4294967296};
const clamp=T.MathUtils.clamp;
const lerp=T.MathUtils.lerp;
const smooth=T.MathUtils.smoothstep;
const river=z=>16+Math.sin(z*.118)*4.3;
const riverDistance=(x,z)=>Math.abs(x-river(z));
const road=(x,z)=>Math.min(Math.abs(x+Math.sin(z*.11)*1.1),Math.abs(z-3)*1.06);
const onBridge=(x,z)=>riverDistance(x,z)<4.0&&Math.abs(z-3)<1.9;
function altitude(x,z){
 const center=smooth(Math.hypot(x*.69,z+1),8,25);
 const a=(Math.sin(x*.115+z*.078)+Math.cos(z*.158)*.72)*1.26+Math.sin(x*.21-z*.30)*.22;
 const sides=Math.max(0,Math.abs(x)-34)*.031+Math.max(0,-z-29)*.095;
 const depression=(1-smooth(riverDistance(x,z),1.0,5.6))*1.12;
 return a*center+sides+Math.max(0,Math.cos(z*.13))*sides-depression;
}
const valleyFloorAt=(x,z)=>onBridge(x,z)?Math.max(.18,altitude(x,z)):altitude(x,z);
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const material=(color,config={})=>new T.MeshStandardMaterial({color,roughness:.82,...config});
function place(parent,g,m,x=0,y=0,z=0,a=1,b=a,c=a,shadow=false) {
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;
}
function makeTexture(seed,type) {
 const c=document.createElement('canvas'),s=128;c.width=c.height=s;
 const cx=c.getContext('2d'),r=rand(seed),data=cx.createImageData(s,s);
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){
   const i=(y*s+x)*4;
   const val=clamp(218+(r()-.5)*13+(type==="wood"?12:4)*Math.sin(x*(type==='wood'?.38:.12)+Math.sin(y*.19)*1.6)+Math.cos(y*.15+x*.067)*4,62,244);
   data.data[i]=data.data[i+1]=data.data[i+2]=val;data.data[i+3]=255;
 }
 cx.putImageData(data,0,0);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;
 return tex;
}
function avatarLite(parent,g,pale=false){
 const host=new T.Group();parent.add(host);
 const fabric=material(pale?0x704d7e:0x284e6a);
 const stitch=material(pale?0xd4a078:0xd8ae64);
 const leather=material(0x302a31);
 const skin=material(pale?0xa97560:0xc4916d);
 const hair=material(pale?0xc2babb:0x46363a);
 const dark=material(0x13181d);
 const rig=new T.Group();host.add(rig);
 place(rig,g.oval,fabric,0,1.05,0,.285,.363,.173,true);
 place(rig,g.oval,leather,0,.844,0,.291,.064,.186);
 place(rig,g.box,stitch,.06,.847,.175,.094,.084,.026);
 const cloak=place(rig,g.cloak,fabric,0,1.01,-.156,.335,.54,.15);cloak.rotation.x=-.19;
 place(rig,g.oval,stitch,0,1.329,.062,.28,.066,.132);
 place(rig,g.oval,leather,0,1.228,-.157,.217,.227,.105,true);
 place(rig,g.oval,skin,0,1.488,0,.161,.21,.162,true);
 place(rig,g.oval,hair,0,1.592,-.025,.171,.128,.169,true);
 place(rig,g.oval,skin,0,1.485,.147,.05,.058,.048);
 place(rig,g.oval,dark,0,1.429,.15,.058,.010,.018);
 const legs=[],arms=[];
 for(const d of [-1,1]){
   place(rig,g.oval,skin,d*.155,1.479,0,.031,.053,.038);
   place(rig,g.oval,dark,d*.061,1.519,.145,.024,.013,.014);
   place(rig,g.oval,hair,d*.101,1.553,.109,.079,.055,.064).rotation.z=d*.43;
   const leg=new T.Group();rig.add(leg);leg.position.set(d*.11,.805,0);legs.push(leg);
   place(leg,g.oval,fabric,0,-.165,0,.107,.253,.107,true);
   const shin=new T.Group();shin.position.y=-.31;leg.add(shin);leg.userData.shin=shin;
   place(shin,g.oval,leather,0,-.124,0,.095,.20,.099,true);
   place(shin,g.oval,leather,0,-.415,.065,.114,.075,.162,true);
   const arm=new T.Group();arm.position.set(d*.25,1.224,0);rig.add(arm);arms.push(arm);arm.rotation.z=d*.1;
   place(arm,g.oval,fabric,d*.035,-.134,0,.098,.184,.102,true);
   place(arm,g.oval,stitch,d*.05,-.265,0,.084,.051,.094);
   place(arm,g.oval,skin,d*.07,-.371,0,.076,.124,.088);
 }
 return {host,rig,legs,arms,cloak};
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
 let a=place(parent,o,mat);return a;
}
function avatar(parent,g,pale=false){
 const host=new T.Group();parent.add(host);
 const rig=new T.Group();host.add(rig);
 const skin=material(pale?0xe3b494:0xc58a69,{roughness:.64});
 const skinShade=material(pale?0xbe8069:0xa95d4c,{roughness:.71});
 const lip=material(pale?0xc77770:0xa95448,{roughness:.62});
 const dark=material(0x39212c,{roughness:.78});
 const hair=material(pale?0xc1ac95:0x3c2b26,{roughness:.59});
 const hairHi=material(pale?0xd2c3ad:0x51362b,{roughness:.57});
 const hairLo=material(pale?0x91857a:0x271c23,{roughness:.65});
 const iris=material(pale?0x638d79:0x87744f,{roughness:.30,emissive:pale?0x193731:0x2d1f15,emissiveIntensity:.07});
 const sclera=material(0xd3c0aa,{roughness:.35});
 const glint=new T.MeshBasicMaterial({color:0xffffff});
 const fabric=material(pale?0x624b68:0x315e65,{roughness:.89});
 const trim=material(pale?0x887095:0x427a80,{roughness:.84});
 const linen=material(pale?0xdfd1bf:0xc2b599,{roughness:.94});
 const hide=material(pale?0x543d56:0x553941,{roughness:.62});
 const trousers=material(pale?0x403748:0x38414d,{roughness:.79});
 const sole=material(0x2a2631,{roughness:.87});
 const gold=material(0xc3a069,{metalness:.55,roughness:.38});
 const capeTone=material(pale?0x785663:0x3a6e77,{roughness:.86,side:T.DoubleSide});
 const capeEdge=material(pale?0xa78a92:0x789794,{roughness:.88,side:T.DoubleSide});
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
 const capeGeo=new T.PlaneGeometry(.53,.55,10,9);
 const cp=capeGeo.attributes.position;
 for(let i=0;i<cp.count;i++){
   const h=(.275-cp.getY(i))/.55,x=cp.getX(i);
   cp.setXYZ(i,x*(.66+h*.33),-h*.55,-.05-h*.080+Math.sin(x*30.+h*3.1)*(.012+h*.012));
 }
 capeGeo.computeVertexNormals();
 const cloak=place(rig,capeGeo,capeTone,0,1.249,-.092,1,1,1,true);
 for(const d of [-1,1])ribbon(cloak,capeEdge,[[d*.172,0,-.055],[d*.201,-.25,-.094],[d*.253,-.53,-.115]],.010);
 place(rig,g.oval,hide,0,1.143,-.119,.180,.165,.082,true);
 if(!pale){place(rig,g.oval,trim,0,1.168,-.171,.151,.093,.041);
   ribbon(rig,linen,[[-.115,1.19,-.202],[0,1.175,-.213],[.117,1.19,-.202]],.007);}
 const head=new T.Group();head.position.y=1.485;head.scale.set(.84,.88,.88);rig.add(head);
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
 const complexion=skin.clone();complexion.vertexColors=true;
 place(head,faceShape,complexion,0,0,0,1,1,1,true);
 const eyes=[];
 for(const d of [-1,1]){
   place(head,g.oval,skin,d*.131,-.016,-.016,.025,.048,.021).rotation.z=-d*.19;
   place(head,g.oval,skinShade,d*.14,-.018,.001,.011,.029,.008);
   if(pale)place(head,g.oval,gold,d*.141,-.057,.011,.009,.014,.011);
   const eye=new T.Group();eye.position.set(d*.054,.006,.098);
   eye.rotation.y=d*.39;eye.rotation.z=d*.075;head.add(eye);
   const orb=new T.Group();eye.add(orb);eyes.push(orb);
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
 const legs=[],arms=[];
 for(const d of [-1,1]){
   const leg=new T.Group();rig.add(leg);leg.position.set(d*.093,.799,0);legs.push(leg);
   place(leg,g.oval,trousers,0,-.155,0,.093,.233,.103,true);
   const shin=new T.Group();shin.position.y=-.305;leg.add(shin);leg.userData.shin=shin;
   place(shin,g.oval,trousers,0,-.115,0,.075,.170,.077,true);
   place(shin,g.oval,hide,0,-.290,.011,.078,.164,.078,true);
   place(shin,g.oval,sole,0,-.452,.064,.084,.038,.141);
   place(shin,g.oval,hide,0,-.406,.066,.081,.063,.137,true);
   place(shin,g.oval,trim,0,-.371,.078,.069,.023,.090);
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
function spirit(parent,g,id,tex){
 const picked=String(id).toLowerCase();
 const p=starterPalette[picked]||starterPalette.pyrax;
 const face=material(p[0],{map:tex,bumpMap:tex,bumpScale:.013,roughness:.54});
 const belly=material(p[1],{map:tex});
 const hide=material(p[2],{map:tex});
 const ember=material(p[3],{emissive:p[3],emissiveIntensity:.75,roughness:.34});
 const pupil=material(0x171421,{roughness:.28}), bony=material(0xc9ae85);
 const group=new T.Group();parent.add(group);const rig=new T.Group();group.add(rig);
 const family=({braseiro:'pyrax',marujo:'aquaryn',ramal:'sylvor',centelha:'voltari',sussurro:'nocthyr'})[picked]||picked;
 const aquatic=family==='aquaryn',leaves=family==='sylvor',cat=family==='pyrax',storm=family==='voltari',voidborn=family==='nocthyr';
 const bodyScale=aquatic?[.31,.33,.57]:leaves?[.43,.44,.49]:cat?[.243,.293,.51]:storm?[.24,.31,.46]:[.30,.33,.43];
 // Cross-sections run from rump to throat. Rotation makes the local front the underside.
 const flank=[[-.54,.02,.02,.02],[-.45,.73,.60,.71],[-.32,1,.92,.93],
   [-.16,.85,.77,.94],[.03,.86,.89,.98],[.21,1,1,1],[.34,.88,.92,.89],
   [.43,.56,.52,.62],[.47,.05,.06,.05]];
 const loft=[flank[0]];
 for(let i=1;i<flank.length;i++)for(let j=1;j<=6;j++)
   loft.push(flank[i].map((v,k)=>lerp(flank[i-1][k],v,j/6)));
 const torso=sculpt(loft,24);
 const surface=torso.attributes.position,coatColors=[];
 for(let i=0;i<surface.count;i++){
   const underside=surface.getZ(i),along=surface.getY(i),side=surface.getX(i);
   const stripe=Math.cos(along*37+Math.abs(side)*4);
   const c=new T.Color(p[0]).lerp(new T.Color(p[2]),(cat?.67:.30)*smooth(stripe,.13,.95)*(1-smooth(underside,-.5,.4)));
   c.lerp(new T.Color(p[1]),smooth(underside,.28,.69));coatColors.push(c.r,c.g,c.b);
 }
 torso.setAttribute('color',new T.Float32BufferAttribute(coatColors,3));
 const coat=face.clone();coat.vertexColors=true;coat.color.set(0xffffff);
 place(rig,torso,coat,0,.63,0,bodyScale[0],1,bodyScale[1],true).rotation.x=Math.PI/2;
 place(rig,g.oval,face,0,.81,.28,cat?.215:.245,.31,.234,true).rotation.x=.32;
 for(const d of [-1,1]){
   for(let j=0;j<3;j++){
     const x=.08+j*.047;
     lock(rig,j===2?face:belly,[[d*x,.84,.456-j*.034],[d*(x+.021),.71,.507-j*.04],
       [d*(x+.035),.56,.482-j*.046],[d*(x+.045),.47+j*.032,.437-j*.035]],.055,.031);
   }
 }
 const head=new T.Group();head.position.set(0,.92,.35);rig.add(head);
 place(head,g.oval,face,0,.075,.13,cat?.236:.258,cat?.208:.239,.251,true);
 if(!cat){
   place(head,g.oval,belly,0,-.032,.294,.206,.109,aquatic?.222:.147);
   place(head,g.oval,hide,0,-.076,.343,.17,.020,.10);
   place(head,g.oval,hide,0,.009,aquatic?.486:.409,.073,.043,.039);
 }
 const fins=[],eyes=[];
 const glint=new T.MeshBasicMaterial({color:0xffffff});
 const cream=cat?material(0xf1c89b,{roughness:.75}):null;
 const copper=cat?material(0xbb653d,{roughness:.66}):null;
 if(cat){
   place(head,g.oval,cream,0,-.083,.305,.123,.068,.094);
   place(head,g.oval,face,0,.050,.318,.074,.073,.062);
   place(head,g.oval,hide,0,.020,.394,.052,.025,.025);
   ribbon(head,hide,[[0,.003,.411],[0,-.037,.415],[.044,-.047,.405],[.090,-.038,.372]],.0033);
   ribbon(head,hide,[[0,-.037,.415],[-.044,-.047,.405],[-.090,-.038,.372]],.0033);
   place(head,g.oval,cream,0,-.037,.339,.11,.053,.064);
   place(head,g.oval,hide,0,.023,.404,.048,.019,.016);
   lock(head,copper,[[-.032,.205,.251],[-.006,.223,.275],[.002,.163,.340],[.003,.094,.355]],.040,.011);
 }
 for(const d of [-1,1]){
   const e=new T.Group();e.position.set(d*(cat?.125:.143),cat?.095:.11,.310);e.rotation.y=d*(cat?.54:.36);e.rotation.z=d*(cat?.29:.12);head.add(e);
   place(e,g.oval,hide,0,0,.003,cat?.074:.094,cat?.042:.069,.067);
   const orb=new T.Group();e.add(orb);eyes.push(orb);
   place(orb,g.oval,ember,0,.001,.052,cat?.054:.059,cat?.030:.054,.026);
   place(orb,g.oval,pupil,0,.001,.073,cat?.018:.029,cat?.025:.042,.015);
   place(orb,g.oval,glint,-.011,.010,.087,.009,.008,.004);
   if(cat){
     ribbon(e,copper,[[-.067,.005,.028],[-.021,.034,.051],[.021,.036,.053],[.068,.011,.036]],.011);
     place(head,g.oval,cream,d*.122,-.031,.277,.083,.073,.097).rotation.z=d*.29;
     place(head,g.oval,cream,d*.053,-.012,.351,.061,.045,.054);
     for(let i=0;i<3;i++){
       lock(head,cream,[[d*.114,-.013-i*.012,.367],[d*.167,-.007-i*.027,.370],[d*(.231+i*.008),-.007-i*.038,.335]],.0026,.0015);
       lock(head,copper,[[d*.175,.042+i*.038,.261],[d*.220,.040+i*.045,.177],[d*.228,.013+i*.047,.104]],.015,.009);
     }
     lock(head,face,[[d*.133,.196,.137],[d*.181,.293,.127],[d*.209,.373,.106],[d*.215,.419,.101]],.101,.062);
     lock(head,copper,[[d*.142,.208,.186],[d*.183,.300,.154],[d*.207,.375,.119],[d*.215,.409,.108]],.068,.041);
     lock(head,cream,[[d*.151,.205,.206],[d*.179,.263,.173],[d*.206,.344,.134]],.046,.029);
     for(let i=0;i<3;i++)lock(head,face,[[d*.169,.049-i*.032,.182],[d*.235,.022-i*.034,.169],[d*(.280-i*.009),-.038-i*.039,.109]],.037,.022);
   } else{
     let a=place(head,g.cone,bony,d*.165,.253,.11,.069,aquatic?.287:.254,.091,true);
     a.rotation.z=-d*.44;a.rotation.x=-.30;
   }
   if(aquatic)for(let j=0;j<3;j++){
     lock(head,j===1?ember:belly,[[d*.184,.079-j*.054,.175],[d*.28,.143-j*.079,.093],
       [d*.349,.185-j*.099,-.033],[d*(.378-j*.023),.21-j*.12,-.133]],.055,.022);
   }
   if(leaves){
     const n=place(head,g.cone,hide,d*.20,.33,.023,.058,.49,.063,true); n.rotation.z=-d*.52;
     let o=place(head,g.ruby,ember,d*.31,.40,.009,.093,.13,.033);o.rotation.z=-d*.71;
     o=place(head,g.ruby,belly,d*.25,.50,.051,.13,.13,.042);o.rotation.z=d*.42;
   }
   if(aquatic||storm||voidborn){
     const wing=new T.Group();wing.position.set(d*.19,.73,-.074);rig.add(wing);fins.push({wing,d});
     for(let i=0;i<3;i++){const o=place(wing,g.ruby,i===0?ember:face,d*(.15+i*.063),.05+i*.039,-i*.071,.19,.119,.23,true);o.rotation.y=-d*(.29+i*.11);o.rotation.z=d*(.26+i*.10);}
   }
   if(leaves)for(let i=0;i<4;i++){const o=place(rig,g.ruby,i%2?belly:face,d*(.28+i*.014),.78+i*.045,-.30+i*.16,.071,.23,.124);o.rotation.z=-d*.51;}
 }
 if(voidborn){
   place(head,g.ruby,ember,0,.219,.299,.052,.098,.037);
   place(head,g.cone,hide,0,.288,-.063,.09,.38,.076,true).rotation.x=.67;
 }
 const tail=new T.Group();tail.position.set(0,.63,-.39);rig.add(tail);
 place(tail,g.oval,face,0,.062,-.229,.121,.121,.351,true).rotation.x=.20;
 place(tail,g.oval,hide,0,.193,-.51,.091,.092,.225).rotation.x=.37;
 if(cat){
   lock(tail,copper,[[0,.121,-.46],[.003,.218,-.608],[.012,.306,-.737],[.041,.425,-.835]],.110,.095);
   lock(tail,ember,[[.001,.23,-.632],[.023,.323,-.765],[.065,.462,-.826],[.025,.535,-.862]],.099,.080);
   lock(tail,cream,[[.011,.246,-.684],[.043,.336,-.798],[.08,.416,-.846]],.073,.066);
 } else place(tail,g.ruby,ember,0,.289,-.694,aquatic?.23:.119,.103,.17).rotation.x=.34;
 if(storm||voidborn) for(const d of [-1,1]){
   const fork=place(tail,g.ruby,hide,d*.095,.29,-.65,.093,.129,.19);fork.rotation.y=d*.39;
 }
 const legs=[];
 for(const d of [-1,1])for(const f of [-1,1]){
   const a=new T.Group();a.position.set(d*(leaves?.24:cat?.156:.186),.572,.272*f);rig.add(a);legs.push({a,d,f});
   const rear=f<0;
   const limb=sculpt([[-.474,.062,.073,.065,.044],[-.37,.061,.061,.059,rear?-.065:.008],
     [-.29,.078,.073,.084,rear?-.076:.018],[-.19,.095,.102,.107,rear?.019:-.012],
     [-.072,rear?.144:.113,.14,.133,.003],[.045,.121,.121,.122],[.135,.098,.101,.115],[.197,.05,.057,.062],[.22,.006,.01,.012]],14);
   const shades=[];
   for(let k=0;k<limb.attributes.position.count;k++){
     const c=new T.Color(p[2]).lerp(new T.Color(p[0]),smooth(limb.attributes.position.getY(k),-.34,-.16));
     shades.push(c.r,c.g,c.b);
   }
   limb.setAttribute('color',new T.Float32BufferAttribute(shades,3));
   place(a,limb,coat,d*.013,0,0,1,1,1,true).rotation.z=d*.075;
   place(a,g.oval,belly,d*.05,-.478,.065,.096,.073,.115,true);
   for(let j=-1;j<=1;j++)place(a,g.oval,belly,d*.05+j*.054,-.51,.144-Math.abs(j)*.017,.043,.045,.059);
 }
 group.scale.setScalar(leaves?1.13:aquatic?1.06:1);
 return {group,rig,head,tail,legs,fins,eyes,glow:ember};
}
function animateAvatar(a,t,speed,jump=0){
 const q=t*(speed>.55?10:7), f=speed>.035?Math.min(.66,speed*.86):0;
 a.rig.position.y=jump+.018*Math.sin(t*2.7)+(f?Math.abs(Math.sin(q))*.043:0);
 a.rig.rotation.x=jump>0?.165: f*.15;
 for(let i=0;i<2;i++){
   const d=i===0?1:-1,k=d*Math.sin(q);
   a.legs[i].rotation.x=jump>0?d*.24:k*f;
   a.legs[i].userData.shin.rotation.x=jump>0?.37:Math.max(0,-k)*f*.71;
   a.arms[i].rotation.x=jump>0?-.44:-k*f*.81;
 }
 a.cloak.rotation.x=-.2-f*.7+Math.sin(q*.44)*f*.24;
 if(a.detailed){
   const b=(t+a.phase)%4.8, blink=b>4.55?Math.max(.09,Math.abs(b-4.663)*8.8):1;
   a.head.rotation.x=Math.sin(t*1.41+a.phase)*.025+jump*.11;
   a.head.rotation.y=Math.sin(t*.89+a.phase)*.033;
   for(const e of a.eyes)e.scale.y=blink;
 }
}
function animateSpirit(o,t,motion){
 o.rig.position.y=.019*Math.sin(t*2.6)+Math.abs(Math.sin(t*7.7))*motion*.058;
 o.head.rotation.y=.063*Math.sin(t*.91);
 o.rig.scale.y=1+.016*Math.sin(t*2.6);
 o.head.rotation.x=Math.sin(t*1.6)*.045-motion*.12;
 o.tail.rotation.y=Math.sin(t*3.1)*(.18+motion*.17);
 for(const {a,d,f} of o.legs){
   const gait=t*8.9+d*f*Math.PI*.50+(f<0?.39:0);
   a.rotation.x=Math.sin(gait)*motion*.42;
   a.position.y=.572+Math.max(0,Math.cos(gait))*motion*.074;
 }
 for(const {wing,d} of o.fins)wing.rotation.z=Math.sin(t*3.6)*d*.126-motion*d*.1;
 o.glow.emissiveIntensity=.65+Math.sin(t*3.5)*.084;
 const b=(t+2.3)%5.2;for(const e of o.eyes)e.scale.y=b>4.97?Math.max(.10,Math.abs(b-5.08)*9.1):1;

}
function terrain(world,g,mats){
 const shape=new T.PlaneGeometry(110,110,110,110);shape.rotateX(-Math.PI/2);
 const a=shape.attributes.position;
 const colors=[],hue=new T.Color(),cliff=new T.Color(palette.stones),path=new T.Color(palette.trail),sand=new T.Color(0x938b74);
 const grA=new T.Color(palette.grassA),grB=new T.Color(palette.grassB),grC=new T.Color(palette.grassC);
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getZ(i),h=altitude(x,z), variation=.5+.4*Math.sin(x*.31+Math.sin(z*.26)*2)*Math.cos(z*.27);
   a.setY(i,h);
   hue.copy(grA).lerp(variation<.5?grB:grC,Math.abs(variation-.5)*1.6);
   hue.lerp(cliff,smooth(h,1.3,4.7)*.7);
   hue.lerp(sand,(1-smooth(riverDistance(x,z),2,3.8))*.84);
   const mainDistance=road(x,z);
   hue.lerp(path,(1-smooth(mainDistance,1.08+Math.cos(x*.94+z*.91)*.12,2.50))*(1-smooth(riverDistance(x,z),0,1.9)?0: .86));
   const plaza=Math.hypot(x,z-3);
   hue.lerp(path, (1-smooth(plaza,6.0,7.2))*.83);
   hue.multiplyScalar(.90+ .1*Math.cos(z*2.7+x*.93));
   colors.push(hue.r,hue.g,hue.b);
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));shape.computeVertexNormals();
 place(world,shape,mats.terrain);
 const points=[],uv=[],indices=[];
 for(let i=0;i<=152;i++){
   const z=-55+i*(110/152),x=river(z),yy=altitude(x,z)+.39;
   points.push(x-1.6,yy,z,x+1.6,yy,z);uv.push(0,z*.43,1,z*.43);
   if(i){const j=i*2;indices.push(j-2,j-1,j,j,j-1,j+1);}
 }
 const fluid=new T.BufferGeometry();fluid.setAttribute('position',new T.Float32BufferAttribute(points,3));
 fluid.setAttribute('uv',new T.Float32BufferAttribute(uv,2));fluid.setIndex(indices);fluid.computeVertexNormals();
 const waterMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{time:{value:0},night:{value:0}},
 vertexShader:`varying vec2 vUV;varying float d;void main(){vUV=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec2 vUV;varying float d;uniform float time,night;
 void main(){vec2 p=vUV; float waves=sin(p.x*23.+p.y*6.-time*2.8)*.5+cos(p.x*47.-p.y*12.+time*3.)*.28;
 float r=pow(max(0.,.50+.53*waves),8.)*.50;
 float edges=pow(1.-sin(3.141593*clamp(p.x,0.,1.)),10.);
 vec3 c=mix(vec3(.09,.28,.31),vec3(.11,.47,.47),.46+.47*waves)+r*vec3(.27,.40,.37)+edges*vec3(.09,.16,.13);
 c*=mix(1.,.44,night);c=mix(c,vec3(.34,.45,.43),smoothstep(45.,85.,d));
 gl_FragColor=vec4(c,.91);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 place(world,fluid,waterMat);
 return waterMat;
}
function inst(world,g,mat,count,fn,shadows=false){
 const mesh=new T.InstancedMesh(g,mat,count),d=new T.Object3D();
 for(let i=0;i<count;i++){
   d.position.set(0,0,0);d.rotation.set(0,0,0);d.scale.set(1,1,1);
   const col=fn(d,i);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);if(col)mesh.setColorAt(i,col);
 }
 mesh.castShadow=shadows;mesh.receiveShadow=true;world.add(mesh);return mesh;
}
function nature(world,g,mats){
 const r=rand(808100),trees=[],rocks=[];
 for(let i=0;i<320;i++){
   const x=(r()-.5)*108,z=(r()-.5)*108;
   if(road(x,z)<2.5||Math.hypot(x*.82,z-2)<13.7||riverDistance(x,z)<5||Object.values(MAP).some(p=>Math.hypot(p.x-x,p.z-z)<2.25))continue;
   const h=2.2+r()*4.6;
   trees.push({x,z,y:altitude(x,z),h,a:r()*6.283,n:r()});
 }
 const green=new T.Color(0x186964),light=new T.Color(0x7cbe68);
 // Meadows follow the path edges without changing navigation.
 const flowers=[],rng=rand(176);
 for(let j=0;j<90;j++){
   const x=(j%2?1:-1)*(2.1+rng()*1.7),z=rng()*28-15;
   if(road(x,z)<1.85||riverDistance(x,z)<3)continue;
   for(let k=0;k<6;k++){
     const u=x+rng()*.66-.33,v=z+rng()*.72-.36;
     flowers.push([u,altitude(u,v),v,.09+rng()*.21,j%3]);
   }
 }
 const petals=[0xff739b,0xffcb38,0xfff4dc].map(c=>new T.Color(c));
 inst(world,g.trunk,mats.leaves,flowers.length,(d,i)=>{
   const [x,y,z,h]=flowers[i];d.position.set(x,y+h/2,z);d.scale.set(.018,h,.018);return green;
 });
 inst(world,g.boulder,mats.leaves,flowers.length,(d,i)=>{
   const [x,y,z,h,c]=flowers[i];d.position.set(x,y+h,z);d.scale.set(.072,.048,.075);return petals[c];
 });
 inst(world,g.boulder,mats.leaves,85,(d,i)=>{
   const x=rng()*2.9-1.45,z=rng()*22-9;
   d.position.set(x,altitude(x,z)+.003,z);d.rotation.y=rng()*6;
   d.scale.set(.09+rng()*.25,.026,.13+rng()*.11);return new T.Color(i%3?0xffdda2:0xc49162);
 });
 const bark=inst(world,g.trunk,mats.wood,trees.length,(d,i)=>{
   const a=trees[i];d.position.set(a.x,a.y+a.h*.31,a.z);d.rotation.z=(a.n-.49)*.095;d.scale.set(a.h*.061,a.h*.71,a.h*.064);
 },true);
 const leaves=inst(world,g.cone,mats.leaves,trees.length*3,(d,i)=>{
   const a=trees[Math.floor(i/3)],k=i%3;
   d.position.set(a.x,a.y+a.h*(.50+k*.195),a.z);d.rotation.y=a.a+(k*.5);d.scale.set(a.h*(.27-k*.058),a.h*(.53-k*.065),a.h*(.25-k*.052));
   return green.clone().lerp(light,a.n*.7+k*.10);
 },true);
 for(let i=0;i<160;i++){
   const x=(r()-.5)*108,z=(r()-.5)*108;
   if(road(x,z)<1.9||Math.hypot(x*.82,z-2)<9.7||onBridge(x,z))continue;
   const size=.14+r()*1.34;rocks.push({x,z,y:altitude(x,z),size,a:r()*Math.PI,n:r()});
 }
 inst(world,g.boulder,mats.stone,rocks.length,(d,i)=>{
   const a=rocks[i];d.position.set(a.x,a.y+a.size*.21,a.z);
   d.scale.set(a.size*(1.07+a.n*.24),a.size*.61,a.size*.80);d.rotation.set(a.n*.24,a.a,.21);
   return new T.Color().setScalar(.74+.29*a.n);
 });
 const hillColors=[new T.Color(0x657376),new T.Color(0x494f5b),new T.Color(0x718283)];
 inst(world,g.boulder,mats.stone,28,(d,i)=>{
   const angle=i/28*6.283,dist=58+5*r();
   d.position.set(Math.sin(angle)*dist,-.2,Math.cos(angle)*dist);
   d.scale.set(9+r()*12,5+r()*13,10+r()*11);d.rotation.set(r()*.15,i*.25,r()*.31);
   return hillColors[i%3];
 });
 const turfs=[];
 for(let i=0;i<1000;i++){
   const x=(r()-.5)*88,z=(r()-.5)*88;
   if(road(x,z)<2.2||Math.hypot(x*.77,z-2)<8.7||riverDistance(x,z)<2.3)continue;
   turfs.push({x,z,a:r()*6.283,n:r()});
 }
 const grass=inst(world,g.grass,mats.grass,turfs.length*2,(d,i)=>{
   const a=turfs[Math.floor(i/2)],k=i%2;
   d.position.set(a.x+k*.13,altitude(a.x+k*.13,a.z),a.z);d.rotation.set(0,a.a+k*.92,(a.n-.5)*.51);
   d.scale.set(.07+a.n*.11,.15+a.n*.44,.65);return new T.Color().setRGB(.28+a.n*.17,.40+a.n*.20,.28+a.n*.15);
 });
 return {grass,bark,leaves};
}
function village(world,g,m){
 const blockers=[];
 const cabin=(x,z,a,t)=>{
   const h=altitude(x,z),u=new T.Group();u.position.set(x,h,z);u.rotation.y=a;world.add(u);
   blockers.push({x,z,r:t==="large"?2.8:2.33});
   const w=t==='large'?4.75:3.35, l=t==='large'?4.25:3.15;
   place(u,g.box,m.stone,0,.24,0,w+.30,.46,l+.27,true);
   place(u,g.box,m.plaster,0,1.34,0,w,1.85,l,true);
   for(const d of [-1,1]){
     place(u,g.box,m.wood,d*w*.5,1.34,l*.50,.105,1.89,.105,true);
     place(u,g.box,m.wood,d*w*.5,1.34,-l*.50,.105,1.89,.105);
     place(u,g.box,m.wood,0,2.27,d*l*.5,w,.11,.14);
   }
   // Timber gables and garden windows on the street-facing side.
   for(const side of [-1,1]){
     const sx=side*(w*.5+.03);
     place(u,g.box,m.wood,sx,1.43,0,.09,1.15,1.21);
     place(u,g.box,m.windows,sx+side*.06,1.43,0,.04,.94,.98);
     place(u,g.box,m.wood,sx+side*.10,1.43,0,.05,.97,.07);
     place(u,g.box,m.wood,sx+side*.10,1.46,0,.05,.07,1);
     place(u,g.box,m.wood,sx+side*.11,.89,0,.31,.18,1.34);
     for(const z of [-.42,0,.42])place(u,g.boulder,m.planter,sx+side*.19,1.03,z,.144,.16,.28);
     place(u,g.box,m.wood,side*w*.24,2.60,l*.5+.03,w*.56,.094,.1).rotation.z=-side*Math.atan(1.38/w);
   }
   const roof=place(u,g.roof,x>0?m.slate:m.roof,0,2.39,0,w+ .38,1.21,l+.39,true);
   const ridge=place(u,g.box,m.wood,0,3.02,0,.14,.12,l+.55);ridge.rotation.z=.01;
   place(u,g.box,m.wood,0,.90,l*.503,.70,1.43,.094,true);
   place(u,g.box,m.gold,.23,.90,l*.557,.082,.086,.051);
   for(const x2 of [-w*.30,w*.30]){
     place(u,g.box,m.wood,x2,1.43,l*.524,.72,.74,.1);
     place(u,g.box,m.windows,x2,1.43,l*.586,.47,.50,.032);
     place(u,g.box,m.wood,x2,1.43,l*.606,.06,.52,.034);
     place(u,g.box,m.wood,x2,1.43,l*.608,.49,.07,.036);
   }
   place(u,g.box,m.stone,w*.31,2.91,-l*.30,.52,1.31,.53,true);
   place(u,g.box,m.stone,w*.31,3.62,-l*.30,.68,.19,.64);
 };
 cabin(-6,1,Math.PI*.32,'large');cabin(6,1,-Math.PI*.30);
 cabin(-7,-6,Math.PI*.22);cabin(7,-7,-Math.PI*.22,'large');
 cabin(-5,9,Math.PI*.49);cabin(5.5,9,-Math.PI*.49);
 const post=(x,z)=>{
   const y=valleyFloorAt(x,z);
   place(world,g.trunk,m.wood,x,y+.86,z,.082,1.72,.082);
   place(world,g.box,m.gold,x,y+1.70,z,.29,.26,.29);
   place(world,g.ruby,m.windows,x,y+1.90,z,.14,.19,.14);
 };
 for(const [x,z] of [[-2.1,10],[2.25,10],[-2.65,-1],[2.5,-1],[-2.55,-8],[2.2,-8]])post(x,z);
 const x=river(3);
 for(let i=0;i<27;i++)place(world,g.box,m.wood,x-3.85+i*.287,.13,3,.282,.12,3.1,false);
 for(const d of [-1,1]){
   place(world,g.box,m.wood,x,.67,3+d*1.50,7.9,.12,.13,true);
   for(let i=0;i<6;i++)place(world,g.box,m.wood,x-3.71+i*1.48,.46,3+d*1.50,.107,.82,.107);
 }
 const wellX=-2.3,wellZ=3.0;
 place(world,g.well,m.stone,wellX,.29,wellZ,.56,.58,.56,true);
 place(world,g.oval,m.gold,wellX,.499,wellZ,.42,.015,.42);
 for(let i=0;i<5;i++){
   const a=i/5*Math.PI*2;
   const wx=11+Math.sin(a)*3.2,wz=-34+Math.cos(a)*3.0,yy=altitude(wx,wz);
   const o=place(world,g.boulder,m.stone,wx,yy+1.6,wz,.50,2.03,.86,true);o.rotation.z=(i-2)*.1;
   place(world,g.ruby,m.echo,wx,yy+2.42,wz,.29,.77,.27);
 }
 return blockers;
}
/*
 * Each journey stop has a curated combination of geography, materials,
 * skyline, eco-system and constructed landmark. Physical story coordinates
 * stay stable while the landscape and street/shoreline change.
 * Columns: land form, landmark, vegetation, water form, ground, highlight,
 * stone, water, sky, attraction [x,z], height amplitude, trail wiggle.
 */
const REGION_PROFILES=Object.freeze([
 ['vale','vila','conifer','rio',0x66af68,0xa0ae78,0x69716b,0x3e8f91,0x92c9dc,[0,3],1.0,1.0],
 ['rio','ponte','junco','serpente',0x76926a,0xd4c19b,0x737667,0x449caa,0xa2c7ae,[15,2],1.0,-1.0],
 ['bosque','guarita','carvalho','lagos',0x455b3d,0xc0ad66,0x4c5b4b,0x466459,0x8caa7c,[-12,-11],1.6,2.1],
 ['campo','torres','capim','seco',0xa09548,0xe4c178,0x817344,0x779461,0xe0c08e,[11,-10],1.3,-1.3],
 ['turfa','docas','junco','pantano',0x476953,0x84a86e,0x515e68,0x3b675a,0x89a5a3,[8,-11],.66,1.6],
 ['costa','farol','palma','costa',0xb7af83,0xede4ae,0x76827b,0x4e9e9d,0xbbd8c8,[9,-10],1.4,-1.2],
 ['colinas','moinho','carvalho','seco',0x77865a,0xc8bc70,0x655f57,0x6a937d,0xb7bf92,[-13,-11],2.65,1.8],
 ['geleira','cristais','conifer','fenda',0x94aebf,0xe6e7dc,0x6c919e,0x72bac9,0xc0d9ed,[9,-12],2.3,-2.0],
 ['neve','torres','conifer','seco',0xa9bbc0,0xeef2ec,0x717e97,0x81adcf,0xbbc5e1,[-10,-10],2.7,1.2],
 ['geiser','docas','junco','lagos',0x60919a,0xd4d8c5,0x677d8a,0x63b8bd,0xadd4ce,[8,-4],1.7,-1.9],
 ['dunas','tendas','palma','oasis',0xbda270,0xeed89f,0xa57b54,0x6aab98,0xe2be98,[-9,-9],2.8,1.1],
 ['canyon','arco','agave','seco',0xc58c63,0xe1aa77,0xa66a56,0x7e8d75,0xe9a989,[8,-12],3.2,-1.8],
 ['cinzas','forja','agave','lava',0x484148,0xab6253,0x493d48,0xd85b33,0xad706f,[-10,-8],2.1,.8],
 ['basalto','cristais','agulha','lava',0x402c37,0x94524e,0x402d4a,0xff7834,0xb8868c,[9,-10],3.1,-.8],
 ['ravina','bastiao','agulha','fenda',0x4d565b,0x849e9a,0x4b5367,0x618b9c,0x7f9da8,[-11,-10],3.25,1.19],
 ['bosque','arco','bambu','serpente',0x486c59,0x9cad65,0x536768,0x518f92,0x8cbaad,[7,-11],1.35,-1.31],
 ['terraços','torii','bambu','lagos',0x5c8869,0xd4b68b,0x707a6c,0x639fac,0xaed3ad,[-13,-8],2.25,1.44],
 ['flor','jardim','flor','seco',0x758260,0xd0a6b0,0x756b85,0x8dabc5,0xccaccb,[7,-9],1.45,-1.25],
 ['cratera','estelas','capim','oasis',0x8b7b62,0xabbc84,0x7d7675,0x609ba8,0xb2ba9e,[-10,-10],2.15,1.07],
 ['ruinas','bastiao','carvalho','seco',0x64685b,0xb7aa86,0x706777,0x658882,0x9e9ea0,[10,-10],1.9,-1.7],
 ['esporos','jardim','fungo','pantano',0x5e4d72,0xb784a1,0x666084,0x678098,0xa594c2,[-11,-8],2.2,1.29],
 ['penhascos','farol','agulha','costa',0x5f7586,0xc2bbb1,0x566879,0x5c91ad,0x93afca,[8,-8],3.45,-1.34],
 ['tempestade','torres','agulha','fenda',0x4d586b,0x8999a3,0x45495f,0x6683aa,0x788bab,[-10,-9],2.99,1.07],
 ['lago','docas','flor','lago',0x807f9c,0xccc6be,0x737b99,0x788fae,0xa9a2c6,[9,-9],1.15,-1.8],
 ['aurora','cristais','conifer','fenda',0x6c91a3,0xbaacc9,0x72719d,0x74c9c4,0x93afd2,[-10,-12],2.65,1.35],
 ['abismo','estelas','agulha','seco',0x433d52,0xa07b9a,0x504465,0x937198,0x857497,[9,-10],3.30,-1.78],
 ['fenda','forja','fungo','lava',0x53354e,0xb16f92,0x583951,0xf78e56,0xaa7b9b,[-9,-7],2.85,1.19],
 ['ilhas','arco','flor','lagos',0x776a9a,0xd1a9b5,0x72618a,0x8aa9d3,0xb29bb9,[10,-9],2.6,-1.2],
 ['catedral','bastiao','conifer','lago',0x495972,0xb9a4ac,0x5a5e7d,0x748eb9,0xa4a4c4,[-10,-10],2.80,1.21],
 ['coroa','monumento','flor','oasis',0x806b88,0xe1bd8e,0x7f6291,0xc2aac9,0xc8aece,[9,-10],3.15,-1.16],
]);
const regionNumber=i=>Number.isFinite(Number(i))?clamp(Math.trunc(Number(i)),0,REGION_PROFILES.length-1):0;
export const REGION_COUNT=REGION_PROFILES.length;
function regionDescriptor(i){
 const p=REGION_PROFILES[i];
 const [land,feature,flora,wet,landColor,lightColor,stoneColor,waterColor,fog,site,height,wiggle]=p;
 const phase=i*.682;const flow=z=>16+Math.sin(z*(.075+(i%4)*.025)+phase)*(3.1+i%3);
 const creek=(x,z)=>Math.abs(x-flow(z));
 const road=(x,z)=>Math.min(Math.abs(x+Math.sin(z*.10+phase)*wiggle*1.6),Math.abs(z-(3+Math.sin(x*.09+phase)*wiggle*2.15))*.96);
 const ponds=[[14+(i%3)*3, -18+(i%4)*3, 5+i%3],[-16+(i%3)*2, 10-i%6, 3.2+i%4],[22-(i%3)*4,19+i%3,4.2+i%4]];
 const [sx,sz]=site;
 const lakeBed=(x,z)=>{
   if(wet==='costa')return smooth(x,23+Math.sin(z*.085+phase)*3.5,35);
   if(wet==='lago')return 1-smooth(Math.hypot((x-18)*.68,z+10),12.4,15.2);
   if(wet==='oasis')return 1-smooth(Math.hypot(x-22,z+6),6.6,9.3);
   if(wet==='lagos'||wet==='pantano')return Math.max(...ponds.map(([a,b,r])=>1-smooth(Math.hypot(x-a,z-b),r*.79,r*1.22)));
   return 0;
 };
 const wetness=(x,z)=>wet==='seco'?0:['serpente','fenda','lava','rio'].includes(wet)?1-smooth(creek(x,z),1.0,5.5):lakeBed(x,z);
 const plateau=(x,z)=>{
   let a=(Math.sin(x*.107+phase+z*.15)*.59+Math.cos(z*.135-phase)*.75);
   const v=Math.sin(x*.18+phase)*Math.cos(z*.14-phase),rad=Math.hypot(x*.70,z+3);
   if(land==='campo'||land==='turfa')a*=.54;
   if(land==='bosque'||land==='flor'||land==='esporos')a=a*.65+v*.78;
   if(land==='colinas')a=a*.38+Math.pow(Math.max(0,Math.sin(rad*.182+phase)),2.0)*2.1;
   if(land==='canyon'||land==='ravina'||land==='fenda')a=1.5*Math.tanh((creek(x,z)-9.8)*.16)+v*.42;
   if(land==='basalto'||land==='catedral')a=a*.41+Math.pow(Math.max(0,v),3.0)*2.4;
   if(land==='dunas')a=Math.sin(x*.16+z*.12+phase+Math.sin(z*.09)*.75)*.68 + Math.sin(x*.065-z*.11)*.87;
   if(land==='terraços')a=Math.round(v*4)/2.8+Math.sin(x*.14)*.3;
   if(land==='cratera'||land==='coroa')a=a*.43 + Math.max(0,1-Math.abs(Math.hypot(x*.74-10,z+16)-18)*.095)*1.6;
   if(land==='penhascos'||land==='geleira'||land==='aurora'||land==='tempestade'||land==='neve')a=a*.76+Math.pow(Math.abs(v),1.8)*1.25;
   if(land==='costa'||land==='lago'||land==='ilhas')a=a*.67+Math.sin(x*.19+phase)*.24;
   return a;
 };
 const h=(x,z)=>{
   if(i===0)return altitude(x,z);
   let a=plateau(x,z)*height*.56+.10*Math.sin(x*.44+phase)*Math.cos(z*.32);
   const quiet=Math.min(Math.hypot(x,z-5),Math.hypot(x-sx,z-sz)*1.21,...Object.values(MAP).filter(p=>p.starter).map(p=>Math.hypot(x-p.x,z-p.z)*1.6));
   a*=smooth(quiet,2.12,8.35);
   a=lerp(a,-.52,wetness(x,z)*.98);
   return a;
 };
 return {i,land,feature,flora,wet,landColor,lightColor,stoneColor,waterColor,fog,site,height,wiggle,flow,creek,road,wetness,h,ponds,phase};
}
function regionLandscape(world,g,mats,r){
 const prng=rand(7537259+971131*r.i),d=new T.Object3D();
 const terrainGeo=new T.PlaneGeometry(112,112,92,92);terrainGeo.rotateX(-Math.PI/2);
 const a=terrainGeo.attributes.position,colors=[],C=new T.Color(),C0=new T.Color(r.landColor),
   C1=new T.Color(r.lightColor),C2=new T.Color(r.stoneColor),roadColor=C0.clone().lerp(C1,.70);
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=a.getZ(i),h=r.h(x,z),noise=.5+.5*Math.sin(x*.42+Math.sin(z*.31)*1.54+r.phase)*Math.cos(z*.31);
   a.setY(i,h);
   C.copy(C0).lerp(C1,Math.max(0,noise-.27)*.62).lerp(C2,smooth(Math.abs(h),.36,2.1)*.49);
   const streetDist=Math.min(r.road(x,z),Math.hypot(x-r.site[0],z-r.site[1])*.32);
   C.lerp(roadColor,(1-smooth(streetDist,1.14,2.39))*(1-r.wetness(x,z))*.87);
   C.lerp(new T.Color(r.waterColor).multiplyScalar(.57),r.wetness(x,z)*.46);
   C.multiplyScalar(.94+Math.cos(x*1.58+z*2.32+r.phase)*.053);
   colors.push(C.r,C.g,C.b);
 }
 terrainGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrainGeo.computeVertexNormals();
 place(world,terrainGeo,mats.terrain);
 const rockMat=material(r.stoneColor,{map:mats.stone.map,bumpMap:mats.stone.map,bumpScale:.053});
 const floraMat=material(0xffffff,{roughness:.82});const grassMat=material(0xffffff,{side:T.DoubleSide});
 const archMat=material(r.lightColor,{map:mats.stone.map,roughness:.76});
 const trunkMat=material(C2.clone().lerp(new T.Color(0x392919),.44),{map:mats.wood.map,bumpMap:mats.wood.map,bumpScale:.045});
 const dark=material(C2.clone().multiplyScalar(.62),{roughness:.78});
 const gem=material(r.waterColor,{emissive:r.waterColor,emissiveIntensity:.46,roughness:.42});
 const add=(g0,m,x,y,z,sx,sy,sz,shadow=false)=>place(world,g0,m,x,y,z,sx,sy,sz,shadow);
 const blocked=[];
 const block=(x,z,r)=>blocked.push({x,z,r});
 const quota=['dunas','geleira','neve','basalto','canyon','ravina','penhascos','abismo'].includes(r.land)?55:112;
 const samples=[];
 for(let i=0;i<quota*2;i++){
   const x=(prng()-.5)*105,z=(prng()-.5)*105;
   if(Math.hypot(x,z-7)<8||Math.hypot(x-r.site[0],z-r.site[1])<7.2||r.road(x,z)<2.95||r.wetness(x,z)>.46||Object.values(MAP).some(p=>Math.hypot(p.x-x,p.z-z)<2.7))continue;
   samples.push({x,z,y:r.h(x,z),n:prng(),a:prng()*6.283});
 }
 const tint=(a,i)=>C0.clone().lerp(C1,a.n*.40+i*.15).multiplyScalar(.9+a.n*.24);
 let grass;
 if(r.flora==='conifer'||r.flora==='carvalho'||r.flora==='bambu'||r.flora==='flor'||r.flora==='fungo'||r.flora==='palma'){
   const k=r.flora==='bambu'?.64:r.flora==='fungo'?.58:r.flora==='flor'?.83:1;
   inst(world,g.trunk,trunkMat,samples.length,(o,j)=>{
     const p=samples[j];const h=(1.9+p.n*3.2)*k;
     o.position.set(p.x,p.y+h*.31,p.z);o.scale.set(h*(r.flora==='bambu'?.032:.063),h*.70,h*.069);
     o.rotation.z=(p.n-.5)*(r.flora==='palma'?.51:.16);
   },true);
   const treeGeo=r.flora==='conifer'||r.flora==='bambu'?g.cone:r.flora==='palma'?g.ruby:g.oval;
   inst(world,treeGeo,floraMat,samples.length*3,(o,j)=>{
     const p=samples[Math.floor(j/3)],b=j%3,h=(1.9+p.n*3.2)*k;
     const o2=r.flora==='carvalho'||r.flora==='flor';
     const x=p.x+(o2?Math.sin(p.a+b*2.4)*h*.16:0),z=p.z+(o2?Math.cos(p.a+b*2.4)*h*.16:0);
     o.position.set(x,p.y+h*(.62+b*.135),z);
     o.scale.set(h*(r.flora==='fungo'?(.33-b*.057):r.flora==='bambu'?.11:(.30-b*.058)),
       h*(r.flora==='fungo'?.14:r.flora==='bambu'?.23:(.45-b*.072)),h*(.28-b*.051));
     o.rotation.set(r.flora==='palma'?Math.PI*.39:0,p.a+b*.82,r.flora==='palma'?.45+b*.26:0);
     return r.flora==='flor'||r.flora==='fungo'?C1.clone().lerp(C0,p.n*.64).multiplyScalar(.99+b*.1):tint(p,b);
   },true);
 }else{
   inst(world,r.flora==='agulha'?g.ruby:g.grass,floraMat,samples.length*3,(o,i)=>{
     const p=samples[Math.floor(i/3)],j=i%3,scale=r.flora==='agulha'?.6+p.n*2.3:.29+p.n*.86;
     o.position.set(p.x+Math.sin(p.a+j*2.2)*.31,p.y+(r.flora==='agulha'?scale*.53:0),p.z+Math.cos(p.a+j*2.2)*.35);
     o.scale.set(scale*(r.flora==='agulha'?.47:.24),scale*(1+j*.16),scale*.39);o.rotation.set(j*.14,p.a+j*1.4,(j-1)*.27);
     return tint(p,j);
   },true);
 }
 const scatter=[];
 for(let i=0;i<1000;i++){
   const x=(prng()-.5)*98,z=(prng()-.5)*98,p=prng();
   if(r.road(x,z)<2.6||Math.hypot(x,z-3)<6||r.wetness(x,z)>.31||Math.hypot(x-r.site[0],z-r.site[1])<4.2)continue;
   scatter.push({x,z,p});
 }
 grass=inst(world,g.grass,grassMat,scatter.length,(o,i)=>{
   const p=scatter[i];o.position.set(p.x,r.h(p.x,p.z)+.008,p.z);
   o.scale.set(.047+p.p*.12,.16+p.p*.47,.39);o.rotation.set(.08,p.p*19,(p.p-.5)*.51);
   return C0.clone().lerp(C1,p.p*.74);
 });
 inst(world,g.boulder,rockMat,36,(o,i)=>{
   const a=i/36*Math.PI*2+r.phase*.25,rad=57+prng()*9,p=prng(),q=prng();
   o.position.set(Math.sin(a)*rad,-1+q*1.5,Math.cos(a)*rad);
   const h=r.height*(3.25+p*3.82)/1.5;
   o.scale.set(5+p*12,h,5+q*11);o.rotation.set(prng()*.52,a,prng()*.44);
   return new T.Color().setScalar(.77+q*.37);
 });
 inst(world,g.boulder,rockMat,61,(o,i)=>{
   const p=samples[(i*7)%samples.length];if(!p){o.scale.setScalar(0);return;}
   const q=prng(),a=.17+q*.95;o.position.set(p.x+.67,p.y+a*.19,p.z-.41);
   o.scale.set(a*(1+q*.64),a*.82,a*.72);o.rotation.set(.18,p.a,.27);
 });
 const waters=new T.Group();world.add(waters);
 const geometry=new T.BufferGeometry(),points=[],uv=[],tri=[];
 const waterMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:{value:0},night:{value:0},
  shade:{value:new T.Color(r.waterColor)},lava:{value:r.wet==='lava'?1:0}},
 vertexShader:`varying vec2 vUV;varying float d;void main(){vUV=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec2 vUV;varying float d;uniform float time,night,lava;uniform vec3 shade;
 void main(){vec2 p=vUV;float w=sin(p.x*24.+p.y*7.-time*2.5)*.52+cos(p.x*41.-p.y*12.+time*3.)*.28;
 float r=pow(max(0.,.50+.53*w),7.)*.53;vec3 c=shade*(.67+w*.14)+r*vec3(.23,.36,.33);
 c=mix(c,c*1.47+pow(max(0.,w+.24),3.)*vec3(.37,.11,.015),lava);
 c*=mix(1.,.51,night*(1.-lava));gl_FragColor=vec4(c,.92);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 if(['serpente','rio','fenda','lava'].includes(r.wet)){
   const wide=r.wet==='fenda'?2.31:r.wet==='lava'?2.19:1.75;
   for(let j=0;j<=126;j++){
     const z=-55+j*(110/126),x=r.flow(z);
     points.push(x-wide,-.31,z,x+wide,-.31,z);uv.push(0,z*.43,1,z*.43);
     if(j){const k=j*2;tri.push(k-2,k-1,k,k,k-1,k+1);}
   }
   geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(tri);
   place(waters,geometry,waterMat);
   const cx=r.flow(3);for(let i=0;i<23;i++)add(g.box,trunkMat,cx-3.85+i*.34,-.16,3,.331,.17,3.54);
   for(const side of [-1,1]){add(g.box,dark,cx,.27,3+side*1.67,7.88,.12,.17);
     for(let i=0;i<6;i++)add(g.box,dark,cx-3.78+i*1.50,.09,3+side*1.67,.126,.52,.126);}
 }else if(r.wet!=='seco'){
   const pl=r.wet==='lago'?[[18,-10,13,13.7]]:r.wet==='costa'?[[52,0,20,55]]:r.wet==='oasis'?[[22,-6,7.6,7.6]]:r.ponds.map(p=>[p[0],p[1],p[2],p[2]]);
   for(const [x,z,sx,sz] of pl){
     const surface=r.wet==='costa'?new T.PlaneGeometry(2,2,1,1):new T.CircleGeometry(1,36);surface.rotateX(-Math.PI/2);
     place(waters,surface,waterMat,x,-.32,z,sx,1,sz);
   }
 }else geometry.dispose();
 const [x,z]=r.site,h=r.h(x,z),rot=r.phase;
 const roadProp=(xx,zz,k)=>{const hh=r.h(xx,zz);add(g.trunk,trunkMat,xx,hh+.51,zz,.110,1.03,.110);const a=add(g.ruby,gem,xx,hh+1.29,zz,.18,.24,.18);a.rotation.y=k;};
 for(let j=0;j<4;j++)roadProp(x+(j-1.5)*2.2,z+4.4,j);
 switch(r.feature){
 case 'farol':
   for(let i=0;i<4;i++){const o=add(g.trunk,i%2?archMat:rockMat,x,h+1.36+i*1.22,z,1.34-i*.16,1.39,1.34-i*.16,true);o.rotation.y=rot;}
   add(g.box,archMat,x,h+5.61,z,1.90,.26,1.92);
   for(const side of [-1,1])for(const side2 of [-1,1])add(g.box,dark,x+side*.66,h+6.01,z+side2*.67,.13,.69,.13,true);
   add(g.ruby,gem,x,h+6.18,z,.53,.78,.53);add(g.cone,rockMat,x,h+6.79,z,1.19,.67,1.19);
   block(x,z,1.47);break;
 case 'moinho':
   add(g.trunk,archMat,x,h+2.01,z,1.47,4.02,1.46,true);add(g.cone,dark,x,h+4.34,z,1.77,1.29,1.77);
   for(let i=0;i<4;i++){const a=i*Math.PI*.5+.38,o=add(g.box,trunkMat,x+Math.sin(a)*1.04,h+3.16+Math.cos(a)*1.04,z+1.07,.27,2.15,.16);o.rotation.z=-a;}
   add(g.ruby,gem,x,h+3.22,z+1.19,.29,.29,.32);block(x,z,1.54);break;
 case 'torii':
 case 'arco':
   for(const d of [-1,1]){
     add(g.trunk,r.feature==='torii'?archMat:rockMat,x+d*2.35,h+2.17,z,.41,4.30,.42,true);
     add(g.box,dark,x+d*2.35,h+.26,z,1.06,.52,1.0);block(x+d*2.35,z,.58);
     if(r.feature==='torii'){const a=add(g.box,archMat,x+d*2.74,h+4.42,z,2.12,.32,.78);a.rotation.z=d*.18;}
   }
   add(g.box,archMat,x,h+3.55,z,6.1,.31,.39);
   if(r.feature==='arco'){
     const a=add(g.loop,archMat,x,h+2.04,z,2.37,2.73,2.15,true);a.rotation.x=.05;
     add(g.ruby,gem,x,h+4.04,z,.36,.61,.32);
   }else add(g.box,dark,x,h+4.47,z,6.76,.31,.80);
   break;
 case 'guarita':
 case 'ponte':
 case 'docas':
   for(let i=0;i<15;i++)add(g.box,trunkMat,x-2.52+i*.36,h+.21,z, .35,.12,3.37,true);
   for(const d of [-1,1])for(let i=0;i<4;i++)add(g.trunk,dark,x-2.44+i*1.62,h+.54,z+d*1.57,.14,.95,.16,true);
   if(r.feature==='guarita'){
     add(g.box,archMat,x,h+1.38,z,2.58,2.34,2.31,true);add(g.roof,dark,x,h+2.64,z,3.13,1.46,2.99,true);block(x,z,1.66);
   }
   if(r.feature==='ponte')for(const d of [-1,1])add(g.box,dark,x,h+1.03,z+d*1.51,5.5,.15,.13);
   if(r.feature==='docas')for(let i=0;i<3;i++){const a=add(g.oval,dark,x+(i-1)*1.52,h-.04,z-2.5,.59,.19,1.32,true);a.rotation.y=.37;}
   break;
 case 'torres':
 case 'bastiao':
   for(const d of [-1,1]){
     add(g.box,rockMat,x+d*2.7,h+1.72,z+1.1,1.88,3.34,1.94,true);
     if(r.feature==='torres')add(g.cone,dark,x+d*2.7,h+3.92,z+1.1,1.39,1.46,1.39,true);
     else for(let j=-1;j<2;j++)add(g.box,archMat,x+d*2.7+j*.61,h+3.48,z+.34,.31,.55,.42,true);
     block(x+d*2.7,z+1.1,1.25);
   }
   if(r.feature==='bastiao'){add(g.box,rockMat,x,h+2.95,z+1.1,4.06,.75,1.01,true);}
   break;
 case 'forja':
   add(g.box,rockMat,x,h+.91,z,3.75,1.81,3.1,true);add(g.box,dark,x,h+2.14,z,2.73,.78,2.66,true);
   add(g.trunk,dark,x+.69,h+3.51,z-.48,.45,2.24,.51,true);add(g.ruby,gem,x,h+.84,z+1.63,.67,.59,.19);
   for(const d of [-1,1])add(g.trunk,dark,x+d*2.52,h+1.12,z, .46,2.18,.56,true);
   block(x,z,2.34);break;
 case 'tendas':
   for(const d of [-1,1]){
     let a=add(g.roof,archMat,x+d*2.32,h+.98,z+.35*d,3.67,2.5,2.66,true);a.rotation.y=d*.39;
     add(g.box,dark,x+d*2.32,h+.23,z+.35*d,2.81,.42,2.30);block(x+d*2.32,z+.35*d,1.4);
   }break;
 default:{
   const n=r.feature==='monumento'?8:r.feature==='estelas'?6:11;
   for(let j=0;j<n;j++){
     const a=rot+j/n*6.283,dist=j===0?0:3.20+prng()*1.97;
     const xx=x+Math.sin(a)*dist,zz=z+Math.cos(a)*dist,hh=r.h(xx,zz),k=j===0?3.65:.69+prng()*1.75;
     const geo=r.feature==='jardim'?g.oval:r.feature==='estelas'?g.box:g.ruby;
     const o=add(geo,j%3===0?gem:archMat,xx,hh+k*.47,zz,k*.33,k*.72,k*.36,true);
     o.rotation.z=j===0?0:(prng()-.5)*.54;o.rotation.y=a;
     if(r.feature==='monumento'||r.feature==='estelas')block(xx,zz,.44+k*.21);
   }
   if(r.feature==='monumento'){const gate=add(g.loop,gem,x,h+2.8,z,2.7,2.70,2.1);gate.rotation.y=.23;}
   break;
 }}
 return {water:waterMat,vegetation:{grass},blockers:blocked,extraMaterials:[rockMat,floraMat,grassMat,archMat,trunkMat,dark,gem,waterMat]};
}

function atmosphere(world,g){
 const u={light:{value:.15},sun:{value:vec(-.70,.47,-.38)},night:{value:0},t:{value:0},tint:{value:new T.Color(0x92c9dc)},shift:{value:0}};
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 sun;uniform float light,night,t,shift;uniform vec3 tint;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
 void main(){
   vec3 d=normalize(v);float h=pow(max(0.,d.y),.46);
   vec3 near=mix(vec3(.48,.65,.67),vec3(.76,.49,.42),light*(1.-night));near=mix(near,vec3(.073,.111,.21),night);
   vec3 top=mix(vec3(.12,.33,.51),vec3(.016,.039,.127),night);
   near=mix(near,tint,shift*(1.-night)*.47);top=mix(top,tint*.45,shift*(1.-night)*.28);
   vec3 c=mix(near,top,h);
   float sd=max(0.,dot(d,sun));c+=vec3(.51,.32,.13)*(pow(sd,9.)*.45+pow(sd,70.)*.52+smoothstep(.9988,.9994,sd)*.89)*(1.-night);
   vec2 cv=d.xz*4.8+vec2(d.y*11.,d.y*3.1)+vec2(t*.012,0.); float cl=noise(cv)*.62+noise(cv*2.6)*.25+noise(cv*6.9)*.13;
   c=mix(c,mix(vec3(.69,.78,.79),vec3(.11,.17,.27),night),smoothstep(.46,.79,cl)*smoothstep(.03,.15,d.y)*(1.-smoothstep(.64,.99,d.y))*.81);
   float st=hash(floor(vec2(atan(d.z,d.x)*150.,d.y*200.)));c+=smoothstep(.996,1.,st)*night*smoothstep(.03,.40,d.y)*.55;
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`});
 const sky=place(world,g.oval,mat,0,0,0,110);sky.receiveShadow=false;return u;
}
function closeThing(x,z){
 let distance=3.401,nearest=null;
 for(const [id,p] of Object.entries(MAP)){
   if(id==='spawn')continue;const d=Math.hypot(p.x-x,p.z-z);
   if(d<distance){nearest=id;distance=d;}
 }
 return nearest;
}
function titleSprite(name){
 const c=document.createElement('canvas');c.width=256;c.height=64;
 const cx=c.getContext('2d');cx.fillStyle='#19282bdc';cx.fillRect(6,5,244,54);
 cx.strokeStyle='#bedab674';cx.strokeRect(7,6,242,52);
 cx.fillStyle='#edf7ea';cx.font='600 25px system-ui';cx.textAlign='center';cx.textBaseline='middle';
 cx.fillText(String(name).slice(0,24),128,32,220);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false});
 const sprite=new T.Sprite(mat);sprite.position.y=2.14;sprite.scale.set(1.59,.398,1);
 return sprite;
}
export function mount(canvas,{onChange=()=>{},onNear=()=>{},onError=()=>{}}={}){
 let context;
 try{context=canvas?.getContext('webgl2',{alpha:false, antialias:true,powerPreference:'high-performance'});}catch{}
 if(!context)throw new Error('Eternal Monsters Online: WebGL 2 indisponível neste dispositivo.');
 const rr=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true});
 rr.outputColorSpace=T.SRGBColorSpace;rr.toneMapping=T.ACESFilmicToneMapping;rr.toneMappingExposure=1.08;
 rr.shadowMap.enabled=true;rr.shadowMap.type=T.PCFSoftShadowMap;
 rr.shadowMap.autoUpdate=false;rr.shadowMap.needsUpdate=true;
 const scene=new T.Scene();scene.fog=new T.FogExp2(0x77968c,.017);
 const camera=new T.PerspectiveCamera(54,1,.09,151);
 const ambiance=new T.HemisphereLight(0xcbe6ff,0x54604b,2.0);scene.add(ambiance);
 const sun=new T.DirectionalLight(0xffedcf,2.20);scene.add(sun);scene.add(sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0002;sun.shadow.normalBias=.036;
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:78});
 const bloom=new T.DirectionalLight(0xb9dbdb,1.34);bloom.position.set(6,7,9);scene.add(bloom);
 const world=new T.Group();scene.add(world);
 const grass=new T.PlaneGeometry(1,1,1,3),gp=grass.attributes.position;
 for(let i=0;i<gp.count;i++){const h=gp.getY(i)+.5;gp.setXYZ(i,gp.getX(i)*(1.02-h*.97)+h*h*.21,h,h*h*.26);}grass.computeVertexNormals();
 const triangle=new T.Shape();triangle.moveTo(-.5,-.05);triangle.lineTo(.5,-.05);triangle.lineTo(0,.52);triangle.closePath();
 const roof=new T.ExtrudeGeometry(triangle,{depth:1,bevelEnabled:false});roof.translate(0,0,-.5);
 const g={grass,roof,oval:new T.SphereGeometry(1,16,12),boulder:new T.IcosahedronGeometry(1,1),box:new T.BoxGeometry(1,1,1),
   ruby:new T.OctahedronGeometry(1,0),trunk:new T.CylinderGeometry(.63,1,1,7),cone:new T.ConeGeometry(1,1,8),
   cloak:new T.CylinderGeometry(.65,1,1,8),well:new T.CylinderGeometry(1,1,1,12,1,true),loop:new T.TorusGeometry(1,.052,6,30)};
 const skin=makeTexture(4410,'skin'),woodtex=makeTexture(4156,'wood'),soil=makeTexture(6912,'soil');soil.repeat.set(35,35);
 const mats={
   terrain:material(0xffffff,{vertexColors:true,map:soil,bumpMap:soil,bumpScale:.061}),
   wood:material(0x70543a,{map:woodtex,bumpMap:woodtex,bumpScale:.046}),
   stone:material(0x8c9288,{map:skin,bumpMap:skin,bumpScale:.051}),
   plaster:material(0xdac6a0,{map:skin,bumpMap:skin,bumpScale:.024}),
   slate:material(0x296389,{map:woodtex}),planter:material(0x409256),
   roof:material(0xc74a35,{map:woodtex,bumpMap:woodtex,bumpScale:.033}),
   leaves:material(0xffffff,{roughness:.93}),grass:material(0xffffff,{side:T.DoubleSide}),
   gold:material(0xc89b54,{roughness:.49}),
   windows:material(0xffb874,{roughness:.35,emissive:0xff9a53,emissiveIntensity:.42}),
   echo:material(0x927cdb,{emissive:0x9a6dd7,emissiveIntensity:.64}),
 };
 const uniforms=atmosphere(world,g);
 const fixedGeometries=new Set(Object.values(g)),fixedMaterials=new Set(Object.values(mats));
 let landGroup,water,vegetation,blockers=[],extraMaterials=[],regionIndex=0,zone=regionDescriptor(0);
 function clearTerrain(){
   if(!landGroup)return;
   const disposable=new Set(extraMaterials),geometry=new Set();
   landGroup.traverse(o=>{
     if(o.isInstancedMesh)o.dispose();
     if(o.geometry&&!fixedGeometries.has(o.geometry))geometry.add(o.geometry);
     if(o.material&&!fixedMaterials.has(o.material))disposable.add(o.material);
   });
   landGroup.removeFromParent();
   for(const g0 of geometry)g0.dispose();for(const m of disposable)m.dispose();
   extraMaterials=[];
 }
 function buildTerrain(index){
   clearTerrain();regionIndex=index;zone=regionDescriptor(index);
   landGroup=new T.Group();world.add(landGroup);
   if(index===0){
     water=terrain(landGroup,g,mats);vegetation=nature(landGroup,g,mats);blockers=village(landGroup,g,mats);
   }else{
     const result=regionLandscape(landGroup,g,mats,zone);
     water=result.water;vegetation=result.vegetation;blockers=result.blockers;extraMaterials=result.extraMaterials;
   }
   uniforms.tint.value.set(zone.fog);uniforms.shift.value=index===0?0:1;
 }
 const floorAt=(x,z)=>regionIndex===0?valleyFloorAt(x,z):
   ['serpente','fenda','lava','rio'].includes(zone.wet)&&Math.abs(z-3)<1.70&&Math.abs(x-zone.flow(3))<3.96?
     Math.max(-.07,zone.h(x,z)):zone.h(x,z);
 buildTerrain(0);
 const people=new T.Group();scene.add(people);const hero=avatar(people,g);
 const npc=avatar(people,g,true),nPos=MAP.lira;
 npc.host.position.set(nPos.x,floorAt(nPos.x,nPos.z)+.035,nPos.z);npc.host.rotation.y=.14;
 const identify=new T.MeshBasicMaterial({color:0xffdb94,transparent:true,opacity:.8,depthWrite:false});
 const wildMarker=new T.MeshBasicMaterial({color:0xbadfc4,transparent:true,opacity:.66,depthWrite:false});
 const markers=[],wild=[];
 const addMarker=(x,z,npc)=>{
   const y=floorAt(x,z), mt=npc?identify:wildMarker;
   const stone=place(people,g.ruby,mt,x,y+2.35,z,npc?.21:.12,npc?.39:.18,npc?.22:.13);
   const circle=place(people,g.loop,mt,x,y+.10,z,npc?.62:.87);circle.rotation.x=-Math.PI*.5;
   markers.push({stone,circle,alt:y+(npc?2.36:1.75),npc,x,z});
 };
 addMarker(nPos.x,nPos.z,true);
 for(const [id,p] of Object.entries(MAP)){
   if(!p.starter)continue;
   const a=spirit(people,g,id,skin);a.group.position.set(p.x,floorAt(p.x,p.z),p.z);
   addMarker(p.x,p.z,false);wild.push({a,p,id,i:wild.length});
 }
 let creature=spirit(people,g,'pyrax',skin),starter='pyrax';
 const peers=new Map(),callback=(fn,v)=>{try{fn(v);}catch(e){globalThis.console?.warn(e);}};
 const P={x:MAP.spawn.x,z:MAP.spawn.z,h:0,v:0,turn:Math.PI};
 const speed={x:0,z:0};
 const input={x:0,z:0,run:false};
 let near, pace=0,fps=30,quality='medium',level=1,request=0,dead=false,lost=false,visible=true,isDirty=true;
 let w=0,h=0,last=0,shadowNext=0,nextMove=0;
 let portrait=false,portraitTarget='auto',portraitBlend=0;let angle=0,pitch=.34,distance=6.45,angleSmooth=angle,pitchSmooth=pitch,distanceSmooth=distance;
 const pLook=new T.Vector3(),pCamera=new T.Vector3(),sceneLook=new T.Vector3();
 let battleId=null,arena;
 const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const portraitLight=new T.PointLight(0xffdfca,0,7,2);scene.add(portraitLight);
 const follow=new T.Vector3(P.x,1.47,P.z),start=performance.now();
 const tintDay=new T.Color(0x92c9dc),tintNight=new T.Color(0x232e48),warm=new T.Color(0xfbc58f),white=new T.Color(0xffeed9),blue=new T.Color(0x849bca);
 const disposeGroup=(group)=>{
   const materials=new Set();
   group.traverse(o=>{if(o.isSprite){o.material.map?.dispose();materials.add(o.material);}
     if(o.isMesh){materials.add(o.material);if(o.geometry.userData.uniqueAvatar)o.geometry.dispose();}
   });for(const m of materials)m.dispose();
   group.removeFromParent();
 };
 const send=(force=false)=>{
   const n=closeThing(P.x,P.z);
   if(n!==near||force){near=n;callback(onNear,near);}
   callback(onChange,{x:Math.round(P.x*100)/100,z:Math.round(P.z*100)/100});
 };
 function collision(x,z){
   return blockers.some(p=>Math.hypot(x-p.x,z-p.z)<p.r);
 }
 function canWalk(x,z){
   return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=45&&Math.abs(z)<=45&&!collision(x,z);
 }
 function escaping(x,z){
   // A seamless region switch can place a player inside a newly-built
   // feature. Permit outward movement without teleporting or changing canWalk.
   return blockers.every(q=>Math.hypot(x-q.x,z-q.z)>=q.r||
     (Math.hypot(P.x-q.x,P.z-q.z)<q.r&&Math.hypot(x-q.x,z-q.z)>Math.hypot(P.x-q.x,P.z-q.z)));
 }
 function setRegion(index){
   const i=regionNumber(index);if(i===regionIndex)return i;
   buildTerrain(i);vegetation.grass.visible=level>0;
   for(const m of markers){const y=floorAt(m.x,m.z);m.alt=y+(m.npc?2.36:1.75);m.circle.position.y=y+.10;}
   npc.host.position.y=floorAt(nPos.x,nPos.z)+.035;
   tintDay.set(zone.fog);scene.fog.density=i===0?.017:zone.land==='abismo'?.025:.014+(i%4)*.002;
   follow.y=floorAt(P.x,P.z)+1.16;rr.shadowMap.needsUpdate=true;
   return i;
 }
 function moveToward(x,z,run=false){
   if(!Number.isFinite(x)||!Number.isFinite(z)||battleId){input.x=input.z=0;return false;}
   const dx=clamp(x,-45,45)-P.x,dz=clamp(z,-45,45)-P.z,dist=Math.hypot(dx,dz);
   if(dist<.095){input.x=input.z=0;return false;}
   const a=Math.sin(angleSmooth),b=Math.cos(angleSmooth),gain=Math.min(1,dist*1.6)/dist;
   input.x=(b*dx-a*dz)*gain;input.z=(a*dx+b*dz)*gain;input.run=!!run;return true;
 }
 function setBattle(active,target){
   if(typeof active==='object'&&active){target=active.target;active=active.active;}
   const id=typeof target==='string'?target:target?.id??target?.species??near;
   battleId=active&&typeof id==='string'&&MAP[id]?.starter?id:null;
   if(battleId){
     portrait=false;input.x=input.z=speed.x=speed.z=0;
     arena??=createBattleScene(g,(parent,id)=>spirit(parent,g,id,skin),animateSpirit,woodtex);
     arena.begin(starter,battleId,zone);
   }else if(arena){
     arena.end();rr.shadowMap.needsUpdate=true;
   }
   return !!battleId;
 }
 function motion(dt,t){
   const mag=Math.hypot(input.x,input.z);
   if(mag>.01){
     const x=input.x*(mag>1?1/mag:1), z=input.z*(mag>1?1/mag:1),scale=input.run?8.2:4.7;
     const cos=Math.cos(angleSmooth),sin=Math.sin(angleSmooth);
     speed.x=lerp(speed.x,(cos*x+sin*z)*scale,1-Math.exp(-dt*13));
     speed.z=lerp(speed.z,(-sin*x+cos*z)*scale,1-Math.exp(-dt*13));
   }else{speed.x*=Math.exp(-dt*15);speed.z*=Math.exp(-dt*15);}
   const walk=Math.hypot(speed.x,speed.z);
   if(walk>.013){
     const x=clamp(P.x+speed.x*dt,-45,45),z=clamp(P.z+speed.z*dt,-45,45);
     if(canWalk(x,P.z)||escaping(x,P.z))P.x=x;
     if(canWalk(P.x,z)||escaping(P.x,z))P.z=z;
     const targ=Math.atan2(speed.x,speed.z),delta=Math.atan2(Math.sin(targ-P.turn),Math.cos(targ-P.turn));
     P.turn+=delta*clamp(dt*12,0,1);
   }
   if(P.v||P.h){P.v-=15*dt;P.h+=P.v*dt;if(P.h<=0){P.v=0;P.h=0;}}
   pace=lerp(pace,clamp(walk/7.2,0,1),clamp(dt*9,0,1));
   hero.host.position.set(P.x,floorAt(P.x,P.z)+.048,P.z);hero.host.rotation.y=P.turn;
   animateAvatar(hero,t,pace,P.h);
   const opponent=battleId?MAP[battleId]:null,a=opponent?Math.atan2(opponent.x-P.x,opponent.z-P.z):P.turn;
   const targetX=P.x+Math.cos(a)*.85-Math.sin(a)*(opponent?-.90:.60);
   const targetZ=P.z-Math.sin(a)*.85-Math.cos(a)*(opponent?-.90:.60);
   const c=creature.group,cx=c.position.x,cz=c.position.z;
   const sp=1-Math.exp(-dt*5.2),dx=(targetX-cx)*sp,dz=(targetZ-cz)*sp;
   c.position.set(cx+dx,floorAt(cx+dx,cz+dz)+.02+P.h*.37,cz+dz);
   if(opponent)c.rotation.y=Math.atan2(opponent.x-c.position.x,opponent.z-c.position.z);
   else if(Math.hypot(dx,dz)>.013)c.rotation.y=Math.atan2(dx,dz);
   animateSpirit(creature,t,Math.min(1,pace+(opponent?.29:.12)));
   if((walk>.03||isDirty)&&nextMove<t){send();nextMove=t+.12;isDirty=false;}
 }
 function tick(stamp){
   request=0;if(dead||lost||document.hidden||!visible)return;
   request=requestAnimationFrame(tick);
   if(stamp-last<1000/fps-1)return;
   const dt=last?Math.min(.075,(stamp-last)/1000):.025;last=stamp;
   const t=(stamp-start)*.001;
   const r=canvas.getBoundingClientRect();const nw=Math.round(r.width),nh=Math.round(r.height);
   if(!nw||!nh)return;
   if(nw!==w||nh!==h){
     w=nw;h=nh;
     const cap=level===0?.95:level===1?1.36:1.70,total=level===0?435000:level===1?737000:1080000;
     const dpr=Math.min(globalThis.devicePixelRatio||1,cap,Math.sqrt(total/(w*h)));
     rr.setPixelRatio(dpr);rr.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
   }
   if(battleId&&arena){
     try{arena.tick(stamp,t,w/h,!!reducedMotion?.matches,level);rr.render(arena.scene,arena.camera);}
     catch(e){lost=true;if(request)cancelAnimationFrame(request);request=0;callback(onError,e);}
     return;
   }
   motion(dt,t);
   animateAvatar(npc,t+.55,0);
   for(const {a,p,id,i} of wild){
     const wx=p.x+Math.sin(t*.51+i)*.37,wz=p.z+Math.cos(t*.43+i)*.32;
     a.group.position.set(wx,floorAt(wx,wz)+.015,wz);a.group.rotation.y=battleId===id?Math.atan2(P.x-wx,P.z-wz):t*.27+i;
     animateSpirit(a,t+i*.48,battleId===id?.33:.18);
   }
   for(const peer of peers.values()){
     const host=peer.model.host, dx=peer.x-host.position.x,dz=peer.z-host.position.z,mag=Math.hypot(dx,dz),sp=1-Math.exp(-dt*9.5);
     host.position.x+=dx*sp;host.position.z+=dz*sp;host.position.y=floorAt(host.position.x,host.position.z)+.035;
     if(mag>.09)host.rotation.y=Math.atan2(dx,dz);
     animateAvatar(peer.model,t+.3,clamp(mag,0,.73));
     if(peer.pet){
       const g=peer.pet.group,x=host.position.x+.70,z=host.position.z+.51;
       g.position.set(x,floorAt(x,z),z);g.rotation.y=host.rotation.y;animateSpirit(peer.pet,t,.22);
     }
   }
   markers.forEach((m,i)=>{
     m.stone.position.y=m.alt+Math.sin(t*2.1+i)*.145;
     m.stone.rotation.y=t*1.35+i;
     const k=(m.npc?.60:.87)+Math.sin(t*1.8+i)*.066; m.circle.scale.setScalar(k);
   });
   const cycle=t*.034+.90, sin=Math.sin(cycle),night=(1-smooth(sin,-.27,.20))*.91;
   const twilight=(1-smooth(Math.abs(sin),.02,.37))*.55;
   uniforms.light.value=twilight;uniforms.night.value=night;uniforms.t.value=t;
   uniforms.sun.value.set(Math.cos(cycle)*.83,Math.max(-.18,sin*.39),-.66).normalize();
   scene.fog.color.copy(tintDay).lerp(tintNight,night);
   water.uniforms.time.value=t;water.uniforms.night.value=night;
   ambiance.intensity=lerp(2.33,1.28,night);sun.intensity=lerp(2.91,.54,night);
   sun.color.copy(white).lerp(warm,twilight).lerp(blue,night);
   mats.windows.emissiveIntensity=lerp(.38,2.1,night);
   if(stamp>=shadowNext){
     sun.target.position.set(P.x,floorAt(P.x,P.z),P.z);
     sun.position.copy(sun.target.position).add(vec(-12+Math.cos(cycle)*3,24,-15));
     rr.shadowMap.needsUpdate=true;shadowNext=stamp+(level===0?485:level===1?218:132);
   }
   const easing=1-Math.exp(-dt*7.7);
   angleSmooth=lerp(angleSmooth,angle,easing);pitchSmooth=lerp(pitchSmooth,pitch,easing);distanceSmooth=lerp(distanceSmooth,distance,easing);
   follow.lerp(vec(P.x,floorAt(P.x,P.z)+1.16+P.h*.36,P.z),easing);
   const radial=Math.cos(pitchSmooth)*distanceSmooth;
   const x=follow.x+Math.sin(angleSmooth)*radial,z=follow.z+Math.cos(angleSmooth)*radial;
   camera.position.set(x,Math.max(floorAt(x,z)+.82,follow.y+Math.sin(pitchSmooth)*distanceSmooth),z);
   sceneLook.set(follow.x,follow.y,follow.z-1e-4);
   portraitBlend=lerp(portraitBlend,portrait?1:0,1-Math.exp(-dt*7));
   if(portraitBlend>.001){
     const pet=portraitTarget==='pet';
     const a=portraitTarget==='elia'||(portraitTarget==='auto'&&near==='lira')?npc:hero;
     const subject=pet?creature.group:a.host;
     const heading=subject.rotation.y+(pet?.76:.41);
     pLook.set(subject.position.x,subject.position.y+(pet?.72:1.04)+(a===hero&&!pet?P.h:0),subject.position.z);
     const zoomFactor=camera.aspect<.75?1.12:1;
     const portraitDistance=(pet?1.56:2.05)*zoomFactor;
     pCamera.set(pLook.x+Math.sin(heading)*portraitDistance,pLook.y+(pet?.25:.26),pLook.z+Math.cos(heading)*portraitDistance);
     camera.position.lerp(pCamera,portraitBlend);sceneLook.lerp(pLook,portraitBlend);
     portraitLight.position.copy(pCamera).add(vec(-.4,.7,-.1));portraitLight.intensity=portraitBlend*3.05;
   }else portraitLight.intensity=0;
   creature.group.visible=portraitTarget==='pet'||portraitBlend<.60;
   camera.lookAt(sceneLook);
   try{rr.render(scene,camera);}catch(e){lost=true;if(request)cancelAnimationFrame(request);request=0;callback(onError,e);}
 }
 const restart=()=>{if(!request&&!dead&&!lost&&!document.hidden&&visible)request=requestAnimationFrame(tick);};
 const vis=()=>{if(document.hidden&&request){cancelAnimationFrame(request);request=0;}else{last=0;restart();}};
 const fail=e=>{e.preventDefault();lost=true;if(request)cancelAnimationFrame(request);request=0;callback(onError,new Error('Eternal Monsters Online: o navegador interrompeu o contexto WebGL 2.'));};
 const restore=()=>{lost=false;w=0;last=0;rr.shadowMap.needsUpdate=true;restart();};
 canvas.addEventListener('webglcontextlost',fail);canvas.addEventListener('webglcontextrestored',restore);document.addEventListener('visibilitychange',vis);
 let observer;
 if('IntersectionObserver' in globalThis){observer=new IntersectionObserver(e=>{
   visible=e[0]?.isIntersecting??true;if(!visible&&request){cancelAnimationFrame(request);request=0;}else{last=0;restart();}
 });observer.observe(canvas);}
 function setPosition(x,z){
   if(!Number.isFinite(x)||!Number.isFinite(z))return;
   P.x=clamp(x,-45,45);P.z=clamp(z,-45,45);P.h=P.v=0;
   speed.x=speed.z=0;follow.set(P.x,floorAt(P.x,P.z)+1.16,P.z);
   creature.group.position.set(P.x+1.02,floorAt(P.x+1.02,P.z-.43),P.z-.43);isDirty=true;
   send(true);
 }
 const api={
   setRegion,canWalk,moveToward,setBattle,
   playBattleTurn(events,settings){return arena?.play(events,settings)||0;},
   setInput({x=0,z=0,run=false}={}){input.x=clamp(Number(x)||0,-1,1);input.z=clamp(Number(z)||0,-1,1);input.run=!!run;},
   jump(){if(P.h<=.02&&P.v<=0)P.v=6.75;},
   setQuality(q){
     quality=String(q).toLowerCase();level=['low','baixa','desempenho','0'].includes(quality)?0:['high','alta','ultra','2'].includes(quality)?2:1;
     fps=level===0?24:level===2?45:30;w=0;rr.shadowMap.enabled=level>0;rr.shadowMap.needsUpdate=true;
     vegetation.grass.visible=level>0;
   },
   setPosition,
   setStarter(id){
     const key=String(id).toLowerCase();if(!Object.hasOwn(starterPalette,key)||key===starter)return;
     const p=creature.group.position.clone(),q=creature.group.rotation.y;
     disposeGroup(creature.group);creature=spirit(people,g,key,skin);starter=key;
     creature.group.position.copy(p);creature.group.rotation.y=q;
   },
   setPeers(list){
     if(!Array.isArray(list))return;const keep=new Set();
     for(const a of list.slice(0,12)){
       const id=String(a?.id??'');if(!id||keep.has(id)||!Number.isFinite(a.x)||!Number.isFinite(a.z))continue;
       const x=clamp(a.x,-45,45),z=clamp(a.z,-45,45);keep.add(id);
       const key=String(a.starter??'').toLowerCase();
       if(!peers.has(id)){
         const model=avatarLite(people,g);model.host.position.set(x,floorAt(x,z),z);
         model.host.add(titleSprite(a.name||''));
         peers.set(id,{model,x,z,key,pet:Object.hasOwn(starterPalette,key)?spirit(people,g,key,skin):null});
       }
       const p=peers.get(id);p.x=x;p.z=z;
     }
     for(const [id,p] of peers)if(!keep.has(id)){disposeGroup(p.model.host);if(p.pet)disposeGroup(p.pet.group);peers.delete(id);}
   },
   setPortrait(enabled,target='auto'){portrait=!!enabled;portraitTarget=['hero','elia','pet'].includes(target)?target:'auto';return portrait;},
   togglePortrait(target='auto'){return this.setPortrait(!portrait,target);},
   look(dx,dy){angle-=clamp(Number(dx)||0,-180,180)*.0053;pitch=clamp(pitch+(Number(dy)||0)*.0042,.18,.99);},
   zoom(delta){distance=clamp(distance+(Number(delta)||0)*.0071,3.8,15.1);},
   dispose(){
     if(dead)return;dead=true;if(request)cancelAnimationFrame(request);observer?.disconnect();
     canvas.removeEventListener('webglcontextlost',fail);canvas.removeEventListener('webglcontextrestored',restore);document.removeEventListener('visibilitychange',vis);
     arena?.dispose();clearTerrain();
     const geometry=new Set(),mats=new Set(fixedMaterials),textures=new Set([skin,woodtex,soil]);
     scene.traverse(o=>{
       if(o.isInstancedMesh)o.dispose();
       if(o.geometry)geometry.add(o.geometry);
       if(o.material){mats.add(o.material);if(o.material.map)textures.add(o.material.map);}
     });
     Object.values(g).forEach(o=>geometry.add(o));
     for(const x of geometry)x.dispose();for(const x of mats)x.dispose();for(const x of textures)x.dispose();
     sun.shadow.dispose();rr.dispose();
   },
 };
 P.turn=Math.PI;setPosition(P.x,P.z);restart();return api;
}
