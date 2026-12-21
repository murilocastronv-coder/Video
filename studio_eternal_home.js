'use strict';

const {paths:gamePaths}=require('./studio_eternal_page');
const {languages,publisher,webSite}=require('./studio_discovery');
const homes={pt:'/',en:'/en',fr:'/fr',es:'/es'};
const appEntries=new Map([['/android','pt'],['/explorar','pt'],['/en/explore','en'],['/fr/explorer','fr'],['/es/explorar','es']]);
const playStore='https://play.google.com/store/apps/details?id=muonlineclaude.com';
const cover='/cartas/eternal-cover.webp';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy={
 pt:{
  desc:'Explore 30 mapas em Eternal Monsters Online, o RPG 3D gratuito do Murilo Arts. Escolha um companheiro, capture criaturas e batalhe por turnos no navegador.',
  badge:'RPG 3D · PRÉVIA JOGÁVEL', tagline:'Seu primeiro vínculo começa aqui.',
  pitch:'O Coração de Aether se partiu. Comece no Vale das Origens, escolha sua primeira criatura e descubra o que existe além da ponte.',
  play:'Jogar grátis',discover:'Conhecer o jogo',android:'Baixar no Android',lang:'Idioma',skip:'Ir para o conteúdo',stats:['mapas na campanha','criaturas iniciais','modos de combate'],
  expedition:'A aventura',features:[['01 · EXPLORAÇÃO','Atravesse 30 mapas','Siga a campanha solo do Vale das Origens até o epílogo. Novas regiões abrem conforme você cumpre os objetivos.'],['02 · CAPTURA','Monte sua equipe','Escolha um inicial e use Núcleos de Vínculo para capturar criaturas que encontrar pelo caminho.'],['03 · COMBATE','Jogue no seu ritmo','Escolha seus golpes por turno ou ative o modo automático enquanto o jogo estiver aberto.']],
  starters:'Escolha seu companheiro', types:['Fogo','Água','Natureza','Eletricidade','Sombra'], final:'Pronto para o primeiro vínculo?',
  note:'Prévia solo. O progresso fica neste navegador ou no app em que você joga. Não há multiplayer público nem sincronização entre aparelhos nesta versão.',
  privacy:'Privacidade', support:'Conta e exclusão de dados', artwork:'Cena do jogo: o treinador e Aquaryn no Vale das Origens.'
 },
 en:{
  desc:'Explore 30 maps in Eternal Monsters Online, a free Murilo Arts 3D RPG. Choose a companion, capture creatures and take on turn-based battles in your browser.',
  badge:'3D RPG · PLAYABLE PREVIEW',tagline:'Your first bond starts here.',
  pitch:'The Heart of Aether has shattered. Start in Origin Valley, choose your first creature, and discover what lies beyond the bridge.',
  play:'Play free',discover:'Explore the game',android:'Get it on Android',lang:'Language',skip:'Skip to content',stats:['campaign maps','starter creatures','battle modes'],
  expedition:'Your adventure',features:[['01 · EXPLORATION','Explore 30 maps','Follow the solo campaign from Origin Valley to the epilogue. Complete objectives to unlock new regions.'],['02 · CAPTURE','Build your team','Choose a starter and use Bond Cores to capture creatures you meet along the way.'],['03 · BATTLES','Play at your pace','Choose each move in turn-based battles, or switch on auto mode while the game is open.']],
  starters:'Choose your companion',types:['Fire','Water','Nature','Lightning','Shadow'],final:'Ready to make your first bond?',
  note:'Solo preview. Progress stays in the browser or app you play on. This version has no public multiplayer or cross-device syncing.',
  privacy:'Privacy',support:'Account and data deletion',artwork:'In-game scene: the trainer and Aquaryn in Origin Valley.'
 },
 fr:{
  desc:'Explorez 30 cartes dans Eternal Monsters Online, le RPG 3D gratuit de Murilo Arts. Choisissez un compagnon, capturez des créatures et combattez dans votre navigateur.',
  badge:'RPG 3D · APERÇU JOUABLE',tagline:'Votre premier lien commence ici.',
  pitch:'Le Cœur d’Aether s’est brisé. Commencez dans la Vallée des Origines, choisissez votre première créature et découvrez ce qui vous attend au-delà du pont.',
  play:'Jouer gratuitement',discover:'Découvrir le jeu',android:'Télécharger sur Android',lang:'Langue',skip:'Aller au contenu',stats:['cartes de campagne','créatures de départ','modes de combat'],
  expedition:'L’aventure',features:[['01 · EXPLORATION','Explorez 30 cartes','Suivez la campagne solo de la Vallée des Origines à l’épilogue. Accomplissez des objectifs pour ouvrir de nouvelles régions.'],['02 · CAPTURE','Formez votre équipe','Choisissez un compagnon et utilisez des noyaux de lien pour capturer les créatures rencontrées en chemin.'],['03 · COMBAT','Jouez à votre rythme','Choisissez vos attaques au tour par tour ou activez le mode automatique tant que le jeu est ouvert.']],
  starters:'Choisissez votre compagnon',types:['Feu','Eau','Nature','Foudre','Ombre'],final:'Prêt à créer votre premier lien ?',
  note:'Aperçu solo. La progression reste dans votre navigateur ou application. Cette version ne propose ni multijoueur public ni synchronisation entre appareils.',
  privacy:'Confidentialité',support:'Compte et suppression des données',artwork:'Scène du jeu : le dresseur et Aquaryn dans la Vallée des Origines.'
 },
 es:{
  desc:'Explora 30 mapas en Eternal Monsters Online, el RPG 3D gratuito de Murilo Arts. Elige compañero, captura criaturas y combate por turnos en el navegador.',
  badge:'RPG 3D · VISTA PREVIA JUGABLE',tagline:'Tu primer vínculo empieza aquí.',
  pitch:'El Corazón de Aether se ha roto. Empieza en el Valle de los Orígenes, elige tu primera criatura y descubre qué hay al otro lado del puente.',
  play:'Jugar gratis',discover:'Descubrir el juego',android:'Descargar para Android',lang:'Idioma',skip:'Ir al contenido',stats:['mapas de campaña','criaturas iniciales','modos de combate'],
  expedition:'La aventura',features:[['01 · EXPLORACIÓN','Explora 30 mapas','Sigue la campaña en solitario desde el Valle de los Orígenes hasta el epílogo. Completa objetivos para abrir nuevas regiones.'],['02 · CAPTURA','Forma tu equipo','Elige un compañero y usa núcleos de vínculo para capturar criaturas que encuentres por el camino.'],['03 · COMBATE','Juega a tu ritmo','Elige tus golpes por turnos o activa el modo automático mientras el juego esté abierto.']],
  starters:'Elige a tu compañero',types:['Fuego','Agua','Naturaleza','Rayo','Sombra'],final:'¿Preparado para tu primer vínculo?',
  note:'Vista previa en solitario. El progreso se guarda en tu navegador o app. Esta versión no tiene multijugador público ni sincronización entre dispositivos.',
  privacy:'Privacidad',support:'Cuenta y eliminación de datos',artwork:'Escena del juego: el entrenador y Aquaryn en el Valle de los Orígenes.'
 }
};
const localeOf=(p,requested)=>appEntries.get(p)==='pt'&&p==='/android'&&Object.hasOwn(homes,requested)?requested:
 appEntries.get(p)||Object.keys(homes).find(l=>homes[l]===p)||'pt';

function render({base,locale,app=false,verification=''}) {
 const l=Object.hasOwn(copy,locale)?locale:'pt',c=copy[l],e=escape,url=base+homes[l],game=gamePaths[l];
 const title='Eternal Monsters Online | Murilo Arts';
 const icon='<svg viewBox="0 0 36 36" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M18 2 32 10v16L18 34 4 26V10Z"/><path fill="currentColor" d="M18 7l7 9-7 13-7-13Z"/><path fill="#f3fbdc" d="m18 7 3 10-3 12-3-12Z"/></svg>';
 const links=Object.entries(homes).map(([k,p])=>'<link rel="alternate" hreflang="'+languages[k]+'" href="'+e(base+p)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+e(base+'/')+'">';
 const langs=Object.entries(homes).map(([k,p])=>`<a href="${app?'/android?lang='+k:p}" lang="${languages[k]}" hreflang="${languages[k]}"${k===l?' aria-current="page"':''}>${k.toUpperCase()}</a>`).join('');
 const desktopLink=app?'':`<a class="emh-button neutral" href="${playStore}">${e(c.android)}</a>`;
 const schema={'@context':'https://schema.org','@graph':[publisher(base),webSite(base),{
  '@type':'VideoGame','@id':base+'/#eternal-monsters-online',name:'Eternal Monsters Online',url:base+'/',description:c.desc,
  image:base+cover,genre:['RPG','Fantasy'],gamePlatform:'Web browser',playMode:'https://schema.org/SinglePlayer',
  inLanguage:Object.values(languages),isAccessibleForFree:true,publisher:{'@id':base+'/#studio'}
 }]};
 return `<!doctype html><html lang="${languages[l]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101812"><title>${title}</title><meta name="description" content="${e(c.desc)}"><meta name="robots" content="${app?'noindex,follow':'index,follow,max-image-preview:large'}"><link rel="canonical" href="${e(url)}">${links}<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${e(c.desc)}"><meta property="og:url" content="${e(url)}"><meta property="og:image" content="${e(base+cover)}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/cartas/monsters-emblem.svg"><link rel="stylesheet" href="/cartas/monsters-landing.css?v=1">${app?'':'<link rel="manifest" href="/murilo-arts.webmanifest?lang='+l+'">'}${verification}<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script></head><body data-eternal-home>
<a class="emh-skip" href="#main">${e(c.skip)}</a><header><nav class="emh-shell emh-top" aria-label="Murilo Arts"><a class="emh-brand" href="${app?'/android?lang='+l:homes[l]}">${icon}<span>ETERNAL <b>MONSTERS</b><small>MURILO ARTS</small></span></a><div class="emh-nav"><details><summary>${e(c.lang)} · ${l.toUpperCase()}</summary><div>${langs}</div></details><a class="emh-nav-play" href="${game}">${e(c.play)}</a></div></nav></header>
<main id="main"><section class="emh-hero emh-shell"><div class="emh-intro"><p class="emh-kicker"><span></span>${e(c.badge)}</p><h1>Eternal Monsters <i>Online</i></h1><p class="emh-tagline">${e(c.tagline)}</p><p class="emh-pitch">${e(c.pitch)}</p><div class="emh-actions"><a class="emh-button" href="${game}" data-game-entry><svg class="emh-play-icon" width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1v14l11-7z"/></svg>${e(c.play)}</a>${desktopLink||`<a class="emh-button neutral" href="#aventura">${e(c.discover)}</a>`}</div></div><figure class="emh-visual"><img src="${cover}" alt="${e(c.artwork)}" width="1280" height="720" fetchpriority="high"><figcaption>01 / ORIGINS</figcaption></figure></section>
<div class="emh-stats emh-shell">${['30','05','02'].map((n,i)=>`<div><strong>${n}</strong><span>${e(c.stats[i])}</span></div>`).join('')}</div>
<section id="aventura" class="emh-section emh-shell"><h2>${e(c.expedition)}</h2><div class="emh-grid">${c.features.map(([label,heading,desc])=>`<article><p class="emh-index">${e(label)}</p><h3>${e(heading)}</h3><p>${e(desc)}</p></article>`).join('')}</div></section>
<section class="emh-section emh-shell"><h2>${e(c.starters)}</h2><ul class="emh-elements">${['Pyrax','Aquaryn','Sylvor','Voltari','Nocthyr'].map((n,i)=>`<li data-element="${i}"><span aria-hidden="true">${['◆','◈','✦','ϟ','☾'][i]}</span><strong>${n}</strong><small>${e(c.types[i])}</small></li>`).join('')}</ul></section>
<section class="emh-final emh-shell"><h2>${e(c.final)}</h2><a class="emh-button" href="${game}">${e(c.play)}</a><p>${e(c.note)}</p></section></main>
<footer class="emh-shell"><span>© Murilo Arts · Eternal Monsters Online</span><a href="${l==='pt'?'/privacidade':'/en/privacy'}">${e(c.privacy)}</a><a href="${l==='pt'?'/excluir-conta':'/en/delete-account'}">${e(c.support)}</a></footer>
</body></html>`;
}
module.exports={homes,appEntries,localeOf,render};
