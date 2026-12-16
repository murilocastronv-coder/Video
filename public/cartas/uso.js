(()=>{let jogo=false;const g=document.getElementById('solGame');if(g)new IntersectionObserver(e=>{jogo=e[0].isIntersecting}).observe(g);
const manda=o=>{try{fetch('/api/uso',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p:jogo?'jogo':'site',...o}),keepalive:true}).catch(()=>{})}catch{}};
window.solUso=e=>manda({e});manda({});setInterval(()=>{if(!document.hidden)manda({})},40000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)manda({})});addEventListener('pagehide',()=>manda({fim:1}))})();
