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
function avatar(parent,g,pale=false){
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
function spirit(parent,g,id,tex){
 const picked=String(id).toLowerCase();
 const p=starterPalette[picked]||starterPalette.pyrax;
 const face=material(p[0],{map:tex,bumpMap:tex,bumpScale:.025});
 const belly=material(p[1],{map:tex});
 const hide=material(p[2],{map:tex});
 const ember=material(p[3],{emissive:p[3],emissiveIntensity:.75,roughness:.34});
 const pupil=material(0x171421,{roughness:.28}), bony=material(0xc9ae85);
 const group=new T.Group();parent.add(group);const rig=new T.Group();group.add(rig);
 const aquatic=picked==='aquaryn',leaves=picked==='sylvor',cat=picked==='pyrax',storm=picked==='voltari',voidborn=picked==='nocthyr';
 const bodyScale=aquatic?[.31,.33,.57]:leaves?[.43,.44,.49]:cat?[.285,.31,.49]:storm?[.24,.31,.46]:[.30,.33,.43];
 place(rig,g.oval,face,0,.63,0,...bodyScale,true);
 place(rig,g.oval,belly,0,.57,.17,bodyScale[0]*.91,.27,.39);
 place(rig,g.oval,face,0,.81,.28,.26,.34,.247,true);
 const head=new T.Group();head.position.set(0,.92,.35);rig.add(head);
 place(head,g.oval,face,0,.075,.13,cat?.275:.258,.239,.251,true);
 place(head,g.oval,belly,0,-.032,.294,.206,.109,aquatic?.222:.147);
 place(head,g.oval,hide,0,-.076,.343,.17,.020,.10);
 place(head,g.oval,hide,0,.009,aquatic?.486:.409,.073,.043,.039);
 const fins=[];
 for(const d of [-1,1]){
   place(head,g.oval,hide,d*.143,.11,.304,.094,.071,.061);
   place(head,g.oval,ember,d*.144,.113,.351,.059,.054,.032);
   place(head,g.oval,pupil,d*.145,.111,.374,cat?.016:.024,.042,.016);
   let a=place(head,g.cone,cat?face:bony,d*.165,.253,.11,cat?.101:.069,aquatic?.287:.254,.091,true);
   a.rotation.z=-d*(cat?.34:.44);a.rotation.x=-.30;
   if(cat)place(head,g.cone,belly,d*.176,.244,.157,.053,.145,.044).rotation.z=-d*.35;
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
 place(tail,g.ruby,ember,0,.289,-.694,aquatic?.23:.119,cat?.164:.103,.17).rotation.x=.34;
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
 return {group,rig,head,tail,legs,fins,glow:ember};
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
}
function animateSpirit(o,t,motion){
 o.rig.position.y=.019*Math.sin(t*2.6)+Math.abs(Math.sin(t*7.7))*motion*.058;
 o.head.rotation.x=Math.sin(t*1.6)*.045-motion*.12;
 o.tail.rotation.y=Math.sin(t*3.1)*(.18+motion*.17);
 for(const {a,d,f} of o.legs)a.rotation.x=Math.sin(t*8.9+d*f*Math.PI*.50)*motion*.42;
 for(const {wing,d} of o.fins)wing.rotation.z=Math.sin(t*3.6)*d*.126-motion*d*.1;
 o.glow.emissiveIntensity=.65+Math.sin(t*3.5)*.084;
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
 let delayedRender=0;let angle=0,pitch=.54,distance=7.6,angleSmooth=angle,pitchSmooth=pitch,distanceSmooth=distance;
 const follow=new T.Vector3(P.x,1.47,P.z),start=performance.now();
 const tintDay=new T.Color(0x94afa4),tintNight=new T.Color(0x232e48),warm=new T.Color(0xfbc58f),white=new T.Color(0xffeed9),blue=new T.Color(0x849bca);
 const disposeGroup=(group)=>{
   const materials=new Set();
   group.traverse(o=>{if(o.isSprite){o.material.map?.dispose();materials.add(o.material);}
     if(o.isMesh){materials.add(o.material);}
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
   camera.lookAt(follow.x,follow.y,follow.z-1e-4);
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
         const model=avatar(people,g);model.host.position.set(x,floorAt(x,z),z);
         model.host.add(titleSprite(a.name||''));
         peers.set(id,{model,x,z,key,pet:Object.hasOwn(starterPalette,key)?spirit(people,g,key,skin):null});
       }
       const p=peers.get(id);p.x=x;p.z=z;
     }
     for(const [id,p] of peers)if(!keep.has(id)){disposeGroup(p.model.host);if(p.pet)disposeGroup(p.pet.group);peers.delete(id);}
   },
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
