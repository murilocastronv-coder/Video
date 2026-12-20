'use strict';

const STREAM_ROUTES=Object.freeze({
 pt:Object.freeze({home:'/',spotlight:'/estreias',rewards:'/recompensas',list:'/minha-conta',profile:'/perfil'}),
 en:Object.freeze({home:'/en',spotlight:'/en/spotlight',rewards:'/en/rewards',list:'/en/my-library',profile:'/en/profile'}),
 fr:Object.freeze({home:'/fr',spotlight:'/fr/a-la-une',rewards:'/fr/recompenses',list:'/fr/ma-bibliotheque',profile:'/fr/profil'}),
 es:Object.freeze({home:'/es',spotlight:'/es/destacados',rewards:'/es/recompensas',list:'/es/mi-biblioteca',profile:'/es/perfil'})
});
const COPY={
 pt:['Navegação de streaming','Início','Destaques','Recompensas','Minha lista','Perfil'],
 en:['Streaming navigation','Home','Spotlight','Rewards','My list','Profile'],
 fr:['Navigation streaming','Accueil','À la une','Récompenses','Ma liste','Profil'],
 es:['Navegación de streaming','Inicio','Destacados','Recompensas','Mi lista','Perfil']
};
const ICONS={
 home:'<path d="M3 10.2 12 3l9 7.2V20a1 1 0 0 1-1 1h-5v-6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6H4a1 1 0 0 1-1-1z"/>',
 spotlight:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
 rewards:'<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8C8 8 6.5 6.6 7 4.9c.7-2 3.5-1.6 5 3.1Zm0 0c4 0 5.5-1.4 5-3.1-.7-2-3.5-1.6-5 3.1Z"/>',
 list:'<path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/>',
 profile:'<circle cx="12" cy="8" r="3.2"/><path d="M4.6 20v-1a7.4 5.2 0 0 1 14.8 0v1"/>'
};
const STREAM_NAV_ASSETS='<link rel="stylesheet" href="/cartas/stream-nav.css?v=1">';
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function renderStreamNav({locale='pt',active=null,esc=escapeHtml}={}){
 const chosen=Object.hasOwn(STREAM_ROUTES,locale)?locale:'pt';
 const routes=STREAM_ROUTES[chosen],copy=COPY[chosen];
 return '<nav class="stream-bottom-nav" aria-label="'+esc(copy[0])+'">'+Object.keys(ICONS).map((key,i)=>
  '<a href="'+esc(routes[key])+'" data-stream-tab="'+key+'"'+(key===active?' aria-current="page"':'')+'><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+ICONS[key]+'</svg><span>'+esc(copy[i+1])+'</span></a>').join('')+'</nav>';
}
module.exports={STREAM_ROUTES,STREAM_NAV_ASSETS,renderStreamNav};
