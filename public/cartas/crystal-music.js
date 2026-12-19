(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CRYSTAL_MUSIC=api;
})(globalThis,function(){
 'use strict';
 const STEPS=128;
 const ionian=[0,2,4,5,7,9,11],dorian=[0,2,3,5,7,9,10],lydian=[0,2,4,6,7,9,11],minor=[0,2,3,5,7,8,10],mixolydian=[0,2,4,5,7,9,10],pentatonic=[0,2,4,7,9];
 const palettes=[
  // Air, stone, water, ember, night, and aurora. Each family has four tonal variants.
  {root:[49,51,48,53],tempo:66,scale:lydian,progress:[0,4,1,3,0,5,1,4],motif:[4,2,6,4,2,0,4,2],pulse:[0,6,11]},
  {root:[45,48,46,49],tempo:59,scale:dorian,progress:[0,3,1,4,0,5,3,4],motif:[0,2,4,2,6,4,2,4],pulse:[2,8,13]},
  {root:[47,50,45,52],tempo:63,scale:pentatonic,progress:[0,3,4,1,0,2,4,3],motif:[2,1,4,0,1,2,3,0],pulse:[0,5,10]},
  {root:[52,48,51,46],tempo:75,scale:mixolydian,progress:[0,6,3,4,0,1,3,4],motif:[0,4,2,4,2,6,4,2],pulse:[0,5,10,14]},
  {root:[46,49,45,51],tempo:56,scale:minor,progress:[0,5,2,4,0,3,6,4],motif:[4,2,0,6,4,2,6,4],pulse:[2,8,15]},
  {root:[50,52,48,53],tempo:69,scale:ionian,progress:[0,4,5,3,0,2,3,4],motif:[2,4,6,2,0,4,2,6],pulse:[0,7,12]}
 ];
 const modes={campaign:{tempo:0,turn:0,master:.55},endless:{tempo:-3,turn:1,master:.49},daily:{tempo:5,turn:2,master:.55}};
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const degree=(s,n)=>s[((n%s.length)+s.length)%s.length]+12*Math.floor(n/s.length);
 const select=(inputMode,inputWorld)=>({mode:Object.hasOwn(modes,inputMode)?inputMode:'campaign',world:clamp(Math.trunc(Number(inputWorld))||0,0,23)});
 function arrangement(inputMode='campaign',inputWorld=0){
  const {mode,world}=select(inputMode,inputWorld);
  const family=Math.floor(world/4),variation=world%4,p=palettes[family],variant=modes[mode],stepCount=STEPS;
  const tonic=p.root[variation]+(mode==='daily'?2:mode==='endless'?-2:0);
  const bpm=p.tempo+[0,3,-2,2][variation]+variant.tempo;
  const notes=Array.from({length:stepCount},()=>[]);
  const add=(beat,voice,n,dur,volume,pan=0)=>notes[beat].push({voice,n,dur,volume,pan});
  for(let bar=0;bar<8;bar++){
   // The cadence resolves into the loop, while the two inner bars vary by world and mode.
   const i=bar*16,accent=(bar+variation+variant.turn)%4;
   const chord=(bar===2||bar===5)?p.progress[(bar+variant.turn+variation)%p.progress.length]:p.progress[bar];
   const voice=(d,octave=0)=>tonic+degree(p.scale,chord+d)+12*octave;
   const reprise=bar===3||bar===7;
   add(i,'root',voice(0,-1),15.3,.094);
   add(i,'pad',voice((bar===7)?2:0),15.3,.060,-.26);
   add(i+1,'pad',voice(4),14.2,.051,.23);
   if(mode!=='endless'||bar%2===0)add(i+2,'mist',voice(2,1),12.5,.024,bar%2?.13:-.13);
   const sequence=p.pulse.slice();
   if(mode==='endless'&&bar%2===1)sequence.splice(1,1);
   if(mode==='daily'&&bar%2===0&&sequence.at(-1)<14)sequence.push(14);
   if(reprise&&sequence.length>2)sequence.splice(1,1);
   for(let j=0;j<sequence.length;j++){
    const step=sequence[j],d=j===0?[0,2,4,2][accent]:p.motif[(variation*2+variant.turn+j+bar)%p.motif.length];
    const pan=j%2===0?-.3:.3,level=reprise?.044:j===0?.077:.055;
    const bell=voice(d,2+(j%3===2&&family===5?1:0));
    add(i+step,'gem',bell>94?bell-12:bell,Math.min(5.2,15.9-step),level,pan);
    if(family!==4&&mode!=='endless'&&!reprise&&j===0&&step<11)add(i+step+3,'glint',voice(d+2,2),3.7,.020,-pan);
   }
   if((family===3||mode==='daily')&&bar%2===0)add(i+8,'pad',voice(2),7.6,.025,.32);
  }
  return {mode,world,key:mode+':'+world,bpm,master:variant.master,notes};
 }
 const frequency=m=>440*Math.pow(2,(m-69)/12);
 function create(ac,clock=globalThis){
  let track=null,bus=null,step=0,next=0,timer=null,voices=new Set();
  function stop(){
   if(timer!==null){clock.clearInterval(timer);timer=null;}
   const prior=bus,current=voices;voices=new Set();track=null;bus=null;
   if(!prior)return;
   const at=ac.currentTime;
   try{prior.gain.cancelScheduledValues(at);prior.gain.setTargetAtTime(0,at,.029);}catch{}
   for(const node of current){try{node.stop(at+.135);}catch{}}
   clock.setTimeout(()=>{try{prior.disconnect();}catch{}},170);
  }
  function tone(row,at,s){
   const {voice,n,dur,volume,pan}=row,osc=ac.createOscillator(),amp=ac.createGain();
   const length=dur*s,soft=voice==='pad'||voice==='mist'||voice==='root';
   const attack=Math.min(length*.22,soft?.46:.022),release=length*(soft?.74:.38);
   osc.type=voice==='pad'?'triangle':'sine';
   osc.frequency.setValueAtTime(frequency(n)*(voice==='glint'?1.002:1),at);
   amp.gain.setValueAtTime(.0001,at);
   amp.gain.exponentialRampToValueAtTime(volume,at+attack);
   amp.gain.exponentialRampToValueAtTime(volume*(soft?.67:.35),at+release);
   amp.gain.exponentialRampToValueAtTime(.0001,at+length);
   let steer=null;osc.connect(amp);
   if(pan&&typeof ac.createStereoPanner==='function'){steer=ac.createStereoPanner();steer.pan.setValueAtTime(pan,at);amp.connect(steer);steer.connect(bus);}
   else amp.connect(bus);
   const origin=voices;origin.add(osc);
   osc.onended=()=>{origin.delete(osc);osc.disconnect();amp.disconnect();steer?.disconnect();};
   osc.start(at);osc.stop(at+length+.016);
  }
  function schedule(){
   if(!track||!bus)return;
   if(ac.state==='closed'){stop();return;}
   const now=ac.currentTime,dt=60/track.bpm/4;
   if(next<now+.016){const late=Math.ceil((now+.02-next)/dt);next+=late*dt;step=(step+late)%STEPS;}
   while(next<now+.22){for(const row of track.notes[step])tone(row,next,dt);step=(step+1)%STEPS;next+=dt;}
  }
  function play(mode,world){
   const sel=select(mode,world);
   if(track?.key===sel.mode+':'+sel.world)return;
   stop();
   if(ac.state==='closed')return;
   const spec=arrangement(sel.mode,sel.world);
   try{
    track=spec;bus=ac.createGain();bus.gain.value=.0001;bus.connect(ac.destination);
    bus.gain.setTargetAtTime(spec.master,ac.currentTime,.15);
    step=0;next=ac.currentTime+.065;
    schedule();timer=clock.setInterval(()=>{try{schedule();}catch{stop();}},55);
   }catch{stop();}
  }
  return {play,stop};
 }
 return {create,arrangement};
});
