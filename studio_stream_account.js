'use strict';

const {accountDialog}=require('./studio_dashboard');
const {locales,codes}=require('./community_locale');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const profilePaths={pt:'/perfil',en:'/en/profile',fr:'/fr/profil',es:'/es/perfil'};
const profileByPath=new Map(codes.map(k=>[profilePaths[k],k]));
const profileCopy={
 pt:{title:'Perfil',guest:'Visitante',intro:'Entre para guardar suas séries e acumular moedas diárias na sua conta.',signed:'Organize o que você quer assistir e acompanhe suas recompensas.',login:'Entrar',signup:'Criar conta',logout:'Sair',rewards:'Recompensas',daily:'Resgate seu bônus diário',balance:'Moedas virtuais',dailyLink:'Ver recompensas',list:'Minha lista',listHelp:'Séries, filmes, músicas e jogos salvos',edit:'Editar perfil público',editHelp:'Nome artístico, foto, @ e bio',creator:'Área do produtor',creatorHelp:'Envie obras e acompanhe a curadoria',privacy:'Privacidade',privacyHelp:'Veja como os dados da conta são usados',delete:'Excluir conta',language:'Idioma'},
 en:{title:'Profile',guest:'Guest',intro:'Sign in to save shows and collect daily coins in your account.',signed:'Keep track of what to watch and check your rewards.',login:'Sign in',signup:'Create account',logout:'Sign out',rewards:'Rewards',daily:'Claim your daily bonus',balance:'Virtual coins',dailyLink:'View rewards',list:'My list',listHelp:'Saved series, films, music and games',edit:'Edit public profile',editHelp:'Display name, photo, @ and bio',creator:'Creator dashboard',creatorHelp:'Submit works and track the review',privacy:'Privacy',privacyHelp:'See how account data is used',delete:'Delete account',language:'Language'},
 fr:{title:'Profil',guest:'Invité',intro:'Connectez-vous pour enregistrer vos séries et cumuler des pièces chaque jour.',signed:'Retrouvez vos envies de visionnage et vos récompenses.',login:'Se connecter',signup:'Créer un compte',logout:'Se déconnecter',rewards:'Récompenses',daily:'Récupérez votre bonus quotidien',balance:'Pièces virtuelles',dailyLink:'Voir les récompenses',list:'Ma liste',listHelp:'Séries, films, musique et jeux enregistrés',edit:'Modifier le profil public',editHelp:'Nom public, photo, @ et bio',creator:'Espace créateur',creatorHelp:'Proposez vos œuvres et suivez leur validation',privacy:'Confidentialité',privacyHelp:'Découvrez comment vos données sont utilisées',delete:'Supprimer le compte',language:'Langue'},
 es:{title:'Perfil',guest:'Invitado',intro:'Inicia sesión para guardar tus series y ganar monedas a diario en tu cuenta.',signed:'Organiza lo que quieres ver y consulta tus recompensas.',login:'Iniciar sesión',signup:'Crear cuenta',logout:'Cerrar sesión',rewards:'Recompensas',daily:'Reclama tu bono diario',balance:'Monedas virtuales',dailyLink:'Ver recompensas',list:'Mi lista',listHelp:'Series, películas, música y juegos guardados',edit:'Editar perfil público',editHelp:'Nombre público, foto, @ y biografía',creator:'Panel del productor',creatorHelp:'Envía obras y sigue la revisión',privacy:'Privacidad',privacyHelp:'Consulta cómo se usan los datos de tu cuenta',delete:'Eliminar cuenta',language:'Idioma'}
};
const historyCopy={
 pt:['Minha lista','Salvos','Histórico','Seu progresso é salvo só neste navegador.','Você ainda não assistiu a episódios neste navegador.','Continuar','Rever','Concluído','Limpar histórico','Não foi possível limpar o histórico.'],
 en:['My list','Saved','History','Progress is saved in this browser only.','You haven’t watched any episodes in this browser.','Resume','Rewatch','Finished','Clear history','Could not clear your history.'],
 fr:['Ma liste','Enregistrés','Historique','La progression est enregistrée uniquement dans ce navigateur.','Vous n’avez regardé aucun épisode dans ce navigateur.','Reprendre','Revoir','Terminé','Effacer l’historique','Impossible d’effacer l’historique.'],
 es:['Mi lista','Guardados','Historial','El progreso solo se guarda en este navegador.','No has visto ningún episodio en este navegador.','Continuar','Volver a ver','Finalizado','Borrar historial','No se pudo borrar el historial.']
};
const profileAssets='<link rel="stylesheet" href="/cartas/catalog-account.css?v=1"><link rel="stylesheet" href="/cartas/stream-account.css?v=1"><script src="/cartas/catalog-account.js?v=1" defer></script>';
const libraryAssets='<link rel="stylesheet" href="/cartas/stream-account.css?v=1"><script src="/cartas/stream-library.js?v=1" defer></script>';
function icon(name){
 const d={person:'<circle cx="12" cy="8" r="3.2"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',saved:'<path d="M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z"/>',edit:'<path d="m14 5 5 5m-13 9 4-1 10-10a2.1 2.1 0 0 0-3-3L7 15l-1 4z"/>',creator:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',privacy:'<path d="M12 3 4 7v5c0 4 3.5 7.5 8 9 4.5-1.5 8-5 8-9V7l-8-4z"/><path d="m9 12 2 2 4-4"/>'};
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d[name]+'</svg>';
}
function renderProfile({locale,user,balance=null,nav='',navAssets='',routes}){
 const c=profileCopy[locale], loc=locales[locale], ordinal=codes.indexOf(locale), E=k=>esc(c[k]), t=(...s)=>s[ordinal]??s[0];
 const nick=String(user?.name??'').trim().slice(0,80)||c.title;
 const validBalance=user&&typeof balance==='string'&&/^\d{1,20}$/.test(balance);
 const coinNumber=validBalance?new Intl.NumberFormat(loc.tag).format(BigInt(balance)):null;
 const menuRow=(sym,main,help,href)=>'<a class="ma-profile-row" href="'+esc(href)+'">'+icon(sym)+'<span><b>'+E(main)+'</b><small>'+E(help)+'</small></span><i aria-hidden="true">›</i></a>';
 const producer=loc.producer, videos=(locale==='pt'?'/videos':'/'+locale+'/videos')+'?aba=perfil';
 const localeMenu=codes.map(k=>'<a href="'+profilePaths[k]+'" hreflang="'+locales[k].tag+'" lang="'+locales[k].tag+'"'+(k===locale?' aria-current="page"':'')+'>'+k.toUpperCase()+'</a>').join('');
 const privacy=locale==='pt'?'/privacidade':'/en/privacy', deletePage=locale==='pt'?'/excluir-conta':'/en/delete-account';
 return '<!doctype html><html lang="'+loc.tag+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#0c0a0e"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="/icon.svg"><title>'+E('title')+' | Murilo Arts</title>'+profileAssets+navAssets+'</head><body class="ma-profile-page stream-nav-enabled" data-library-page><main class="ma-profile-shell">'+
 '<header class="ma-profile-mast"><a href="'+loc.home+'" class="ma-profile-logo">MURILO<b>ARTS</b></a><nav aria-label="'+E('language')+'">'+localeMenu+'</nav></header>'+
 '<section class="ma-profile-person"><div class="ma-avatar">'+icon('person')+'</div><div><p class="ma-copy">'+E('title')+'</p><h1>'+esc(user?nick:c.guest)+'</h1><p class="ma-copy">'+E(user?'signed':'intro')+'</p></div></section>'+
 (!user?'<div class="ma-profile-auth"><button type="button" class="cta" data-account-open="login">'+E('login')+'</button><button type="button" class="cta secondary" data-account-open="signup">'+E('signup')+'</button></div>':'')+
 '<section class="ma-profile-gold"><div class="ma-coin" aria-hidden="true"><span>✦</span></div><div><p>'+E('rewards')+'</p><h2>'+E('daily')+'</h2>'+(coinNumber===null?'':'<p class="ma-profile-balance"><b>'+esc(coinNumber)+'</b> '+E('balance')+'</p>')+'</div><a href="'+routes.rewards+'">'+E('dailyLink')+' <span aria-hidden="true">→</span></a></section>'+
 '<div class="ma-profile-links">'+menuRow('saved','list','listHelp',routes.list)+menuRow('edit','edit','editHelp',videos)+menuRow('creator','creator','creatorHelp',producer)+menuRow('privacy','privacy','privacyHelp',privacy)+'</div>'+
 (user?'<div class="ma-profile-settings"><button type="button" data-account-logout>'+E('logout')+'</button><a href="'+deletePage+'">'+E('delete')+'</a></div>':'')+
 '</main>'+nav+accountDialog(t)+'<p id="catalog-action-status" hidden role="status"></p></body></html>';
}
function renderLibraryBar(locale,works){
 const [,saved,history,privacy,empty,resume,replay,done,clear,error]=historyCopy[locale];
 const records=works.filter(a=>/^\/(?:en\/)?series\/[a-z0-9/-]+$/.test(a.url)).map(a=>'<span data-history-key="'+esc(a.url)+'" data-history-href="'+esc(a.url+(locale===a.language?'':'?ui='+locale))+'" data-history-title="'+esc(a.title)+'"'+(a.image&&/^\/(?!\/)[a-zA-Z0-9/_.-]+$/.test(a.image)?' data-history-image="'+esc(a.image)+'"':'')+'></span>').join('');
 return '<div class="ma-library-tabs" role="group" aria-label="'+esc(historyCopy[locale][0])+'" data-library-tabs hidden><button type="button" data-library-view="saved" aria-pressed="true" aria-controls="catalogo">'+esc(saved)+'</button><button type="button" data-library-view="history" aria-pressed="false" aria-controls="historico">'+esc(history)+'</button></div>'+
 '<section id="historico" class="ma-library-history" data-history data-resume="'+esc(resume)+'" data-replay="'+esc(replay)+'" data-done="'+esc(done)+'" data-error="'+esc(error)+'" hidden><div class="ma-history-heading"><div><h2>'+esc(history)+'</h2><p>'+esc(privacy)+'</p></div><button type="button" data-history-clear hidden>'+esc(clear)+'</button></div><p class="ma-history-empty" data-history-empty>'+esc(empty)+'</p><p data-history-status role="status" hidden></p><ul data-history-items class="ma-history-items"></ul><div hidden>'+records+'</div></section>';
}
module.exports={profilePaths,profileByPath,profileCopy,renderProfile,renderLibraryBar,libraryAssets};
