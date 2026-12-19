'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {SIZE,TOTAL,makeLevel,apply,fits,anyFit,randomBatch}=require('../public/cartas/crystal-engine.js');
test('simultaneous rows and columns; immutable source board',()=>{
 assert.equal(SIZE,8);
 const board=Array(64).fill(0);
 for(let i=1;i<8;i++){board[i]=1;board[i*8]=2;}
 const piece={color:3,cells:[[0,0]]};
 assert.equal(fits(board,piece,1,0),false);
 assert.equal(fits(board,piece,-1,0),false);
 assert.equal(apply(board,piece,0,8),null);
 assert.equal(anyFit(Array(64).fill(7),[piece]),false);
 assert.equal(anyFit(board,[null,piece]),true);
 const a=apply(board,piece,0,0);
 assert.equal(a.lines,2);assert.equal(a.cleared.length,15);assert.ok(a.board.every(v=>v===0));assert.equal(board[1],1);
});
test('all levels are distinct, solve using valid three-piece racks, and require strategy',()=>{
 assert.ok(TOTAL>=2304);
 const layouts=new Set(),initialStates=new Set(),worlds=new Set(),rackSizes=new Set(),shapes=new Set();
 for(let n=1;n<=TOTAL;n++){
  const p=makeLevel(n);
  assert.ok(p.goal>=1&&p.goal<=5);
  assert.ok(p.board.length===64&&p.board.every(v=>Number.isInteger(v)&&v>=0&&v<=7));
  const signature=p.board.map(Number).join('')+'|'+p.pieces.map(x=>x.cells.map(c=>c.join(',')).join('.')).join(';');
  const structural=p.board.map(x=>+Boolean(x)).join('')+'|'+p.pieces.map(x=>x.cells.map(c=>c.join(',')).join('.')).join(';');
  assert.ok(!layouts.has(signature),'literal duplicate: '+n);layouts.add(signature);
  assert.ok(!initialStates.has(structural),'structural duplicate: '+n);initialStates.add(structural);
  worlds.add(p.world);rackSizes.add(p.pieces.length);
  p.pieces.forEach(x=>{
   assert.ok(x.color>=1&&x.color<=7&&x.cells.length>=1);
   const id=x.cells.map(c=>c.join(',')).join('.');shapes.add(id);
  });
  assert.equal(p.pieces.length%3,0);
  assert.equal(p.witness.length,p.pieces.length);
  let current=p.board,lines=0,used=new Set();
  for(let turn=0;turn<p.witness.length;turn++){
   const {index,x,y}=p.witness[turn];
   assert.ok(Math.floor(turn/3)===Math.floor(index/3),'incorrect rack at level '+n);
   assert.ok(!used.has(index));used.add(index);
   const r=apply(current,p.pieces[index],x,y);
   assert.ok(r,'witness placement fails at level '+n+' turn '+turn);
   current=r.board;lines+=r.lines;
  }
  assert.ok(lines>=p.goal,'witness cannot meet goal at '+n);
  if(n>128)for(const one of p.pieces.slice(0,3))for(let y=0;y<8;y++)for(let x=0;x<8;x++)assert.ok((apply(p.board,one,x,y)?.lines||0)<p.goal,'single-move solution at '+n);
 }
 assert.equal(worlds.size,24);
 assert.deepEqual([...rackSizes].sort(),[3,6,9]);
 assert.ok(shapes.size>=24,'insufficient variety: '+shapes.size);
});
test('determinism, sensitivity and three-piece endless rack',()=>{
 assert.deepEqual(makeLevel(1),makeLevel(1));assert.deepEqual(makeLevel(TOTAL),makeLevel(TOTAL));
 assert.deepEqual(makeLevel(0),makeLevel(1));assert.deepEqual(makeLevel(TOTAL+1),makeLevel(TOTAL));
 assert.deepEqual(randomBatch(43126),randomBatch(43126));
 assert.notDeepEqual(randomBatch(43126),randomBatch(937));
 const empty=Array(64).fill(0);
 for(let i=0;i<64;i++){const rack=randomBatch(Math.imul(i,1234567));assert.equal(rack.length,3);for(const p of rack)assert.ok(fits(empty,p,0,0));}
});
test('new Endless draws offer connected, fixed 6-, 8- and 9-cell pieces on open boards',()=>{
 const {endlessBatch}=require('../public/cartas/crystal-engine.js'), empty=Array(64).fill(0);
 for(let seed=1;seed<=35;seed++){
  for(const [number,target] of [[1,6],[2,8],[3,9],[5,6],[6,8],[7,9]]){
   const r=endlessBatch(seed*27255,empty,number);
   assert.deepEqual(endlessBatch(seed*27255,empty,number),r);
   assert.equal(r.length,3); assert.ok(r.every(p=>fits(empty,p,0,0)));
   const large=r.filter(p=>p.cells.length>5);assert.equal(large.length,1);assert.equal(large[0].cells.length,target);
   const coords=new Set(large[0].cells.map(c=>c.join(','))), visited=new Set(), pending=[large[0].cells[0]];
   assert.equal(coords.size,target);
   while(pending.length){
    const [x,y]=pending.pop(), key=x+','+y;
    if(visited.has(key)||!coords.has(key))continue;
    visited.add(key);pending.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
   }
   assert.equal(visited.size,target,'piece must be one connected shape');
  }
  assert.deepEqual(endlessBatch(seed,empty,4),randomBatch(seed));
 }
 assert.ok(empty.every(v=>v===0));
});
test('oversized deal requires an actual footprint and room for at least one following piece',()=>{
 const {endlessBatch}=require('../public/cartas/crystal-engine.js');
 for(let seed=1;seed<=24;seed++){
  const board=Array.from({length:64},(_,i)=>(i+Math.floor(i/8)*3+seed)%7<2?2:0), copy=board.slice();
  for(const n of [1,2,3]){
   const r=endlessBatch(seed*16389,board,n);
   if(JSON.stringify(r)===JSON.stringify(randomBatch(seed*16389)))continue;
   const large=r.find(p=>p.cells.length>5);
   const others=r.filter(p=>p!==large);
   let path=false;
   for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const moved=apply(board,large,x,y);
    if(moved&&anyFit(moved.board,others))path=true;
   }
   assert.ok(path);
  }
  assert.deepEqual(board,copy);
 }
 const crowded=Array.from({length:64},(_,i)=>(i+Math.floor(i/8))%2?7:0);
 assert.deepEqual(endlessBatch(9123,crowded,3),randomBatch(9123));
});
