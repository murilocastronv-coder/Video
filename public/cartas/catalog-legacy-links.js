(()=>{
 function oldLink(){
  const target=location.hash.toLowerCase();
  if(target==='#cartas'||target==='#conta'||target==='#loja'){
   const shop=document.documentElement.lang==='pt-BR'?'/loja':'/en/shop';
   location.replace(shop+location.search+(target==='#conta'?'#conta':'#cartas'));
  }
 }
 oldLink();
 addEventListener('hashchange',oldLink);
})();
