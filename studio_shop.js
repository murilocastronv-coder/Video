'use strict';
const i18n=require('./i18n');

function createShopContent(page){
 const take=(needle,end)=>{const a=page.indexOf(needle), b=page.indexOf(end,a);if(a<0||b<a)throw new Error('Shop section unavailable');return page.slice(a,b+end.length);};
 const controls=take('<button class="btn alt topo-car" id="ljAbrir"','</button>')+take('<button class="btn alt" id="accountLink"','</button>');
 const products=take('<section class="section" id="cartas"','</section>');
 const dialogs=take('<dialog class="lj-d" id="ljDialogo"','</dialog>')+take('<dialog class="small-dialog" id="conta"','</dialog>');
 // Uses the same account screens, session and cart storage as the RPG, without loading the old homepage.
 const account=page.slice(page.indexOf('let currentUser'),page.indexOf('async function save()'));
 if(!account.includes('loadAccount()'))throw new Error('Shop account unavailable');
 const accountSetup=`const accountDialog=document.getElementById('conta');function openAccount(){if(!accountDialog.open)accountDialog.showModal()}function accountHash(){if(location.hash==='#conta')openAccount()}accountHash();addEventListener('hashchange',accountHash);
 let toastTimer;function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},2600)}
 function guarda(){} function refresh(){}
 ${account}
 loadAccount();`;
 const enProducts=i18n.html(products).replace(/(<a[^>]+download=")[^"]+/,'$1Broken-Sun-sample.jpg');
 const enDialogs=i18n.html(dialogs).replace('action="/checkout/comprar"','action="/checkout/comprar?lang=en"');
 // The handlers and product data are the existing ones; no payment is made by visiting this page.
 return locale=>{
  const en=locale==='en';
  const actions=en?i18n.html(controls):controls;
  return {actions,body:en?enProducts:products,end:(en?enDialogs:dialogs)+'<div id="toast" hidden role="status"></div><script>'+(en?i18n.js(accountSetup):accountSetup)+'</script><script src="/cartas/compras'+(en?'.en':'')+'.js?v=1" defer></script>'};
 };
}
module.exports={createShopContent};
