import test from 'node:test'
import assert from 'node:assert/strict'
import {track,receive,advance,stepPose,legPose} from '../aurora/motion.mjs'
test('irregular server snapshots produce continuous motion without overshoot',()=>{
 const s=track(0,0,0),targets=[[112,.5],[274,1.3],[390,1.9],[531,2.6],[680,3.3]]
 let old=0,maxDelta=0
 for(let t=0;t<=1300;t+=10){
  while(targets.length&&t>=targets[0][0]){
   const [stamp,x]=targets.shift();receive(s,x,0,stamp)
  }
  advance(s,t,.01)
  assert(s.x>=old-1e-8)
  maxDelta=Math.max(s.x-old,maxDelta);old=s.x
  assert(s.x<=s.tx+1e-8)
 }
 assert.equal(s.x,3.3);assert.equal(s.speed,0);assert(maxDelta<.075)
})
test('turns stay bounded and cross the angle seam by the short side',()=>{
 const s=track(0,0,0,3.12)
 const old=s.heading
 advance(s,16,.016,-3.12)
 const delta=Math.atan2(Math.sin(s.heading-old),Math.cos(s.heading-old))
 assert(delta>0&&delta<.044)
 const before=s.heading
 advance(s,32,.016,0)
 const change=Math.atan2(Math.sin(s.heading-before),Math.cos(s.heading-before))
 assert(Math.abs(change)<=.1760001)
})
test('returning to town and stale snapshots do not generate footsteps',()=>{
 const s=track(0,0,0)
 receive(s,2,1,145,true)
 advance(s,150,.016)
 assert.equal(s.x,2);assert.equal(s.speed,0);assert.equal(s.phase,0)
 receive(s,4,0,100);assert.equal(s.tx,2)
})
test('stance feet stay grounded, swing feet alternate and joints remain finite',()=>{
 for(let i=0;i<100;i++){
  const p=i/100,a=stepPose(p,5,0),b=stepPose(p,5,1)
  assert(a.grounded||b.grounded)
  for(const s of [a,b]){
   if(s.grounded)assert.equal(s.lift,0)
   assert(s.lift>=0&&s.lift<=.17)
   const {hip,knee}=legPose(s.stride,s.lift)
   assert(Number.isFinite(hip)&&Number.isFinite(knee)&&knee>0)
  }
 }
 const still=stepPose(.87,0,0)
 assert.equal(Math.abs(still.stride),0);assert.equal(still.lift,0);assert.equal(Math.abs(still.arm),0)
})
