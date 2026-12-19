'use strict';

const homes = {pt:'/',en:'/en',fr:'/fr',es:'/es'};
const strings = {
  pt:['Instalar no iPhone','Abra esta página no Safari do iPhone.','Toque em Compartilhar no Safari.','Escolha Adicionar à Tela de Início. Se não aparecer, procure em Editar Ações.','Se aparecer a opção Abrir como App da Web, ative-a. Depois, toque em Adicionar.','O ícone Murilo Arts aparece na tela de início. Abra por ele para acessar o mesmo catálogo.','Abrir o catálogo','Como instalar o Murilo Arts no iPhone','Sem App Store. Sem arquivo para baixar.'],
  en:['Install on iPhone','Open this page in Safari on your iPhone.','Tap Share in Safari.','Choose Add to Home Screen. If it is missing, look under Edit Actions.','If you see Open as Web App, turn it on. Then tap Add.','The Murilo Arts icon appears on your Home Screen. Open it to access the same catalog.','Open the catalog','How to install Murilo Arts on iPhone','No App Store or file download needed.'],
  fr:['Installer sur iPhone','Ouvrez cette page dans Safari sur votre iPhone.','Touchez Partager dans Safari.','Choisissez Sur l’écran d’accueil. Si l’option manque, cherchez dans Modifier les actions.','Si l’option Ouvrir comme app web apparaît, activez-la. Touchez ensuite Ajouter.','L’icône Murilo Arts apparaît sur l’écran d’accueil. Ouvrez-la pour retrouver le même catalogue.','Ouvrir le catalogue','Comment installer Murilo Arts sur iPhone','Sans App Store ni fichier à télécharger.'],
  es:['Instalar en iPhone','Abre esta página en Safari en tu iPhone.','Toca Compartir en Safari.','Elige Añadir a pantalla de inicio. Si no aparece, busca en Editar acciones.','Si aparece Abrir como app web, activa la opción. Luego, toca Añadir.','El icono de Murilo Arts aparece en tu pantalla de inicio. Ábrelo para acceder al mismo catálogo.','Abrir el catálogo','Cómo instalar Murilo Arts en iPhone','Sin App Store ni archivos que descargar.']
};
const localeOf = value => Object.hasOwn(homes,value)?value:'pt';
const guideLink = locale => '/iphone'+(locale==='pt'?'':'?lang='+locale);
const webHead = locale => '<link rel="manifest" href="/murilo-arts.webmanifest?lang='+locale+'"><link rel="apple-touch-icon" sizes="180x180" href="/cartas/murilo-iphone-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Murilo Arts"><meta name="theme-color" content="#131116"><link rel="stylesheet" href="/cartas/murilo-iphone.css?v=1"><script defer src="/cartas/murilo-iphone.js?v=1"></script>';

function manifest(locale) {
  return JSON.stringify({id:'/',name:'Murilo Arts',short_name:'Murilo Arts',lang:locale==='pt'?'pt-BR':locale,
    start_url:homes[locale],scope:'/',display:'standalone',background_color:'#131116',theme_color:'#131116',
    icons:[192,512].map(size=>({src:'/cartas/murilo-iphone-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any'}))});
}
function heroLink(locale) {
  const l=localeOf(locale);
  return '<a data-iphone-install class="iphone-hero-link" href="'+guideLink(l)+'">'+strings[l][0]+' →</a>';
}
function card(locale) {
  const s=strings[localeOf(locale)];
  return '<div class="store-footer" data-iphone-install><div><p class="label">iPhone · Safari</p><strong>'+s[0]+'</strong></div><a class="store-download" href="'+guideLink(localeOf(locale))+'">'+s[7]+' →</a></div>';
}
function guide(locale) {
  const s=strings[locale];
  return '<!doctype html><html lang="'+(locale==='pt'?'pt-BR':locale)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+s[7]+'</title>'+webHead(locale)+'</head><body class="iphone-guide" data-iphone-guide="'+homes[locale]+'"><main><img src="/cartas/murilo-iphone-180.png" alt="" width="78" height="78"><p class="iphone-brand">MURILO <b>ARTS</b></p><h1>'+s[0]+'</h1><p>'+s[8]+'</p><p><strong>'+s[1]+'</strong></p><ol>'+s.slice(2,5).map(x=>'<li>'+x+'</li>').join('')+'</ol><p>'+s[5]+'</p><a class="iphone-back" href="'+homes[locale]+'">'+s[6]+' →</a><nav aria-label="Idiomas / Languages">'+Object.keys(homes).map(l=>'<a href="'+guideLink(l)+'" lang="'+l+'"'+(l===locale?' aria-current="page"':'')+'>'+l.toUpperCase()+'</a>').join('')+'</nav></main></body></html>';
}
module.exports={localeOf,manifest,guide,card,webHead,heroLink};
