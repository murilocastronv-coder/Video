'use strict';

const {crc32}=require('node:zlib');
const path=require('node:path');
const yauzl=require('yauzl');

const MB=1024**2, ZIP_LIMIT=10*MB, EXTRACT_LIMIT=24*MB, ASSET_LIMIT=8*MB, MAX_ENTRIES=250;
const mime=Object.freeze({
 '.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8',
 '.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
 '.txt':'text/plain; charset=utf-8','.csv':'text/plain; charset=utf-8',
 '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif',
 '.webp':'image/webp','.avif':'image/avif','.ico':'image/x-icon','.bmp':'image/bmp',
 '.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4',
 '.webm':'video/webm','.mp4':'video/mp4',
 '.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf',
 '.wasm':'application/wasm','.data':'application/octet-stream','.bin':'application/octet-stream',
 '.glb':'model/gltf-binary','.gltf':'model/gltf+json','.atlas':'text/plain; charset=utf-8'
});
const zipError=code=>Object.assign(Error(code),{gameCode:code});
function safeName(raw){
 // ASCII names only; same syntax for file writes and URL lookup. Never decode twice.
 if(typeof raw!=='string'||raw.length<1||raw.length>200)return null;
 const parts=raw.split('/');
 if(parts.length>12||!parts.every(p=>/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,80}$/.test(p)&&!p.endsWith('.')))return null;
 return parts.join('/');
}
function mimeOf(name){return Object.hasOwn(mime,path.posix.extname(name).toLowerCase())?mime[path.posix.extname(name).toLowerCase()]:null;}
function open(data){
 return new Promise((resolve,reject)=>yauzl.fromBuffer(data,{lazyEntries:true,strictFileNames:true,validateEntrySizes:true,autoClose:false},(e,z)=>e?reject(e):resolve(z)));
}
const entryStream=(zip,entry)=>new Promise((resolve,reject)=>zip.openReadStream(entry,(e,s)=>e?reject(e):resolve(s)));
async function readGameZip(data){
 if(!Buffer.isBuffer(data)||data.length<22||data.length>ZIP_LIMIT||data.readUInt32LE(0)!==0x04034b50)throw zipError('archive');
 if(typeof crc32!=='function')throw zipError('unsupported');
 let zip;
 try{
  zip=await open(data);
  if(!Number.isSafeInteger(zip.entryCount)||zip.entryCount<1||zip.entryCount>MAX_ENTRIES)throw zipError('archive');
  const files=new Map(),types=new Map();let total=0,compressed=0,count=0;
  // We take names only from the validated central directory, and never shell out or run code.
  await new Promise((resolve,reject)=>{
   let finished=false;
   const fail=e=>{if(!finished){finished=true;reject(e)}};
   zip.on('error',fail);
   zip.on('end',()=>{if(!finished){finished=true;resolve()}});
   zip.on('entry',entry=>{
    if(finished)return;
    (async()=>{
      if(++count>MAX_ENTRIES)throw zipError('archive');
      const dir=entry.fileName.endsWith('/'), clean=safeName(dir?entry.fileName.slice(0,-1):entry.fileName);
      const mode=(entry.externalFileAttributes>>>16)&0xf000;
      if(!clean||entry.generalPurposeBitFlag&1||![0,8].includes(entry.compressionMethod)||
         (mode!==0&&mode!==(dir?0x4000:0x8000))||(!dir&&(entry.externalFileAttributes&0x10)))throw zipError('archive');
      const key=clean.toLowerCase(), parts=key.split('/');
      for(let i=1;i<parts.length;i++){
       const parent=parts.slice(0,i).join('/');
       if(types.get(parent)==='file')throw zipError('archive');
       if(!types.has(parent))types.set(parent,'implicit-dir');
      }
      const prior=types.get(key);
      if(prior&&!(dir&&prior==='implicit-dir'))throw zipError('archive');
      types.set(key,dir?'dir':'file');
      const size=entry.uncompressedSize, packed=entry.compressedSize;
      if(!Number.isSafeInteger(size)||!Number.isSafeInteger(packed)||size<0||packed<0||
       (dir&&(size!==0||packed>16))||size>ASSET_LIMIT||total+size>EXTRACT_LIMIT||
       compressed+packed>data.length||size>Math.max(1024*1024,packed*128))throw zipError('quota');
      compressed+=packed;
      if(!dir){
       const type=mimeOf(clean);
       if(!type)throw zipError('asset');
       total+=size;
       const stream=await entryStream(zip,entry);
       let bytes=0, checksum=0;const chunks=[];
       for await(const chunk of stream){
        bytes+=chunk.length;
        if(bytes>size||bytes>ASSET_LIMIT)throw zipError('quota');
        checksum=crc32(chunk,checksum);chunks.push(chunk);
       }
       if(bytes!==size||checksum!==(entry.crc32>>>0))throw zipError('archive');
       files.set(clean,Buffer.concat(chunks,bytes));
      }
    })().then(()=>{if(!finished)zip.readEntry()}).catch(fail);
   });
   zip.readEntry();
  });
  const start=files.get('index.html');
  if(!start||start.length<10||!/<(?:!doctype\s+html|html\b|head\b|body\b|canvas\b|div\b|script\b)/i.test(start.toString('utf8',0,Math.min(start.length,4096))))throw zipError('entry');
  return {files,total};
 }catch(e){if(e?.gameCode)throw e;throw zipError('archive');}
 finally{zip?.close();}
}
module.exports={readGameZip,safeName,mimeOf,ZIP_LIMIT,EXTRACT_LIMIT,ASSET_LIMIT,MAX_ENTRIES,zipError};
