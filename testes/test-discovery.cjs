'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {renderCatalog}=require('../studio_catalog');
const {renderWatch}=require('../studio_series_watch');
const {renderAbout,sitemap,robots,aboutPaths}=require('../studio_discovery');
const base='https://muriloarts.art';
function data(html){return JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];}
const pt={slug:'/episodio',number:1,season:1,language:'pt-BR',series:'Crônicas',title:'A Chama',description:'Sol & pedra',id:'p9Naufmc3dU',thumbnail:base+'/capa.jpg',embed:'https://www.youtube-nocookie.com/embed/p9Naufmc3dU',uploadDate:'2026-12-16',durationISO:'PT7M1S'};
const en={...pt,slug:'/en/episode',language:'en',id:'FC3VUO363oo',embed:'https://www.youtube-nocookie.com/embed/FC3VUO363oo'};
test('sitemap encodes video data, groups real translations and rejects duplicates',()=>{
 const xml=sitemap({base,groups:[aboutPaths],episodes:[pt,en,{...pt,number:4,slug:'/ep4'}]});
 assert.equal((xml.match(/<url>/g)||[]).length,7);
 assert.match(xml,/Sol &amp; pedra/);
 assert.equal((xml.match(/hreflang="en" href="https:\/\/muriloarts.art\/en\/episode"/g)||[]).length,2);
 assert.doesNotMatch(xml.match(/<url><loc>[^<]+\/ep4<\/loc>.*?<\/url>/)[0],/alternate/);
 assert.throws(()=>sitemap({base,groups:[aboutPaths,aboutPaths],episodes:[]}),/Duplicate sitemap/);
 const policy=robots(base);
 assert.match(policy,/User-agent: OAI-SearchBot\nAllow: \/\nDisallow: \/api\//);
 assert.doesNotMatch(policy,/GPTBot|noindex/);
});
test('all catalog homes expose a consistent studio identity and localized about link',()=>{
 for(const [locale,path] of Object.entries(aboutPaths)){
  const html=renderCatalog({locale});
  const graph=data(html);
  assert.match(html,new RegExp('href="'+path+'"'));
  assert.equal(graph.find(d=>d['@type']==='Organization').name,'Murilo Arts');
  assert.equal(graph.find(d=>d['@type']==='WebSite').url,base+'/');
  const about=renderAbout({base,locale,home:'/',catalog:{series:'/series',game:'/games',music:'/music'},episode:pt.slug,game:'/jogo'});
  assert.equal(data(about).find(d=>d['@type']==='AboutPage').url,base+path);
  for(const p of Object.values(aboutPaths))assert.ok(about.includes('href="'+base+p+'"'));
 }
});
test('episode schema keeps actual audio and canonical video even when UI differs',()=>{
 const html=renderWatch({entry:pt,episodes:[pt],base,locale:'fr',alternates:[pt,en]});
 const graph=data(html), video=graph.find(d=>d['@type']==='VideoObject');
 assert.equal(video.inLanguage,'pt-BR');
 assert.equal(video.uploadDate,pt.uploadDate);
 assert.equal(video.embedUrl.split('?')[0],pt.embed);
 assert.equal(graph.find(d=>d['@type']==='TVEpisode').video['@id'],video['@id']);
 assert.equal(graph.find(d=>d['@type']==='BreadcrumbList').itemListElement.at(-1).item,base+pt.slug);
});
