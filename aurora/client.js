import {start,update,colors,yaw,scale,quality,movementInput} from './scene.js'
import {delay} from './performance.mjs'
const $=q=>document.querySelector(q),btn=(id,fn)=>$('#'+id).onclick=fn
// ---------- sign-up gate: the server refuses to play without an account ----------
let gateNew=true,gateReset=null
function gateMode(create){
 gateNew=create
 $('#gate-title').textContent=create?'Crie sua conta para jogar':'Entre na sua conta'
 $('#gate-lead').textContent=(create?'É grátis. Seu progresso fica salvo e abre em qualquer aparelho.':'Use o mesmo e-mail e senha do Murilo Arts.')+(token?' O que você já jogou neste aparelho vai para a sua conta'+(create?'.':', se ela ainda não tiver um guardião.'):'')
 $('#gate-name-box').hidden=!create;$('#gate-name').required=create
 $('#gate-pass').autocomplete=create?'new-password':'current-password'
 $('#gate-go').textContent=create?'Criar conta e jogar':'Entrar e jogar'
 $('#gate-new').classList.toggle('on',create);$('#gate-old').classList.toggle('on',!create)
 $('#gate-forgot').hidden=create||!gateReset;$('#gate-error').textContent=''
}
async function gatePost(path,data){
 let res
 try{res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})}
 catch{throw Error('Sem conexão. Confira sua internet e tente de novo.')}
 const j=await res.json().catch(()=>({}))
 if(!res.ok)throw Object.assign(Error(j.error||'Não deu agora. Tente de novo.'),{code:j.code})
 return j
}
function openGate(){
 if(locked)return
 locked=true;clearTimeout(syncTimer);keys.clear();stick=[0,0]
 if(dialog.open)dialog.close()
 $('#gate').hidden=false;gateMode(!state)
 if(gateReset===null)fetch('/api/conta').then(r=>r.json()).then(j=>{gateReset=!!j.recupera;$('#gate-forgot').hidden=gateNew||!gateReset}).catch(()=>{})
}
btn('gate-new',()=>gateMode(true));btn('gate-old',()=>gateMode(false))
$('#gate-show').onchange=e=>$('#gate-pass').type=e.target.checked?'text':'password'
btn('gate-forgot',async()=>{
 const email=$('#gate-email').value.trim()
 if(!email){$('#gate-error').textContent='Digite seu e-mail acima e toque de novo.';return}
 try{$('#gate-error').textContent=(await gatePost('/api/senha/pedir',{email})).msg}catch(e){$('#gate-error').textContent=e.message}
})
$('#gate-form').onsubmit=async e=>{
 e.preventDefault()
 const email=$('#gate-email').value.trim(),password=$('#gate-pass').value,name=$('#gate-name').value.trim()
 if(gateNew&&password.length<8){$('#gate-error').textContent='A senha precisa ter 8 caracteres ou mais.';return}
 $('#gate-go').disabled=true;$('#gate-error').textContent=''
 try{
  await gatePost(gateNew?'/api/cadastro':'/api/login',gateNew?{email,password,name}:{email,password})
  if(gateNew&&name)queue.unshift({action:'name',value:name})
  $('#gate-pass').value='';$('#gate').hidden=true;locked=false;syncFailed=false;sync()
 }catch(err){
  if(err.code==='existe')gateMode(false)
  $('#gate-error').textContent=err.message
 }finally{$('#gate-go').disabled=false}
}
async function signOut(){
 try{await gatePost('/api/sair',{})}catch(e){return flash(e.message)}
 try{localStorage.removeItem('auroraWelcome')}catch{}
 location.reload()
}
const world=await (await fetch('/aurora/world')).json()
start(world)
const keys=new Set(),queue=[],dialog=$('dialog'),radar=$('#radar').getContext('2d')
let state,token=localStorage.auroraToken,stick=[0,0],seq=-1,timer,mode='',audio,volume=Number(localStorage.emAudio??.15)
let locked=false,syncTimer=0,syncBusy=false,syncFailed=false,radarAt=0
function movement(){
 if(dialog.open||document.hidden)return {x:0,z:0,active:false}
 const x=stick[0]+keys.has('KeyD')-keys.has('KeyA'),z=stick[1]+keys.has('KeyS')-keys.has('KeyW'),n=Math.max(1,Math.hypot(x,z))
 return {x:(x*Math.cos(yaw)+z*Math.sin(yaw))/n,z:(z*Math.cos(yaw)-x*Math.sin(yaw))/n,active:Math.hypot(x,z)>.005}
}
movementInput(movement)
function wake(){
 if(locked||syncBusy||document.hidden)return
 clearTimeout(syncTimer)
 syncTimer=setTimeout(sync,0)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){keys.clear();release()}
 else wake()
})
function sound(f=500){
 if(!volume||!audio)return
 let o=audio.createOscillator(),v=audio.createGain()
 o.frequency.value=f;v.gain.value=volume;v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17)
 o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+.18)
}
document.addEventListener('pointerdown',()=>{audio??=new AudioContext()})
document.addEventListener('click',e=>{if(e.target.closest('button'))sound()})
function flash(msg){
 $('output').textContent=msg;$('output').style.opacity=1
 clearTimeout(timer);timer=setTimeout(()=>$('output').style.opacity=0,3000)
}
function send(action,value){
 const status=state?.liveEvent?.status
 if((status==='duel'||status==='invading')&&['attack','dodge'].includes(action))action=action==='attack'?'liveStrike':'liveGuard'
 if(queue.length<5){queue.push({action,value});wake()}
}
for(let id of ['auto','attack','magic','capture','dodge'])btn(id,()=>send(id))
btn('plus',()=>scale(-1));btn('minus',()=>scale(1))
onkeydown=e=>{
 if(dialog.open||locked)return
 keys.add(e.code)
 if(!e.repeat&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))wake()
 let action={Space:'attack',KeyQ:'magic',KeyE:'capture',ShiftLeft:'dodge',KeyF:'auto'}[e.code]
 if(action){e.preventDefault();if(!e.repeat)send(action)}
}
onkeyup=e=>{if(keys.delete(e.code)&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))wake()}
onblur=()=>{keys.clear();release()}
const pad=$('#stick')
function move(e){
 let box=pad.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,z=e.clientY-box.top-box.height/2
 let size=Math.max(box.width*.34,Math.hypot(x,z))
 stick=[x/size,z/size]
 $('#nub').style.transform='translate('+stick[0]*65+'%,'+stick[1]*65+'%)'
}
function release(){stick=[0,0];$('#nub').style.transform='';wake()}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);move(e);wake()}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
pad.onpointerup=pad.onpointercancel=release
function map(d){
 const ctx=radar
 function dot(x,z,r,col){
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(120+4.4*x,120+4.4*z,r,0,7);ctx.fill()
 }
 dot(0,0,121,'#569d82')
 ctx.fillStyle='#38775e';ctx.fillRect(40,20,160,200)
 ctx.fillStyle='#d2c898';ctx.fillRect(114,20,12,200)
 for(let z of [5,-9,-18])ctx.fillRect(55,116+4.4*z,130,9)
 for(let [x,z] of world.houses){ctx.fillStyle='#723a44';ctx.fillRect(110+x*4.4,110+z*4.4,20,20)}
 d.wild.forEach(([x,z],i)=>{if(d.me.respawn[i]<=d.time)dot(x,z,6,colors[i])})
 for(let p of d.peers)dot(p.x,p.z,6,'#abfdff')
 for(let q of d.npcs||[])dot(q.x,q.z,3,'#ffcb71')
 const marker=d.liveEvent?.race||d.liveEvent?.invasion
 if(marker&&Number.isFinite(marker.x)&&Number.isFinite(marker.z)){dot(marker.x,marker.z,11,'#e45166');dot(marker.x,marker.z,5,'#fff4c2')}
 let p=d.me
 const chapter=world.campaign.chapters[p.story.index]
 if(chapter?.kind==='visit'&&!p.story.done){
  dot(...chapter.target,11,'#ffd262');dot(...chapter.target,5,'#fff')
 }
 dot(p.x,p.z,10,'#14283d');dot(p.x,p.z,7,'white')
 dot(p.x-3*Math.sin(yaw),p.z-3*Math.cos(yaw),4,'#ffec8a')
}
function text(id,v){let a=$('#'+id);if(a.textContent!==String(v))a.textContent=v}
function paint(d,action){
 let p=d.me,b=p.battle
 text('name',(d.welcome?.vip?'VIP · ':d.shop?.equipped?'✦ ':p.story.ending!=null?'♛ ':'')+p.name);text('level','Nv. '+p.level)
 text('wallet','● '+p.gold+'　◇ '+p.crystals)
 text('buddy',world.names[p.active]+(p.level>=3?' ✦':'')+' · '+Math.ceil(p.hp)+' PV')
 for(let [id,val] of Object.entries({life:p.hp,power:p.energy,xp:100*p.xp/(40*p.level)}))$('#'+id).style.width=Math.min(100,val)+'%'
 text('status',d.presence?d.presence.total+' personagens (incl. NPCs)':(d.peers.length+1)+' jogadores próximos')
 text('weather',climateName[d.weather?.id]||'')
 text('live-hud',liveHud(d.liveEvent)||(d.liveEvent?.prime?.active?'★ Hora Nobre · prêmios 2×':''))
 if(!welcomed&&!openShopOnSync&&!dialog.open)greet(d)
 // Original first-bond quest stays available in the team panel.
 $('#target').hidden=!b
 if(b){
  text('foe',b.name||world.names[b.i]);text('element',world.elements[b.i])
  $('#enemy').style.width=100*b.hp/b.max+'%'
  text('count',b.hp+' PV · Golpe em '+Math.ceil(b.next-d.time)+' s')
 }
 $('#capture small').textContent=b?d.chance+'%':'Vínculo'
 $('#auto').classList.toggle('on',p.auto)
 const activity=d.liveEvent,status=activity?.status,liveBattle=status==='duel'||status==='invading'
 const combat=status==='duel'?activity.pvp:activity?.invasion
 $('#magic').disabled=liveBattle||p.energy<35
 $('#auto').disabled=liveBattle
 $('#dodge').disabled=liveBattle?!activity.actions.includes('liveGuard')||d.time<combat.guardReadyAt:!b||d.time<p.roll
 $('#attack').disabled=liveBattle&&(!activity.actions.includes('liveStrike')||d.time<combat.strikeReadyAt)
 $('#capture').disabled=liveBattle||!p.crystals||!!b?.boss
 if(seq!==p.seq){seq=p.seq;flash(p.msg);sound(840)}
 if(state&&p.cast!==state.me.cast)sound(190+25*p.active)
 if(mode==='chat'&&dialog.open){
  let log=$('#log'),str=d.chat.join('\n')||'Nenhuma mensagem na vila.'
  if(log.textContent!==str){log.textContent=str;log.scrollTop=log.scrollHeight}
 }
 if(performance.now()-radarAt>=110){map(d);radarAt=performance.now()}
 state=d;update(d);narrative(p,action)
 if(mode==='events'&&dialog.open){paintEvent(d.event,d.time);paintLive(d.liveEvent)}
 if(mode==='village'&&dialog.open)paintVillage(d)
 if(mode==='shop'&&dialog.open)paintShop(d)
}
const groupLinks='<div class="group-links"><a class="wa" href="https://chat.whatsapp.com/Ego5uIL4Fs4GRNb3DORRd3" target="_blank" rel="noopener noreferrer">Grupo do WhatsApp</a><a class="dc" href="https://discord.gg/hJyCmtwdHt" target="_blank" rel="noopener noreferrer">Discord</a></div>'
let welcomed=false
try{welcomed=localStorage.auroraWelcome==='1'}catch{}
function greet(d){
 welcomed=true
 try{localStorage.auroraWelcome='1'}catch{}
 const k=d.welcome?.kit
 if(!k||d.me.wins)return
 open('welcome','Presente de boas-vindas','<p>Seu guardião começa com o <b>Conjunto da Aurora</b> por 48 horas:</p><ul class="gift"><li>Asas douradas</li><li id="gift-atk"></li><li id="gift-bonus"></li><li id="gift-points"></li></ul><p class="shop-note">Vale contra criaturas. Nos duelos todos têm a mesma força. Termina sozinho, sem cobrança.</p><button id="gift-go" class="primary">Começar a jogar</button><p>Entre no grupo para achar parceiros e saber dos eventos:</p>'+groupLinks)
 text('gift-atk','+'+k.attack+' de ataque');text('gift-bonus','+'+Math.round(k.bonus*100)+'% de XP e ouro por vitória');text('gift-points',d.welcome.points+' pontos para trocar por visuais')
 btn('gift-go',()=>dialog.close())
}
function open(id,title,html){
 mode=id;keys.clear();text('title',title);$('#panel').innerHTML=html;dialog.showModal()
}
btn('close',()=>dialog.close())
const {chapters,acts,endings}=world.campaign
let reading=-1,previousStory=''
function echo(n,s){
 const remembered={
  6:['Mira desce primeiro, prendendo a fita amarela no corrimão para marcar a volta.','Entre os papéis você encontra uma anotação recente de Mira. Ela já passou por aqui.'],
  15:['Você reconhece o martelo da gravação de Lia. Sol acompanha o ritmo com os dedos.','Você canta a canção da concha. Sol completa o último verso e sai do esconderijo.'],
  25:['Com o leme de Téo você consegue manter o barco junto à corrente.','Vocês abrem a vela de redes. Ela segura a proa enquanto Vesper se aproxima.'],
  28:['Lumiri canta a melodia que Lia inventou no telhado. A máquina erra o compasso.','As nadadeiras de Lumiri iluminam o interior do dique. Você vê onde a última engrenagem se prende.'],
  29:['Téo vira o leme de emergência e vocês puxam Lia para bordo.','A vela de resgate se enche de água. Quando a abrem no convés, Lia ainda segura o pão.']
 }
 const pick={6:4,15:10,25:16,28:21,29:16}[n]
 return remembered[n]?.[s.picks[pick]]||''
}
function showStory(n=state.me.story.index){
 const p=state.me,s=p.story,c=chapters[n],history=n<s.index
 reading=n
 if(!dialog.open)open('story','O Sino das Marés','')
 mode='story'
 const panel=$('#panel')
 panel.innerHTML=''
 function add(tag,content,cls){
  let el=document.createElement(tag);el.textContent=content
  if(cls)el.className=cls
  panel.append(el);return el
 }
 function button(label,fn,cls){add('button',label,cls).onclick=fn}
 function submit(value){
  if(queue.some(q=>q.action==='story'))return
  queue.push({action:'story',chapter:n,value})
  panel.querySelectorAll('button').forEach(el=>el.disabled=true)
 }
 const folio=add('div','', 'folio')
 for(let j=0;j<chapters.length;j++){
  const mark=document.createElement('span')
  if(j<s.index)mark.className='read'
  else if(j===n)mark.className='here'
  folio.append(mark)
 }
 if(!c){
  add('small','EPÍLOGO  /  30 DE 30')
  add('h2',s.ending?'A casa das conchas':'O farol de Aurora')
  add('p',endings[s.ending])
  add('p','Um ano depois, a nova escola abre as portas. Sol ensina a ler as marés. Ivo toca o sino uma única vez, para o recreio. Na cozinha, Lia lhe entrega um pano. “Lembra da nossa aposta? Hoje é você que lava as tigelas.”')
  add('p','FIM  ·  Guardião das Marés','seal')
  button('Explorar a vila',()=>dialog.close(),'primary')
 }else{
  add('small','ATO '+(c.act+1)+'  /  '+acts[c.act].toUpperCase()+'  ·  '+(n+1)+'/30')
  add('h2',c.title)
  if(echo(n,s))add('p',echo(n,s),'echo')
  add('p',c.story)
  if(s.done||history){
   if(c.kind==='choice')add('p',c.options[s.picks[n]][1],'echo')
   add('p',c.after,'seal')
   if(!history){
    add('small','+'+c.gold+' OURO  ·  +'+c.xp+' XP  ·  +'+(c.kind==='boss'?5:2)+' CRISTAIS')
    button(n===29?'Concluir e ler o epílogo':'Receber e continuar',()=>submit(null),'primary')
   }
  }else if(p.battle){
   button('Voltar à batalha',()=>dialog.close(),'primary')
  }else if(['choice','riddle'].includes(c.kind)){
   add('small',c.kind==='choice'?'SUA ESCOLHA FICA SALVA':'ESCOLHA A SEQUÊNCIA')
   c.options.forEach((v,i)=>button(Array.isArray(v)?v[0]:v,()=>submit(i),'option'))
   add('p','','feedback')
  }else{
   const name=world.names[c.target],near=c.kind==='visit'&&Math.hypot(p.x-c.target[0],p.z-c.target[1])<=4
   const label={visit:near?'Chegar ao sinal':'Viajar até o sinal',bond:p.owned.includes(c.target)?'Usar vínculo com '+name:'Criar vínculo com '+name, fight:'Enfrentar '+name,boss:'Desafiar '+world.campaign.bosses[c.act]}[c.kind]
   add('p',{visit:'Siga a luz dourada ou use a viagem assistida.',bond:'Enfraqueça a criatura e use Vínculo. Um companheiro já capturado também serve.',fight:'Vença o encontro. Use AUTO ou controle os golpes.',boss:'Chefe de ato · Sem captura. Use Esquiva perto do golpe e Magia para atacar.'}[c.kind],'echo')
   button(label,()=>submit(null),'primary')
  }
 }
 if(n>0)button('‹ Anterior',()=>showStory(n-1))
 if(history){button('Próximo ›',()=>showStory(n+1));button('Retomar',()=>showStory())}
 if(s.index>0){
  const archive=add('select','')
  archive.setAttribute('aria-label','Rever capítulos')
  chapters.slice(0,s.index+1).forEach((ch,j)=>archive.add(new Option((j+1)+' · '+ch.title,j)))
  if(s.index===30)archive.add(new Option('Epílogo',30))
  archive.value=n;archive.onchange=()=>showStory(+archive.value)
 }
 dialog.scrollTop=0
}
btn('quest',()=>{if(state)showStory()})
function narrative(p,action){
 const s=p.story,c=chapters[s.index]
 text('quest',c?(s.done?'✓ Receber · ':'✦ História '+(s.index+1)+'/30 · ')+c.title:'✦ Guardião das Marés · Fim')
 const version=s.index+'-'+s.done
 if(action==='story'){
  if(p.battle||(!s.done&&p.msg.startsWith('Entre no círculo')))dialog.close()
  else if(dialog.open){
   showStory(s.index)
   if($('.feedback')&&p.msg.startsWith('O mecanismo'))$('.feedback').textContent=p.msg
  }
 }else if(previousStory&&version!==previousStory&&s.done&&!dialog.open)showStory()
 previousStory=version
}
const shopRows=new Map()
let shopPending=null,checkoutBusy=false
const initialShopUrl=new URL(location.href)
const checkoutSession=initialShopUrl.searchParams.get('stripe_session')
let openShopOnSync=!!checkoutSession||initialShopUrl.searchParams.get('loja')==='1'
async function stripeShop(confirm=false){
 if(checkoutBusy)return
 checkoutBusy=true;paintShop(state)
 text('shop-stripe-status',confirm?'Confirmando pagamento…':'Abrindo checkout seguro…')
 try{
  const path=confirm?'/aurora/checkout/confirmar':'/aurora/checkout'
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...(confirm?{session:checkoutSession}:{})}),signal:AbortSignal.timeout(16000)})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'Checkout indisponível.')
  if(confirm){
   text('shop-stripe-status','Pagamento confirmado. Suas duas auras estão disponíveis para equipar.')
   const u=new URL(location.href);u.searchParams.delete('stripe_session');history.replaceState(null,'',u.pathname+u.search+u.hash)
   $('#shop-confirm').hidden=true
  }else if(new URL(result.url).origin==='https://checkout.stripe.com'){ location.assign(result.url);return }
  else throw Error('Checkout indisponível.')
 }catch(err){
  if(mode==='shop'&&dialog.open)text('shop-stripe-status',confirm?(err.message||'Pagamento não confirmado.')+' Se você já pagou, não pague novamente.':err.message||'Checkout indisponível.')
 }finally{checkoutBusy=false;if(mode==='shop'&&dialog.open)paintShop(state)}
}
function paintShop(d){
 text('shop-balance','Ouro '+d.me.gold+' · Pontos '+(d.welcome?.points??0)+' · Cristais '+d.me.crystals)
 if(shopPending&&d.shop?.lastOrder?.id===shopPending.id){
  text('shop-receipt',d.shop.lastOrder.message);shopPending=null
 }else if(shopPending&&Date.now()-shopPending.time>10000){
  text('shop-receipt','Confira seu saldo e inventário antes de tentar novamente.');shopPending=null
 }
 for(const [id,{button,item}] of shopRows){
  const balance=item.currency==='gold'?d.me.gold:(d.welcome?.points??0)
  const owned=d.shop?.items.includes(id)
  const equipped=d.shop?.equipped===id
  button.textContent=owned?(equipped?'Remover':'Equipar'):'Comprar · '+item.price+' '+(item.currency==='gold'?'ouro':'pontos')
  button.disabled=!!shopPending||(!owned&&balance<item.price)
  if(item.currency==='stripe'&&!owned){button.textContent='Incluído no pacote';button.disabled=true}
 }
 const premiumButton=$('#shop-stripe')
 if(premiumButton){
  const hasPremium=d.shop?.items.includes('moonRing')
  premiumButton.disabled=checkoutBusy||!d.shop?.checkout||hasPremium
  premiumButton.textContent=hasPremium?'Pacote adquirido':d.shop?.checkout?'Comprar pela Stripe · R$ 30,00':'Stripe indisponível'
 }
}
function openShop(){
 if(!state)return
 if(dialog.open)dialog.close()
 open('shop','Loja da Vila','<p id="shop-balance"></p><p class="shop-note">Use ouro e pontos nos itens do jogo. O pacote opcional abaixo custa dinheiro real.</p><div id="shop-items" class="shop-items"></div><p id="shop-receipt" role="status" aria-live="polite"></p><section class="shop-premium"><h3>Pacote de Auras · R$ 30,00</h3><p>Aura Lunar + Aura Brasa. Compra única, sem assinatura nem vantagem em combate.</p><p>O pacote fica na sua conta e aparece em qualquer aparelho em que você entrar. Guarde o recibo da Stripe.</p><button id="shop-stripe" type="button">Comprar pela Stripe · R$ 30,00</button> <button id="shop-confirm" type="button" hidden>Verificar pagamento</button><p id="shop-stripe-status" role="status"></p></section>')
 shopRows.clear()
 btn('shop-stripe',()=>stripeShop());btn('shop-confirm',()=>stripeShop(true));$('#shop-confirm').hidden=!checkoutSession||!new URL(location.href).searchParams.has('stripe_session')
 for(const [title,kind] of [['Cristais de vínculo','supply'],['Visuais do guardião','cosmetic']]){
  const h=document.createElement('h3');h.textContent=title;$('#shop-items').append(h)
  for(const [id,item] of Object.entries(world.shop??{})){
   if(item.type!==kind)continue
   const card=document.createElement('article'),title=document.createElement('strong'),details=document.createElement('p'),button=document.createElement('button')
   title.textContent=item.name;details.textContent=item.detail;button.type='button'
   button.onclick=()=>{
    if(shopPending||queue.length>=5)return
    const order=crypto.randomUUID(),owned=state.shop?.items.includes(id)
    shopPending={id:order,time:Date.now()}
    send('shop',{id,order,op:owned?'equip':'buy'})
    text('shop-receipt','Confirmando no servidor…');paintShop(state)
   }
   card.append(title,details,button);$('#shop-items').append(card);shopRows.set(id,{button,item})
  }
 }
 paintShop(state)
}
btn('shop',openShop)
btn('bag',()=>{
 if(!state)return
 let p=state.me
 open('bag','Equipe e mochila','<p>'+(p.mission?'Primeiro vínculo concluído':'Primeiro vínculo · '+Math.min(3,p.wins)+'/3 vitórias, '+Math.min(1,p.catches)+'/1 captura')+'</p><p>'+p.xp+' / '+p.level*40+' XP · '+Math.floor(p.energy)+' de energia<br>'+(p.level>=3?'Forma astral ativa · +4 de ataque':'Evolução astral no nível 3')+'</p><div id="list"></div><p>'+p.gold+' ouro · '+p.crystals+' cristais de vínculo</p><button id="open-shop">Abrir loja</button> <button id="home">Voltar à vila e curar</button>')
 world.names.forEach((name,i)=>{
  let el=document.createElement('button')
  el.disabled=!p.owned.includes(i);el.textContent=(p.active===i?'✦ ':'')+name+' · '+world.elements[i]
  el.style.color=colors[i];el.onclick=()=>{send('pick',i);dialog.close()};$('#list').append(el)
 })
 btn('open-shop',openShop)
 btn('home',()=>{send('home');dialog.close()})
})
const climateName={clear:'☀ Céu limpo',mist:'≋ Neblina',rain:'☂ Chuva',golden:'◒ Fim de tarde',night:'☾ Noite'}
const liveNames={pvp:'Arena PvP',race:'Corrida da Vila',invasion:'Invasão das Marés'}
const liveStates={idle:'Disponível',queued:'Procurando adversário',duel:'Duelo em andamento',won:'Vitória',lost:'Derrota',draw:'Empate',racing:'Corrida em andamento',finished:'Corrida concluída',invading:'Invasão em andamento',defeated:'Você foi derrotado',complete:'Invasão concluída'}
const liveActions={liveJoin:'Participar',liveLeave:'Sair',liveStrike:'Atacar',liveGuard:'Defender'}
const bestTime=n=>Number.isFinite(n)?Number(n).toFixed(1)+' s':'—'
const localTime=n=>Number.isFinite(n)?new Date(n*1000).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—'
function liveHud(e){
 if(!e)return ''
 if(e.status==='racing')return 'Corrida · siga o ponto rosa'
 if(e.status==='duel')return 'PvP · '+e.pvp.hp+' PV'
 if(e.status==='invading')return 'Invasão · siga o ponto rosa'
 if(e.status==='queued')return 'Arena · na fila'
 return ''
}
let liveButtons=''
function paintLive(e){
 if(!e)return
 text('live-title',e.active?liveNames[e.active.kind]:'Intervalo entre eventos')
 text('live-prime',e.prime?(e.prime.active?'★ Hora Nobre agora · corrida e invasão pagam '+e.prime.rate+'× até '+localTime(e.prime.ends)+'.':'★ Hora Nobre · prêmios '+e.prime.rate+'× das '+localTime(e.prime.starts)+' às '+localTime(e.prime.ends)+' no seu horário.'):'')
 text('live-next',e.next?'Próximo: '+liveNames[e.next.kind]+' às '+localTime(e.next.starts)+' no seu horário.':'')
 const m=e.pvp,rr=e.race,h=e.invasion
 let detail=e.active?liveStates[e.status]||'':''
 if(m)detail+=' · '+m.opponent+' · seus PV '+m.hp+' / '+m.maxHp+' · oponente '+m.opponentHp+' PV.'
 if(rr&&e.status==='racing')detail+=' · Siga o marcador rosa no mapa. Próximo ponto: '+Math.min(rr.checkpoint+1,rr.total)+' de '+rr.total+'.'
 if(rr&&e.status==='idle'&&!rr.nearStart)detail+=' · Vá até o ponto rosa, na entrada da vila, para largar.'
 if(rr&&e.status==='finished')detail+=' · '+bestTime(rr.result??rr.elapsed)
 if(h)detail+=' · '+h.name+' ('+h.hp+'/'+h.maxHp+' PV) · resistência '+h.life+'/'+h.maxLife+'. Aproxime-se do marcador.'
 text('live-detail',detail)
 const actions=e.actions.filter(a=>a!=='liveJoin'||(!rr||rr.nearStart)&&(!h||h.nearby))
 const sig=actions.join(',')

 if(sig===liveButtons)return
 liveButtons=sig
 const box=$('#live-controls');box.replaceChildren()
 for(const a of actions){
  if(!Object.hasOwn(liveActions,a))continue
  const b=document.createElement('button');b.textContent=liveActions[a]
  b.onclick=()=>{send(a);if((a==='liveJoin'&&e.active?.kind!=='pvp')||a==='liveLeave')dialog.close()}
  box.append(b)
 }
}
function paintVillage(d){
 text('village-weather',climateName[d.weather?.id]||'')
 const w=d.welcome
 text('village-vip',w?.vip?(w.kit?'Conjunto da Aurora ativo: +'+w.kit.attack+' de ataque e +'+Math.round(w.kit.bonus*100)+'% de XP e ouro contra criaturas. ':'')+'VIP de boas-vindas até '+new Date(w.vipUntil*1000).toLocaleString('pt-BR')+'. Sem cobrança automática.':'VIP de boas-vindas: 48 horas para novos guardiões, sem cobrança.')
 text('village-points',(w?.points??0)+' pontos cosméticos disponíveis')
 for(const [id,price,label] of [['aurora',250,'Aura da Aurora'],['tides',500,'Insígnia das Marés']]){
  const el=$('#cosmetic-'+id)
  const owned=w?.items.includes(id)
  el.disabled=!owned&&(w?.points??0)<price
  el.textContent=label+' · '+(w?.equipped===id?'Remover':owned?'Equipar':price+' pontos')
 }
}
async function villagePanel(){
 if(dialog.open)dialog.close()
 open('village','Mural da Vila','<p id="village-weather"></p><p id="village-vip"></p><p id="village-points"></p><button id="cosmetic-aurora"></button> <button id="cosmetic-tides"></button><p><a style="color:#ffdc94" href="/aurora/convites.html">Convites e ranking • Brasil ↗</a></p><div id="village-news" class="vila-news"></div>')
 btn('cosmetic-aurora',()=>send('cosmetic','aurora'));btn('cosmetic-tides',()=>send('cosmetic','tides'))
 if(state)paintVillage(state)
 try{
  const result=await fetch('/aurora/news')
  if(!result.ok)throw Error('Mural')
  const news=await result.json(),box=$('#village-news')
  if(!box||!dialog.open||mode!=='village')return
  for(const post of news.posts){
   const h=document.createElement('h3'),p=document.createElement('p')
   h.textContent=post.title;p.textContent=post.text;box.append(h,p)
  }
 }catch{const box=$('#village-news');if(box)box.textContent='Notícias indisponíveis agora. Tente de novo em instantes.'}
}
const eventNames={guardians:'Guardiões da Vila',bonds:'Festival dos Vínculos',patrol:'Patrulha das Marés'}
function paintEvent(e,t){
 if(!e)return
 const remaining=Math.max(0,Math.ceil((e.ends-t)/3600))
 text('event-name',eventNames[e.id]||'Desafio da semana')
 text('event-goal',(e.type==='capture'?'Capture ':'Vença ')+e.goal+(e.type==='capture'?' criaturas':' batalhas')+' nesta semana.')
 text('event-progress',e.done?'Concluído · prêmio recebido':e.count+' / '+e.goal+' concluídos')
 text('event-award',e.gold+' ouro · '+e.xp+' XP · '+e.crystals+' cristais')
 text('event-time','Troca em '+Math.floor(remaining/24)+' d '+(remaining%24)+' h · segunda-feira, 00h UTC')
}
btn('events',()=>{
 if(!state?.event)return
 liveButtons=''
 open('events','Eventos da Vila','<div class="vila-live"><strong id="live-title"></strong><p id="live-detail"></p><p id="live-next"></p><p id="live-prime"></p><div id="live-controls"></div></div><h3 id="event-name"></h3><p id="event-goal"></p><p><strong id="event-progress"></strong></p><p id="event-award"></p><p id="event-time"></p><p>O prêmio virtual é creditado ao alcançar a meta.</p><button id="open-village">Mural, VIP e visuais</button> <a href="/#eventos">Ver calendário no site</a>'+groupLinks)
 btn('open-village',villagePanel)
 paintEvent(state.event,state.time);paintLive(state.liveEvent)
})
btn('chat',()=>{
 open('chat','Chat da vila','<p id="log"></p><form class="row"><input placeholder="Mensagem" maxlength="100" required><button>Enviar</button></form>'+groupLinks)
 $('form').onsubmit=e=>{e.preventDefault();send('chat',$('input').value);$('input').value=''}
})
const q=localStorage.emQualityV2??'auto';quality(q)
btn('prefs',()=>{
 open('prefs','Murilo Arts · Vila Aurora','<p>Nome do guardião (fora de combate)</p><form class="row"><input maxlength="16" required><button>Salvar</button></form><p>Qualidade gráfica</p><select><option value="auto">Automática (recomendada)</option><option value="0">Leve</option><option value="1">Média</option><option value="2">Alta</option><option value="3">Ultra</option></select><p>Volume dos efeitos</p><input id="vol" type="range" min="0" max=".4" step=".01"><p>Progresso salvo na sua conta. Até 24 h de coleta offline.</p><p>WASD · Mover<br>Espaço · Atacar<br>Q · Magia　 E · Vínculo<br>Shift · Esquiva　 F · AUTO</p><a style="color:#ffdb91" href="/privacidade">Privacidade</a><p><button id="sign-out" type="button">Sair da conta</button></p>')
 btn('sign-out',signOut)
 $('input').value=state?.me.name||''
 $('form').onsubmit=e=>{e.preventDefault();send('name',$('input').value);dialog.close()}
 $('select').value=localStorage.emQualityV2??'auto'
 $('select').onchange=e=>quality(localStorage.emQualityV2=e.target.value)
 $('#vol').value=volume;$('#vol').oninput=e=>{volume=+e.target.value;localStorage.emAudio=volume;sound()}
})
async function sync(){
 if(syncBusy)return
 syncBusy=true
 const {x,z}=movement()
 try{
  const cmd=queue.shift()
  let res=await fetch('/aurora/sync',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(6000),
   body:JSON.stringify({token,npcVersion:state?.npcVersion,...window.maBr,x,z,...cmd})})
  if(res.status===401){if(cmd)queue.unshift(cmd);openGate();return}
  if(!res.ok)throw Error(res.status)
  let d=await res.json();syncFailed=false
  if(!Array.isArray(d.npcs))d.npcs=d.npcVersion===state?.npcVersion?state?.npcs||[]:[]
  // The guest save now belongs to the account, so this browser no longer needs its key.
  if(token){token=undefined;localStorage.removeItem('auroraToken')}
  paint(d,cmd?.action)
  if(openShopOnSync){openShopOnSync=false;openShop();if(checkoutSession)stripeShop(true)}
 }catch(e){if(!syncFailed)console.error(e);text('status','Reconectando…');syncFailed=true}
 finally{
  syncBusy=false
  if(locked)return
  const p=state?.me,live=state?.liveEvent?.status
  syncTimer=setTimeout(sync,delay({hidden:document.hidden,failed:syncFailed,commands:queue.length>0,moving:movement().active,combat:!!p?.battle,auto:p?.auto,duel:live==='queued'||live==='duel'||live==='invading'}))
 }
}
sync()
