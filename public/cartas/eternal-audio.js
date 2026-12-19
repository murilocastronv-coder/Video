(() => {
'use strict';
const modes={
 village:[62,96,'triangle',[0,2,4,7,9,7,4,2]],
 forest:[65,87,'sine',[0,3,5,7,10,7,3,5]],
 ash:[50,91,'triangle',[0,3,7,6,5,3,1,7]],
 coast:[64,76,'sine',[0,4,7,11,9,7,4,2]],
 desert:[57,106,'triangle',[0,1,4,5,7,8,7,4]],
 ice:[69,70,'sine',[0,7,12,10,5,3,7,2]],
 storm:[53,122,'triangle',[0,7,12,10,7,3,5,2]],
 swamp:[48,83,'triangle',[0,1,5,8,10,8,5,3]],
 crystal:[67,102,'sine',[0,4,7,11,12,11,9,7]],
 sky:[70,112,'triangle',[0,2,4,6,7,9,11,12]],
 void:[52,70,'sine',[0,1,6,7,11,7,6,1]],
 wild:[59,100,'triangle',[0,4,5,9,7,5,4,2]],
 battle:[45,152,'triangle',[0,0,3,7,0,10,7,5]]
};
function create(){
 let audio,output,music,effects,scheduler,enabled=false,theme='village',variant=0,beat=0,next=0;
 function note(pitch,when,len,gain,type,bus=music,sweep=0){
  if(!audio||audio.state==='closed')return;
  const osc=audio.createOscillator(), envelope=audio.createGain();
  osc.type=type;
  const hz=440*2**((pitch-69)/12);
  osc.frequency.setValueAtTime(hz,when);
  if(sweep)osc.frequency.exponentialRampToValueAtTime(hz*sweep,when+len*.85);
  envelope.gain.setValueAtTime(.0001,when);
  envelope.gain.exponentialRampToValueAtTime(gain,when+Math.min(.045,len/4));
  envelope.gain.exponentialRampToValueAtTime(.0001,when+len);
  osc.connect(envelope);envelope.connect(bus);
  osc.start(when);osc.stop(when+len+.01);
  osc.onended=()=>{osc.disconnect();envelope.disconnect();};
 }
 function tick(){
  if(!enabled||document.hidden||audio?.state!=='running')return;
  const [base,bpm,shape,notes]=modes[theme]||modes.village;
  const duration=30/(bpm+variant%3*3), now=audio.currentTime;
  if(next<now)next=now+.06;
  while(next<now+.15){
   const b=beat%16, shift=(variant%5)-2, root=base+shift+(b>=8?(theme==='battle'?0:5):0);
   if(b%4===0)note(root-12,next,duration*3.1,.12,'sine');
   if(b%4===2||theme==='battle')note(root-20,next,duration*.4,theme==='battle'?.1:.035,'sine',music,.49);
   if(b%2===0||theme==='battle'||b===15)note(root+notes[(Math.floor(b/2)+variant)%notes.length]+(b===14?12:0),next,duration*(theme==='battle'?.8:1.75),theme==='battle'?.14:.12,shape);
   if(b%8===0&&theme!=='battle')note(root+7,next,duration*6,.045,'sine');
   beat++;next+=duration;
  }
 }
 function update(){
  if(!audio)return;
  output.gain.setTargetAtTime((enabled && !document.hidden) ? .25 : 0,audio.currentTime,.045);
  if(scheduler){clearInterval(scheduler);scheduler=0;}
  if(enabled&&!document.hidden){next=audio.currentTime+.03;tick();scheduler=setInterval(tick,55);}
 }
 document.addEventListener('visibilitychange',update);
 async function toggle(){
  if(enabled){enabled=false;update();await audio?.suspend().catch(()=>{});return false;}
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return false;
  try{
   if(!audio){
    audio=new AC();output=audio.createGain();music=audio.createGain();effects=audio.createGain();
    output.gain.value=0;music.gain.value=.8;effects.gain.value=.9;music.connect(output);effects.connect(output);output.connect(audio.destination);
   }
   await audio.resume();enabled=audio.state==='running';update();return enabled;
  }catch{return false;}
 }
 function location(biome,id=0){const nextTheme=Object.hasOwn(modes,biome)?biome:'village',v=Math.abs(Number(id)||0)%30;if(theme===nextTheme&&variant===v)return;theme=nextTheme;variant=v;beat=0;update();}
 function effect(key){
  if(!enabled||document.hidden||audio?.state!=='running')return;
  const t=audio.currentTime+.012;
  if(key==='attack')note(53,t,.15,.25,'triangle',effects,.52);
  else if(key==='power'){note(57,t,.28,.18,'triangle',effects,2);note(69,t+.07,.19,.09,'sine',effects,1.3);}
  else if(key==='guard')note(76,t,.22,.21,'sine',effects,.86);
  else if(key==='hit'){note(45,t,.17,.24,'triangle',effects,.42);note(70,t,.055,.10,'square',effects,.57);}
  else if(key==='power-hit'){note(46,t,.29,.26,'triangle',effects,.44);note(78,t,.16,.10,'sawtooth',effects,.53);note(57,t+.04,.29,.09,'sine',effects,.59);}
  else if(key==='heal'){note(74,t,.20,.14,'sine',effects,1.3);note(81,t+.10,.23,.12,'sine',effects);}
  else if(key==='ambush'){note(45,t,.36,.19,'triangle',effects,.7);note(58,t+.17,.24,.14,'triangle',effects,.7);}
  else if(key==='win'||key==='capture')for(const [i,p] of [62,69,74,78].entries())note(p,t+i*.085,.44,.17,'sine',effects);
  else if(key==='lose')for(const [i,p] of [61,56,49].entries())note(p,t+i*.12,.3,.11,'sine',effects);
  else note(81,t,.12,.08,'sine',effects,.8);
 }
 return {toggle,location,effect,isEnabled:()=>enabled};
}
window.EternalAudio={create};
})();
