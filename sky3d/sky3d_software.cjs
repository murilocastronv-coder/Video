'use strict';
// CPU renderer for browsers with no usable WebGL. Rasterize the same 3D
// geometry into cached tiles/poses, then composite, never model-less sprites.
const S=24, base=470, tilt=.12, cy=Math.sqrt(1-tilt*tilt);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function createSoftware(T,canvas,makers,world){
 const g=canvas.getContext('2d',{alpha:false}),view=canvas.parentElement;
 if(!g)return null;
 const pos=new T.Vector3(),norm=new T.Vector3(),nm=new T.Matrix3(),colors=new Map();
 const models=[makers.createLina(),makers.createPipo()]; let stage=null,stageGroup=null,tiles=[],poses=new Map();
 const vertexTint=new T.Color(),dir=new T.Vector3(-.43,.81,.56).normalize();
 function color(mat,lit,tint){
  const c=tint??mat.color?.getHex()??0xaaaaaa,e=mat.emissive?.getHex()??0,step=Math.floor(clamp(lit,0,1.35)*30);
  const k=c+'|'+e+'|'+step;let css=colors.get(k);if(css)return css;
  if(colors.size>35000)colors.clear();
  const a=step/30;
  const conv=(x,y)=>Math.min(255,Math.round(x/255*255*a+y*.19+8));
  css='rgb('+conv((c>>16)&255,(e>>16)&255)+','+conv((c>>8)&255,(e>>8)&255)+','+conv(c&255,e&255)+')';colors.set(k,css);return css;
 }
 function raster(group,maxSide=800,res=1.36){
  group.updateMatrixWorld(true);
  const tris=[];let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  group.traverse(mesh=>{
   const geo=mesh.geometry;if(!mesh.isMesh||!geo||mesh.visible===false)return;
   const p=geo.attributes.position,n=geo.attributes.normal,v=geo.attributes.color,index=geo.index;
   if(!p||!n)return;
   const points=new Float32Array(p.count*5);
   nm.getNormalMatrix(mesh.matrixWorld);
   for(let j=0;j<p.count;j++){
    pos.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld);
    norm.fromBufferAttribute(n,j).applyMatrix3(nm).normalize();
    const k=j*5;
    const px=pos.x*S,py=(-pos.y*cy+pos.z*tilt)*S;
    points[k]=px;points[k+1]=py;points[k+2]=pos.z*cy+pos.y*tilt;
    points[k+3]=norm.z*cy+norm.y*tilt;
    points[k+4]=.57+Math.max(0,norm.dot(dir))*.56;
   }
   const count=index?.count??p.count;
   for(let j=0;j<count;j+=3){
    const a=5*(index?index.getX(j):j),b=5*(index?index.getX(j+1):j+1),c=5*(index?index.getX(j+2):j+2);
    const mat=Array.isArray(mesh.material)?mesh.material[geo.groups.find(g=>j>=g.start&&j<g.start+g.count)?.materialIndex||0]:mesh.material;
    if(!mat||mat.visible===false||(mat.transparent&&mat.opacity<.13))continue;
    const x0=points[a],y0=points[a+1],x1=points[b],y1=points[b+1],x2=points[c],y2=points[c+1];
    const area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
    if(Math.abs(area)<.026||(area>0&&mat.side!==T.DoubleSide))continue;
    const light=(points[a+4]+points[b+4]+points[c+4])/3;
    let tint;
    if(v&&mat.vertexColors){
     const x=a/5,y=b/5,z=c/5;
     vertexTint.setRGB((v.getX(x)+v.getX(y)+v.getX(z))/3,(v.getY(x)+v.getY(y)+v.getY(z))/3,(v.getZ(x)+v.getZ(y)+v.getZ(z))/3);
     if(mat.color)vertexTint.multiply(mat.color);
     tint=vertexTint.getHex();
    }
    tris.push([points[a+2]+points[b+2]+points[c+2],x0,y0,x1,y1,x2,y2,color(mat,light,tint),mat.transparent?mat.opacity:1]);
    minX=Math.min(minX,x0,x1,x2);minY=Math.min(minY,y0,y1,y2);maxX=Math.max(maxX,x0,x1,x2);maxY=Math.max(maxY,y0,y1,y2);
   }
  });
  if(!tris.length)return null;
  minX=Math.floor(minX-2);minY=Math.floor(minY-2);maxX=Math.ceil(maxX+2);maxY=Math.ceil(maxY+2);
  const w=maxX-minX,h=maxY-minY,ratio=Math.min(res,maxSide/Math.max(w,h)),out=document.createElement('canvas');
  out.width=Math.max(1,Math.ceil(w*ratio));out.height=Math.max(1,Math.ceil(h*ratio));const ctx=out.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,-minX*ratio,-minY*ratio);ctx.lineJoin='round';ctx.lineWidth=.25/ratio;
  tris.sort((a,b)=>a[0]-b[0]);let last='';
  for(const q of tris){
   if(last!==q[7]){ctx.fillStyle=ctx.strokeStyle=q[7];last=q[7];}
   ctx.globalAlpha=q[8];ctx.beginPath();ctx.moveTo(q[1],q[2]);ctx.lineTo(q[3],q[4]);ctx.lineTo(q[5],q[6]);ctx.closePath();ctx.fill();
   if(q[8]===1)ctx.stroke();
  }
  return {out,minX,minY,w,h};
 }
 function stageFor(a){
  if(stage===a.ch)return;
  if(stageGroup)world.dispose?.(stageGroup);
  stage=a.ch;stageGroup=world.createStage(a);
  tiles=stageGroup.children.map(group=>({group,tile:null,bounds:group.userData.boundsX||[-9999,9999]}));
 }
 function actor(p,t){
  const hero=p.hero===1?1:0,face=p.face===-1?-1:1,mode=p.dash>0?'dash':p.ground?Math.abs(p.vx||0)>35?'walk':'idle':'air';
  const frame=mode==='walk'?Math.floor(t*13)%8:mode==='idle'?Math.floor(t*3)%4:0;
  const key=hero+'|'+face+'|'+mode+'|'+frame;
  let tile=poses.get(key);if(!tile){
   const model=models[hero];model.rotation.y=face*(hero?.75:.92);
   const v={hero,face,ground:mode==='walk'||mode==='idle',vx:mode==='walk'?face*250:0,vy:mode==='air'?-180:0,dash:mode==='dash'?.2:0,rope:mode==='dash'&&hero===0};
   makers.pose(model,v,mode==='walk'?frame/13:mode==='idle'?frame/3:.31);
   tile=raster(model,280,2.4);if(tile)poses.set(key,tile);
  }
  return tile;
 }
 function composite(t,x,y){if(t)g.drawImage(t.out,x+t.minX,y+t.minY,t.w,t.h);}
 function labelShadow(p,stage){
  const q=stage.platforms.find(q=>p.x>q.x&&p.x<q.x+q.w&&p.y<=q.y+17);
  if(!q||q.y-p.y>100)return;
  const y=q.y+2,r=14+(q.y-p.y)*.14;g.beginPath();g.ellipse(p.x,y,r,3.8,0,0,Math.PI*2);g.fillStyle='rgba(12,21,34,.36)';g.fill();
 }
 function draw(w,h,state,t){
  try{
   const a=state.stage;stageFor(a);
   canvas.style.opacity='';view.dataset.renderer='software3d';
   g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   SKY_ART.background(g,w,h,state.cam,t,a,state.reduced);
   // Keep the original gradient backdrop, now with actual projected rocks,
   // vegetation, architecture and articulated character geometry.
   g.save();g.translate(-state.cam,0);
   for(const tile of tiles)if(tile.bounds[1]*S>=state.cam-100&&tile.bounds[0]*S<=state.cam+w+100){
    if(!tile.tile)tile.tile=raster(tile.group);
    composite(tile.tile,0,base);
   }
   for(const i of a.items)if(!state.items.has(i.id)&&i.x>state.cam-32&&i.x<state.cam+w+32)SKY_ART.cell(g,i,t,a.theme);
   for(const q of a.hazards){
    const x=q.x+Math.sin(t*1.52+q.seed)*q.span,y=q.y+Math.sin(t*4+q.seed)*4;
    if(x>state.cam-35&&x<state.cam+w+35){const r=q.boss?19:13,grad=g.createRadialGradient(x+2,y-2,1,x,y,r);grad.addColorStop(0,'#ffe5ab');grad.addColorStop(.24,'#fe6a8e');grad.addColorStop(.56,'#844363');grad.addColorStop(1,'#291d37');g.beginPath();g.ellipse(x,y,r,r*.75,0,0,7);g.fillStyle=grad;g.fill();}
   }
   const p=state.me,other=state.peer;
   if(p.rope&&p.dash>.04){g.beginPath();g.moveTo(p.x,p.y-32);g.lineTo(p.rope.x,p.rope.y);g.lineWidth=2;g.strokeStyle='#a5ffe9';g.stroke();}
   if(other?.ready){labelShadow(other,a);g.globalAlpha=.83;composite(actor(other,t),other.x,other.y);g.globalAlpha=1;}
   labelShadow(p,a);if(!p.inv||Math.floor(t*13)%2===0)composite(actor(p,t),p.x,p.y);
   for(const q of state.particles){g.globalAlpha=clamp(q.life*2,0,1);g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.fillStyle=q.color;g.fill();}
   g.globalAlpha=1;g.restore();return true;
  }catch(e){try{g.restore();}catch{}view.dataset.renderer='2d';console.warn('Sky software renderer:',e?.message);return false;}
 }
 return {draw};
}
module.exports={createSoftware};
