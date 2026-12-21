const tau=2*Math.PI
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const damping=(dt,rate)=>1-Math.exp(-dt*rate)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const mix=(a,b,t)=>a+(b-a)*t
export function track(x,z,at,heading=.27){
 return {x,z,fx:x,fz:z,tx:x,tz:z,at,interval:145,duration:145,heading,desired:heading,phase:0,speed:0}
}
function position(s,t){
 const amount=clamp((t-s.at)/s.duration,0,1)
 return [mix(s.fx,s.tx,amount),mix(s.fz,s.tz,amount)]
}
export function receive(s,x,z,at,reset=false){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(at)||at<s.at)return
 const reportedDistance=Math.hypot(x-s.tx,z-s.tz)
 if(reset||reportedDistance>3.5||at-s.at>675){
  Object.assign(s,{x,z,fx:x,fz:z,tx:x,tz:z,at,speed:0})
  return
 }
 const [px,pz]=position(s,at)
 const interval=clamp(at-s.at,65,215)
 s.interval=mix(s.interval,interval,.32)
 s.fx=px;s.fz=pz;s.tx=x;s.tz=z;s.at=at
 s.duration=clamp(s.interval*1.04,70,210)
}
export function advance(s,at,dt,look=null){
 dt=clamp(dt,.001,.1)
 const [x,z]=position(s,at),dx=x-s.x,dz=z-s.z,dist=Math.hypot(dx,dz)
 s.x=x;s.z=z
 if(look!==null&&Number.isFinite(look))s.desired=look
 else if(dist>.0028)s.desired=Math.atan2(dx,dz)
 const spin=wrap(s.desired-s.heading)
 s.heading=wrap(s.heading+clamp(spin*damping(dt,17),-dt*11,dt*11))
 s.speed=mix(s.speed,Math.min(6,dist/dt),damping(dt,dist>.0028?15:21))
 if(s.speed<.015)s.speed=0
 s.phase=(s.phase+Math.min(dist,.55)/1.9)%1
 return s
}
const swing=t=>t*t*(3-2*t)
export function stepPose(phase,speed,index){
 const cycle=((phase+(index?0.5:0))%1+1)%1,stance=.61,grounded=cycle<stance
 const progress=grounded?cycle/stance:(cycle-stance)/(1-stance)
 const pace=clamp(speed/4.5,0,1)
 const strength=swing(clamp(speed/1.05,0,1))
 const half=(.13+.22*pace)*strength
 const stride=grounded?mix(half,-half,progress):mix(-half,half,swing(progress))
 const lift=grounded?0:Math.pow(Math.sin(Math.PI*progress),1.2)*(.09+pace*.075)*strength
 return {stride,lift,strength,grounded,arm:Math.cos(cycle*tau)*.42*strength}
}
export function legPose(stride,lift,hipHeight=.799){
 const thigh=.305,shin=.452,down=hipHeight-.047-lift
 const length=clamp(Math.hypot(down,stride),.19,thigh+shin-.001)
 const angle=Math.atan2(-stride,down)
 const hip=angle-Math.acos(clamp((thigh*thigh+length*length-shin*shin)/(2*thigh*length),-1,1))
 const knee=Math.PI-Math.acos(clamp((thigh*thigh+shin*shin-length*length)/(2*thigh*shin),-1,1))
 return {hip,knee}
}
