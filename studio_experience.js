'use strict';

function makeExperience({t,esc,label,loc,submit,game,displayed,workLanguage,locale,emptyText}){
 const tracks=displayed('music').filter(a=>a.player?.type==='audio');
 const native=a=>!a.community;
 const labels={
  music:t('O som do Murilo Arts','The sound of Murilo Arts','Le son de Murilo Arts','El sonido de Murilo Arts'),
  game:t('Entre no jogo','Enter the game','Entrez dans le jeu','Entra en el juego'),
  series:t('Histórias em episódios','Stories, episode by episode','Des histoires, épisode après épisode','Historias, episodio a episodio'),
  film:t('Cinema independente','Independent cinema','Cinéma indépendant','Cine independiente')
 };
 const oneLiners={
  music:t('Faixas e trilhas originais','Original music and soundtracks','Musiques et bandes originales','Música y bandas sonoras originales'),
  game:t('Jogue no navegador','Play in your browser','Jouez dans votre navigateur','Juega en el navegador'),
  series:t('Assista episódio por episódio','Watch episode by episode','Regardez épisode après épisode','Mira episodio a episodio'),
  film:t('Filmes e curtas','Films and shorts','Films et courts métrages','Películas y cortos')
 };
 const icons={game:'✦',series:'▤',film:'◈',music:'♫'};
 const action={music:t('Ouvir agora','Listen now','Écouter maintenant','Escuchar ahora'),series:t('Assistir','Watch','Regarder','Ver'),film:t('Assistir','Watch','Regarder','Ver'),game:t('Jogar grátis','Play free','Jouer gratuitement','Jugar gratis')};
 const titleMeta=(a)=>`data-player="${a.player.type}" data-source="${esc(a.player.src)}" data-title="${esc(a.title)}" data-description="${esc(a.description)}" data-eyebrow="${esc(a.badge)}"`;
 const button=(a,k)=>{
  if(k==='music'&&tracks.length)return `<button type="button" class="cta" data-play-first>▶︎ ${action[k]}</button>`;
  if(k==='game'&&a&&native(a))return `<a class="cta" href="${game}">▶︎ ${action[k]}</a>`;
  if(a?.player)return `<button type="button" class="cta" ${titleMeta(a)} aria-haspopup="dialog">▶︎ ${action[k]} · ${esc(a.title)}</button>`;
  return '';
 };
 const channels=`<nav class="channels" aria-label="${t('Explore por categoria','Explore by category','Explorer par catégorie','Explora por categoría')}">${['game','series','film','music'].map(k=>`<a href="${loc(k)}" class="channel ${k}"><i aria-hidden="true">${icons[k]}</i><span><strong>${label(k)}</strong><small>${oneLiners[k]}</small></span><i class="channel-arrow" aria-hidden="true">→</i></a>`).join('')}</nav>`;
 const seriesNames={
  pt:'Crônicas do Sol Partido',en:'Chronicles of the Broken Sun',fr:'Les Chroniques du Soleil Brisé',es:'Crónicas del Sol Partido'
 };
 const feature=(kind)=>{
  const items=displayed(kind);
  const a=kind==='series'||kind==='film'?items.find(x=>x.player?.type==='video'):items[0];
  const art=(kind==='game'||kind==='series'||kind==='film')&&a?.image?a.image:null;
  const h=kind==='game'&&a?a.title:kind==='series'&&a&&native(a)?seriesNames[locale]:kind==='film'&&a?a.title:labels[kind];
  const descriptions={
   game:a&&native(a)?t('Treine seu herói, explore mundos em 3D e encare a história sozinho ou em equipe. Comece de graça, sem instalar nada.','Train your hero, explore 3D worlds and take on the story solo or with friends. Start free, with nothing to install.','Entraînez votre héros, explorez des mondes 3D et vivez l’histoire seul ou en équipe. Jouez gratuitement, sans installation.','Entrena a tu héroe, descubre mundos en 3D y vive la historia solo o con amigos. Juega gratis, sin instalar nada.'):oneLiners.game,
   series:a&&native(a)?t('Kael descobre um poder que precisa aprender a controlar. Escolha um episódio e assista aqui mesmo.','Kael discovers a power he must learn to control. Pick an episode and watch here.','Kael découvre un pouvoir qu’il doit apprendre à maîtriser. Choisissez un épisode et regardez-le ici.','Kael descubre un poder que debe aprender a controlar. Elige un episodio y míralo aquí.'):t('Descubra séries independentes criadas com IA e assista sem sair do site.','Discover independent series made with AI and watch without leaving the site.','Découvrez des séries indépendantes créées avec l’IA, sans quitter le site.','Descubre series independientes creadas con IA sin salir del sitio.'),
   film:a?.description??t('Um espaço para curtas e filmes criados com IA. As obras aprovadas aparecem aqui, prontas para assistir.','A home for shorts and films made with AI. Approved films appear here, ready to watch.','Un espace pour les films et courts métrages créés avec l’IA. Les œuvres approuvées sont à regarder ici.','Un espacio para cortos y películas creados con IA. Las obras aprobadas aparecerán aquí para verlas.'),
   music:t('De MNC Forja à trilha de Crônicas do Sol Partido. Escolha uma faixa ou comece pela primeira e deixe a fila tocar.','From MNC Forja to the Chronicles of the Broken Sun soundtrack. Pick a track or start from the top and let the queue play.','De MNC Forja à la bande originale des Chroniques du Soleil Brisé. Choisissez un titre ou lancez la file de lecture.','De MNC Forja a la banda sonora de Crónicas del Sol Partido. Elige una pista o reproduce la cola desde el principio.')
  };
  return `<section class="experience ${kind} ${art?'has-art':''}"><div class="experience-art" aria-hidden="true">${art?`<img src="${esc(art)}" alt="" width="1280" height="720" fetchpriority="high">`:`<div class="experience-icon"><span>${icons[kind]}</span></div>`}</div><div class="experience-copy"><p class="label">${label(kind)} <span> / </span> MURILO ARTS</p><h1>${esc(h)}</h1><p>${esc(descriptions[kind])}</p><div class="actions">${button(a,kind)}${items.length?`<a href="#${({game:'jogo',series:'series',film:'filmes',music:'musicas'})[kind]}" class="cta secondary">${t('Explorar','Explore','Explorer','Explorar')} ↓</a>`:`<a href="${submit}" class="cta secondary">${t('Enviar uma obra','Submit a work','Proposer une œuvre','Enviar una obra')} →</a>`}</div></div></section>`;
 };
 const musicRows=(items,card,saveControl,dashboard)=>{
  const groups=[
   [t('Faixas do MNC Forja','MNC Forja tracks','Titres de MNC Forja','Pistas de MNC Forja'),tracks.filter(a=>a.creator==='MNC Forja')],
   [t('Trilha de Crônicas do Sol Partido','Chronicles of the Broken Sun soundtrack','Bande originale des Chroniques du Soleil Brisé','Banda sonora de Crónicas del Sol Partido'),tracks.filter(a=>a.creator!=='MNC Forja')]
  ];
  const other=items.filter(a=>a.player?.type!=='audio');
  const groupHTML=groups.filter(([,a])=>a.length).map(([name,group],g)=>`<div class="track-group"><h3>${name}</h3><ol>${group.map((a,i)=>`<li id="${a.id}"${dashboard?` data-library-entry="${a.key}"`:''}><button type="button" class="track-row" aria-label="${esc(t('Ouvir','Listen','Écouter','Escuchar')+' · '+a.title)}" ${titleMeta(a)} data-artist="${esc(a.creator)}"><span class="track-number">${String(i+1).padStart(2,'0')}</span><span class="track-art type-${(i+g*3)%8}" aria-hidden="true">${g?'✦':'♫'}</span><span class="track-details"><strong>${esc(a.title)}</strong><small>${esc(a.creator)}</small></span><span class="track-play" aria-hidden="true">▶︎</span></button>${saveControl(a)}</li>`).join('')}</ol></div>`).join('');
  return groupHTML+(other.length?`<div class="track-group"><h3>${t('Da comunidade','From the community','De la communauté','De la comunidad')}</h3><div class="gallery">${other.map(a=>card(a,'music')).join('')}</div></div>`:'');
 };
 const groups=(kind,items,card,saveControl,dashboard)=>{
  if(kind==='music')return musicRows(items,card,saveControl,dashboard);
  const regular=items.filter(native), community=items.filter(a=>a.community);
  if(kind!=='series')return `<div class="gallery ${kind}">${items.map(a=>card(a,kind)).join('')}</div>`;
  let own='';
  for(const lang of ['pt','en']){
   const same=regular.filter(a=>a.language===lang);
   if(same.length)own+=`<section class="season"><h3>${seriesNames[lang]}</h3><p>${t('Temporada 1','Season 1','Saison 1','Temporada 1')} · ${lang==='pt'?'Português':'English'}</p><div class="gallery series">${same.map(a=>card(a,'series')).join('')}</div></section>`;
  }
  return own+(community.length?`<section class="season"><h3>${t('Séries da comunidade','Community series','Séries de la communauté','Series de la comunidad')}</h3><div class="gallery series">${community.map(a=>card(a,kind)).join('')}</div></section>`:'');
 };
 return {channels,feature,groups,titleMeta};
}
module.exports={makeExperience};
