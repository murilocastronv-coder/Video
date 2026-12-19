'use strict';

function createSkyModels(T) {
  const rad=Math.PI;
  const mat=(color,roughness=.75,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  const m={
    skin:mat(0xb97450), skinLit:mat(0xc58159), skinShade:mat(0x995137), hair:mat(0x241d21,.48), hairLite:mat(0x3c2b31,.61),
    eye:mat(0xfaf2d8,.3), iris:mat(0x744032,.29), pupil:mat(0x180d1a,.36), shine:new T.MeshBasicMaterial({color:0xfff9ec}),
    lip:mat(0x97424f,.68), mouth:mat(0x431d25,.8), scarf:mat(0xbf293d,.78), scarfLite:mat(0xf44f4f),
    ochre:mat(0xcf812c), shoulder:mat(0xec9e3b), welt:mat(0x865126), cuff:mat(0x513440), collar:mat(0x673c32),
    thread:mat(0xf5c265), dark:mat(0x282e40), knee:mat(0x404960), leather:mat(0x483035), sole:mat(0x251d24), rubber:mat(0x2d2530),
    brass:mat(0xd0a868,.36,.55), steel:mat(0x434047,.37,.45), glass:mat(0x298d9e,.22,.46), gleam:mat(0x7adadd,.32,.2),
    pack:mat(0x228d87,.66), packLite:mat(0x54c4ac), strap:mat(0x3e3341),
    scale:mat(0x189487,.52), scaleLite:mat(0x4ab79d,.58), scaleDark:mat(0x197169,.57), ridge:mat(0x255e62,.58),
    belly:mat(0xf1ae4e,.68), bellyDark:mat(0xb47839), ivory:mat(0xf9d58b,.5), eyePipo:mat(0xf5a639,.29),
    wing:mat(0x39ac99,.68,0,{side:T.DoubleSide}), wingShade:mat(0x23787b,.61), inside:mat(0xa36751), claw:mat(0xf8d993),
  };
  const G={ball:new T.SphereGeometry(1,16,12), fine:new T.SphereGeometry(1,24,16), unit:new T.BoxGeometry(1,1,1), roller:new T.CylinderGeometry(1,1,1,14), bevel:null};
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group(); g.position.set(x,y,z); if(parent)parent.add(g);return g;
  }
  function piece(p,g,a,x=0,y=0,z=0,sx=1,sy=1,sz=1){
    const o=new T.Mesh(g,a);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;
  }
  function ball(p,a,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const o=piece(p,G.ball,a,x,y,z,sx,sy,sz);o.rotation.set(rx,ry,rz);return o;
  }
  function box(p,a,x,y,z,w,h,d){
    return piece(p,G.unit,a,x,y,z,w,h,d);
  }
  function wire(p,a,points,size=.018,smooth=true){
    const v=points.map(p=>new T.Vector3(...p));
    const curve=smooth?new T.CatmullRomCurve3(v):new T.LineCurve3(v[0],v[1]);
    return piece(p,new T.TubeGeometry(curve,smooth?Math.max(8,points.length*3):1,size,6,false),a);
  }
  function lathe(p,a,pts,zScale=1){
    return piece(p,new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),24),a,0,0,0,1,1,zScale);
  }
  function tapered(p,a,start,end,startR,endR){
    const A=new T.Vector3(...start), B=new T.Vector3(...end);
    const mid=A.clone().lerp(B,.5), delta=B.clone().sub(A);
    const o=piece(p,new T.CylinderGeometry(endR,startR,delta.length(),10),a,...mid.toArray());
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;
  }
  function brow(p,s,x,y,z,a,wide=1){
    return wire(p,a,[[x-.103*wide,y-.011+s*.013,z-.019],[x-.03*wide,y+.028,z],[x+.062*wide,y+.022,z],[x+.109*wide,y-.009-s*.01,z-.022]],.018*wide);
  }
  function eye(p,s,x,y,z,dragon=false){
    const e=group(p,x,y,z);e.rotation.y=s*(dragon?.23:.09);
    const k=dragon?1.18:1;
    ball(e,dragon?m.scaleDark:m.skinShade,0,0,0,.139*k,.111*k,.071*k);
    const white=piece(e,G.fine,m.eye,0,-.004,.017,.127*k,.095*k,.069*k);
    ball(e,dragon?m.eyePipo:m.iris,.009,-.001,.076,.066*k,.078*k,.024);
    ball(e,m.pupil,.017,-.002,.097,dragon?.036:.037,dragon?.067:.056,.011);
    ball(e,m.shine,-.014,.033,.105,.019,.016,.006);
    wire(e,dragon?m.scaleDark:m.hair,[[-.128*k,.01,0],[-.086*k,.074*k,.055],[0,.092*k,.08],[.084*k,.071*k,.05],[.125*k,.009,0]],.011);
    return white;
  }
  function linaHead(p){
    const h=group(p,0,.675,0);
    // Jaw, cheekbones and cranial volume are one sculpted solid rather than a face texture.
    lathe(h,m.skinLit,[[0,.003],[.094,.018],[.183,.06],[.24,.146],[.289,.235],[.312,.349],[.315,.438],[.285,.536],[.213,.609],[.111,.654],[0,.67]],.86);
    ball(h,m.hair,0,.463,-.094,.338,.394,.267,.06);
    for(const s of [-1,1]){
      const ear=group(h,s*.296,.258,.007);ear.rotation.z=-s*.18;
      ball(ear,m.skin,0,0,0,.065,.09,.066);
      ball(ear,m.skinShade,s*.018,.006,.048,.03,.046,.017);
      ball(ear,m.brass,s*.005,-.065,.047,.021,.022,.017);
      eye(h,s,s*.135,.343,.215);
      brow(h,s,s*.136,.484,.227,m.hair,.92);
      ball(h,m.skin, s*.244,.238,.16,.067,.039,.037,0,s*.27);
    }
    ball(h,m.skinLit,0,.297,.249,.05,.083,.05,-.21);
    ball(h,m.skinLit,0,.25,.291,.069,.041,.046);
    for(const s of [-1,1])ball(h,m.skinShade,s*.037,.235,.311,.024,.013,.012);
    ball(h,m.mouth,0,.155,.235,.093,.027,.025);
    wire(h,m.lip,[[-.088,.158,.237],[-.04,.138,.256],[.034,.137,.258],[.089,.16,.239]],.015);
    wire(h,m.skinLit,[[-.076,.164,.25],[-.033,.172,.258],[0,.166,.266],[.038,.171,.258],[.075,.165,.247]],.008);
    // Sculpted strands flow over the brow, then break into tapered side locks.
    for(const [x,y,z,sx,sy,sz,r] of [
      [-.25,.48,.12,.099,.228,.088,-.22],[-.299,.33,.041,.059,.239,.102,-.13],[-.214,.628,.143,.111,.152,.117,-.78],
      [-.102,.679,.136,.128,.145,.143,-.88],[.014,.697,.145,.145,.119,.148,-.62],[.132,.678,.161,.131,.115,.141,-.34],
      [.229,.595,.115,.105,.183,.091,.32],[.296,.346,.039,.059,.235,.099,.16],[.27,.474,.128,.061,.17,.078,.22]
    ])ball(h,x<-.11||x>.238?m.hair:m.hairLite,x,y,z,sx,sy,sz,.08,0,r);
    wire(h,m.strap,[[-.324,.596,.039],[-.267,.684,.154],[0,.739,.205],[.267,.684,.154],[.324,.596,.039]],.041);
    for(const s of [-1,1]){
      const optic=group(h,s*.139,.72,.23); optic.rotation.set(-.37,s*.12,-s*.13);
      ball(optic,m.steel,0,0,0,.139,.111,.049);
      ball(optic,m.brass,0,.001,.025,.123,.099,.039);
      ball(optic,m.glass,0,0,.049,.103,.08,.033);
      wire(optic,m.gleam,[[-.069,-.018,.068],[-.046,.043,.074],[.012,.059,.072]],.008);
    }
    return h;
  }
  function linaArm(p,s){
    const shoulder=group(p,s*.314,.467,.02);
    ball(shoulder,m.shoulder,s*.035,-.028,0,.192,.192,.195,0,0,s*.13);
    ball(shoulder,m.ochre,0,-.239,0,.129,.229,.129,0,0,-s*.09);
    wire(shoulder,m.thread,[[s*.108,-.103,.091],[s*.104,-.219,.083],[s*.068,-.366,.091]],.009);
    const fore=group(shoulder,0,-.402,.006);
    ball(fore,m.ochre,s*.014,-.118,.014,.114,.181,.115,0,0,s*.06);
    ball(fore,m.cuff,s*.016,-.245,.02,.112,.09,.109);
    ball(fore,m.skin,s*.018,-.329,.027,.1,.116,.085);
    ball(fore,m.skinLit,-s*.058,-.32,.081,.042,.071,.044,0,0,-s*.29);
    wire(fore,m.skinShade,[[-.057,-.357,.091],[0,-.381,.102],[.056,-.356,.092]],.006);
    return {shoulder,fore};
  }
  function linaLeg(p,s){
    const thigh=group(p,s*.193,1.228,0);
    ball(thigh,m.dark,0,-.237,.009,.176,.354,.167,0,0,-s*.072);
    wire(thigh,m.knee,[[s*.144,-.061,.057],[s*.143,-.239,.073],[s*.104,-.432,.064]],.01);
    const knee=group(thigh,0,-.582,.008);
    ball(knee,m.knee,0,.059,.065,.131,.147,.112);
    ball(knee,m.dark,0,-.117,.012,.123,.207,.13);
    ball(knee,m.leather,0,-.299,.007,.132,.197,.137);
    const foot=group(knee,0,-.468,.015);
    ball(foot,m.leather,0,-.046,.079,.139,.109,.226);
    ball(foot,m.sole,0,-.112,.105,.146,.066,.235);
    ball(foot,m.rubber,0,-.037,.21,.122,.084,.118);
    wire(foot,m.welt,[[-.108,-.028,.168],[-.073,.022,.148],[.072,.022,.148],[.108,-.028,.168]],.013);
    for(let i=0;i<2;i++)wire(foot,m.thread,[[-.055,.03-i*.011,.089+i*.047],[.055,.03-i*.011,.105+i*.047]],.007,false);
    return {thigh,knee,foot};
  }
  function createLina(){
    const a=group();a.name='Lina';a.scale.setScalar(.97); const chest=group(a,0,1.512,0);
    ball(a,m.dark,0,1.322,0,.372,.23,.234);
    lathe(chest,m.ochre,[[0,-.224],[.303,-.224],[.34,-.16],[.323,-.052],[.308,.22],[.362,.47],[.296,.534],[.21,.573],[0,.565]],.69);
    lathe(chest,m.cuff,[[.339,-.218],[.349,-.187],[.351,-.134],[.339,-.124]],.695);
    wire(chest,m.welt,[[0,-.16,.237],[0,-.007,.242],[0,.269,.229],[0,.521,.169]],.023);
    wire(chest,m.brass,[[0,-.13,.254],[0,-.007,.254],[0,.269,.242],[0,.503,.182]],.008);
    box(chest,m.brass,0,.256,.255,.035,.063,.022);
    for(const s of [-1,1]){
      ball(chest,m.collar,s*.118,.484,.192,.125,.09,.05,0,s*.12,s*.53);
      wire(chest,m.thread,[[s*.103,-.041,.232],[s*.123,.002,.237],[s*.224,.087,.211],[s*.251,.119,.181]],.014);
      wire(chest,m.strap,[[s*.234,-.125,.173],[s*.21,.208,.207],[s*.234,.478,.189],[s*.227,.568,.032],[s*.244,.487,-.19]],.033);
      box(chest,m.brass,s*.214,.185,.238,.072,.062,.025);
    }
    ball(chest,m.skin,0,.626,0,.121,.163,.124);
    ball(chest,m.scarf,0,.605,.006,.236,.117,.21,.11);
    wire(chest,m.scarfLite,[[-.196,.611,.103],[-.107,.534,.189],[.079,.54,.205],[.197,.617,.109]],.016);
    const scarf=group(chest,-.155,.553,-.023);
    ball(scarf,m.scarf,-.062,-.14,-.045,.076,.201,.028,-.12,0,-.41);
    ball(scarf,m.scarfLite,-.12,-.151,-.049,.039,.13,.028,-.23,-.19,-.59);
    ball(chest,m.pack,0,.249,-.264,.309,.354,.192,.03);
    ball(chest,m.packLite,0,.296,-.405,.266,.188,.071,-.1);
    wire(chest,m.strap,[[-.22,.412,-.399],[0,.268,-.476],[.22,.415,-.398]],.019);
    ball(chest,m.brass,0,.28,-.48,.041,.046,.015);
    for(const s of [-1,1])ball(chest,m.packLite,s*.294,.12,-.249,.063,.126,.112);
    const head=linaHead(chest), arms=[linaArm(chest,-1),linaArm(chest,1)], legs=[linaLeg(a,-1),linaLeg(a,1)];
    a.userData.sky={type:'lina',head,chest,arms,legs,scarf}; return a;
  }
  function wing(p,s){
    const w=group(p,s*.29,.22,-.34);
    const pts=[[0,0],[.22,.32],[.49,.62],[.81,.63],[.71,.42],[.94,.37],[.76,.08],[.57,.14],[.44,-.13],[.28,-.04],[.15,-.2]];
    const shape=new T.Shape();pts.forEach(([x,y],i)=>{if(!i)shape.moveTo(x,y);else shape.lineTo(x,y);});shape.closePath();
    const geometry=new T.ExtrudeGeometry(shape,{depth:.021,bevelEnabled:true,bevelSize:.02,bevelThickness:.017,bevelSegments:1,steps:1});
    const mesh=piece(w,geometry,m.wing,0,0,-.03,s,1,1);
    mesh.castShadow=false;
    const mirrored=v=>v.map(([x,y,z])=>[s*x,y,z]);
    for(const points of [[[0,0,.014],[.26,.375,.028],[.53,.624,.012],[.81,.63,.009]],[[.08,.06,.02],[.4,.31,.019],[.68,.371,.008],[.94,.37,.004]],
      [[.14,.005,.02],[.253,.11,.015],[.411,.143,.009],[.57,.14,.006]],[[.42,.09,.01],[.46,-.008,.004],[.44,-.13,.001]]]){
      wire(w,m.wingShade,mirrored(points),.025);
    }
    return w;
  }
  function pipoLeg(p,s){
    const hip=group(p,s*.268,.675,.01);
    ball(hip,m.scaleDark,s*.032,-.098,.023,.174,.198,.177,0,0,s*.17);
    const ankle=group(hip,s*.009,-.253,.021);
    ball(ankle,m.scale,0,-.126,.04,.143,.191,.151);
    ball(ankle,m.scaleLite,0,-.291,.106,.161,.131,.21);
    for(const u of [-1,0,1])ball(ankle,m.claw,u*.079,-.292,.253-Math.abs(u)*.023,.047,.041,.072,-.25,0,-u*.13);
    return {hip,ankle};
  }
  function pipoArm(p,s){
    const shoulder=group(p,s*.302,.18,.135);
    ball(shoulder,m.scaleDark,s*.039,-.085,.019,.109,.168,.113,0,0,s*.38);
    const fore=group(shoulder,s*.084,-.195,.049);
    ball(fore,m.scaleLite,s*.028,-.047,.062,.093,.117,.105,-.18,0,s*.38);
    ball(fore,m.claw,s*.062,-.087,.102,.049,.045,.056);
    return {shoulder,fore};
  }
  function pipoHead(p){
    const h=group(p,0,.49,.088);
    ball(h,m.scale,0,.193,0,.409,.402,.34);
    ball(h,m.scaleLite,0,.212,.211,.322,.292,.195,-.11);
    const jaw=group(h,0,-.014,.14);
    ball(jaw,m.bellyDark,0,-.069,.172,.249,.085,.244,.05);
    ball(jaw,m.belly,0,-.055,.195,.234,.074,.221);
    ball(jaw,m.mouth,0,-.029,.25,.218,.048,.163);
    ball(h,m.scaleLite,0,.05,.319,.267,.135,.257);
    ball(h,m.scale,0,.073,.424,.236,.13,.171);
    for(const s of [-1,1]){
      eye(h,s,s*.231,.278,.246,true);
      brow(h,s,s*.222,.409,.256,m.ridge,1.12);
      ball(h,m.scaleDark,s*.131,.094,.556,.063,.041,.022,-.34,s*.22,-s*.25);
      ball(h,m.ridge,s*.134,.093,.569,.041,.022,.014,-.34,s*.22,-s*.25);
      ball(h,m.scaleDark,s*.221,-.026,.394,.026,.034,.025);
      ball(jaw,m.ivory,s*.168,.001,.298,.035,.057,.032,0,0,-s*.23);
      ball(h,m.scaleDark,s*.369,.203,-.093,.138,.09,.181,-.31,0,s*.51);
      ball(h,m.inside,s*.425,.228,-.028,.09,.058,.103,0,0,s*.52);
      const horn=wire(h,m.belly,[[s*.24,.44,-.068],[s*.294,.57,-.113],[s*.336,.695,-.163]],.064);
      horn.scale.z=1.1;
      tapered(h,m.ivory,[s*.336,.663,-.176],[s*.376,.764,-.21],.057,.001);
      ball(h,m.scaleDark,s*.318,.108,.216,.063,.036,.034,0,s*.18);
      ball(h,m.scaleLite,s*.35,.063,.187,.041,.027,.027,0,s*.18);
    }
    for(let j=0;j<3;j++)ball(h,m.ridge,0,.552-j*.008,-.029-j*.114,.078,.09,.061,.28);
    return {h,jaw};
  }
  function createPipo(){
    const a=group();a.name='Pipo';a.scale.setScalar(1.18);
    const torso=group(a,0,.891,0);
    ball(torso,m.scale,0,.069,0,.416,.532,.36);
    ball(torso,m.scaleLite,0,.443,-.012,.301,.252,.283);
    ball(torso,m.belly,0,.046,.27,.298,.433,.168,-.06);
    for(let j=0;j<5;j++){
      const y=-.245+j*.135,z=.381-(j-2.2)**2*.012, width=.219+(j===2?.046:.022);
      wire(torso,m.bellyDark,[[-width,y+.023,z-.06],[-.127,y,z+.031],[0,y-.012,z+.049],[.127,y,z+.031],[width,y+.023,z-.06]],.012);
    }
    for(const s of [-1,1])for(let j=0;j<4;j++)ball(torso,j%2?m.scaleLite:m.scaleDark,s*(.337+j%2*.02),-.158+j*.122,.195+(j%2)*.018,.084,.055,.037,.04,s*.65,s*.29);
    const {h:head,jaw}=pipoHead(torso), arms=[pipoArm(torso,-1),pipoArm(torso,1)], legs=[pipoLeg(a,-1),pipoLeg(a,1)];
    const wings=[wing(torso,-1),wing(torso,1)];
    const tails=[];
    let joint=group(a,0,.722,-.243);
    for(let j=0;j<6;j++){
      const r=.19-j*.024, end=-.28+j*.015;
      const tip=group(joint,0,j===0?-.029:.035,end);
      ball(joint,j%2?m.scaleLite:m.scale,0,.008,end*.48,r,r*.79,Math.abs(end)*.64,-.09);
      ball(joint,m.ridge,0,r*.649,end*.48,r*.36,r*.49,r*.39,-.23);
      tails.push(joint); joint=tip;
    }
    ball(joint,m.belly,0,.012,-.056,.058,.032,.106,-.16);
    a.userData.sky={type:'pipo',head,torso,arms,legs,jaw,wings,tails};return a;
  }
  function pose(a,state={},t=0){
    const d=a?.userData?.sky;if(!d)return;
    const speed=Math.min(1,Math.abs(Number(state.vx)||0)/6);
    const run=state.ground===false?0:speed, phase=t*(8+9*speed), swing=Math.sin(phase), bounce=Math.abs(Math.cos(phase)), airborne=state.ground===false;
    const dash=!!state.dash, rope=!!state.rope, fall=Number(state.vy)<-.5;
    if(d.type==='lina'){
      d.chest.rotation.x=(dash?.32:airborne?(fall?-.11:.14):.065*run);
      d.chest.rotation.z=swing*.045*run;
      d.chest.position.y=1.512+bounce*.035*run;
      d.head.rotation.z=Math.sin(t*2.7)*.034*(1-run)-d.chest.rotation.z*.58;
      d.head.rotation.x=-d.chest.rotation.x*.35;
      d.head.rotation.y=Math.sin(t*1.41)*.05*(1-run);
      d.scarf.rotation.x=-.18-(airborne?.18:0)-speed*.54+Math.sin(t*10)*.13;
      d.scarf.rotation.z=Math.sin(t*8)*.16;
      d.arms.forEach(({shoulder,fore},i)=>{
        const s=i?1:-1;
        shoulder.rotation.z=s*(.11+run*.12+(airborne?.25:0));
        shoulder.rotation.x=rope?-1.5:dash?.85:airborne?(fall?-.58:-.78)*s:swing*s*.76*run;
        fore.rotation.x=rope?-1.14:-(.2+(.53+.33*swing*s)*run+(dash?.14:0));
      });
      d.legs.forEach(({thigh,knee,foot},i)=>{
        const s=i?1:-1;
        thigh.rotation.z=s*(.065+(airborne?.12:0));
        thigh.rotation.x=airborne?(fall?-.15:-.49)*s:swing*s*.67*run;
        knee.rotation.x=airborne?.54+.24*s:Math.max(0,-swing*s)*.8*run;
        foot.rotation.x=-knee.rotation.x*.37;
      });
    }else{
      d.torso.position.y=.891+bounce*.048*run;
      d.torso.rotation.x=dash?.33:airborne?(fall?-.18:.17):.08*run;
      d.head.rotation.x=-d.torso.rotation.x*.48+Math.sin(t*2)*.028;
      d.head.rotation.z=Math.sin(t*2.38)*.033;
      d.jaw.rotation.x=.066+(dash?.23:airborne?.12:Math.max(0,Math.sin(t*2.2))*.075);
      d.arms.forEach(({shoulder,fore},i)=>{const s=i?1:-1;shoulder.rotation.x=rope?-1.06:airborne?-.55:swing*s*.45*run;shoulder.rotation.z=s*(.18+(airborne?.23:0));fore.rotation.x=-.24;});
      d.legs.forEach(({hip,ankle},i)=>{const s=i?1:-1;hip.rotation.x=airborne?(fall?.37:-.35)*s:swing*s*.52*run;ankle.rotation.x=airborne?.49:Math.max(0,-swing*s)*.26*run;});
      d.wings.forEach((g,i)=>{const s=i?1:-1;g.rotation.y=s*((airborne?.22:.88)+Math.sin(t*(airborne?12:5))*(airborne?.56:.13));g.rotation.z=s*(Math.cos(t*10)*.13+(airborne?.09:.27));});
      d.tails.forEach((g,i)=>{g.rotation.y=Math.sin(t*(4+run*4)-i*.56)*(.08+.06*speed);g.rotation.x=.12+Math.sin(t*4.2-i*.61)*.085;});
    }
  }
  return {createLina,createPipo,pose};
}

module.exports={createSkyModels};

