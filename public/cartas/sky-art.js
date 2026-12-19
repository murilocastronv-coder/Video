(function(){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function oval(g,x,y,w,h,fill){g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=fill;g.fill();}
function poly(g,pts,color){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.closePath();g.fillStyle=color;g.fill();}
function rbox(g,x,y,w,h,r,fill){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();}
function line(g,pts,color,width){g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();}
function grad(g,x,y,to,color,second){const v=g.createLinearGradient(x,y,x,to);v.addColorStop(0,color);v.addColorStop(1,second);return v;}
function cloud(g,x,y,w,a){g.save();g.globalAlpha=a;oval(g,x,y,w,w*.16,'#e1e9fa');oval(g,x-w*.37,y-6,w*.42,w*.17,'#eaf6ff');oval(g,x+w*.05,y-w*.15,w*.46,w*.25,'#ffffff');oval(g,x+w*.4,y-w*.09,w*.34,w*.19,'#fff2e4');g.restore();}
function background(g,w,h,cam,t,stage,reduced){
 const [a,b,c,leaf,rock]=stage.theme;
 const v=g.createLinearGradient(0,0,0,h);
 [[0,a],[.58,b],[.83,c],[1,a]].forEach(([p,col])=>v.addColorStop(p,col));g.fillStyle=v;g.fillRect(0,0,w,h);
 const sunX=w*.72-Math.min(w*.23,cam*.03),sunY=126;
 const sun=g.createRadialGradient(sunX,sunY,9,sunX,sunY,170);
 sun.addColorStop(0,'#fffef1');sun.addColorStop(.24,'#fff3cabe');sun.addColorStop(.62,'#ffe5ae58');sun.addColorStop(1,'#ffe5ae00');oval(g,sunX,sunY,170,170,sun);
 for(let layer=0;layer<3;layer++){
  const block=310-layer*52,rate=[.11,.22,.33][layer];
  const shift=cam*rate,first=Math.floor(shift/block);
  for(let i=first-1;i<first+w/block+2;i++){
   const r=SKY_LEVELS.rng(stage.world*7612+i*7832+layer*81),x=i*block-shift;
   const y=243+layer*66+r()*90,width=70+r()*118;
   if(layer<2)cloud(g,x+(reduced?0:Math.sin(t*.16+i)*19)+35,y+18,width,.15+layer*.05);
   const p=[[x-width*.49,y],[x-width*.19,y-22],[x+width*.29,y-19],[x+width*.58,y],[x+width*.23,y+width*.48],[x+width*.04,y+width*.67],[x-width*.2,y+width*.4]];
   g.save();g.globalAlpha=.22+layer*.12;poly(g,p,grad(g,x,y,y+width*.66,layer?rock:b,a));poly(g,p.slice(0,4).concat([[x+width*.16,y+11],[x-width*.27,y+9]]),leaf);
   if(layer===1&&i%2===0){
    const falls=g.createLinearGradient(0,y,0,y+175);falls.addColorStop(0,'#b7fff8bc');falls.addColorStop(1,'#e1fbff00');
    poly(g,[[x+22,y+3],[x+37,y+5],[x+23,y+176],[x+3,y+156]],falls);
   }g.restore();
  }
 }
 for(let i=0;i<7;i++){const x=((i*203-cam*.52+t*5)%(w+360)+(w+360))%(w+360)-180,y=521+i%3*35;cloud(g,x,y,49+i%4*22,.14);}
 if(!reduced){for(let i=0;i<25;i++){const x=((i*71+t*(4+i%4)-cam*.37)%(w+25)+(w+25))%(w+25);oval(g,x,52+(i*97)%495+Math.sin(i+t*.8)*9,1+i%3*.45,1+i%3*.45,i%2?'#ffffff65':'#fce5b787');}}
}
function ground(g,p,t,stage){
 const [,a,,leaf,rim,hot]=stage.theme,x=p.x,y=p.y,w=p.w;
 const rr=SKY_LEVELS.rng(p.seed),pts=[[x-5,y+5],[x+w+5,y+5],[x+w-15,y+54],[x+w*.74,y+86],[x+w*.54,y+110],[x+w*.31,y+85],[x+14,y+60]];
 poly(g,pts,grad(g,x,y,y+109,rim,'#13223c'));
 poly(g,[[x+14,y+18],[x+w*.23,y+26],[x+w*.34,y+70],[x+w*.21,y+63],[x+6,y+44]],'#56c9d938');
 poly(g,[[x+w*.6,y+18],[x+w*.9,y+8],[x+w*.96,y+34],[x+w*.7,y+76]],'#040e2740');
 rbox(g,x-4,y-8,w+8,22,10,grad(g,x,y-9,y+16,leaf,rim));
 line(g,[[x+3,y-6],[x+w-3,y-6]],'#f7ffde90',2.2);
 for(let i=0;i<7;i++){const dx=x+12+rr()*(w-22),dy=y+17+rr()*35;
  poly(g,[[dx-9,dy],[dx+5,dy-9],[dx+12,dy+5],[dx,dy+14]],i%2?'#9aeff542':'#071c3a42');
  if(i<5){const x2=x+12+rr()*(w-25),h=7+rr()*9;
   line(g,[[x2,y-8],[x2-3,y-8-h]],leaf,2.4);oval(g,x2-4,y-10-h,2.3,2.3,hot);}
 }
 if(p.seed%5===0&&!p.end){
  const at=x+w*.78;line(g,[[at,y-8],[at,y-34]],'#d5e0bb',3);oval(g,at,y-35,25,11,'#1722356e');
  oval(g,at,y-38,19,10,rim);oval(g,at-2,y-42,16,8,leaf);oval(g,at-8,y-45,8,3,'#e1fce660');
 }
 if(p.check){line(g,[[x+30,y-5],[x+30,y-81]],'#fff0ae',3);poly(g,[[x+32,y-80],[x+67,y-78+Math.sin(t*4)*4],[x+58,y-63],[x+32,y-64]],hot);}
}
function cell(g,it,t,theme){
 const x=it.x,y=it.y+Math.sin(t*4+it.id)*4,d=it.cell?14:7,gold=it.cell?theme[5]:'#b5fff3';
 const gl=g.createRadialGradient(x,y,1,x,y,d*2.35);gl.addColorStop(0,it.cell?'#ffbf6fab':'#81f1deab');gl.addColorStop(1,'#ffffff00');oval(g,x,y,d*2.3,d*2.3,gl);
 const k=.48+Math.abs(Math.cos(t*2+it.id))*.52;
 poly(g,[[x,y-d],[x+d*k,y-2],[x,y+d],[x-d*k,y+1]],gold);
 poly(g,[[x,y-d],[x,y+d],[x-d*k,y+1]],'#fff8dfcf');
 poly(g,[[x,y-6],[x+d*.37*k,y],[x,y+6],[x-d*.37*k,y]],'#ffffffd0');
}
function character(g,p,t,other){
 const walk=Math.abs(p.vx||0)>20&&p.ground,step=walk?Math.sin(t*17)*4:0;
 g.save();g.translate(p.x,p.y);if(other){g.globalAlpha=.82;oval(g,0,-13,28,30,'#a4f6ff21');}
 oval(g,0,4,19,4,'#0c153160');g.scale(p.face===-1?-1:1,1);
 if(p.hero===0){
  poly(g,[[-5,-31],[-27,-30+Math.sin(t*12)*3],[-37,-22+Math.sin(t*10)*6],[-20,-21],[1,-28]],'#ff607c');
  for(const z of [-1,1]){line(g,[[z*7,-15],[z*7+z*step,-5],[z*8+step,0]],'#202946',6);oval(g,z*7+step+2,0,7,3.8,'#251e36');}
  rbox(g,-15,-35,12,25,5,'#4ab6bc');rbox(g,-10,-35,22,22,7,grad(g,0,-35,-13,'#ffe181','#f28b3c'));line(g,[[-1,-17],[-1,-30]],'#925763',1.8);
  line(g,[[7,-29],[13,walk?-24+step:-22]],'#f1ac6c',6);oval(g,15,walk?-23+step:-19,4,4,'#e9ad82');
  oval(g,-2,-45,15,15,'#2b1539');oval(g,2,-44,12,11,grad(g,0,-55,-33,'#f8c39b','#c47c79'));oval(g,10,-44,2,2.8,'#242442');
  poly(g,[[-14,-45],[-13,-61],[-2,-60],[11,-55],[4,-50],[-6,-50]],'#3c2342');
  line(g,[[-11,-52],[10,-53]],'#653345',5);oval(g,-6,-53,6,4.7,'#ffc586');oval(g,-6,-53,3.5,2.5,'#75dedf');oval(g,5,-53,5,4,'#ffc586');oval(g,5,-53,2.7,2.2,'#9bfcf4');
 }else{
  const w=Math.sin(t*8)*7;
  poly(g,[[-7,-23],[-28,-41+w],[-26,-23],[-35,-16],[-13,-15]],'#f4ad80');
  line(g,[[-7,-16],[-19,-10],[-33,-17+Math.sin(t*5)*3]],'#17979f',8);oval(g,-34,-19+Math.sin(t*5)*3,5,3,'#b9fff0');
  oval(g,0,-16,15,13,grad(g,0,-29,-3,'#8efddb','#2aa9a5'));oval(g,4,-12,8,8,'#ffe09b');
  oval(g,9,-30,14,12,grad(g,0,-43,-18,'#95fff4','#3cb4ae'));oval(g,19,-27,8,5,'#60d7ba');
  poly(g,[[0,-36],[-6,-53],[5,-46],[9,-38]],'#ffbd75');poly(g,[[12,-40],[13,-52],[19,-44],[19,-37]],'#ffd184');
  oval(g,13,-32,4,5,'#fff7dd');oval(g,14.4,-32,1.9,3.1,'#1c344b');
  for(const z of [-1,1])oval(g,z*8+z*step,-3,6,4,'#1b8c96');
 }
 g.restore();
 if(other){g.save();g.textAlign='center';g.fillStyle='#ccfbff';g.font='800 16px system-ui';g.fillText('◆',p.x,p.y-68);g.restore();}
}
function engine(g,goal,ready,t,theme){
 const [x,y]=[goal.x,goal.y-48],r=ready?'#b8ffe5':theme[5];
 const a=g.createRadialGradient(x,y,10,x,y,84);a.addColorStop(0,ready?'#8cffdd65':'#ffb16858');a.addColorStop(1,'#ffffff00');oval(g,x,y,84,84,a);
 rbox(g,x-28,y+20,56,28,10,grad(g,x,y+20,y+48,'#5d7a93','#253550'));
 rbox(g,x-26,y-28,52,54,15,grad(g,x,y-27,y+26,'#84aab5','#253956'));
 g.save();g.translate(x,y);g.rotate(t*(ready?2.8:.35));
 for(let k=0;k<8;k++){g.rotate(Math.PI/4);rbox(g,-5,18,10,13,2,'#4d768a');}
 g.restore();oval(g,x,y,18,18,'#152538');oval(g,x,y,13+Math.sin(t*4)*1,13,r);oval(g,x-3,y-4,4,4,'#fffbe8');
}
function draw(g,w,h,view,state,t){
 const {stage,cam,me,peer,items,particles,reduced}=state;
 background(g,w,h,cam,t,stage,reduced);
 g.save();g.translate(-cam,0);
 for(const p of stage.platforms)if(p.x+p.w>cam-50&&p.x<cam+w+50)ground(g,p,t,stage);
 for(const hint of stage.hooks)if(hint.x>cam-50&&hint.x<cam+w+50){
   line(g,[[hint.x,hint.y+103],[hint.x+2,hint.y]],'#4b6b86ac',3);
   oval(g,hint.x,hint.y,10,10,'#1b3254');oval(g,hint.x,hint.y,6,6,'#adfff2');oval(g,hint.x,hint.y,3.1,3.1,'#346884');
 }
 for(const i of stage.items)if(!items.has(i.id)&&i.x>cam-30&&i.x<cam+w+30)cell(g,i,t,stage.theme);
 for(const o of stage.hazards){const x=o.x+Math.sin(t*1.52+o.seed)*o.span,y=o.y+Math.sin(t*4+o.seed)*4;if(x<cam-35||x>cam+w+35)continue;
  oval(g,x,y,o.boss?19:13,o.boss?15:9,'#432e58');oval(g,x,y-2,12,6,'#ff738b');oval(g,x+3,y-1,4,4,'#ffe8ac');line(g,[[x-17,y-5],[x-24,y-12],[x-10,y-12]],'#dec2fb',3);line(g,[[x+17,y-5],[x+24,y-12],[x+10,y-12]],'#dec2fb',3);if(o.boss)oval(g,x,y,31,31,'#fb817822');
 }
 engine(g,stage.goal,[...items].filter(i=>stage.items[i]?.cell).length===3,t,stage.theme);
 if(me.rope&&me.dash>0.04){const a=[[me.x,me.y-29],[me.rope.x,me.rope.y]];line(g,a,'#5cf5ed44',8);line(g,a,'#b7ffee',2);}
 for(const q of particles){g.globalAlpha=clamp(q.life*2,0,1);oval(g,q.x,q.y,q.r,q.r,q.color);}g.globalAlpha=1;
 if(peer&&peer.ready&&Number.isFinite(peer.x)&&Number.isFinite(peer.y))character(g,peer,t,true);
 if(me.inv<=0||Math.floor(t*13)%2===0)character(g,me,t,false);
 g.restore();
}
globalThis.SKY_ART={draw,background,cell};
})();
