'use strict';

const {STREAM_ROUTES,renderStreamNav}=require('./studio_stream_nav');
const ART='/cartas/capa.webp';
const mark='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l12-7z"/></svg>';
const searchIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>';

function renderStreamHome({t,esc,locale,series,displayed,workLanguage,filter,loc,label,home,dashboardHref,videosHref,callsHref,callsLabel,shopHref}){
 const original=series.filter(a=>!a.community&&a.player&&a.url.startsWith('/'));
 const shown=displayed('series').filter(a=>!a.community||a.player);
 const official=shown.filter(a=>!a.community);
 const community=shown.filter(a=>a.community);
 const featured=original.find(a=>a.language===(workLanguage&&workLanguage!=='all'?workLanguage:locale))||original.find(a=>a.language==='pt');
 const title=featured?.language==='en'?'Chronicles of the Broken Sun':'Crônicas do Sol Partido';
 const langs={pt:t('Português','Portuguese','Portugais','Portugués'),en:t('Inglês','English','Anglais','Inglés'),fr:t('Francês','French','Français','Francés'),es:t('Espanhol','Spanish','Espagnol','Español')};
 const episodeHref=a=>a.url+(a.language!==locale?'?ui='+locale:'');
 const first=t('Assistir ao episódio 1','Watch episode 1','Regarder l’épisode 1','Ver el episodio 1');
 const follow=t('Continuar assistindo','Continue watching','Reprendre la lecture','Seguir viendo');
 const allSeries=t('Catálogo completo','Full catalog','Catalogue complet','Catálogo completo');
 const details=t('Ver episódios','Browse episodes','Voir les épisodes','Ver episodios');
 const list=t('Minha lista','My list','Ma liste','Mi lista');
 const spotlight=STREAM_ROUTES[locale].spotlight;
 const spotlightLabel=t('Em destaque','Spotlight','À la une','Destacados');
 const search=t('Buscar por título','Search by title','Rechercher un titre','Buscar por título');
 const communityLabel=t('Da comunidade','From the community','De la communauté','De la comunidad');
 const season=t('Temporada 1','Season 1','Saison 1','Temporada 1');
 const story=t('Um aprendiz descobre uma chama que mal consegue controlar. Entre ruínas e inimigos, Kael precisa descobrir o que despertou dentro dele.','An apprentice discovers a flame he can barely control. Among ruins and enemies, Kael must learn what has awakened inside him.','Un apprenti découvre une flamme qu’il maîtrise à peine. Entre ruines et ennemis, Kael doit comprendre ce qui s’est éveillé en lui.','Un aprendiz descubre una llama que apenas puede controlar. Entre ruinas y enemigos, Kael debe averiguar qué despertó en su interior.');
 const selectedLanguage=workLanguage?'?idioma='+workLanguage:'';
 const seriesLink=loc('series')+selectedLanguage, filmLink=loc('film')+selectedLanguage;
 const save=t('Salvar','Save','Enregistrer','Guardar');
 const watch=t('Assistir','Watch','Regarder','Ver');
 const discuss=t('Comentar','Comment','Commenter','Comentar');
 const audio=t('Áudio','Audio','Audio','Audio');
 const card=(a)=>{
  const visual=a.image?'<img src="'+esc(a.image)+'" alt="" width="640" height="360" loading="lazy" decoding="async">':'<span class="stream-card-no-image" aria-hidden="true">'+mark+'</span>';
  const safeWatch=a.url.startsWith('/')||a.player;
  const control=a.url.startsWith('/')?'<a class="stream-card-cover" href="'+esc(episodeHref(a))+'" aria-label="'+esc(watch+' · '+a.title)+'">'+visual+'</a>':a.player?'<button type="button" class="stream-card-cover media-button" aria-label="'+esc(watch+' · '+a.title)+'" aria-haspopup="dialog" data-player="'+esc(a.player.type)+'" data-source="'+esc(a.player.src)+'" data-title="'+esc(a.title)+'" data-description="'+esc(a.description)+'" data-eyebrow="'+esc(communityLabel)+'" data-kind="series" data-language="'+esc(a.language)+'">'+visual+'</button>':'<a class="stream-card-cover" href="'+esc(a.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(watch+' · '+a.title)+'">'+visual+'</a>';
  const badge=[a.community?communityLabel:a.badge,a.language?langs[a.language]:null].filter(Boolean).join(' · ');
  return '<article class="stream-card" data-stream-card><div class="stream-card-image">'+control+(safeWatch?'<span class="stream-card-play">'+mark+'</span>':'')+'<span class="stream-card-badge">'+esc(badge)+'</span></div><div class="stream-card-info"><div><h3>'+esc(a.title)+'</h3>'+(a.creator?'<span>'+esc(a.creator)+'</span>':'')+'</div><button class="stream-save" type="button" aria-pressed="false" aria-label="'+esc(save+' · '+a.title)+'" data-save-key="'+a.key+'"><i class="save-symbol" aria-hidden="true">＋</i><span>'+esc(save)+'</span></button></div><p>'+esc(a.description)+'</p><button class="stream-discuss catalog-social-open" type="button" aria-haspopup="dialog" aria-label="'+esc(discuss+' · '+a.title)+'" data-social-key="'+a.key+'" data-social-title="'+esc(a.title)+'">'+esc(discuss)+'</button></article>';
 };
 const row=(id,label,items)=>items.length?'<section class="stream-row" id="'+id+'" data-stream-row aria-labelledby="'+id+'-heading"><h2 id="'+id+'-heading">'+esc(label)+'</h2><div class="stream-cards">'+items.map(card).join('')+'</div></section>':'';
 const shownMessage=workLanguage==='all'?t('Nenhuma série disponível agora.','No series are available right now.','Aucune série n’est disponible pour le moment.','No hay series disponibles ahora.'):t('Ainda não há séries publicadas neste idioma.','No series have been published in this language yet.','Aucune série n’a encore été publiée dans cette langue.','Todavía no hay series publicadas en este idioma.');
 const hero=featured?'<section class="stream-hero" id="inicio" aria-labelledby="stream-title"><img class="stream-hero-art" src="'+ART+'" width="1600" height="900" alt="" fetchpriority="high"><div class="stream-hero-copy"><p class="stream-kicker"><span></span>'+esc(t('UMA PRODUÇÃO MURILO ARTS','A MURILO ARTS ORIGINAL','UNE CRÉATION ORIGINALE MURILO ARTS','UNA ORIGINAL DE MURILO ARTS'))+'</p><h1 id="stream-title">'+esc(title)+'</h1><p class="stream-meta">'+esc([t('Animação com IA','AI animation','Animation avec IA','Animación con IA'),season,audio+': '+langs[featured.language]].join('  ·  '))+'</p><p class="stream-synopsis">'+esc(story)+'</p><div class="stream-actions"><a class="cta stream-play" href="'+esc(episodeHref(featured))+'">'+mark+esc(first)+'</a><a class="cta secondary" href="#series">'+esc(details)+'</a><a class="stream-spotlight" href="'+spotlight+'">'+esc(spotlightLabel)+' <span aria-hidden="true">→</span></a></div></div></section>':'';
 const discoveryNav=t('Menu do catálogo','Catalog navigation','Navigation du catalogue','Navegación del catálogo');
 const tabs=[
  [t('/explorar','/en/explore','/fr/explorer','/es/explorar'),t('Explorar','Explore','Explorer','Explorar'),false],
  ['#series',t('Catálogo','Catalog','Catalogue','Catálogo'),true],
  [spotlight,t('Lançamentos','New releases','Nouveautés','Estrenos'),false],
  [seriesLink,label('series'),false],
  [filmLink,label('film'),false],
  ['#studio',t('Mais','More','Plus','Más'),false]
 ];
 const masthead='<div class="stream-masthead"><form id="stream-search-form" role="search" aria-label="'+esc(search)+'"><label class="stream-search" for="stream-search">'+searchIcon+'<span class="stream-sr">'+esc(search)+'</span><input id="stream-search" type="search" placeholder="'+esc(search)+'" autocomplete="off" enterkeyhint="search" aria-controls="series"></label></form><nav class="stream-tabs" aria-label="'+esc(discoveryNav)+'">'+tabs.map(([url,name,current])=>'<a href="'+esc(url)+'"'+(current?' aria-current="location"':'')+'>'+esc(name)+'</a>').join('')+'</nav></div>';
 const searchArea='<section class="stream-discover" id="series" aria-labelledby="stream-discover-title"><div class="stream-discover-top"><div><p class="stream-kicker">'+esc(t('A PRÓXIMA HISTÓRIA COMEÇA AQUI','THE NEXT STORY STARTS HERE','LA PROCHAINE HISTOIRE COMMENCE ICI','LA PRÓXIMA HISTORIA EMPIEZA AQUÍ'))+'</p><h2 id="stream-discover-title">'+esc(t('Explore as séries','Explore series','Explorez les séries','Explora las series'))+'</h2></div><div class="stream-filters">'+filter.replace('action="'+home+'"','action="'+home+'#series"')+'</div></div><p class="stream-empty" id="stream-no-results" role="status" hidden>'+esc(t('Nenhum título encontrado.','No titles found.','Aucun titre trouvé.','No se encontraron títulos.'))+'</p>'+(!shown.length?'<div class="stream-empty" id="stream-no-language"><p>'+esc(shownMessage)+'</p><a href="'+esc(home)+'?idioma=all#series">'+esc(t('Ver séries em todos os idiomas','See series in all languages','Voir les séries dans toutes les langues','Ver series en todos los idiomas'))+' →</a></div>':'')+row('episodios',t('Episódios originais','Original episodes','Épisodes originaux','Episodios originales'),official)+row('stream-community',communityLabel,community)+'<a class="stream-catalog-link" href="'+esc(seriesLink)+'">'+esc(allSeries)+' →</a></section>';
 const otherItems=[['film','filmes',label('film'),loc('film')],['game','jogo',label('game'),loc('game')],['music','musicas',label('music'),loc('music')],['videos','videos',t('Vídeos','Videos','Vidéos','Videos'),videosHref],['calls','calls',callsLabel,callsHref],['shop','loja-link',t('Loja de cartas','Card shop','Boutique de cartes','Tienda de cartas'),shopHref]];
 const other='<section class="stream-other" id="studio" aria-labelledby="stream-more-title"><div><p class="stream-kicker">MURILO ARTS &amp; STUDIOS</p><h2 id="stream-more-title">'+esc(t('Mais do nosso estúdio','More from our studio','Plus de notre studio','Más de nuestro estudio'))+'</h2></div><nav aria-label="'+esc(t('Outras áreas do estúdio','More studio sections','Autres espaces du studio','Otras secciones del estudio'))+'">'+otherItems.map(([k,id,name,url])=>'<a id="'+id+'" href="'+esc(url)+'">'+esc(name)+' <span aria-hidden="true">→</span></a>').join('')+'<a href="https://chat.whatsapp.com/Ego5uIL4Fs4GRNb3DORRd3?s=cl&amp;p=a&amp;iam=2" target="_blank" rel="noopener noreferrer">'+esc(t('Grupo do WhatsApp','WhatsApp group','Groupe WhatsApp','Grupo de WhatsApp'))+' <span aria-hidden="true">→</span></a></nav></section>';
 const mobile=renderStreamNav({locale,active:'home',esc});
 const continueShelf='<section id="stream-continue" class="stream-continue" aria-labelledby="stream-continue-title" hidden><div><h2 id="stream-continue-title">'+esc(follow)+'</h2><p id="stream-continue-name"></p><progress id="stream-continue-progress" max="100" aria-label="'+esc(t('Progresso','Progress','Progression','Progreso'))+'"></progress></div><a id="stream-continue-link" class="cta secondary" href="#series">'+mark+esc(t('Continuar','Resume','Reprendre','Continuar'))+'</a><div hidden>'+original.map(a=>'<span data-stream-resume-path="'+esc(a.url)+'" data-stream-resume-title="'+esc(a.title)+'" data-stream-resume-href="'+esc(episodeHref(a))+'"></span>').join('')+'</div></section>';
 return {feature:masthead+hero, content:continueShelf+searchArea+other, mobile, image:ART, list, seriesLink, show:shown};
}
module.exports={renderStreamHome};
