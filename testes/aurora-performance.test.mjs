import test from 'node:test'
import assert from 'node:assert/strict'
import {renderProfile,delay,blocked} from '../aurora/performance.mjs'
import aurora from '../aurora/server.cjs'
test('the automatic Android preset caps pixel area and skips real-time shadows',()=>{
 const mobile=renderProfile('auto',{touch:true,ratio:3,width:420,height:900})
 assert.equal(mobile.shadows,false)
 assert.equal(mobile.detail,false)
 assert(mobile.ratio<=1.3)
 assert(mobile.ratio**2*420*900<=640001)
 assert(renderProfile('0',{touch:true,ratio:3,width:420,height:900}).ratio<.8)
 assert(mobile.rain<=50)
 const ultra=renderProfile('3',{touch:true,ratio:3,width:420,height:900})
 assert(ultra.ratio>mobile.ratio&&ultra.shadows)
})
test('sync slows only at rest and wakes immediately for pending commands',()=>{
 assert.equal(delay(),650)
 assert.equal(delay({moving:true}),80)
 assert.equal(delay({combat:true}),80)
 assert.equal(delay({duel:true}),80)
 assert.equal(delay({commands:true}),0)
 assert.equal(delay({hidden:true,commands:true}),2500)
 assert.equal(delay({failed:true,moving:true}),1400)
})
test('drawing lead respects village collision bounds',()=>{
 assert.equal(blocked(18,0,[]),true)
 assert.equal(blocked(3,3,[[4,4]]),true)
 assert.equal(blocked(2,2,[[8,8]]),false)
})
test('a slower idle poll cannot create a step jump when movement begins',()=>{
 const {tick,guest,wild}=aurora
 const p=guest(100)
 tick(p,{},100.65,wild(100.65),[])
 tick(p,{x:1},101.25,wild(101.25),[])
 assert.equal(p.x,.675)
 tick(p,{x:1},101.35,wild(101.35),[])
 assert(Math.abs(p.x-1.175)<.00001)
})
