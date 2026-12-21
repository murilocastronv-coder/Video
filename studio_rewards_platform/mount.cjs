'use strict';

const fs=require('node:fs');
const {render,views}=require('./ui.cjs');
const {external}=require('./external.cjs');
const locales=new Set(['pt','en','fr','es','de','it']);
const homes=new Map([['/',null],['/en','en'],['/fr','fr'],['/es','es'],['/de','de'],['/it','it'],['/rewards',null]]);
const assetNames={'app.css':'text/css','app.js':'text/javascript','mark.svg':'image/svg+xml','icon-192.png':'image/png','icon-512.png':'image/png'};
const assets=new Map(Object.entries(assetNames).map(([name,type])=>['/rewards/ui/'+name,[fs.readFileSync(__dirname+'/'+name),type]]));
assets.set('/rewards/service-worker.js',[fs.readFileSync(__dirname+'/service-worker.js'),'text/javascript']);
const api='/rewards/api/';
const matches=path=>homes.has(path)||path==='/rewards/manifest.webmanifest'||assets.has(path)||path.startsWith(api);
const headers={
 'X-Content-Type-Options':'nosniff',
 'X-Robots-Tag':'noindex, follow',
 'Referrer-Policy':'strict-origin-when-cross-origin',
 'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; manifest-src 'self'; worker-src 'self'",
 'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
 'Cache-Control':'private, no-store'
};
const acceptable=(req,u)=>{
 const text=u.searchParams.get('lang')||homes.get(u.pathname);
 if(locales.has(text))return text;
 return String(req.headers['accept-language']||'').split(',').map(p=>p.trim().toLowerCase().split(/[-;]/)[0]).find(p=>locales.has(p))||'pt';
};
function send(req,res,status,type,data,extra={}){
 res.writeHead(status,{...headers,'Content-Type':type,...extra});return res.end(req.method==='HEAD'?undefined:data);
}
function handle(req,res,u,verification=''){
 if(req.method!=='GET'&&req.method!=='HEAD')return send(req,res,423,'application/json; charset=utf-8','{"error":"REAL_MONEY_DISABLED"}');
 const p=u.pathname;
 if(assets.has(p)){
  const [file,type]=assets.get(p);
  return send(req,res,200,type,file,{'Cache-Control':p.endsWith('service-worker.js')?'public, no-cache':'public, max-age=300'});
 }
 if(p==='/rewards/manifest.webmanifest')return send(req,res,200,'application/manifest+json; charset=utf-8',JSON.stringify({
  id:'/rewards/',name:'Murilo Rewards',short_name:'Murilo Rewards',start_url:'/rewards/',scope:'/rewards/',
  display:'standalone',theme_color:'#162e27',background_color:'#f1f5ee',
  icons:[192,512].map(size=>({src:'/rewards/ui/icon-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any maskable'}))
 }));
 if(p.startsWith(api)){
  const view=p.slice(api.length),country=u.searchParams.get('country');
  const response={
   status:{mode:'disabled',currency:'EUR',realMoneyEnabled:false,minimumWithdrawalCents:500,authenticated:false,countries:[],offerCount:0,accountPath:null},
   offers:{mode:'disabled',country:/^[A-Z]{2}$/.test(country||'')?country:null,offers:[]},
   referrals:{enabled:false,referrals:[]}
  };
  return Object.hasOwn(response,view)?send(req,res,200,'application/json; charset=utf-8',JSON.stringify(response[view])):send(req,res,423,'application/json; charset=utf-8','{"error":"REAL_MONEY_DISABLED"}');
 }
 const view=u.searchParams.get('view');
 const v=views.includes(view)?view:'home';
 const opts={locale:acceptable(req,u),view:v,country:u.searchParams.get('country'),basePath:'/rewards',assetsPath:'/rewards/ui',sandboxAllowed:false};
 for(const k of ['status','offers','wallet','withdrawals','profile','referrals'])opts[k+'Path']=api+k;
 let html=render(opts).replace('</head>',verification+'</head>');
 if(v==='home')html=html.replace('<div class="section-title">',external(opts.locale)+'<div class="section-title">');
 if(['offers','surveys','app-tests','microtasks'].includes(v))html=html.replace('</main>',external(opts.locale)+'</main>');
 return send(req,res,200,'text/html; charset=utf-8',html,{Vary:'Accept-Language'});
}
module.exports={matches,handle};
