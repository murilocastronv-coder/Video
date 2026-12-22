// The ten Eternals: original designs, each with its own silhouette and motion.
import * as T from '/darkness/three.js'
import {builder,tube,rim,shapes} from './build3d.js'
export const colors=['#45dbec','#96de48','#ff7749','#52986d','#7479f8','#a7eaff','#ffce3c','#f899d4','#9765d6','#db4665']
const TAU=Math.PI*2
// main, light top, belly, accent, accent tip, eye
const looks=[
 [0x1ea6d8,0x7fe9f7,0xf3fff6,0xff6f7d,0xffc0ad,0x1b6fae],
 [0x5fae34,0xc6f06a,0xfff6cf,0xff86ad,0xffe2ea,0x3a7a2a],
 [0xe2542b,0xffab54,0xffeccb,0xffc83b,0xfff3a0,0x8c2f16],
 [0x4c7d5b,0x93c17a,0xf0e6bd,0x6d5a3c,0xa98b58,0x2f5b3d],
 [0x4c55d6,0x9fb0ff,0xeaf0ff,0x54d3f5,0xc9f7ff,0x2b2f9a],
 [0x86cdee,0xf3feff,0xffffff,0x4fa6e6,0xe6fbff,0x2f7fb8],
 [0xe9a51c,0xffe569,0xfff8d6,0x3d3357,0x7a62b0,0x6a4a10],
 [0xe06db4,0xffc4e6,0xfff1fa,0xa66bf0,0xf3d6ff,0x8a3a86],
 [0x5b3aa6,0xb58df0,0xe5d6ff,0x71e6e0,0xe0fffb,0x35c9c4],
 [0xb52843,0xf46a62,0xffdfae,0xf0a63a,0xffe39a,0xc97a12]
]
const skin=rim(new T.MeshStandardMaterial({vertexColors:true,roughness:.46}),0xfff4e0,.42)
const gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:.12})
const veil=rim(new T.MeshStandardMaterial({vertexColors:true,roughness:.3,transparent:true,opacity:.82,side:T.DoubleSide}),0xffffff,.5)
const shine=new T.MeshBasicMaterial({vertexColors:true})
const round=new T.SphereGeometry(1,20,14)
function membrane(points){
 const p=[],n=points.length
 for(let i=1;i<n-1;i++)p.push(...points[0],...points[i],...points[i+1])
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g
}
export function makeBeast(parent,i){
 const [main,light,belly,accent,tip,eyeTone]=looks[i]
 const g=new T.Group(),root=new T.Group(),head=new T.Group(),eyes=[],feet=[],flaps=[],moving=[]
 parent.add(g);g.add(root);root.add(head)
 const floats=i===8||i===4,b=builder(),h=builder()
 const put=(host,build,mat=skin,at=[0,0,0])=>{const m=new T.Mesh(build.done(),mat);m.position.set(...at);m.castShadow=true;host.add(m);return m}
 const flap=(host,fill,at,base,swing,speed,axis='z',mat=skin)=>{const q=builder();fill(q);const m=put(host,q,mat,at);m.rotation[axis]=base;flaps.push([m,axis,base,swing,speed,flaps.length]);return m}
 const headY=[.86,.84,.98,.70,.80,1.02,.90,.90,.92,1.06][i]
 const headZ=[.06,.05,.14,.46,.08,.14,.10,.05,.05,.16][i]
 const size=[[.47,.42,.43],[.42,.41,.40],[.38,.35,.36],[.31,.30,.31],[.44,.38,.40],[.35,.34,.35],[.38,.35,.36],[.40,.40,.38],[.43,.42,.38],[.36,.34,.37]][i]
 head.position.set(0,headY,headZ)
 h.add(round,main,[0,0,0],size,[0,0,0],light)
 // Muzzle and cheeks give the face depth.
 h.add(round,belly,[0,-size[1]*.34,size[2]*.52],[size[0]*.60,size[1]*.42,size[2]*.52])
 h.add('ball',0x5a2f3f,[0,-size[1]*.20,size[2]*1.015],[.035,.024,.022])
 for(const k of [-1,1]){
  h.add('ball',0xff9aa0,[k*size[0]*.68,-size[1]*.30,size[2]*.64],[.066,.038,.03])
  h.add(tube([[0,-size[1]*.27,size[2]*1.02],[k*.045,-size[1]*.40,size[2]*1.0],[k*.115,-size[1]*.25,size[2]*.955]],.009,.007,5,6),0x5a2f3f,[0,0,0])
  const e=new T.Group();e.position.set(k*size[0]*.47,size[1]*.13,size[2]*.80);e.rotation.y=k*.40;head.add(e);eyes.push(e)
  const q=builder(),w=size[0]*.245
  q.add('ball',0x1a1426,[0,0,0],[w,w*1.28,w*.5]);q.add('ball',eyeTone,[0,-w*.18,w*.17],[w*.80,w*1.0,w*.42],[0,0,0],0x1a1426)
  q.add('ball',i===8?0xbffff8:0x9fdcf0,[0,-w*.62,w*.44],[w*.42,w*.26,w*.12]);put(e,q,gloss)
  const s=builder();s.add('low',0xffffff,[-w*.28,w*.42,w*.52],[w*.30,w*.34,w*.12]);s.add('low',0xffffff,[w*.30,-w*.30,w*.55],[w*.13,w*.13,w*.08]);const m=put(e,s,shine);m.castShadow=false
 }
 // Rounded two-legged body for most; others override below.
 const torso=(w,t,d,y=.40)=>{b.add(round,main,[0,y,0],[w,t,d],[0,0,0],light);b.add(round,belly,[0,y-.02,d*.30],[w*.72,t*.82,d*.78])}
 const paws=(x,z,s,tone=light,y=.09)=>{for(const k of [-1,1]){const q=builder();q.add('ball',main,[0,0,0],s,[0,0,0],tone);for(const u of [-1,0,1])q.add('low',belly,[u*s[0]*.45,-s[1]*.2,s[2]*.82],s[0]*.22);const m=put(root,q,skin,[k*x,y,z]);feet.push([m,z,k])}}
 const hands=(x,y,s=.1)=>{for(const k of [-1,1])flap(root,q=>q.add('ball',main,[k*.07,-.07,.03],[s,s*1.35,s],[0,0,k*.6],light),[k*x,y,.12],0,.16,2.6,'x')}
 if(i===0){ // Lumiri: tidal axolotl with coral gills and a long fin tail
  torso(.33,.34,.31);paws(.19,.10,[.13,.09,.18]);hands(.28,.47)
  for(const k of [-1,1])for(let j=0;j<3;j++)flap(head,q=>{q.add(tube([[0,0,0],[k*.16,.05,-.03],[k*.34,.12,-.08]],.055,.03),accent,[0,0,0]);for(let n=0;n<4;n++)q.add('low',accent,[k*(.12+n*.075),.09+n*.02,-.03-n*.012],[.034,.085-n*.008,.028],[0,0,-k*.25],tip)},[k*.40,.17-j*.17,-.05],k*(.48-j*.42),.12,2.8+j*.2)
  h.add(tube([[0,.40,.10],[0,.55,-.06],[0,.47,-.26],[0,.28,-.42]],.03,.02),0x6be0f2,[0,0,0]);h.add('gem',0xfff3b0,[0,.31,.33],[.05,.08,.035])
  flap(root,q=>{q.add(tube([[0,0,0],[0,-.03,-.3],[0,.09,-.62],[0,.28,-.82]],.16,.03,8,12),main,[0,0,0],1,[0,0,0],light);q.add(membrane([[0,.10,-.12],[0,.40,-.40],[0,.62,-.88],[0,.34,-1.02],[0,.10,-.74],[0,-.12,-.42]]),0x59cfe8,[0,0,0],1,[0,0,0],0xc9fbff)},[0,.30,-.18],0,.30,2.2,'y',veil)
  for(let n=0;n<5;n++)h.add('low',0xd7fbff,[(n-2)*.10,.34-Math.abs(n-2)*.035,.17+.02*(n%2)],[.022,.022,.018])
 }else if(i===1){ // Florim: seedling with leaf ears and an open blossom
  torso(.29,.33,.27);paws(.16,.07,[.13,.09,.16],0x8a5a3a);hands(.25,.48,.085)
  for(const k of [-1,1])flap(head,q=>{q.add('ball',0x3f8f35,[k*.26,.13,0],[.30,.115,.045],[0,0,k*.45],0xb7ec66);q.add(tube([[0,0,.03],[k*.24,.12,.05],[k*.48,.24,.03]],.013,.008,5,6),0xe2f7a0,[0,0,0])},[k*.33,.16,-.04],k*.1,.12,2.4)
  flap(head,q=>{q.add(tube([[0,0,0],[.02,.12,0],[0,.2,0]],.035,.025),0x4d9438,[0,0,0]);for(let n=0;n<7;n++){const a=n/7*TAU;q.add('ball',accent,[Math.cos(a)*.155,.25,Math.sin(a)*.155],[.115,.035,.075],[0,-a,.38],tip)}for(let n=0;n<5;n++){const a=n/5*TAU+.4;q.add('ball',0xffb6ce,[Math.cos(a)*.08,.285,Math.sin(a)*.08],[.075,.03,.05],[0,-a,.7],0xffffff)}q.add('ball',0xffd24a,[0,.30,0],[.066,.05,.066],[0,0,0],0xfff0a0)},[0,.37,0],.06,.07,2,'x')
  flap(root,q=>{q.add(tube([[0,0,0],[0,.02,-.2],[0,.18,-.36],[0,.34,-.33]],.055,.025),0x4d9438,[0,0,0]);q.add('ball',0x5fae34,[0,.40,-.30],[.075,.12,.075],[.3,0,0],0xff9fbd)},[0,.28,-.2],0,.3,2.6,'y')
  for(const k of [-1,1])b.add('ball',0x3f8f35,[k*.18,.63,.04],[.19,.05,.16],[0,0,-k*.4],0xa8e25c)
 }else if(i===2){ // Brasejo: ember fox with a living flame tail
  b.add(round,main,[0,.46,-.10],[.25,.26,.39],[0,0,0],light);b.add(round,belly,[0,.52,.17],[.20,.24,.20])
  for(const k of [-1,1])for(const z of [.16,-.32]){const q=builder();q.add('ball',main,[0,.09,0],[.085,.22,.095],[0,0,0],light);q.add('ball',0x4b2530,[0,-.08,.03],[.088,.07,.12]);const m=put(root,q,skin,[k*.17,.18,z]);feet.push([m,z,k*(z>0?1:-1)])}
  for(const k of [-1,1])flap(head,q=>{q.add('cone',main,[0,.19,0],[.13,.46,.075],[0,0,0],0x4b2530);q.add('cone',0xffc59a,[0,.15,.045],[.078,.32,.04],[0,0,0],0xffe6c0)},[k*.22,.24,-.03],-k*.30,.07,3)
  for(let n=0;n<7;n++)b.add('cone',n%2?0xffd36b:0xffa23c,[Math.sin((n-3)*.52)*.22,.64+.05*Math.cos(n),.15-Math.abs(n-3)*.05],[.075,.22,.06],[.5,0,-(n-3)*.35],0xfff0b0)
  h.add('gem',0xffe37a,[0,.20,.32],[.045,.08,.03]);for(const k of [-1,1])h.add('cone',belly,[k*.33,-.08,.08],[.10,.24,.10],[0,0,-k*1.75])
  flap(root,q=>q.add(tube([[0,0,0],[0,.08,-.22],[0,.30,-.38]],.10,.09),main,[0,0,0],1,[0,0,0],light),[0,.50,-.42],0,.25,2.6,'y')
  const fire=builder();for(let n=0;n<9;n++){const a=n*2.4,r=.10*(n%3)/2;fire.add('cone',[0xff5a1f,0xff9a24,0xffe04a][n%3],[Math.cos(a)*r,.20+.05*(n%4),Math.sin(a)*r],[.11-.012*(n%3),.52+.12*(n%3===0),.11],[Math.sin(a)*.24,0,-Math.cos(a)*.24],[0xffb02e,0xffe86a,0xfffbe0][n%3])}
  const m=put(root,fire,shine,[0,.82,-.84]);m.castShadow=false;moving.push([m,'fire'])
 }else if(i===3){ // Musgote: old turtle carrying a small forest
  b.add(round,0x5b4a33,[0,.40,-.12],[.56,.17,.60],[0,0,0],0xb79a62);b.add(round,0x4a6b3a,[0,.46,-.12],[.53,.40,.57],[0,0,0],0x8fbf4e)
  b.add(round,belly,[0,.30,-.10],[.44,.17,.50])
  for(let n=0;n<8;n++){const a=n/8*TAU;b.add('rock',0x6f7a46,[Math.cos(a)*.40,.60,-.12+Math.sin(a)*.43],[.15,.10,.15],[a,a,0],0xb6d066)}
  for(let n=0;n<16;n++){const a=n*2.4,r=.10+.022*n;b.add('low',n%3?0x4f9f3e:0x86c948,[Math.cos(a)*r,.845-r*r*.75,-.12+Math.sin(a)*r],[.10,.065,.10],[0,0,0],0xc7ee6c)}
  for(const [x,z,s] of [[.19,-.02,1],[.31,-.22,.7],[-.24,-.32,.85]]){b.add('rod',0xfff0d8,[x,.80+.05*s,z],[.045*s,.2*s,.045*s]);b.add('ball',0xe2483f,[x,.90+.07*s,z],[.13*s,.085*s,.13*s],[0,0,0],0xff8a62);for(let n=0;n<4;n++){const a=n*1.6;b.add('low',0xffffff,[x+Math.cos(a)*.08*s,.95+.07*s,z+Math.sin(a)*.08*s],.022*s)}}
  b.add(tube([[-.10,.78,-.10],[-.13,1.0,-.08],[-.08,1.18,-.10]],.045,.025),0x7a5636,[0,0,0]);for(const [x,y,z,s] of [[-.08,1.28,-.10,.17],[-.21,1.18,-.06,.12],[.04,1.19,-.14,.12]])b.add('ball',0x3f8f45,[x,y,z],[s,s*.85,s],[0,0,0],0xb9ea69)
  b.add(tube([[0,.40,.30],[0,.52,.42],[0,.66,.46]],.17,.15),main,[0,0,0],1,[0,0,0],light)
  for(const k of [-1,1])for(const z of [.26,-.46]){const q=builder();q.add('ball',main,[0,.05,0],[.16,.19,.17],[0,0,0],light);for(const u of [-1,0,1])q.add('low',belly,[u*.07,-.09,.14],.035);const m=put(root,q,skin,[k*.40,.15,z]);feet.push([m,z,k*(z>0?1:-1)])}
  for(const k of [-1,1])h.add('ball',0x4f9f3e,[k*.15,.26,.17],[.11,.045,.06],[0,0,-k*.25],0xb6e85e)
  flap(root,q=>q.add('cone',main,[0,.02,-.13],[.09,.3,.09],[-1.9,0,0],light),[0,.32,-.66],0,.3,2,'y')
 }else if(i===4){ // Pluvia: rain ray gliding under its own small cloud
  b.add(round,main,[0,.46,-.08],[.34,.27,.44],[0,0,0],light);b.add(round,belly,[0,.40,.02],[.27,.21,.36])
  for(const k of [-1,1])flap(root,q=>{q.add(membrane([[0,.02,.20],[k*.34,.10,.18],[k*.70,.04,-.10],[k*.62,-.02,-.30],[k*.28,-.02,-.30],[0,0,-.32]]),main,[0,0,0],1,[0,0,0],0x86e4ff);q.add(tube([[0,.03,.20],[k*.34,.11,.18],[k*.70,.05,-.10]],.045,.018),light,[0,0,0])},[k*.26,.50,-.02],k*.16,.34,2.3,'z',veil)
  flap(root,q=>{q.add(tube([[0,0,0],[0,-.03,-.34],[0,.08,-.66]],.11,.03),main,[0,0,0],1,[0,0,0],light);for(const k of [-1,1])q.add('ball',accent,[k*.13,.13,-.75],[.16,.035,.12],[0,k*.6,k*.35],tip)},[0,.44,-.42],0,.32,2.2,'y')
  const cloud=builder();for(const [x,y,z,s] of [[0,0,0,.21],[.20,-.03,.02,.16],[-.21,-.02,0,.17],[.08,.10,-.04,.16],[-.10,.09,.05,.15]])cloud.add('ball',0xc3d6f5,[x,y,z],[s*1.1,s*.78,s],[0,0,0],0xffffff)
  for(let n=0;n<5;n++)cloud.add('ball',accent,[(n-2)*.12,-.22-.05*(n%2),.03],[.022,.05,.022],[0,0,0],0xe8fdff);moving.push([put(root,cloud,skin,[0,1.52,.02]),'bob'])
  h.add('ball',accent,[0,.27,.27],[.055,.075,.035],[0,0,0],tip);for(const k of [-1,1]){h.add(tube([[k*.2,.30,-.02],[k*.32,.44,-.08],[k*.42,.40,-.16]],.045,.02),accent,[0,0,0],1,[0,0,0],tip)}
 }else if(i===5){ // Frísio: frost fawn with ice antlers and a snowy mane
  b.add(round,main,[0,.55,-.12],[.235,.24,.37],[0,0,0],light)
  for(const k of [-1,1])for(const z of [.12,-.34]){const q=builder();q.add('taper',light,[0,.05,0],[.062,.40,.062],[Math.PI,0,0],main);q.add('ball',accent,[0,-.17,.012],[.07,.065,.085]);const m=put(root,q,skin,[k*.14,.21,z]);feet.push([m,z,k*(z>0?1:-1)])}
  for(let n=0;n<13;n++){const a=(n/12-.5)*3.9;b.add('ball',0xe4f6ff,[Math.sin(a)*.23,.72-.05*(n%2),.10+Math.cos(a)*.15],[.115,.14,.10],[.3,0,-a*.3],0xffffff)}
  for(const k of [-1,1]){const horn=(p,r)=>h.add(tube(p,r,.008,6,8),0x64b6ee,[0,0,0],1,[0,0,0],0xf2fdff);horn([[k*.13,.27,-.02],[k*.22,.52,-.06],[k*.20,.80,-.12]],.042);horn([[k*.20,.44,-.05],[k*.36,.56,.02],[k*.42,.70,.03]],.028);horn([[k*.22,.58,-.07],[k*.32,.74,-.14],[k*.33,.86,-.17]],.024)
   flap(head,q=>q.add('ball',main,[k*.13,.02,0],[.17,.068,.045],[0,0,k*.12],0xffffff),[k*.29,.17,-.05],-k*.12,.12,2.7)}
  h.add('gem',0x7fd2ff,[0,.22,.31],[.05,.075,.03]);for(let n=0;n<6;n++)b.add('low',0xffffff,[(n%2?1:-1)*(.12+.02*n),.72-.01*n,-.18-.05*n],[.03,.02,.03])
  flap(root,q=>q.add('ball',0xffffff,[0,.05,-.08],[.10,.13,.10]),[0,.62,-.45],0,.3,3.4,'y')
 }else if(i===6){ // Faísca: storm beetle with split wing cases and arc antennae
  torso(.30,.31,.28);paws(.17,.09,[.12,.085,.16],0x5b4b83);hands(.27,.46,.085)
  for(const k of [-1,1]){
   flap(root,q=>{q.add('ball',accent,[k*.13,-.02,-.10],[.20,.32,.12],[.22,0,k*.12],tip);q.add('gem',0xffe569,[k*.17,.05,-.215],[.045,.11,.02],[.2,0,k*.2]);q.add('gem',0xffe569,[k*.12,-.14,-.21],[.03,.08,.02],[.2,0,-k*.2])},[k*.05,.52,-.14],k*.20,.09,3.2)
   flap(root,q=>q.add(membrane([[0,.02,0],[k*.30,.32,-.06],[k*.60,.30,-.12],[k*.56,.06,-.12],[k*.26,-.10,-.04]]),0xfff3a8,[0,0,0],1,[0,0,0],0xffffff),[k*.14,.58,-.20],0,.55,17,'y',veil)
   h.add(tube([[k*.10,.29,.05],[k*.20,.46,.07],[k*.14,.60,.10],[k*.28,.74,.12]],.026,.016,6,12),accent,[0,0,0],1,[0,0,0],tip)
   h.add(tube([[k*.16,.24,.20],[k*.12,.40,.36],[k*.03,.44,.44]],.052,.012),accent,[0,0,0],1,[0,0,0],tip)}
  const s=builder();for(const k of [-1,1])s.add('ball',0xfff27a,[k*.28,.76,.12],.068,[0,0,0],0xffffff);moving.push([put(head,s,shine),'spark'])
  h.add(round,accent,[0,.07,-.035],[.385,.33,.355],[-.35,0,0],tip)
 }else if(i===7){ // Miral: crystal moon-hare
  torso(.30,.32,.28);paws(.17,.12,[.115,.085,.21]);hands(.25,.48,.085)
  for(const k of [-1,1])flap(head,q=>{q.add('ball',main,[0,.32,-.02],[.105,.36,.065],[0,0,0],light);q.add('ball',0xffe3f4,[0,.32,.033],[.062,.28,.03]);q.add('gem',accent,[0,.66,-.02],[.075,.13,.055],[0,0,0],tip)},[k*.17,.28,-.05],-k*.22,.10,2.2)
  for(const [x,y,z,s,a] of [[0,.66,-.28,1,-.7],[.15,.54,-.29,.8,-.8],[-.15,.55,-.29,.85,-.8],[.08,.40,-.31,.65,-1.1],[-.09,.39,-.31,.7,-1.1]])b.add('gem',accent,[x,y,z],[.085*s,.27*s,.085*s],[a,0,-x*2],tip)
  h.add('gem',0xfff0ff,[0,.25,.34],[.06,.10,.035],[0,0,0],accent);for(let n=0;n<8;n++){const a=n/8*TAU;b.add('low',0xffffff,[Math.cos(a)*.25,.63+.02*(n%2),Math.sin(a)*.22],[.085,.06,.085])}
  flap(root,q=>{q.add('ball',0xfff1fa,[0,.05,-.10],.14);q.add('gem',accent,[0,.08,-.23],[.05,.10,.05],[-1.3,0,0],tip)},[0,.32,-.24],0,.25,3,'y')
  const orbit=builder();for(let n=0;n<3;n++){const a=n/3*TAU;orbit.add('gem',tip,[Math.cos(a)*.58,.05*n,Math.sin(a)*.58],[.045,.085,.045],[0,0,0],0xffffff)}moving.push([put(root,orbit,shine,[0,.62,0]),'orbit'])
 }else if(i===8){ // Vesper: spirit of the night tide, no feet, trailing veil
  b.add(new T.LatheGeometry([[0,.66],[.24,.62],[.31,.44],[.27,.24],[.20,.05],[.10,-.14],[.0,-.30]].map(p=>new T.Vector2(...p)),18),accent,[0,.12,-.02],1,[0,0,0],main)
  for(let n=0;n<6;n++){const a=n/6*TAU;flap(root,q=>q.add(tube([[0,0,0],[Math.cos(a)*.10,-.20,Math.sin(a)*.10],[Math.cos(a+.5)*.20,-.44,Math.sin(a+.5)*.20]],.05,.006),main,[0,0,0],1,[0,0,0],accent),[Math.cos(a)*.17,.26,Math.sin(a)*.17],0,.22,2+n*.12,n%2?'z':'x',veil)}
  for(const k of [-1,1]){flap(root,q=>q.add(membrane([[0,.05,0],[k*.26,.24,-.05],[k*.56,.36,-.12],[k*.50,.06,-.14],[k*.62,-.12,-.18],[k*.30,-.14,-.10],[0,-.12,-.02]]),main,[0,0,0],1,[0,0,0],0xc9a6ff),[k*.22,.56,-.06],0,.38,2,'y',veil)
   h.add(tube([[k*.24,.24,-.02],[k*.44,.42,-.06],[k*.42,.66,-.10],[k*.28,.74,-.08]],.085,.012,8,12),main,[0,0,0],1,[0,0,0],accent)
   h.add('ball',accent,[k*.20,.215,.27],[.075,.022,.03],[0,0,-k*.45],tip)}
  h.add('ball',accent,[0,.25,.29],[.05,.05,.03],[0,0,0],tip)
  const orbit=builder();for(let n=0;n<4;n++){const a=n/4*TAU;orbit.add('ball',accent,[Math.cos(a)*.62,.12*(n%2),Math.sin(a)*.62],[.042,.06,.042],[0,0,0],0xffffff)}moving.push([put(root,orbit,shine,[0,.60,0]),'orbit'])
 }else{ // Dracora: young crimson dragon
  torso(.33,.37,.31,.44);paws(.21,.11,[.145,.10,.21]);hands(.29,.55,.095)
  for(let n=0;n<4;n++)b.add('box',0xf2c98a,[0,.24+n*.11,.255-Math.abs(n-1.5)*.02],[.30-.04*Math.abs(n-1.5),.022,.05],[0,0,0],0xffe9b8)
  for(const k of [-1,1]){flap(root,q=>{const a=[k*.10,.32,-.08],c=[k*.72,.60,-.22],d=[k*.90,.16,-.30],e=[k*.60,.02,-.22],f=[k*.34,-.10,-.14];q.add(membrane([[0,0,0],a,c,d,e,f]),0xd9742f,[0,0,0],1,[0,0,0],0xffc861);q.add(tube([[0,0,0],a,[k*.40,.52,-.14],c],.046,.018,6,10),main,[0,0,0],1,[0,0,0],light);for(const t of [d,e])q.add(tube([a,[(a[0]+t[0])/2,(a[1]+t[1])/2+.05,(a[2]+t[2])/2],t],.022,.010,5,6),main,[0,0,0]);q.add('cone',tip,[k*.74,.67,-.23],[.03,.14,.03])},[k*.20,.62,-.18],0,.40,2.6,'y',veil)
   h.add(tube([[k*.17,.24,-.05],[k*.26,.42,-.16],[k*.30,.52,-.34]],.066,.008,7,9),accent,[0,0,0],1,[0,0,0],tip)
   h.add('cone',accent,[k*.35,.02,-.12],[.05,.22,.04],[-.6,0,-k*1.2],tip);h.add('ball',light,[k*.17,.19,.26],[.10,.034,.06],[0,0,-k*.38]);h.add('cone',0xffffff,[k*.085,-.185,.335],[.018,.06,.018],[Math.PI,0,0])}
  for(let n=0;n<4;n++)h.add('cone',accent,[0,.34-n*.055,.06-n*.13],[.045,.15,.075],[-.35-n*.3,0,0],tip)
  flap(root,q=>{q.add(tube([[0,0,0],[0,-.10,-.30],[0,-.02,-.60],[0,.20,-.80]],.17,.035,8,12),main,[0,0,0],1,[0,0,0],light);for(let n=0;n<5;n++)q.add('cone',accent,[0,.11-.03*n+(n>3?.12:0),-.12-n*.14],[.035,.12,.06],[-.3,0,0],tip);q.add('gem',accent,[0,.27,-.88],[.10,.16,.05],[-.7,0,0],tip)},[0,.36,-.22],0,.28,2.1,'y')
 }
 put(root,b);put(head,h)
 const star=builder();star.add('gem',0xffb92e,[0,0,0],[.13,.22,.13],[0,0,0],0xfff6b8)
 const halo=put(g,star,shine,[0,[1.62,1.62,1.62,1.62,2.0,2.05,1.86,2.05,1.86,1.78][i],0]);halo.castShadow=false
 g.animate=(t,evolved=false)=>{
  const p=t+i*1.7,blink=((p*.31)%1)>.965?.08:1
  for(const e of eyes)e.scale.y=blink
  for(const [m,axis,base,swing,speed,n] of flaps)m.rotation[axis]=base+swing*Math.sin(p*speed+n*.55)*(axis==='z'&&n%2?-1:1)
  const breath=Math.sin(p*2.4)
  root.scale.set(1-.010*breath,1+.022*breath,1-.010*breath)
  root.position.y=floats?.26+.09*Math.sin(p*1.7):.035*Math.max(0,Math.sin(p*3.2))
  root.rotation.z=.028*Math.sin(p*1.6)
  head.rotation.set(.05*Math.sin(p*1.3),.13*Math.sin(p*.8),.05*Math.sin(p*1.1));head.position.y=headY+.012*breath
  for(const [m,z,k] of feet)m.position.z=z+.028*Math.sin(p*3.2)*k
  for(const [m,kind] of moving){
   if(kind==='fire'){m.scale.set(1+.10*Math.sin(p*9),1+.18*Math.sin(p*12)+.08*Math.sin(p*7),1+.10*Math.cos(p*8));m.rotation.y=p*1.4}
   else if(kind==='orbit'){m.rotation.y=p*.9;m.position.y=.62+.05*Math.sin(p*1.6)}
   else if(kind==='bob')m.position.y=1.52+.05*Math.sin(p*1.4)
   else m.scale.setScalar(1+.012*Math.sin(p*21))
  }
  halo.visible=evolved;halo.rotation.y=t*2.4
 }
 return g
}
// ---------- villagers: rounded people sharing six instanced draws ----------
const coats=[0x2f9f86,0x7a63c8,0xc9763a,0x3a86ad,0xb84e6d,0xd8433f],trims=[0xf3d98a,0xf2c6e0,0xffe3b0,0xd3f0ff,0xffd9a0,0xffd257]
const skins=[0xf3b892,0xc98660,0x8f5a3f,0xe0a27c],hairs=[0x3c2530,0x7a4326,0xd89a45,0x24242e,0xa84a38,0xe9e0d4]
export function makeCrowd(scene,limit){
 const cloth=rim(new T.MeshLambertMaterial({vertexColors:true}),0xfff0d8,.22),make=(b,per=1)=>{
  const m=new T.InstancedMesh(b.done(),cloth,limit*per);m.count=0;m.frustumCulled=false;m.castShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m}
 const W=0xffffff,shape=p=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),11)
 const torso=builder();torso.add(shape([[.0,.70],[.27,.70],[.30,.76],[.23,.98],[.24,1.20],[.21,1.33],[.10,1.40],[0,1.40]]),0xd9d9d9,[0,0,0],[1,1,.78],[0,0,0],W);for(const k of [-1,1])torso.add('ball',W,[k*.225,1.29,0],[.105,.10,.105])
 const extra=builder();extra.add(shape([[.235,.90],[.262,.92],[.262,.98],[.235,1.0]]),W,[0,0,0],[1,1,.80]);extra.add(new T.TorusGeometry(.135,.05,5,10),W,[0,1.38,0],[1,1,1],[Math.PI/2,0,0]);extra.add('box',W,[.05,1.20,.185],[.075,.24,.035],[.1,0,.12]);extra.add('box',0x9a6a48,[0,1.08,-.235],[.27,.32,.13])
 const face=builder();face.add(shapes.ball,W,[0,1.64,0],[.235,.25,.225]);face.add('rod',W,[0,1.42,0],[.07,.12,.07]);for(const k of [-1,1]){face.add('low',W,[k*.232,1.63,0],[.035,.055,.04]);face.add('low',0x221a26,[k*.085,1.645,.207],[.030,.044,.018]);face.add('low',W,[k*.085-.009,1.66,.224],[.010,.012,.006]);face.add('low',0xff9d8c,[k*.128,1.585,.183],[.030,.018,.015])}
 face.add('low',W,[0,1.60,.226],[.022,.024,.022]);face.add(tube([[-.04,1.555,.205],[0,1.543,.214],[.04,1.555,.205]],.007,.007,4,5),0x7a3438,[0,0,0])
 const hair=builder(),cap=new T.SphereGeometry(1,12,6,0,TAU,0,Math.PI*.56);hair.add(cap,0xd0d0d0,[0,1.68,-.028],[.262,.262,.258],[-.32,0,0],W);for(let n=0;n<6;n++)hair.add('low',W,[(n-2.5)*.078,1.835-.012*Math.abs(n-2.5),.155-.018*Math.abs(n-2.5)],[.062,.06,.075],[.5,0,(n-2.5)*.18]);hair.add('ball',0xd0d0d0,[0,1.60,-.15],[.215,.20,.13],[0,0,0],W)
 const arm=builder();arm.add(new T.CapsuleGeometry(.068,.26,2,7),W,[0,-.17,0]);const hand=0xf3b892;arm.add('low',hand,[0,-.39,.01],[.062,.07,.062])
 const leg=builder();leg.add(new T.CapsuleGeometry(.088,.36,2,7),0x46505f,[0,-.27,0]);leg.add('ball',0x5a3b34,[0,-.62,.045],[.095,.075,.15],[0,0,0],0x86594a)
 const parts={torso:make(torso),extra:make(extra),face:make(face),hair:make(hair),arm:make(arm,2),leg:make(leg,2)}
 const root=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),paint=new T.Color();let n=0
 const set=(mesh,k,c)=>{part.updateMatrix();matrix.multiplyMatrices(root.matrix,part.matrix);mesh.setMatrixAt(k,matrix);mesh.setColorAt(k,paint.set(c))}
 return {
  begin(){n=0},
  add(o,seed,coat,steps,swing,t){
   if(n>=limit)return
   const tone=(seed*7)%skins.length,mane=(seed*5+(seed>>2))%hairs.length,bob=.016*Math.sin(t*2.2+seed)+.03*steps[0].strength*(1-Math.cos(o.phase*Math.PI*4))/2
   root.position.set(o.x,0,o.z);root.rotation.set(0,o.heading,0);root.scale.setScalar(.95+.09*((seed*37)%10)/10);root.updateMatrix()
   part.scale.setScalar(1);part.rotation.set(.05*steps[0].strength,0,0);part.position.set(0,bob,0)
   set(parts.torso,n,coats[coat]);set(parts.extra,n,trims[coat]);set(parts.face,n,skins[tone]);set(parts.hair,n,hairs[mane])
   for(let i=0;i<2;i++){const k=i?1:-1,s=steps[i]
    part.position.set(k*.115,.70+bob*.5+s.lift*.6,0);part.rotation.set(-s.stride*1.65,0,0);set(parts.leg,n*2+i,0xffffff)
    part.position.set(k*.275,1.29+bob,0);part.rotation.set(s.arm+(i?-swing*1.7:0),0,k*.14);set(parts.arm,n*2+i,coats[coat])}
   n++
  },
  end(){for(const [k,m] of Object.entries(parts)){m.count=k==='arm'||k==='leg'?n*2:n;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
 }
}
// ---------- soft contact shadows and battle effects ----------
export function makeShade(scene,limit,texture){
 const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2)
 const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:texture,color:0x10243a,transparent:true,opacity:.62,depthWrite:false}),limit),o=new T.Object3D();let n=0
 m.frustumCulled=false;m.renderOrder=1;m.count=0;scene.add(m)
 return {begin(){n=0},add(x,z,s){if(n<limit){o.position.set(x,.075,z);o.scale.set(s,1,s);o.updateMatrix();m.setMatrixAt(n++,o.matrix)}},end(){m.count=n;m.instanceMatrix.needsUpdate=true}}
}
export function makeEffects(scene,texture,camera){
 const N=140,pos=new Float32Array(N*3).fill(-99),col=new Float32Array(N*3),live=[],g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3))
 const p=new T.Points(g,new T.PointsMaterial({size:.34,map:texture,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));p.frustumCulled=false;scene.add(p)
 const ring=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({color:0xfff1b0,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring)
 const c=new T.Color(),v=new T.Vector3();let next=0,pulse=9
 return {
  burst(x,y,z,color,count=18,force=3){
   c.set(color)
   for(let k=0;k<count;k++){const i=next++%N,a=Math.random()*TAU,u=Math.random()*1.4-.2,q=force*(.4+Math.random()*.6);live[i]={x,y,z,vx:Math.cos(a)*q,vy:u*q+1.2,vz:Math.sin(a)*q,life:.55+Math.random()*.4,age:0,r:c.r,g:c.g,b:c.b}}
  },
  wave(x,z,color){ring.position.set(x,.09,z);ring.material.color.set(color);pulse=0},
  number(x,y,z,text,kind){
   v.set(x,y,z).project(camera);if(Math.abs(v.z)>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return
   const e=document.createElement('b');e.className='hit '+kind;e.textContent=text;e.style.left=(v.x+1)*50+(Math.random()*8-4)+'%';e.style.top=(1-v.y)*50+'%';document.body.append(e);setTimeout(()=>e.remove(),950)
  },
  update(dt){
   for(let i=0;i<N;i++){const s=live[i];if(!s)continue;s.age+=dt
    if(s.age>s.life){live[i]=null;pos[i*3+1]=-99;continue}
    s.vy-=7*dt;s.x+=s.vx*dt;s.y=Math.max(.05,s.y+s.vy*dt);s.z+=s.vz*dt;const k=1-s.age/s.life
    pos.set([s.x,s.y,s.z],i*3);col.set([s.r*k*1.6,s.g*k*1.6,s.b*k*1.6],i*3)}
   g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
   pulse+=dt;ring.visible=pulse<.7;if(ring.visible){ring.scale.setScalar(.4+pulse*4.6);ring.material.opacity=1-pulse/.7}
  }
 }
}
