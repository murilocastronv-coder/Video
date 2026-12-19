import * as T from 'three';
export const MAP=Object.freeze({
 spawn:{x:0,z:12},lira:{x:0,z:4},
 braseiro:{x:-20,z:-15,starter:'pyrax'},marujo:{x:18,z:-21,starter:'aquaryn'},
 ramal:{x:26,z:7,starter:'sylvor'},centelha:{x:-27,z:12,starter:'voltari'},
 sussurro:{x:10,z:-33,starter:'nocthyr'},
});
const starterPalette={
 pyrax:[0xb44a2b,0xe29d64,0x542a24,0xffa65e],
 aquaryn:[0x336f88,0x94c2b9,0x274b53,0x6aedea],
 sylvor:[0x698070,0xb7b386,0x344c3a,0xb9ed78],
 voltari:[0x8881bd,0xced4ec,0x434a7d,0xffe58c],
 nocthyr:[0x63517d,0xb88eab,0x353048,0xcda5ff],
};
const palette={grassA:0x5c8062,grassB:0x3e644d,grassC:0x7d9777,trail:0xbba27c,stones:0x777e81,soft:0xd9c8a9};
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
const floorAt=(x,z)=>onBridge(x,z)?Math.max(.18,altitude(x,z)):altitude(x,z);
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
   const val=clamp(178+(r()-.5)*53+22*Math.sin(x*(type==='wood'?.38:.12)+Math.sin(y*.19)*1.6)+Math.cos(y*.15+x*.067)*19,62,244);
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
 const skin=material(pale?0xd4a180:0xb97856,{roughness:.64});
 const skinShade=material(pale?0xbe8069:0xa95d4c,{roughness:.71});
 const skinBlush=material(pale?0xce8979:0xb97161,{roughness:.80});
 const lip=material(pale?0xb56c68:0x9e5e56,{roughness:.62});
 const dark=material(0x39212c,{roughness:.78});
 const hair=material(pale?0xc1ac95:0x3c2b26,{roughness:.59});
 const hairHi=material(pale?0xd2c3ad:0x51362b,{roughness:.57});
 const hairLo=material(pale?0x91857a:0x271c23,{roughness:.65});
 const iris=material(pale?0x638d79:0x87744f,{roughness:.30,emissive:pale?0x193731:0x2d1f15,emissiveIntensity:.07});
 const sclera=material(0xe9ddd0,{roughness:.35});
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
 const head=new T.Group();head.position.y=1.485;head.scale.set(.98,.95,.99);rig.add(head);
 const faceShape=sculpt([
   [-.181,.001,.001,.001,.028],[-.161,.048,.045,.058,.024],[-.135,.083,.061,.076,.023],
   [-.102,.109,.081,.091,.012],[-.052,.133,.097,.100,.007],
   [-.011,.141,.111,.117,.000],[.036,.143,.111,.120,.000],
   [.079,.137,.118,.121,-.003],[.130,.116,.103,.109,-.011],[.160,.073,.063,.071,-.014],[.177,.001,.001,.001],
 ],30);
 place(head,faceShape,skin,0,0,0,1,1,1,true);
 const eyes=[];
 for(const d of [-1,1]){
   place(head,g.oval,skin,d*.136,-.016,-.016,.031,.052,.023).rotation.z=-d*.19;
   place(head,g.oval,skinShade,d*.148,-.018,.001,.015,.036,.012).rotation.z=-d*.15;
   place(head,g.oval,skin,d*.147,-.045,.014,.014,.019,.012);
   if(pale)place(head,g.oval,gold,d*.148,-.057,.022,.013,.015,.011);
   place(head,g.oval,skinBlush,d*.091,-.047,.074,.032,.018,.008).rotation.z=d*.15;
   const eye=new T.Group();eye.position.set(d*.060,.007,.091);
   eye.rotation.y=d*.39;eye.rotation.z=d*(pale?.035:.069);head.add(eye);
   place(eye,g.oval,skinShade,0,-.001,.006,.056,.029,.015);
   const orb=new T.Group();eye.add(orb);eyes.push(orb);
   place(orb,g.oval,dark,0,.002,.013,.050,.023,.019);
   place(orb,g.oval,sclera,0,.000,.022,.043,.017,.015);
   place(orb,g.oval,iris,-d*.001,.000,.034,.018,.018,.010);
   place(orb,g.oval,dark,-d*.001,.000,.041,.008,.013,.006);
   place(orb,g.oval,glint,-.006,.007,.046,.006,.005,.003);
   place(orb,g.oval,glint,.007,-.005,.046,.002,.002,.003);
   ribbon(eye,hairLo,[[-.043,.005,.019],[-.019,.021,.028],[.018,.021,.027],[.045,.008,.019]],.005);
   ribbon(eye,skin,[[-.041,-.005,.020],[-.011,-.017,.026],[.020,-.016,.027],[.047,-.005,.020]],.0042);
   ribbon(head,hairLo,[[d*.025,.053,.113],[d*.059,pale?.067:.056,.112],[d*.083,.060,.094],[d*.108,.047,.075]],pale?.0065:.008);
 }
 place(head,g.oval,skin,0,-.020,.108,.018,.048,.024).rotation.x=.20;
 place(head,g.oval,skin,0,-.049,.130,.022,.015,.017);
 for(const d of [-1,1]){
   place(head,g.oval,skinShade,d*.017,-.057,.128,.010,.007,.011);
   place(head,g.oval,dark,d*.014,-.059,.138,.004,.0025,.004);
 }
 const mouth=new T.Group();mouth.position.set(0,-.100,.106);head.add(mouth);
 place(mouth,g.oval,lip,0,-.004,0,.035,.012,.020);
 ribbon(mouth,dark,[[-.032,.003,.008],[-.013,.002,.020],[0,.000,.021],[.014,.002,.020],[.032,.005,.009]],.0033);
 ribbon(mouth,skinBlush,[[-.024,-.006,.012],[0,-.009,.020],[.024,-.006,.012]],.0032);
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
 const face=material(p[0],{map:tex,bumpMap:tex,bumpScale:.013,roughness:.72});
 const belly=material(p[1],{map:tex});
 const hide=material(p[2],{map:tex});
 const ember=material(p[3],{emissive:p[3],emissiveIntensity:.75,roughness:.34});
 const pupil=material(0x171421,{roughness:.28}), bony=material(0xc9ae85);
 const group=new T.Group();parent.add(group);const rig=new T.Group();group.add(rig);
 const aquatic=picked==='aquaryn',leaves=picked==='sylvor',cat=picked==='pyrax',storm=picked==='voltari',voidborn=picked==='nocthyr';
 const bodyScale=aquatic?[.31,.33,.57]:leaves?[.43,.44,.49]:cat?[.243,.293,.51]:storm?[.24,.31,.46]:[.30,.33,.43];
 place(rig,g.oval,face,0,.63,0,...bodyScale,true);
 place(rig,g.oval,belly,0,.57,.17,bodyScale[0]*.91,.27,.39);
 place(rig,g.oval,face,0,.81,.28,cat?.223:.26,cat?.31:.34,.247,true);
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
   place(orb,g.oval,pupil,0,.001,.073,cat?.010:.024,cat?.025:.042,.015);
   place(orb,g.oval,glint,-.011,.010,.082,.0075,.007,.004);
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
   if(aquatic){const o=place(head,g.ruby,ember,d*.27,.039,.127,.17,.088,.155);o.rotation.z=d*.37;}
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
   const a=new T.Group();a.position.set(d*(leaves?.24:.197),.572,.272*f);rig.add(a);legs.push({a,d,f});
   place(a,g.oval,face,d*.037,-.13,-f*.017,.12,.231,.13,true);
   place(a,g.oval,hide,d*.042,-.35,.025,.089,.148,.085,true);
   place(a,g.oval,belly,d*.044,-.472,.073,.119,.084,.14,true);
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
 o.head.rotation.x=Math.sin(t*1.6)*.045-motion*.12;
 o.tail.rotation.y=Math.sin(t*3.1)*(.18+motion*.17);
 for(const {a,d,f} of o.legs)a.rotation.x=Math.sin(t*8.9+d*f*Math.PI*.50)*motion*.42;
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
 const green=new T.Color(0x507b5a),light=new T.Color(0x7d9d65);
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
   const roof=place(u,g.roof,m.roof,0,2.39,0,w+ .38,1.21,l+.39,true);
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
   const y=floorAt(x,z);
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
function atmosphere(world,g){
 const u={light:{value:.15},sun:{value:vec(-.70,.47,-.38)},night:{value:0},t:{value:0}};
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 sun;uniform float light,night,t;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
 void main(){
   vec3 d=normalize(v);float h=pow(max(0.,d.y),.46);
   vec3 near=mix(vec3(.48,.65,.67),vec3(.76,.49,.42),light*(1.-night));near=mix(near,vec3(.073,.111,.21),night);
   vec3 top=mix(vec3(.12,.33,.51),vec3(.016,.039,.127),night);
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
   roof:material(0xa34b38,{map:woodtex,bumpMap:woodtex,bumpScale:.033}),
   leaves:material(0xffffff,{roughness:.93}),grass:material(0xffffff,{side:T.DoubleSide}),
   gold:material(0xc89b54,{roughness:.49}),
   windows:material(0xffb874,{roughness:.35,emissive:0xff9a53,emissiveIntensity:.42}),
   echo:material(0x927cdb,{emissive:0x9a6dd7,emissiveIntensity:.64}),
 };
 const uniforms=atmosphere(world,g);
 const water=terrain(world,g,mats);
 const vegetation=nature(world,g,mats);
 const blockers=village(world,g,mats);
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
   markers.push({stone,circle,alt:y+(npc?2.36:1.75),npc});
 };
 addMarker(nPos.x,nPos.z,true);
 for(const [id,p] of Object.entries(MAP)){
   if(!p.starter)continue;
   const a=spirit(people,g,p.starter,skin);a.group.position.set(p.x,floorAt(p.x,p.z),p.z);
   addMarker(p.x,p.z,false);wild.push({a,p,i:wild.length});
 }
 let creature=spirit(people,g,'pyrax',skin),starter='pyrax';
 const peers=new Map(),callback=(fn,v)=>{try{fn(v);}catch(e){globalThis.console?.warn(e);}};
 const P={x:MAP.spawn.x,z:MAP.spawn.z,h:0,v:0,turn:Math.PI};
 const speed={x:0,z:0};
 const input={x:0,z:0,run:false};
 let near, pace=0,fps=30,quality='medium',level=1,request=0,dead=false,lost=false,visible=true,isDirty=true;
 let w=0,h=0,last=0,shadowNext=0,nextMove=0;
 let portrait=false,portraitTarget='auto',portraitBlend=0;let angle=0,pitch=.54,distance=7.6,angleSmooth=angle,pitchSmooth=pitch,distanceSmooth=distance;
 const pLook=new T.Vector3(),pCamera=new T.Vector3(),sceneLook=new T.Vector3();
 const portraitLight=new T.PointLight(0xffdfca,0,7,2);scene.add(portraitLight);
 const follow=new T.Vector3(P.x,1.47,P.z),start=performance.now();
 const tintDay=new T.Color(0x94afa4),tintNight=new T.Color(0x232e48),warm=new T.Color(0xfbc58f),white=new T.Color(0xffeed9),blue=new T.Color(0x849bca);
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
   if(blockers.some(p=>Math.hypot(x-p.x,z-p.z)<p.r))return true;
   return false;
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
     if(!collision(x,P.z))P.x=x;
     if(!collision(P.x,z))P.z=z;
     const targ=Math.atan2(speed.x,speed.z),delta=Math.atan2(Math.sin(targ-P.turn),Math.cos(targ-P.turn));
     P.turn+=delta*clamp(dt*12,0,1);
   }
   if(P.v||P.h){P.v-=15*dt;P.h+=P.v*dt;if(P.h<=0){P.v=0;P.h=0;}}
   pace=lerp(pace,clamp(walk/7.2,0,1),clamp(dt*9,0,1));
   hero.host.position.set(P.x,floorAt(P.x,P.z)+.048,P.z);hero.host.rotation.y=P.turn;
   animateAvatar(hero,t,pace,P.h);
   const targetX=P.x+Math.cos(P.turn)*.85-Math.sin(P.turn)*.60;
   const targetZ=P.z-Math.sin(P.turn)*.85-Math.cos(P.turn)*.60;
   const c=creature.group,cx=c.position.x,cz=c.position.z;
   const sp=1-Math.exp(-dt*5.2),dx=(targetX-cx)*sp,dz=(targetZ-cz)*sp;
   c.position.set(cx+dx,floorAt(cx+dx,cz+dz)+.02+P.h*.37,cz+dz);
   if(Math.hypot(dx,dz)>.013)c.rotation.y=Math.atan2(dx,dz);animateSpirit(creature,t,Math.min(1,pace+.12));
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
   motion(dt,t);
   animateAvatar(npc,t+.55,0);
   for(const {a,p,i} of wild){
     const wx=p.x+Math.sin(t*.51+i)*.37,wz=p.z+Math.cos(t*.43+i)*.32;
     a.group.position.set(wx,floorAt(wx,wz)+.015,wz);a.group.rotation.y=t*.27+i;
     animateSpirit(a,t+i*.48,.18);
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
     const geometry=new Set(),mats=new Set(),textures=new Set([skin,woodtex,soil]);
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
