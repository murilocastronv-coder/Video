'use strict';

const paths=Object.freeze({pt:'/estreias',en:'/en/spotlight',fr:'/fr/a-la-une',es:'/es/destacados'});
const byPath=new Map(Object.entries(paths).map(([l,p])=>[p,l]));
const lang={pt:'pt-BR',en:'en',fr:'fr',es:'es'};
const home={pt:'/',en:'/en',fr:'/fr',es:'/es'};
const series={pt:'/catalogo/series',en:'/en/catalog/series',fr:'/fr/catalogue/series',es:'/es/catalogo/series'};
const copy={
 pt:['Em destaque','Minisséries com IA','Escolha um episódio. Deslize para descobrir o próximo.','Catálogo de séries','Episódio','Áudio em português','Áudio em inglês','Assistir aqui','Abrir página do episódio','Fechar o vídeo','Anterior','Próximo','Nenhum episódio disponível.'],
 en:['Spotlight','AI miniseries','Choose an episode. Swipe to discover the next one.','Series catalog','Episode','Portuguese audio','English audio','Watch here','Open episode page','Close video','Previous','Next','No episodes are available.'],
 fr:['À la une','Mini-séries créées avec l’IA','Choisissez un épisode. Balayez pour découvrir le suivant.','Catalogue des séries','Épisode','Audio en portugais','Audio en anglais','Regarder ici','Ouvrir la page de l’épisode','Fermer la vidéo','Précédent','Suivant','Aucun épisode disponible.'],
 es:['Destacados','Miniseries hechas con IA','Elige un episodio. Desliza para descubrir el siguiente.','Catálogo de series','Episodio','Audio en portugués','Audio en inglés','Ver aquí','Abrir la página del episodio','Cerrar el vídeo','Anterior','Siguiente','No hay episodios disponibles.']
};
const esc=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const entryPath=/^\/(?:en\/)?series\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/;
const posterPath=/^\/(?:cartas|episodios)\/[a-z0-9-]+\.(?:webp|jpg)$/;
function renderSpotlight(locale,items){
 if(!Object.hasOwn(paths,locale))locale='pt';
 const [heading,label,description,browse,episode,pt,en,play,details,close,back,next,empty]=copy[locale];
 const audio=locale==='en'?'en':'pt';
 const seen=new Set();
 const entries=items.filter(e=>{
  if(!e||e.audio!==audio||!entryPath.test(e.slug)||!posterPath.test(e.poster)||!/^[-\w]{11}$/.test(e.id)||!Number.isInteger(e.number)||e.number<1||seen.has(e.id))return false;
  seen.add(e.id);return true;
 });
 const cards=entries.map((e,i)=>
  '<article class="spot-card" id="episode-'+(i+1)+'" aria-labelledby="title-'+(i+1)+'">'+
  '<div class="spot-screen"><img src="'+esc(e.poster)+'" alt="" '+(i===0?'fetchpriority="high"':'loading="lazy"')+' decoding="async" width="640" height="360">'+
  '<button class="spot-close" type="button" aria-label="'+esc(close)+'" hidden>×</button></div>'+
  '<div class="spot-info"><p class="spot-meta">'+esc(episode)+' '+e.number+' · '+esc(e.duration)+' · '+esc(e.audio==='en'?en:pt)+'</p>'+
  '<h2 id="title-'+(i+1)+'">'+esc(e.title)+'</h2><p class="spot-series">'+esc(e.series)+'</p>'+
  (locale===audio?'<p class="spot-summary">'+esc(e.description)+'</p>':'')+
  '<div class="spot-actions"><button type="button" class="spot-play" data-video="'+esc(e.id)+'" data-title="'+esc(e.title)+'" hidden>▶ '+esc(play)+'</button><a href="'+esc(e.slug+(locale===audio?'':'?ui='+locale))+'">'+esc(details)+' <span aria-hidden="true">↗</span></a></div>'+
  '<nav aria-label="'+esc(episode)+'" class="spot-step">'+(i?'<a href="#episode-'+i+'">↑ '+esc(back)+'</a>':'')+
  (i+1<entries.length?'<a href="#episode-'+(i+2)+'">↓ '+esc(next)+'</a>':'')+'</nav></div></article>'
 ).join('');
 const alternates=Object.entries(paths).map(([l,p])=>'<link rel="alternate" hreflang="'+lang[l]+'" href="https://muriloarts.art'+p+'">').join('');
 return '<!doctype html><html lang="'+lang[locale]+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101017"><title>'+esc(heading)+' | Murilo Arts</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="https://muriloarts.art'+paths[locale]+'">'+alternates+'<link rel="stylesheet" href="/cartas/stream-spotlight.css?v=1"><script defer src="/cartas/stream-spotlight.js?v=1"></script></head><body>'+
 '<header class="spot-header"><a class="spot-brand" href="'+home[locale]+'">MURILO<span>ARTS</span></a><a href="'+series[locale]+(locale==='fr'||locale==='es'?'?idioma=all':'')+'">'+esc(browse)+'</a></header>'+
 '<main><section class="spot-intro"><p>'+esc(label)+'</p><h1>'+esc(heading)+'</h1><p>'+esc(description)+'</p></section>'+
 '<div class="spot-feed" aria-label="'+esc(heading)+'">'+(cards||'<p>'+esc(empty)+'</p>')+'</div></main></body></html>';
}
module.exports={byPath,renderSpotlight};
