(function(root,factory){
 'use strict';
 const engine=factory();
 if(typeof module==='object'&&module.exports)module.exports=engine;
 else root.SKY_MUSIC=engine;
})(globalThis,function(){
 'use strict';
 // 8 bars, 16 steps per bar. Original themes, independent of graphical effects.
 const STEPS=128;
 const major=[0,2,4,5,7,9,11],dorian=[0,2,3,5,7,9,10],minor=[0,2,3,5,7,8,10],lydian=[0,2,4,6,7,9,11],mixolydian=[0,2,4,5,7,9,10],pentatonic=[0,2,4,7,9],majorVeil=[0,2,4,5,7,9,10];
 const worlds=[
  {root:50,tempo:102,mode:lydian,prog:[0,4,1,3,0,5,1,4],lead:'sine',pad:'triangle',beat:0,bright:0.72},          // open, bright cloud bells
  {root:45,tempo:86,mode:dorian,prog:[0,3,0,4,0,5,3,4],lead:'triangle',pad:'sine',beat:1,bright:0.55},           // soft forest harp
  {root:48,tempo:118,mode:mixolydian,prog:[0,6,3,0,1,3,6,4],lead:'triangle',pad:'triangle',beat:2,bright:0.83},// energetic sunlit plucks
  {root:52,tempo:79,mode:minor,prog:[0,5,2,4,0,3,6,4],lead:'sine',pad:'sine',beat:3,bright:0.47},               // deep, echoing water
  {root:47,tempo:107,mode:lydian,prog:[0,1,4,0,5,3,1,4],lead:'sine',pad:'triangle',beat:4,bright:0.93},         // glassy ice shimmer
  {root:49,tempo:126,mode:minor,prog:[0,0,5,6,0,2,3,4],lead:'triangle',pad:'sine',beat:5,bright:0.64},          // rolling volcanic bass
  {root:46,tempo:93,mode:pentatonic,prog:[0,2,3,1,0,4,2,3],lead:'sine',pad:'sine',beat:6,bright:0.45},           // spacious desert pulse
  {root:51,tempo:110,mode:dorian,prog:[0,4,2,3,0,5,3,4],lead:'triangle',pad:'triangle',beat:7,bright:0.82},      // gearwork staccato
  {root:48,tempo:83,mode:majorVeil,prog:[0,5,6,3,0,1,3,4],lead:'sine',pad:'sine',beat:8,bright:0.38},            // soft night melody
  {root:53,tempo:115,mode:major,prog:[0,4,5,3,0,2,3,4],lead:'triangle',pad:'triangle',beat:9,bright:0.94}        // returning-home fanfare
 ];
 const rhythms=[
  [0,4,7,10,12],[0,6,8,14],[0,3,6,8,11,14],[0,8,12],[0,2,6,10,14],
  [0,3,7,8,12,15],[0,7,12],[0,2,5,8,10,13],[0,5,11,14],[0,3,6,8,12]
 ];
 const pitch=(mode,d)=>mode[((d%mode.length)+mode.length)%mode.length]+12*Math.floor(d/mode.length);
 const hz=n=>Math.min(3000,440*Math.pow(2,(n-69)/12));
 function arrangement(chapter){
  const n=Number(chapter);
  if(!Number.isInteger(n)||n<1||n>200)return null;
  const w=Math.floor((n-1)/20),c=(n-1)%20,p=worlds[w];
  let seed=(n*2654435761)>>>0;
  const roll=(max)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%max;};
  const tonic=p.root+[0,2,0,3,0,-2,2,0,5,-2,0,4,2,-3,5,0,-2,2,3,0][c];
  const tempo=p.tempo+c-9;
  const motif=[0,2,4,2,1,4,6,4].map((x,i)=>i===0?0:((x+roll(3)-1)+p.mode.length)%p.mode.length);
  const chord=(r,d)=>tonic+pitch(p.mode,r+d);
  const tracks=Array.from({length:STEPS},()=>[]);
  const note=(i,t,m,d,g,panning=0)=>tracks[i].push([t,m,d,g,panning]);
  for(let bar=0;bar<8;bar++){
   const j=bar*16,r=p.prog[bar],reply=bar===3||bar===7;
   let rhythm=rhythms[p.beat].slice();
   if(reply)rhythm=rhythm.filter((step,k)=>k===0||k%2===0);
   else if((bar+c)%3===1&&rhythm.length>3)rhythm[1]=Math.min(rhythm[1]+1,rhythm[2]-1);
   // Flat I pad and root bass leave room for warm treble. Dominant bar moves back into I.
   for(const [d,pan] of [[0,-.28],[2,.20],[4,.34]])note(j,p.pad,chord(r,d),15.2,.043,pan);
   note(j,'sine',chord(r,0)-12,p.beat===3||p.beat===8?7.4:5.4,.15,0);
   note(j+8,'sine',chord(r,bar%2&&p.beat!==3?4:0)-12,5.6,.105,.04);
   rhythm.forEach((s,k)=>{
    const dur=Math.min((rhythm[k+1]??16)-s,reply?5:3.3)*.84;
    const chordNote=k===0?([0,2,4,2][(c+bar)%4]):(reply&&k===rhythm.length-1?4:motif[(k+(bar%4)*2+Math.floor(c/5))%motif.length]);
    const lead=chord(r,chordNote)+12;
    const volume=k===0?.139:.101-((k%2)*.012);
    const pan=k%2?.21:-.16;
    note(j+s,p.lead,lead,dur,volume,pan);
    if(w!==3&&w!==8&&k%3===0&&s<13)note(j+s+2,'sine',lead-12,1.35,.03,-pan);
    if((p.beat===2||p.beat===5||p.beat===7||p.beat===9)&&k%2===0&&s>0)note(j+s,'sine',32+(k%2),.52,.083,0);
   });
   if(p.bright>.7&&bar%2===0)note(j+14,'sine',chord(r,4)+24,1.25,.044,.32);
  }
  return {chapter:n,world:w,tempo,tracks};
 }
 function create(context,clock=globalThis){
  const ac=context;
  let timer=null,track=null,bus=null,step=0,next=0;
  let voices=new Set();
  function stop(){
   if(timer!==null){clock.clearInterval(timer);timer=null;}
   if(bus){try{const t=ac.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(0,t,.024);}catch{}}
   const outlet=bus,old=voices;voices=new Set();
   for(const node of old){try{node.stop(ac.currentTime+.085);}catch{}}
   if(outlet)clock.setTimeout(()=>{try{outlet.disconnect();}catch{}},135);
   track=null;bus=null;
  }
  function voice(row,at,dt){
   const [wave,midi,dur,amp,pan]=row,osc=ac.createOscillator(),gain=ac.createGain();
   const length=dur*dt,attack=Math.min(length*.24,dur>8?.21:.018),last=at+length;
   osc.type=wave;osc.frequency.setValueAtTime(hz(midi),at);
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(amp,at+attack);
   gain.gain.exponentialRampToValueAtTime(amp*.62,at+length*(dur>8?.74:.50));
   gain.gain.exponentialRampToValueAtTime(.0001,last);
   osc.connect(gain);let p=null;
   if(pan&&typeof ac.createStereoPanner==='function'){p=ac.createStereoPanner();p.pan.setValueAtTime(pan,at);gain.connect(p);p.connect(bus);}
   else gain.connect(bus);
   const originated=voices;originated.add(osc);
   osc.onended=()=>{originated.delete(osc);osc.disconnect();gain.disconnect();if(p)p.disconnect();};
   osc.start(at);osc.stop(last+.012);
  }
  function run(){
   if(!track||!bus||ac.state==='closed')return;
   const now=ac.currentTime,dt=60/track.tempo/4;
   if(next<now+.015){const missed=Math.ceil((now+.03-next)/dt);next+=missed*dt;step=(step+missed)%STEPS;}
   while(next<now+.19){for(const row of track.tracks[step])voice(row,next,dt);step=(step+1)%STEPS;next+=dt;}
  }
  function play(chapter){
   if(track?.chapter===chapter){if(ac.state==='suspended')ac.resume().catch(()=>{});return;}
   stop();track=arrangement(chapter);if(!track)return;
   try{
    bus=ac.createGain();bus.gain.value=.0001;bus.connect(ac.destination);
    bus.gain.setTargetAtTime(.66,ac.currentTime,.075);
    step=0;next=ac.currentTime+.060;
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    run();timer=clock.setInterval(()=>{try{run();}catch{stop();}},55);
   }catch{stop();}
  }
  return {play,stop};
 }
 return {arrangement,create};
});
