'use strict';
(function(){
 const params=new URLSearchParams(location.search)
 let visit,src,ref
 try{
  const day=new Date(Date.now()-10800000).toISOString().slice(0,10)
  const data=JSON.parse(localStorage.maVisita||'{}')
  if(data.day!==day){
   data.day=day
   data.visit=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('')
   data.ref=params.get('ref')||''
   data.src=(params.get('utm_source')||'direto').toLowerCase().slice(0,24)
   localStorage.maVisita=JSON.stringify(data)
  }
  visit=data.visit;src=data.src;ref=data.ref.slice(0,16)
 }catch{return}
 window.maBr={visit,src,ref}
 const by=id=>document.getElementById(id)
 const panel=by('ranking-br')
 if(!panel){
  fetch('/aurora/visita',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(window.maBr),keepalive:true}).catch(()=>{})
  return
 }
 const row=(id,label,value)=>{
  const li=document.createElement('li'),b=document.createElement('b')
  li.textContent=label;b.textContent=value;li.append(b);by(id).append(li)
 }
 async function start(){
  const req=await fetch('/aurora/painel-br',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:localStorage.auroraToken})})
  const d=await req.json()
  by('ad').textContent=d.ad
  if(d.code){
   by('status').textContent='Seu código • '+d.code.slice(0,6).toUpperCase()+' · '+d.invites.n+' convites aceitos · '+d.invites.wins+' com vitória'
   by('share').hidden=false
   const update=()=>by('link').value=location.origin+'/?ref='+d.code+'&utm_source='+by('source').value
   by('source').onchange=update;update()
   by('send').onclick=async()=>{
    const text='Bora jogar Eternal Monsters Online? Na sua primeira vitória, você ganha 50 pontos na vila pelo meu convite! '+by('link').value
    try{if(navigator.share)return await navigator.share({text})
     await navigator.clipboard.writeText(text);by('send').textContent='Convite copiado'
    }catch(e){if(e.name!=='AbortError'){by('link').select();by('send').textContent='Copie o link selecionado'}}
   }
  }else by('status').textContent='Entre no jogo e volte aqui pelo mesmo navegador para gerar seu convite.'
  if(!d.top.length)row('ranking-br','Ainda sem vitórias por indicação','')
  d.top.forEach((v,i)=>row('ranking-br',(i+1)+'º  •  '+v.code.slice(0,6).toUpperCase(),v.n+' ★'))
  let n=0,v=0
  for(const a of d.stats){n+=a.players;v+=a.visits;row('stats',a.src,a.visits+' / '+a.players)}
  by('total').textContent=v+' visitantes hoje · '+n+' novos perfis desde o lançamento do painel'
 }
 start().catch(()=>by('status').textContent='Painel indisponível. Tente novamente em instantes.')
})();