'use strict';

function createSkyWorld(THREE){
 const STEP=24, height=y=>(470-y)/STEP, units=x=>x/STEP;
 const color=(x)=>new THREE.Color(x);
 const metallic=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.2,roughness:.48});
 const ground=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});
 const sheen=new THREE.MeshBasicMaterial({vertexColors:true,color:0xffffff});
 const water=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.73,roughness:.22,metalness:.16,side:THREE.DoubleSide,depthWrite:false});
 const cube=new THREE.BoxGeometry(1,1,1);
 const gem=new THREE.OctahedronGeometry(1,0);
 const boulder=new THREE.IcosahedronGeometry(1,0);
 const shrub=new THREE.IcosahedronGeometry(1,1);
 const tube=new THREE.CylinderGeometry(.5,.53,1,8);
 const spike=new THREE.ConeGeometry(.5,1,7);
 const panel=new THREE.TorusGeometry(1,.17,6,16);
 const support=new THREE.CylinderGeometry(.5,.57,1,6);
 const root=new THREE.ConeGeometry(.5,1,5);
 const geometryCache=new WeakMap(), T=new THREE.Matrix4(), V=new THREE.Vector3(), Q=new THREE.Quaternion(), S=new THREE.Vector3(), E=new THREE.Euler();
 const simplex=(seed)=>{let r=seed>>>0;return ()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296;}};
 const blend=(a,b,t)=>a.clone().lerp(b,t);
 const shade=(a,n)=>a.clone().multiplyScalar(n);

 class Batch{
  constructor(){this.xyz=[];this.rgb=[];}
  triangle(a,b,c,ca,cb=ca,cc=ca){
   for(const v of [a,b,c])this.xyz.push(v[0],v[1],v[2]);
   for(const k of [ca,cb,cc])this.rgb.push(k.r,k.g,k.b);
  }
  quad(a,b,c,d,ca,cb=ca,cc=ca,cd=ca){
   this.triangle(a,b,c,ca,cb,cc);this.triangle(a,c,d,ca,cc,cd);
  }
  put(g,x,y,z,sx,sy,sz,c,rx=0,ry=0,rz=0){
   V.set(x,y,z);E.set(rx,ry,rz);Q.setFromEuler(E);S.set(sx,sy,sz);T.compose(V,Q,S);
   let attr=geometryCache.get(g);
   if(!attr){attr=(g.index?g.toNonIndexed():g).attributes.position.array;geometryCache.set(g,attr);}
   const m=T.elements, xyz=this.xyz, rgb=this.rgb;
   for(let i=0;i<attr.length;i+=3){
    const a=attr[i],b=attr[i+1],d=attr[i+2];
    xyz.push(m[0]*a+m[4]*b+m[8]*d+m[12],m[1]*a+m[5]*b+m[9]*d+m[13],m[2]*a+m[6]*b+m[10]*d+m[14]);
    rgb.push(c.r,c.g,c.b);
   }
  }
  mesh(parent, material, name){
   if(!this.xyz.length)return null;
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3));
   g.computeVertexNormals();g.computeBoundingSphere();
   const mesh=new THREE.Mesh(g,material);mesh.name=name;mesh.receiveShadow=material===ground;
   parent.add(mesh);return mesh;
  }
 }
 const groupAt=(parent,name,x,y,bounds)=>{const g=new THREE.Group();g.name=name;g.position.set(x,y,0);g.userData.boundsX=bounds;parent.add(g);return g;};
 const slates=['#233441','#18374a','#372c46','#384b62','#483447','#322d4c','#263e39','#584143','#2b2949','#2b3b58'].map(color);
 const soils=['#aca285','#a69b78','#877bb1','#c4d2e6','#d19a76','#a9aecd','#9caa74','#cd9b72','#837bbf','#ada7a4'].map(color);
 const creams=['#f1dea5','#dcf2ac','#d9bfec','#e2f6fe','#ffe0a2','#f7c7da','#c9e6a8','#ffe6ab','#a8f3fa','#ffefc2'].map(color);

 function createIsland(stageGroup,stage,p,i,palette){
  const [sky,dusk,sun,leaf,rock,amber]=palette;
  const slate=slates[stage.world], soil=soils[stage.world], cream=creams[stage.world];
  const W=units(p.w), X=units(p.x), level=height(p.y), r=simplex(p.seed*5763+stage.ch*29+12);
  const mid=W*.5, depth=2.65+r()*1.15, bottom=2.3+r()*1.6;
  const land=groupAt(stageGroup,'Island '+(i+1),X,level,[X-1.6,X+W+1.6]);
  const b=new Batch(), details=new Batch(), light=new Batch(), cascade=new Batch();
  const top=[];
  for(let n=0;n<16;n++){
   const a=n*Math.PI/8, zz=Math.sin(a)*depth;
   let xx=Math.cos(a),d=Math.abs(xx);
   xx=Math.sign(xx)*Math.pow(d,.65)*mid+mid;
   top.push([xx,0,zz*(.88+r()*.24)]);
  }
  const rings=[top];
  const strata=[[-.12,.99,1],[-.47,1.025,1.02],[-.59,.98,.98],[-1.02,.92,1.04],[-1.25,.84,.96],[-1.48,.78,.94],[-bottom*.72,.57,.72],[-bottom,.23,.49],[-bottom*1.22,.11,.21]];
  for(let m=0;m<strata.length;m++){
   const [base,scale,ds]=strata[m];
   rings.push(top.map(([x,_,z])=>[mid+(x-mid)*scale+(m>2?(r()-.5)*.49:0),base+(r()-.5)*(m<3?.079:.43),z*ds+(m>2?(r()-.5)*.56:0)]));
  }
  const center=[mid,0,0], topsoil=blend(soil,leaf,stage.world===3?.28:.34);
  for(let n=0;n<top.length;n++){
   const j=(n+1)%top.length;
   b.triangle(center,top[j],top[n],shade(topsoil,.88+r()*.12),shade(leaf,.52+r()*.22),shade(leaf,.58+r()*.24));
  }
  const bands=[blend(leaf,slate,.32),blend(leaf,rock,.58),blend(rock,cream,.21),blend(rock,slate,.20),blend(rock,cream,.39),blend(slate,rock,.44),blend(rock,slate,.69),blend(rock,slate,.88),slate];
  for(let m=0;m<rings.length-1;m++)for(let n=0;n<top.length;n++){
   const j=(n+1)%top.length,c1=shade(bands[m],.69+r()*.40),c2=shade(bands[m],.74+r()*.36);
   b.triangle(rings[m][n],rings[m][j],rings[m+1][n],c1);
   b.triangle(rings[m][j],rings[m+1][j],rings[m+1][n],c2);
  }
  for(let n=0;n<top.length;n++)b.triangle(rings.at(-1)[n],rings.at(-1)[(n+1)%top.length],[mid,-bottom*1.26,.05],slate);
  // Embedded trail: subdued layers and irregular cut-stone pavers at the walkable height.
  const trail=blend(soil,cream,.39), step=Math.max(9,Math.ceil(W*1.75));
  for(let n=0;n<step;n++){
   const x0=.035+(W-.07)*n/step,x1=.035+(W-.07)*(n+1)/step;
   const phase=(z)=>.13*Math.sin(z*.81+i), narrow=Math.min(1,(x0+.2)*1.7,(W-x1+.2)*1.7), d=.69*narrow;
   const ca=shade(trail,.73+r()*.28);
   b.quad([x0,.006,phase(x0)+d],[x1,.006,phase(x1)+d],[x1,.006,phase(x1)-d],[x0,.006,phase(x0)-d],ca);
   for(let k=0;k<2;k++){
    const x=(x0+x1)*.5+(r()-.5)*.17,z=phase(x)+(k===0?-.29:.29)*narrow+(r()-.5)*.13;
    b.put(cube,x,.006,z,Math.max(.09,(x1-x0)*(.36+r()*.48)),.022,.31*narrow,shade(trail,.9+r()*.26),0,(r()-.5)*.27,0);
   }
  }
  // Cliff faces carry root tendrils, jutting plates, mineral grains and strata.
  for(let n=0;n<16;n++){
   const x=mid+(r()-.5)*W*.80;
   const z=depth*(.48+r()*.46)*(r()<.72?1:-1);
   const y=-.38-r()*bottom*.56;
   b.put(boulder,x,y,z,.22+r()*.52,.12+r()*.37,.22+r()*.52,shade(blend(slate,rock,.41+r()*.4),.84+r()*.26),r(),r()*5,r());
   if(n%4===0)b.put(root,x,y-.3,z,.05+r()*.12,.39+r()*.66,.07,shade(leaf,.26+r()*.32),Math.PI+(r()-.5)*.59,0,(r()-.5)*.55);
  }
  for(let n=0;n<41;n++){
   const x=.33+(W-.66)*r(), z=(.86+r()*1.18)*(r()<.54?1:-1);
   if(Math.pow((x-mid)/mid,2)+Math.pow(z/(depth*.93),2)>1.01)continue;
   if(n%9===0){b.put(boulder,x,.06,z,.13+r()*.23,.08+r()*.17,.14+r()*.16,shade(rock,.68+r()*.34),r(),r()*3,r());continue;}
   const h=.12+r()*.25, col=shade(leaf,.41+r()*.58);
   for(let q=0;q<4;q++){
    const ox=x+(r()-.5)*.22,oz=z+(r()-.5)*.25,h1=h*(.51+r()*.70);
    const tip=[ox+(r()-.5)*.22,h1,oz+(r()-.5)*.23];
    b.triangle([ox-.024,.01,oz],tip,[ox+.028,.01,oz+.02],shade(col,.65),col,shade(col,.79));
    b.triangle([ox,.01,oz-.034],tip,[ox,.01,oz+.034],shade(col,.68),col,shade(col,.77));
   }
   if((n+i)%6===0){
    const stem=.23+r()*.16;
    b.put(spike,x,stem*.48,z,.042,stem,.04,shade(leaf,.59));
    const petal=[amber,sun,cream,blend(leaf,cream,.54)][(n+i)%4];
    for(let k=0;k<5;k++)b.put(gem,x+.083*Math.cos(k*1.2566),stem,z+.083*Math.sin(k*1.2566),.065,.033,.059,petal,0,k,0);
    light.put(gem,x,stem+.018,z,.039,.037,.039,shade(cream,.84));
   }
  }

  function crystal(x,z,size,sparks=true){
   const fac=shade(blend(rock,cream,.4),.54);
   b.put(boulder,x,.12,z,.36*size,.16*size,.31*size,fac,0,r()*6,0);
   for(let n=0;n<4;n++){
    const offset=(n-1.5)*.143*size,h=(n===1?.74:.29+.18*r())*size;
    const c=blend(leaf,cream,r()*.58);
    details.put(gem,x+offset,h*.49,z+(r()-.5)*.25*size,.123*size,h,.105*size,c,.11,(n*1.23),-.16+n*.085);
    if(sparks&&n===1)light.put(gem,x+offset,h*.84,z+.038,.044*size,.068*size,.044*size,blend(c,cream,.55));
   }
  }
  function tree(x,z,size){
   const bark=shade(blend(rock,soil,.42),.50), canopy=shade(leaf,.56);
   b.put(tube,x,.55*size,z,.19*size,1.18*size,.19*size,bark,0,0,-.16);
   b.put(tube,x-.14*size,.81*size,z+.09*size,.105*size,.53*size,.10*size,bark,.22,0,.57);
   const winter=stage.world===3||stage.world===5;
   if(winter){
    for(let n=0;n<3;n++)b.put(spike,x+.034*size,(1.02+n*.34)*size,z,(1.36-n*.25)*size,.81*size,(1.32-n*.22)*size,shade(blend(canopy,cream,.34+n*.12),.9+r()*.14),0,n*.5,0);
   }else{
    for(let n=0;n<6;n++){
     const a=n*2.39, d=n===0?0:.39+r()*.28;
     b.put(n===0?shrub:boulder,x+Math.sin(a)*size*d,(1.21+r()*.55)*size,z+Math.cos(a)*size*d,.55*size,.42*size,.53*size,shade(canopy,.72+r()*.42),.3,a,.2);
    }
    for(let n=0;n<3;n++)b.put(gem,x+Math.sin(n*2)*size*.46,(1.35+r()*.2)*size,z+.36*size,.075,.09,.08,shade(amber,.84+r()*.15),0,r(),0);
   }
  }
  function lamp(x,z){
   const trim=shade(cream,.68), iron=shade(slate,.76);
   details.put(tube,x,.08,z,.40,.16,.40,iron);
   details.put(tube,x,.81,z,.11,1.53,.11,iron);
   details.put(tube,x,1.46,z,.18,.07,.18,trim,0,.4,0);
   details.put(tube,x,1.64,z,.32,.06,.32,iron);
   light.put(cube,x,1.77,z,.17,.22,.17,shade(amber,1.12));
   details.put(tube,x,1.91,z,.29,.07,.29,trim,0,.4,0);
   details.put(spike,x,2.025,z,.35,.21,.35,iron,0,.4,0);
   for(const dx of [-.107,.107])for(const dz of [-.107,.107])details.put(cube,x+dx,1.78,z+dz,.032,.24,.032,iron);
  }
  function ruin(x,z,k){
   const stone=blend(rock,cream,.38), seam=shade(slate,.78), size=.88+r()*.33,w=.49*size;
   for(const s of [-1,1]){
    const cx=x+s*.89*size;
    b.put(cube,cx,.08,z,w+.21,.16,.55,shade(stone,.78));
    for(let n=0;n<5;n++)b.put(cube,cx+(n%2?.035:-.035),(n*.33+.30)*size,z,w,.314*size,.53*size,shade(stone,.66+r()*.35),0,(n%3-1)*.07,0);
    b.put(cube,cx,1.92*size,z,w+.12,.13,.61,shade(stone,.89));
   }
   for(let n=0;n<9;n++){
    const a=(n+.5)*Math.PI/9;
    b.put(cube,x+Math.cos(a)*.88*size,1.9*size+Math.sin(a)*.76*size,z,.38*size,.46*size,.55,shade(stone,.71+r()*.34),0,0,a-Math.PI/2);
   }
   details.put(cube,x,1.11*size,z-.34,.91,.12,.19,seam);
   if(k%2===0)light.put(gem,x,2.69*size,z+.17,.115,.20,.09,shade(amber,1.06));
  }
  function windmill(x,z){
   const brick=blend(rock,cream,.5), roof=shade(blend(rock,slate,.48),.82), cap=shade(cream,.81);
   b.put(support,x,.78,z,1.15,1.52,1.15,brick);
   b.put(spike,x,1.84,z,1.34,.66,1.34,roof,0,.25,0);
   b.put(cube,x,.34,z+.52,.30,.59,.049,roof);
   for(const xw of [-.26,.26])light.put(cube,x+xw,1.04,z+.43,.135,.19,.075,amber);
   const blades=new Batch(), rot=new THREE.Group();
   rot.position.set(x,1.45,z+.68);land.add(rot);
   blades.put(tube,0,0,0,.34,.22,.34,cap,Math.PI*.5);
   for(let n=0;n<4;n++){
    const a=n*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
    blades.put(cube,c*.49,s*.49,0,.89,.075,.08,roof,0,0,a);
    blades.put(cube,c*.84-s*.15,s*.84+c*.15,0,.54,.27,.059,cap,0,0,a);
   }
   blades.mesh(rot,metallic,'Windmill rotor');stageGroup.userData.rotors.push({object:rot,speed:1.04,phase:r()*6,axis:'z'});
  }
  if(i!==stage.platforms.length-1){
   const x=.24+W*(.28+r()*.44), z=-depth*.61;
   if(stage.world===0||stage.world===1||stage.world===6||stage.world===9){if(i%4===1)windmill(x,z);else if(i%4===2)ruin(x,z,i);else tree(x,z,.83+r()*.50);}
   else if(stage.world===2||stage.world===4||stage.world===7){if(i%3===0)windmill(x,z);else if(i%3===2)tree(x,z,.72+r()*.36);else ruin(x,z,i);}
   else {if(i%3===0&&stage.world!==8)tree(x,z,.82+r()*.51);else if(i%3===1)ruin(x,z,i);else{crystal(x,z,1.65);crystal(x+1.25,z+.18,1.13);}}
  }
  for(let n=0;n<3;n++)if((i+n+stage.world)%3!==0)crystal(W*(.20+n*.26)+r()*.24,1.22+(n%2)*.24,.55+r()*.54,n%2===0);
  if(i%3===0||p.check||p.end)lamp(W*.24,-1.47);
  if(i%4===2)lamp(W*.81,-1.50);

  // Wide, rolled ribbon overflow on occasional front ledges, below the path.
  if((i+stage.beat+stage.world)%5===2&&!p.check&&!p.end){
   const cx=W*(.43+r()*.21), at=depth*.94, fall=1.6+r()*1.1;
   const streams=blend(color('#52c9e6'),cream,.34), shadow=blend(slate,streams,.54);
   b.put(boulder,cx,.017,at-.39,.76,.14,.53,blend(rock,soil,.61));
   for(let n=0;n<13;n++){
    const yy=n/13,yy2=(n+1)/13,z1=at+.6*Math.sin(yy*Math.PI*.58),z2=at+.6*Math.sin(yy2*Math.PI*.58);
    const wave1=Math.sin(yy*9)*.13,wave2=Math.sin(yy2*9)*.13;
    for(let j=0;j<4;j++){
     const d=(j-2)*.137,d2=(j-1)*.137;
     const c=j%3===0?shade(streams,.92):shadow;
     cascade.quad([cx+d+wave1,-yy*fall,z1],[cx+d2+wave1,-yy*fall,z1],[cx+d2+wave2,-yy2*fall,z2],[cx+d+wave2,-yy2*fall,z2],shade(c,.82+r()*.31));
    }
   }
   for(let n=0;n<12;n++){
    const y=-.14-r()*fall, x=cx+(r()-.5)*(.20+-y*.18);
    light.put(gem,x,y,at+.41+r()*.24,.020,.045+r()*.065,.02,shade(streams,1+r()*.24));
   }
  }
  b.mesh(land,ground,'Stratified cliff & vegetation');
  details.mesh(land,metallic,'Metalwork and minerals');
  light.mesh(land,sheen,'Amber glass & highlights');
  cascade.mesh(land,water,'Waterfall');
 }

 function marker(parent,stage,info,goal,pal){
  const [,dusk,sun,leaf,rock,amber]=pal;
  const X=units(info.x), Y=height(info.y), g=groupAt(parent,goal?'Aether Engine':'Checkpoint',X,Y,[X-2.45,X+2.45]);
  const b=new Batch(), light=new Batch();
  const rust=shade(blend(rock,amber,.27),.56), steel=blend(rock,slates[stage.world],.58), chrome=blend(amber,sun,.30), dark=shade(steel,.6);
  if(goal){
   const z=-.40;
   b.put(support,0,.14,z,2.2,.28,1.55,dark);
   b.put(support,0,.33,z,1.94,.13,1.42,chrome);
   b.put(support,0,.61,z,1.08,.46,.88,steel);
   b.put(panel,0,1.39,z,1.0,1.0,.95,chrome);
   b.put(panel,0,1.39,z+.24,.87,.87,.51,rust);
   light.put(panel,0,1.39,z+.37,.764,.764,.27,shade(leaf,1.38));
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4,bx=Math.cos(a),by=Math.sin(a);
    b.put(cube,1.10*bx,1.39+1.10*by,z,.25,.24,.71,steel,0,0,a);
    light.put(gem,1.12*bx,1.39+1.12*by,z+.37,.084,.084,.05,shade(chrome,1.08));
   }
   for(const s of [-1,1]){
    b.put(support,s*1.31,.27,z, .52,.35,.64,steel);
    b.put(tube,s*1.29,.71,z,.14,.71,.18,chrome,0,0,s*.41);
    light.put(cube,s*1.32,.37,z+.33,.16,.069,.023,leaf);
   }
   const rotor=new THREE.Group(), orb=new Batch();rotor.position.set(0,1.39,z+.29);g.add(rotor);
   orb.put(gem,0,0,0,.46,.65,.38,shade(leaf,1.22),.28,.21,.1);
   orb.put(gem,0,0,.24,.24,.37,.20,sun);
   orb.mesh(rotor,sheen,'Rotating engine core');
   parent.userData.rotors.push({object:rotor,axis:'y',speed:1.6,phase:0,wave:.078,base:1.39});
  }else{
   const z=-.86;
   b.put(support,0,.10,z,.77,.20,.69,steel);
   b.put(tube,0,.70,z,.13,1.21,.13,chrome);
   b.put(panel,0,1.37,z,.36,.36,.35,rust);
   light.put(gem,0,1.38,z+.08,.163,.27,.13,shade(leaf,1.28),.19,.25,0);
   for(let q=0;q<3;q++)light.put(cube,(q-1)*.17,.23,z+.34,.10,.045,.02,leaf);
  }
  b.mesh(g,metallic,goal?'Engine chassis':'Beacon chassis');light.mesh(g,sheen,'Aether energy');
 }

 function hook(parent,stage,p,pal,i){
  const [,,sun,leaf,rock,amber]=pal;
  const X=units(p.x),Y=height(p.y),g=groupAt(parent,'Grapple hook '+i,X,Y,[X-.98,X+.98]);
  const b=new Batch(), light=new Batch(), d=shade(rock,.50), c=blend(amber,sun,.36);
  b.put(panel,0,0,0,.41,.41,.46,c);
  b.put(panel,0,0,.12,.31,.31,.41,d);
  b.put(cube,0,.55,-.075,.11,.46,.12,d,0,0,0);
  b.put(support,0,.85,-.06,1.14,.28,.59,d);
  for(const x of [-.48,.48])b.put(cube,x,.87,.04,.16,.22,.49,c,0,0,0);
  for(const x of [-.36,.36])light.put(gem,x,.82,.29,.087,.07,.036,leaf);
  light.put(gem,0,.022,.03,.067,.067,.056,sun);
  b.mesh(g,metallic,'Hook ring and hover mount');light.mesh(g,sheen,'Grapple indicators');
 }
 function createStage(stage){
  const g=new THREE.Group();g.name='Sky campaign chapter '+stage.ch;g.userData.rotors=[];
  const palette=stage.theme.map(color);
  stage.platforms.forEach((p,i)=>createIsland(g,stage,p,i,palette));
  if(stage.checkpoint)marker(g,stage,stage.checkpoint,false,palette);
  if(stage.goal)marker(g,stage,stage.goal,true,palette);
  stage.hooks.forEach((p,i)=>hook(g,stage,p,palette,i+1));
  return g;
 }
 function update(stageGroup,t){
  for(const a of stageGroup.userData.rotors||[]){
   if(!a.object.visible||!a.object.parent.visible||(a.object.parent.parent&&!a.object.parent.parent.visible))continue;
   a.object.rotation[a.axis]=a.phase+t*a.speed;
   if(a.wave)a.object.position.y=a.base+Math.sin(t*2.23+a.phase)*a.wave;
  }
 }
 function dispose(stageGroup){
  stageGroup.traverse(object=>{if(object.isMesh)object.geometry.dispose();});
  stageGroup.userData.rotors=[];
  stageGroup.removeFromParent();
  stageGroup.clear();
 }
 return {createStage,update,dispose};
}

module.exports={createSkyWorld};
