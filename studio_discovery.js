'use strict';

const languages={pt:'pt-BR',en:'en',fr:'fr',es:'es'};
const aboutPaths={pt:'/sobre',en:'/en/about',fr:'/fr/a-propos',es:'/es/acerca-de'};
const aboutByPath=new Map(Object.entries(aboutPaths).map(([locale,path])=>[path,locale]));
const officialProfiles=['https://www.youtube.com/@muriloarts54','https://www.youtube.com/@mncforja'];
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=o=>JSON.stringify(o).replace(/</g,'\\u003c');

function publisher(base){
 return {'@type':'Organization','@id':base+'/#studio',name:'Murilo Arts',alternateName:'Murilo Arts & Studios',url:base+'/',logo:base+'/icon.svg',sameAs:officialProfiles};
}
function webSite(base){
 return {'@type':'WebSite','@id':base+'/#website',name:'Murilo Arts',alternateName:'Murilo Arts & Studios',url:base+'/',inLanguage:Object.values(languages),publisher:{'@id':base+'/#studio'}};
}
function alternates(paths,base){
 return Object.entries(paths).map(([l,p])=>'<link rel="alternate" hreflang="'+languages[l]+'" href="'+escape(base+p)+'">').join('')+
  (paths.pt?'<link rel="alternate" hreflang="x-default" href="'+escape(base+paths.pt)+'">':'');
}
function sitemap({base,groups,episodes}){
 const seen=new Set(),rows=[];
 function add(path,links='',detail=''){
  if(seen.has(path))throw Error('Duplicate sitemap path: '+path);
  seen.add(path);rows.push('<url><loc>'+escape(base+path)+'</loc>'+links+detail+'</url>');
 }
 function links(paths){return Object.entries(paths).map(([lang,p])=>'<xhtml:link rel="alternate" hreflang="'+escape(lang)+'" href="'+escape(base+p)+'"/>').join('');}
 for(const group of groups){
  const entries=Object.entries(group);
  const related=entries.length>1?links({...Object.fromEntries(entries.map(([l,p])=>[languages[l],p])),...(group.pt?{'x-default':group.pt}:{})}):'';
  for(const p of Object.values(group))add(p,related);
 }
 for(const e of episodes){
  const peers=episodes.filter(peer=>peer.number===e.number);
  const related=peers.length>1?links(Object.fromEntries(peers.map(peer=>[peer.language,peer.slug]))):'';
  const date=e.uploadDate?'<video:publication_date>'+escape(e.uploadDate)+'</video:publication_date>':'';
  add(e.slug,related,'<video:video><video:thumbnail_loc>'+escape(e.thumbnail)+'</video:thumbnail_loc><video:title>'+escape(e.series+' — '+e.title)+'</video:title><video:description>'+escape(e.description)+'</video:description><video:player_loc>'+escape(e.embed)+'</video:player_loc>'+date+'</video:video>');
 }
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n'+rows.join('\n')+'\n</urlset>\n';
}
function robots(base){
 const publicRules='Allow: /\nDisallow: /api/\n';
 return 'User-agent: *\n'+publicRules+'\nUser-agent: OAI-SearchBot\n'+publicRules+'\nSitemap: '+base+'/sitemap.xml\n';
}
const copy={
 pt:['Sobre o Murilo Arts','Murilo Arts é um estúdio independente de entretenimento. No catálogo você encontra séries originais feitas com IA, jogos de navegador e música do MNC Forja.','Por onde começar','Assista a Crônicas do Sol Partido','Uma série animada de fantasia em que Kael descobre a última Centelha do Sol de Zenth. Os episódios em português e as versões em inglês disponíveis têm páginas próprias.','Jogue A Chama Desperta','Um RPG idle gratuito de Crônicas do Sol Partido, jogável no navegador.','Ouça MNC Forja','Faixas de phonk brasileiro e instrumentais cinematográficos, como Cold Keys e Redline Resolve.','Catálogo de séries','Catálogo de jogos','Catálogo de músicas','Início'],
 en:['About Murilo Arts','Murilo Arts is an independent entertainment studio. Its catalog includes original series made with AI, browser games and music from MNC Forja.','Where to start','Watch Chronicles of the Broken Sun','An animated fantasy series in which Kael discovers the last spark of the Sun of Zenth. Portuguese episodes and the available English dubs have separate pages.','Play The Flame Awakens','A free browser-based idle RPG set in Chronicles of the Broken Sun.','Listen to MNC Forja','Brazilian phonk and cinematic instrumentals, including Cold Keys and Redline Resolve.','Series catalog','Games catalog','Music catalog','Home'],
 fr:['À propos de Murilo Arts','Murilo Arts est un studio indépendant de divertissement. Son catalogue réunit des séries originales créées avec l’IA, des jeux sur navigateur et la musique de MNC Forja.','Par où commencer','Regarder Crônicas do Sol Partido','Dans cette série animée fantastique, Kael découvre la dernière étincelle du soleil de Zenth. Les épisodes disponibles sont en portugais ou en anglais.','Jouer à A Chama Desperta','Un jeu de rôle idle gratuit dans l’univers de la série, jouable directement dans le navigateur.','Écouter MNC Forja','Du phonk brésilien et des instrumentaux cinématographiques, dont Cold Keys et Redline Resolve.','Catalogue des séries','Catalogue des jeux','Catalogue musical','Accueil'],
 es:['Acerca de Murilo Arts','Murilo Arts es un estudio independiente de entretenimiento. Su catálogo reúne series originales creadas con IA, juegos para navegador y música de MNC Forja.','Por dónde empezar','Ver Crônicas do Sol Partido','En esta serie animada de fantasía, Kael descubre la última chispa del Sol de Zenth. Los episodios disponibles están en portugués o inglés.','Jugar a A Chama Desperta','Un RPG idle gratuito ambientado en el mundo de la serie, disponible en el navegador.','Escuchar a MNC Forja','Phonk brasileño e instrumentales cinematográficos como Cold Keys y Redline Resolve.','Catálogo de series','Catálogo de juegos','Catálogo de música','Inicio']
};
function renderAbout({base,locale,home,catalog,episode,game}){
 const [title,desc,lead,watch,story,play,gameCopy,listen,musicCopy,sLabel,gLabel,mLabel,homeLabel]=copy[locale];
 const url=base+aboutPaths[locale], e=escape;
 const schema={'@context':'https://schema.org','@graph':[publisher(base),webSite(base),{'@type':'AboutPage',name:title,url,description:desc,inLanguage:languages[locale],isPartOf:{'@id':base+'/#website'},mainEntity:{'@id':base+'/#studio'}}]};
 return `<!doctype html><html lang="${languages[locale]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#111114"><title>${e(title)}</title><meta name="description" content="${e(desc)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${e(url)}">${alternates(aboutPaths,base)}<link rel="icon" href="/icon.svg"><meta property="og:type" content="website"><meta property="og:url" content="${e(url)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:image" content="${e(base+'/cartas/murilo-arts-hero.webp')}"><script type="application/ld+json">${json(schema)}</script><style>body{margin:0;background:#111114;color:#faf7f5;font:16px/1.65 system-ui,sans-serif}main,nav{max-width:680px;margin:auto;padding:20px}a{color:#ffacb1;text-underline-offset:.2em}h1{font-size:clamp(34px,7vw,56px);line-height:1.07}article{padding:10px 0;border-top:1px solid #ffffff25}p{color:#dfd9de}nav a{display:inline-block;margin:4px 12px 4px 0}</style></head><body><nav><a href="${home}">${e(homeLabel)}</a>${Object.entries(aboutPaths).map(([l,p])=>`<a href="${p}" lang="${languages[l]}" hreflang="${languages[l]}"${l===locale?' aria-current="page"':''}>${l.toUpperCase()}</a>`).join('')}</nav><main><h1>${e(title)}</h1><p>${e(desc)}</p><h2>${e(lead)}</h2><article><h3><a href="${episode}">${e(watch)}</a></h3><p>${e(story)}</p><a href="${catalog.series}">${e(sLabel)}</a></article><article><h3><a href="${game}">${e(play)}</a></h3><p>${e(gameCopy)}</p><a href="${catalog.game}">${e(gLabel)}</a></article><article><h3><a href="${catalog.music}">${e(listen)}</a></h3><p>${e(musicCopy)}</p><a href="${catalog.music}">${e(mLabel)}</a></article></main></body></html>`;
}
module.exports={languages,aboutPaths,aboutByPath,publisher,webSite,renderAbout,sitemap,robots};
