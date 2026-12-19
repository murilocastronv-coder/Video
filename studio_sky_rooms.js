'use strict';

const {randomBytes, randomInt}=require('node:crypto');
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE=/^[A-HJ-NP-Z2-9]{6}$/;
const TOKEN=/^[a-f0-9]{48}$/;
const ROUTE=/^\/api\/sky\/(create|join|sync|leave)$/;
const BOARD_MAX=200, MAX_ROOMS=250, ROOM_TTL=12*60_000, PLAYER_TTL=120_000;
const COORDINATE_MAX=50_000, MAX_BODY=1024, HARD_REPLY_RATE=35, MAX_JOIN_BUCKETS=4096;

const isLevel=n=>Number.isInteger(n)&&n>=1&&n<=BOARD_MAX;
const coordinate=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=COORDINATE_MAX;
const position=n=>Math.round(n*100)/100;
function codeOf(value){
 if(typeof value!=='string'||value.length>12)return null;
 const code=value.trim().toUpperCase();
 return CODE.test(code)?code:null;
}
function json(res,status,body,extra={}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',...extra});
 res.end(JSON.stringify(body));
}
function error(status,code){return Object.assign(new Error(code),{status,code});}
async function requestJson(req){
 const length=req.headers['content-length'];
 if(length!==undefined&&(!/^\d{1,8}$/.test(length)||+length>MAX_BODY))throw error(413,'size');
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||'')||req.headers['content-encoding'])throw error(415,'type');
 const read=typeof req.iterator==='function'?req.iterator({destroyOnReturn:false}):req;
 let total=0;const chunks=[];
 for await(const part of read){
  total+=part.length;
  if(total>MAX_BODY){req.resume();throw error(413,'size');}
  chunks.push(part);
 }
 let data;
 try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw error(400,'bad');}
 if(!data||Array.isArray(data)||typeof data!=='object')throw error(400,'bad');
 return data;
}
function createSkyRooms({origin='https://muriloarts.art',now=Date.now}={}){
 const trustedOrigin=new URL(origin).origin;
 const rooms=new Map(),lobbyRate=new Map();
 let lastSweep=0,lobbyWindow=0,lobbyRequests=0;
 function removeExpired(time){
  if(time-lastSweep<12_000&&rooms.size<MAX_ROOMS)return;
  lastSweep=time;
  for(const [code,room] of rooms){
   if(time-room.active>ROOM_TTL){rooms.delete(code);continue;}
   for(const [token,p] of room.members)if(time-p.active>PLAYER_TTL)room.members.delete(token);
   if(!room.members.size){rooms.delete(code);continue;}
   if(!room.members.has(room.host))room.host=room.members.keys().next().value;
  }
  for(const [addr,bucket] of lobbyRate)if(time-bucket.window>=60_000)lobbyRate.delete(addr);
 }
 function allowLobby(req,time){
  if(time-lobbyWindow>=60_000){lobbyWindow=time;lobbyRequests=0;}
  if(++lobbyRequests>600)return false;
  const addr=String(req.socket?.remoteAddress||'unknown');
  let bucket=lobbyRate.get(addr);
  if(!bucket){if(lobbyRate.size>=MAX_JOIN_BUCKETS)return false;bucket={window:time,count:0};lobbyRate.set(addr,bucket);}
  if(time-bucket.window>=60_000){bucket.window=time;bucket.count=0;}
  return ++bucket.count<=150;
 }
 function newCode(){
  let code;
  do{code=Array.from({length:6},()=>ALPHABET[randomInt(ALPHABET.length)]).join('');}while(rooms.has(code));
  return code;
 }
 function makePlayer(room,time){
  const token=randomBytes(24).toString('hex');
  const p={id:randomBytes(10).toString('hex'),x:0,y:0,face:1,hero:0,done:false,ready:false,active:time,window:time,count:0};
  room.members.set(token,p);
  return [token,p];
 }
 function view(room,code,token,p,includeToken=false){
  return {
   code,...(includeToken?{token}:{}),id:p.id,host:room.host===token,level:room.level,cleared:room.cleared,
   items:[...room.items].sort((a,b)=>a-b),
   players:[...room.members.values()].map(({id,x,y,face,hero,done,ready})=>({id,x,y,face,hero,done,ready})),
  };
 }
 function checkSync(data){
  if(!isLevel(data.level)||!coordinate(data.x)||!coordinate(data.y)||![1,-1].includes(data.face)||
    ![0,1,'lina','pipo'].includes(data.hero)||typeof data.done!=='boolean'||!Array.isArray(data.items)||data.items.length>32||
    data.items.some(i=>!Number.isInteger(i)||i<0||i>31))throw error(400,'bad');
 }
 async function handle(req,res,url){
  try{
   const method=ROUTE.exec(url.pathname)?.[1];
   if(!method)return json(res,404,{error:'missing'});
   if(req.method!=='POST')return json(res,405,{error:'method'},{Allow:'POST'});
   if(req.headers.origin!==trustedOrigin||req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'origin'});
   const start=now();
   removeExpired(start);
   if((method==='create'||method==='join')&&!allowLobby(req,start))return json(res,429,{error:'rate'},{'Retry-After':'60'});
   const data=await requestJson(req),time=now();
   if(method==='create'){
    if(!isLevel(data.level))throw error(400,'bad');
    if(rooms.size>=MAX_ROOMS)return json(res,429,{error:'capacity'},{'Retry-After':'15'});
    const code=newCode(),room={host:null,level:data.level,members:new Map(),active:time,items:new Set(),cleared:false};
    const [token,p]=makePlayer(room,time);room.host=token;rooms.set(code,room);
    return json(res,201,view(room,code,token,p,true));
   }
   const code=codeOf(data.code);
   if(!code)throw error(400,'bad');
   const room=rooms.get(code);
   if(!room||time-room.active>ROOM_TTL)throw error(404,'missing');
   if(method==='join'){
    if(room.members.size>=2)throw error(409,'full');
    const [token,p]=makePlayer(room,time);room.active=time;
    return json(res,200,view(room,code,token,p,true));
   }
   const token=data.token;
   if(typeof token!=='string'||!TOKEN.test(token))throw error(401,'session');
   const p=room.members.get(token);
   if(!p||time-p.active>PLAYER_TTL)throw error(401,'session');
   if(method==='leave'){
    room.members.delete(token);
    if(!room.members.size)rooms.delete(code);
    else if(room.host===token)room.host=room.members.keys().next().value;
    return json(res,200,{ok:true});
   }
   if(time-p.window>=1000){p.window=time;p.count=0;}
   if(++p.count>HARD_REPLY_RATE)return json(res,429,{error:'rate'},{'Retry-After':'1'});
   checkSync(data);
   room.active=p.active=time;
   if(token===room.host&&data.level!==room.level){
    room.level=data.level;room.cleared=false;room.items.clear();
    for(const member of room.members.values()){member.done=false;member.ready=false;}
   }
   if(data.level===room.level){
    p.x=position(data.x);p.y=position(data.y);p.face=data.face;p.hero=Number(data.hero===1||data.hero==='pipo');
    p.ready=true;p.done||=data.done;room.cleared||=p.done;
    for(const i of data.items)room.items.add(i);
   }
   return json(res,200,view(room,code,token,p));
  }catch(e){
   if(!res.headersSent&&!res.destroyed&&!req.aborted){
    if(e.status===413||e.status===415)req.resume();
    json(res,e.status||503,{error:e.status?e.code:'unavailable'});
   }
  }
 }
 return {handle};
}

module.exports={createSkyRooms};
