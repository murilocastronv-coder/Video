'use strict';
const {createHash}=require('node:crypto');
const {region}=require('./video_regions');
const KEY=/^[a-f0-9]{32}$/;
const YT=/^[\w-]{11}$/;
const SITE='https://muriloarts.art';
const paths=Object.freeze({pt:'/videos',en:'/en/videos',fr:'/fr/videos',es:'/es/videos'});
const official=[
 {id:'murilo-jogo-rapido',kind:'short',title:'Como jogar A Chama Desperta em 2 minutos',description:'Conheça o RPG de Crônicas do Sol Partido.',creatorName:'Crônicas do Sol Partido',language:'pt',publishedAt:'2026-12-17T00:00:00Z',playback:{type:'youtube',videoId:'pkU1nNVMHIo'}},
 {id:'murilo-tutorial-pvp',kind:'long',title:'Como jogar Crônicas do Sol Partido | Tutorial do zero ao PvP',description:'Da criação do personagem ao jogo em equipe e ao PvP.',creatorName:'Crônicas do Sol Partido',language:'pt',publishedAt:'2026-12-18T00:00:00Z',playback:{type:'youtube',videoId:'4npnGAllvzo'}}
];
function media(post){
 const p=post?.playback;
 if(p?.type==='youtube'&&YT.test(String(p.videoId||'')))return {source:'youtube',mediaUrl:'https://www.youtube-nocookie.com/embed/'+p.videoId};
 if(p?.type==='native'&&/^\/midia\/[a-f0-9]{32}$/.test(String(p.url||'')))return {source:'file',mediaUrl:p.url};
 return null;
}
function adapt(post,locale){
 if(!post||!['short','long'].includes(post.kind)||!post.id||!post.title)return null;
 const play=media(post);if(!play)return null;
 const socialKey=createHash('sha256').update('video-community|'+String(post.id)).digest('hex').slice(0,32);
 const authorKey=KEY.test(String(post.authorPublicKey||''))?post.authorPublicKey:null;
 const posterUrl=KEY.test(String(post.coverId||''))?'/capa-video/'+post.coverId:null;
 const videoId=play.source==='youtube'?play.mediaUrl.split('/').pop():null;
 return {id:socialKey,authorKey,authorName:post.creatorName,title:post.title,description:post.description,kind:post.kind,
  posterUrl,lang:post.language,language:post.language,region:region(post.region),videoId,socialKey,publishedAt:post.publishedAt,
  canonical:SITE+(paths[locale]||paths.pt)+'?modo='+post.kind+'&v='+socialKey,...play};
}
function catalogVideos(input,locale='pt'){
 const approved=Array.isArray(input)?input:[];
 const known=new Set(),out=[];
 for(const raw of [...official,...approved]){
  const p=adapt(raw,locale);if(!p||known.has(p.mediaUrl))continue;known.add(p.mediaUrl);out.push(p);
 }
 return out.sort((a,b)=>(Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0));
}
module.exports={catalogVideos,paths};
