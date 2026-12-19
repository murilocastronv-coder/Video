(function(root,factory){
 'use strict';
 const engine=factory();
 if(typeof module==='object'&&module.exports)module.exports=engine;
 else root.CRYSTAL_ENGINE=engine;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const SIZE=8,TOTAL=2304;
 const SIDES=SIZE*SIZE;
 const BLOCKS=[
  ['#'],['##'],['#','#'],['###'],['#','#','#'],
  ['##','#.'],['##','.#'],['#.','##'],['.#','##'],
  ['####'],['#','#','#','#'],['##','##'],
  ['###','.##'],['.##','###'],['##.','###'],['###','##.'],
  ['###','.#.'],['.#.','###'],['#.','##','#.'],['.#','##','.#'],
  ['###','#..'],['###','..#'],['#..','###'],['..#','###'],
  ['##.','.##'],['.##','##.'],['.#','##','#.'],['#.','##','.#'],
  ['###','#..','#..'],['###','..#','..#'],['#..','#..','###'],['..#','..#','###'],
  ['###','###'],['##','##','##'],['#####'],['#','#','#','#','#'],
  ['.#.','###','.#.'],['###','###','###'],
  ['###','.#.','.#.'],['.#.','.#.','###'],
  ['#.','#.','#.','##'],['.#','.#','.#','##'],['##','#.','#.','#.'],['##','.#','.#','.#']
 ].map(rows=>{
  const cells=[];
  rows.forEach((row,y)=>[...row].forEach((value,x)=>{if(value==='#')cells.push(Object.freeze([x,y]));}));
  return {cells:Object.freeze(cells),w:rows[0].length,h:rows.length};
 });
 // Canonical familiar pieces. Orientations are dealt as separate pieces; there is no rotation action.
 const SHAPES=Object.freeze({
  dot:[0],short:[1,2],straight3:[3,4],corner3:[5,6,7,8],straight4:[9,10],square2:[11],
  tee:[16,17,18,19],el:[20,21,22,23,44,45,46,47],zig:[24,25,26,27],longEl:[28,29,30,31],
  rectangle:[32,33],straight5:[34,35],square3:[37]
 });
 const MODERN_ZIG=[
  {cells:[[0,0],[0,1],[1,1],[1,2]],w:2,h:3},
  {cells:[[1,0],[0,1],[1,1],[0,2]],w:2,h:3}
 ];
 const VERTICAL_EL=[
  {cells:[[0,0],[1,0],[0,1],[0,2]],w:2,h:3},
  {cells:[[0,0],[1,0],[1,1],[1,2]],w:2,h:3},
  {cells:[[0,0],[0,1],[0,2],[1,2]],w:2,h:3},
  {cells:[[1,0],[1,1],[0,2],[1,2]],w:2,h:3}
 ];
 const shapeFor=id=>id>=44?VERTICAL_EL[id-44]:id===26?MODERN_ZIG[0]:id===27?MODERN_ZIG[1]:BLOCKS[id];
 const TRADITIONAL=Object.values(SHAPES).flat();
 const EASY=[...SHAPES.dot,...SHAPES.short,...SHAPES.straight3,...SHAPES.corner3];
 const STANDARD=[...EASY,...SHAPES.straight4,...SHAPES.square2,...SHAPES.tee,...SHAPES.el,...SHAPES.zig];
 const ADVANCED=[...STANDARD,...SHAPES.longEl,...SHAPES.rectangle,...SHAPES.straight5];
 const pick=(random,n)=>Math.floor(random()*n);
 function rng(seed){
  let s=(Number(seed)>>>0)||0x9e3779b9;
  return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};
 }
 function shuffle(values,random){
  for(let i=values.length-1;i>0;i--){const j=pick(random,i+1);[values[i],values[j]]=[values[j],values[i]];}
  return values;
 }
 function makePiece(shape,random){return {cells:shape.cells.map(c=>[c[0],c[1]]),color:1+pick(random,7)};}
 function randomBatchLegacy(seed){
  const random=rng(seed);
  return Array.from({length:3},()=>{
   const r=random(),max=r<.12?3:r<.43?12:r<.9?35:BLOCKS.length;
   return makePiece(BLOCKS[pick(random,max)],random);
  });
 }
 function randomBatch(seed){
  const random=rng(seed);
  return Array.from({length:3},()=>{
   const r=random(),pool=r<.16?SHAPES.short.concat(SHAPES.dot):r<.37?EASY:r<.82?STANDARD:r<.94?ADVANCED:TRADITIONAL;
   return makePiece(shapeFor(pool[pick(random,pool.length)]),random);
  });
 }
 // Oversized pieces are only introduced on newly dealt Endless trays. Campaign
 // and Daily still use their original seeded witnesses and exact shape tables.
 const XL=Object.freeze({
  6:[['###','###'],['##','##','##'],['####','#...','#...'],['####','...#','...#'],['#..','#..','#..','###'],['..#','..#','..#','###']],
  8:[['####','####'],['##','##','##','##'],['.##','###','###'],['##.','###','###'],['###','###','.##'],['###','###','##.']],
  9:[['###','###','###']]
 });
 function xlShape(pattern){
  const cells=[];
  for(let y=0;y<pattern.length;y++)for(let x=0;x<pattern[y].length;x++)if(pattern[y][x]==='#')cells.push([x,y]);
  return {cells};
 }
 function endlessBatch(seed,board,number,legacy=false){
  const stock=legacy?randomBatchLegacy(seed):randomBatch(seed);
  if(!Array.isArray(board)||board.length!==SIDES||!Number.isInteger(number)||number<1)return stock;
  const preferred=[6,8,9,0][(number-1)%4];
  if(!preferred)return stock;
  const random=rng((Number(seed)>>>0)^Math.imul(number,0x68e31da4));
  const slot=pick(random,3);
  const helpers=stock.map((p,i)=>i===slot||p.cells.length<=5?p:makePiece(BLOCKS[pick(random,9)],random));
  const remaining=helpers.filter((_,i)=>i!==slot);
  const sizes=[6,8,9].filter(n=>n<=preferred).reverse();
  for(const size of sizes){
   const options=shuffle(XL[size].slice(),random).map(pattern=>makePiece(xlShape(pattern),random));
   for(const p of options)for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const move=apply(board,p,x,y);
    if(move&&anyFit(move.board,remaining)){
     helpers[slot]=p;
     return helpers;
    }
   }
  }
  return stock;
 }
 function fits(board,piece,x,y){
  if(!piece?.cells?.length||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0)return false;
  for(const [dx,dy] of piece.cells){
   const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=SIZE||Y>=SIZE||board[Y*SIZE+X])return false;
  }
  return true;
 }
 function anyFit(board,pieces){
  for(const piece of pieces||[]){
   if(!piece)continue;
   for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(fits(board,piece,x,y))return true;
  }
  return false;
 }
 function apply(board,piece,x,y){
  if(!fits(board,piece,x,y))return null;
  const next=board.slice(),mask=new Uint8Array(SIDES),cleared=[];
  const color=piece.color>=1&&piece.color<=7?piece.color:1;
  for(const [dx,dy] of piece.cells)next[(y+dy)*SIZE+x+dx]=color;
  let lines=0;
  for(let i=0;i<SIZE;i++){
   let row=true,col=true;
   for(let j=0;j<SIZE;j++){if(!next[i*SIZE+j])row=false;if(!next[j*SIZE+i])col=false;}
   if(row){lines++;for(let j=0;j<SIZE;j++)mask[i*SIZE+j]=1;}
   if(col){lines++;for(let j=0;j<SIZE;j++)mask[j*SIZE+i]=1;}
  }
  for(let i=0;i<SIDES;i++)if(mask[i]){next[i]=0;cleared.push(i);}
  return {board:next,lines,cleared};
 }
 function clinical(n,random){
  // Fallback construction reserves at least two cells on each target stripe.
  // Non-target noise is excluded so the witness cannot be cut off by a perpendicular clear.
  const goal=Math.min(5,1+Math.floor(n/550)),targets=shuffle([0,1,2,3,4,5,6,7],random).slice(0,goal);
  const count=3*Math.ceil(Math.max(3,goal*2)/3),board=Array(SIDES).fill(0),holes=[];
  for(const y of targets){
   const rowHoles=shuffle([0,1,2,3,4,5,6,7],random).slice(0,2);
   for(let x=0;x<SIZE;x++)if(rowHoles.includes(x))holes.push([x,y]);else board[y*SIZE+x]=1+pick(random,7);
  }
  const freeRow=[0,1,2,3,4,5,6,7].find(row=>!targets.includes(row));
  for(let x=0;holes.length<count;x++)holes.unshift([x,freeRow]);
  if(random()<.5){
   for(const pos of holes)[pos[0],pos[1]]=[pos[1],pos[0]];
   for(let y=0;y<8;y++)for(let x=y+1;x<8;x++)[board[y*8+x],board[x*8+y]]=[board[x*8+y],board[y*8+x]];
  }
  return {board,pieces:holes.map(()=>makePiece(BLOCKS[0],random)),goal,witness:holes.map(([x,y],index)=>({index,x,y})),world:Math.floor((n-1)/96)};
 }
 function candidate(n,random,modern=false,retry=0){
  const world=Math.floor((n-1)/96),local=(n-1)%96,progress=(world+local/96)/24;
  const tier=Math.min(5,Math.floor(world/4));
  const rackCount=modern?(tier<=1?1:tier===2?(local<48?1:2):tier===3?2:tier===4?(local<72?2:3):3):progress<.22?1:progress<.53?(random()<.63?1:2):progress<.84?2:(random()<.64?2:3);
  const count=rackCount*3;
  const roll=random();
  const targetCount=modern?(tier===0?(world<2||local<66?1:2):tier===1?(world===4&&local<26?1:2):tier===2?(rackCount===1?2:3):tier===3?3:tier===4?(local<12?3:4):(local<56?4:5)):n===1?1:progress<.18?(roll<.65?1:2):progress<.5?(roll<.82?2:3):progress<.8?(roll<.78?3:4):(roll<.72?4:5);
  const vertical=n>2&&random()<(n<96?.32:.5);
  const targets=shuffle([0,1,2,3,4,5,6,7],random).slice(0,targetCount);
  const marked=new Set(targets),fill=Array(SIZE).fill(0),reserved=new Uint8Array(SIDES),chosen=[];
  const shapeLimit=n<=2?3:progress<.09?10:progress<.31?25:BLOCKS.length;
  const basePool=tier===0?(world===0&&local<16?SHAPES.dot.concat(SHAPES.short):EASY):tier===1?STANDARD:ADVANCED;
  // Feature the 3×3 square occasionally, leaving enough room for it by reserving it first.
  const forceSquare=modern&&tier>=4&&n%17===0&&retry<14;
  for(let i=0;i<count;i++){
   let best,bestScore=-Infinity;
   // Small shortlist rather than 44×64 scanned each time; size/geometry is part of the seeded difficulty.
   const square=forceSquare&&i===0;
   const pool=modern&&tier>=4&&i>=6?EASY:modern&&i<3&&tier>=4&&random()<.12?TRADITIONAL:basePool;
   const ideas=modern?(square?[37]:Array.from({length:8},()=>pool[pick(random,pool.length)])):i===0&&n<=2?[1,2]:Array.from({length:8},()=>pick(random,shapeLimit));
   if(!square)ideas.push(0);
   for(const id of ideas){
    const shape=modern?shapeFor(id):BLOCKS[id];
    for(let y=0;y<=SIZE-shape.h;y++)for(let x=0;x<=SIZE-shape.w;x++){
     let hits=0,newTargets=0,clear=true;const touched=new Set();
     for(const [dx,dy] of shape.cells){
      const X=x+dx,Y=y+dy,v=vertical?X:Y;
      if(reserved[Y*SIZE+X]){clear=false;break;}
      if(marked.has(v)){
       hits++;if(fill[v]===0&&!touched.has(v))newTargets++;
       touched.add(v);
      }
     }
     if(!clear||hits===0)continue;
     const score=hits*(modern?.21:.37)+newTargets*1.24+(shape.cells.length-1)*(modern?(i>=6?-.10:.11):.13+.12*progress)+random()*2.9;
     if(score>bestScore){best={shape,x,y};bestScore=score;}
    }
   }
   if(!best)return null;
   const {shape,x,y}=best;chosen.push(best);
   for(const [dx,dy] of shape.cells){const X=x+dx,Y=y+dy;reserved[Y*SIZE+X]=1;const v=vertical?X:Y;if(marked.has(v))fill[v]++;}
  }
  // Denser worlds can carry non-objective terrain. Because witnesses never overlap it,
  // the simulation below detects and rejects accidental perpendicular line removals.
  if(targets.some(y=>fill[y]===0||fill[y]===SIZE))return null;
  const board=Array(SIDES).fill(0),noise=modern?(forceSquare?.04:[.025,.105,.20,.31,.43,.53][tier]):n<6?0:.048+progress*.18;
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
   const k=y*SIZE+x,v=vertical?x:y;
   if(!reserved[k]&&(marked.has(v)||random()<noise))board[k]=1+pick(random,7);
  }
  const pieces=[],witness=[];
  // Scramble the display, but keep the solving order and the three-piece rack boundaries.
  for(let i=0;i<chosen.length;i+=3){
   const order=shuffle([0,1,2],random);const positions=new Array(3);
   for(const relative of order){positions[relative]=pieces.length;pieces.push(makePiece(chosen[i+relative].shape,random));}
   for(let j=0;j<3;j++){const {x,y}=chosen[i+j];witness.push({x,y,index:positions[j]});}
  }
  let now=board,lines=0,clearTurns=0,largestClear=0;
  for(const {index,x,y} of witness){
   const move=apply(now,pieces[index],x,y);if(!move)return null;
   now=move.board;lines+=move.lines;if(move.lines){clearTurns++;largestClear=Math.max(largestClear,move.lines);}
  }
  if(lines<targetCount)return null;
  if(modern&&retry<15&&tier>=3&&clearTurns<2)return null;
  if(modern&&retry<10&&tier>=4&&n%5===0&&largestClear<2)return null;
  if(n>128){
   for(const piece of pieces.slice(0,3))for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    if((apply(board,piece,x,y)?.lines||0)>=targetCount)return null;
   }
  }
  return {board,pieces,goal:targetCount,witness,world};
 }
 function makeLevelLegacy(level){
  const n=Math.max(1,Math.min(TOTAL,Math.trunc(Number(level))||1));
  const random=rng((Math.imul(n,0x85ebca6b)^0x4eaf2317)>>>0);
  for(let retry=0;retry<24;retry++){
   const result=candidate(n,random);if(result)return result;
  }
  return clinical(n,random);
 }
 function makeLevel(level){
  const n=Math.max(1,Math.min(TOTAL,Math.trunc(Number(level))||1));
  if(n<=2)return makeLevelLegacy(n);
  const random=rng((Math.imul(n,0x85ebca6b)^0x26d3c98f)>>>0);
  for(let retry=0;retry<40;retry++){
   const result=candidate(n,random,true,retry);if(result)return result;
  }
  return clinical(n,random);
 }
 return Object.freeze({SIZE,TOTAL,makeLevel,apply,fits,anyFit,randomBatch,makeLevelLegacy,randomBatchLegacy,endlessBatch});
});
