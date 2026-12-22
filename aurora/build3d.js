// Shared modelling helpers: many painted parts become one mesh (one draw call).
import * as T from '/darkness/three.js'
export function random(seed){return ()=>(seed=seed*16807%2147483647)/2147483647}
export const shapes={
 ball:new T.SphereGeometry(1,12,8),low:new T.SphereGeometry(1,7,5),box:new T.BoxGeometry(),
 cone:new T.ConeGeometry(1,1,9),rod:new T.CylinderGeometry(1,1,1,10),taper:new T.CylinderGeometry(.62,1,1,9),
 gem:new T.OctahedronGeometry(),rock:new T.DodecahedronGeometry()
}
const o=new T.Object3D(),low=new T.Color(),high=new T.Color(),c=new T.Color()
export function builder(){
 const pos=[],nor=[],col=[],idx=[]
 const b={
  // at:[x,y,z], size:[x,y,z] or number, turn:[x,y,z]. "top" paints a vertical gradient.
  add(shape,color,at,size=1,turn=[0,0,0],top=color,parent=null){
   const g=typeof shape==='string'?shapes[shape]:shape
   const s=Array.isArray(size)?size:[size,size,size]
   o.position.set(...at);o.scale.set(...s);o.rotation.set(...turn);o.updateMatrix()
   const m=parent?parent.clone().multiply(o.matrix):o.matrix.clone(),n=new T.Matrix3().getNormalMatrix(m)
   const p=g.attributes.position,q=g.attributes.normal,start=pos.length/3,v=new T.Vector3()
   if(!g.boundingBox)g.computeBoundingBox()
   const y0=g.boundingBox.min.y,h=g.boundingBox.max.y-y0||1
   low.set(color);high.set(top)
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);const k=(v.y-y0)/h
    v.applyMatrix4(m);pos.push(v.x,v.y,v.z)
    v.fromBufferAttribute(q,i).applyMatrix3(n).normalize();nor.push(v.x,v.y,v.z)
    c.copy(low).lerp(high,k);col.push(c.r,c.g,c.b)
   }
   if(g.index)for(let i=0;i<g.index.count;i++)idx.push(start+g.index.getX(i))
   else for(let i=0;i<p.count;i++)idx.push(start+i)
   return b
  },
  done(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
   g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   g.setIndex(idx);return g
  }
 }
 return b
}
export function tube(points,radius,end=radius,sides=7,steps=14){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const g=new T.TubeGeometry(path,steps,1,sides),p=g.attributes.position,v=new T.Vector3(),a=new T.Vector3()
 for(let i=0;i<=steps;i++){
  path.getPointAt(i/steps,a);const r=radius+(end-radius)*i/steps
  for(let j=0;j<=sides;j++){const k=i*(sides+1)+j;v.fromBufferAttribute(p,k).sub(a).multiplyScalar(r).add(a);p.setXYZ(k,v.x,v.y,v.z)}
 }
 g.computeBoundingBox();return g
}
// Anything between the camera and the player dissolves instead of blocking the view.
export const clearAt={value:3}
export const clearing='{float gap=length(vViewPosition);if(gap<clearAt){vec2 q=mod(floor(gl_FragCoord.xy),2.);if(gap<clearAt*.75||q.x!=q.y)discard;}}\n'
// Soft light around silhouettes, which separates characters from the scenery.
export function rim(mat,color=0xffffff,power=.5){
 const tint=new T.Color(color)
 mat.onBeforeCompile=s=>{
  s.uniforms.rimTint={value:tint}
  s.fragmentShader='uniform vec3 rimTint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight+=rimTint*'+power.toFixed(3)+'*pow(1.-saturate(dot(normalize(vViewPosition),normalize(normal))),2.6);\n#include <opaque_fragment>')
 }
 mat.customProgramCacheKey=()=>'rim'+power
 return mat
}
export function glowTexture(){
 const e=document.createElement('canvas');e.width=e.height=64
 const x=e.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)')
 x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(e)
}
