'use strict'
const path='/admin/vila-aurora'
const directory=[["República Indie","https://discord.com/servers/1196079349993046048","Divulgação","br001"],["Cafeteria Indie! ☕","https://discord.com/servers/1148426558613241886","Divulgação","br002"],["Glitch Brasil","https://discord.com/servers/glitch-brasil-1451349139651694594","Indie e criação","br003"],["Divulgue Tudo | Brasil","https://discord.com/servers/divulgue-tudo-571815024255959041","Divulgação","br004"],["EXP Divulgações","https://discord.com/servers/-exp-divulgacoes-524949199444377612","Divulgação","br005"],["EB Crazy Community 🇧🇷","https://discord.com/servers/community-eb-crazy--1108581395506397216","Outros jogos","br006"],["FlyFF Brasil","https://discord.com/servers/628259077964955659","RPG e aventura","br007"],["Discord do Camaleão 🦎🌈","https://discord.com/servers/622226652113534996","RPG e aventura","br008"],["Pixelmon Brasil Oficial ©","https://discord.com/servers/478961632236666881","RPG e aventura","br010"],["Brasil Poké Drink","https://discord.com/servers/942652730382647310","RPG e aventura","br011"],["Pokéverse ✦ 🍃 Winds & Waves 🌊","https://discord.com/servers/832053098275930194","RPG e aventura","br012"],["PLANETA COBBLEMON","https://discord.com/servers/1189996447970644050","RPG e aventura","br013"],["XY • PokeMMO","https://discord.com/servers/806559386008813569","RPG e aventura","br014"],["Colisão Cobblemon","https://discord.com/servers/colisao-cobblemon-1458312428050976871","RPG e aventura","br015"],["Jornadas Cobblemon","https://discord.com/servers/1110036486700670978","RPG e aventura","br016"],["CTRL ALT","https://discord.com/servers/ctrl-alt-364822915470065664","Indie e criação","br017"],["Double Dash Studios","https://discord.com/servers/301155224675155968","Indie e criação","br018"],["Roblox Studio BR","https://discord.com/servers/roblox-studio-br-1361477259256660049","Indie e criação","br020"],["WHIMSICALSTUDIO.com.br","https://discord.com/servers/whimsical-studio-roblox-studio-7k-1356036356857659543","Indie e criação","br022"],["Vaca Roxa","https://discord.com/servers/vaca-roxa-331222714431963136","Indie e criação","br023"],["Genshin Impact Brasil | Teyvat Universe 🪐","https://discord.com/servers/genshin-impact-brasil-or-teyvat-universe-748720691645251716","RPG e aventura","br027"],["Frota Crux (Genshin Brasil)","https://discord.com/servers/539256750184988722","RPG e aventura","br028"],["Odinzada","https://discord.com/servers/odinzada-712855183604056165","RPG e aventura","br029"],["Deluxy","https://discord.com/servers/deluxycall-247-amizades-conversar-brasil-jogos-1281735126367338497","Variedades","br031"],["Animes Paradise Brasil","https://discord.com/servers/872962755538350110","Variedades","br034"],["Dados Brasil","https://discord.com/servers/d-d-brasil-rpg-1029702313490776097","RPG e aventura","br036"],["Taverna do Taiga","https://discord.com/servers/1271281692262404118","Variedades","br037"],["Reino do Céu","https://discord.com/servers/reino-do-ceu-or-animes-and-jogos-or-tag---1058525884279177267","Variedades","br038"],["SANTUÁRIO","https://discord.com/servers/santuario-1336850090400415846","Outros jogos","br039"],["Oroboros Brasil","https://discord.com/servers/oroboros-brasil-or-valheim-or-enshrouded-or-989687936012394497","Outros jogos","br041"],["Spot Games | Minecraft Brasil","https://discord.com/servers/835179730004082779","Outros jogos","br046"],["Minezinho | Minecraft Brasil","https://discord.com/servers/1243841809172664321","Outros jogos","br047"],["Minecraft Brasil","https://discord.com/servers/870126035553902742","Outros jogos","br048"],["D4RKK COMMUNITY | Official ✔","https://discord.com/servers/753625749180776519","Outros jogos","br049"],["BrasilCraft","https://discord.com/servers/brasilcraft-405788483920199681","Outros jogos","br050"],["Vamos Jogar Minecraft?!?","https://discord.com/servers/1121464803941171270","Outros jogos","br051"],["NerdZone ⛏","https://discord.com/servers/1255584318500241500","Outros jogos","br052"],["Golden House • Roblox","https://discord.com/servers/anime-station-832509216895926314","Outros jogos","br054"],["Roblox Brasil | Comunidade🏻","https://discord.com/servers/roblox-brasil-1262594253331365929","Outros jogos","br055"],["Roblox Brasil | GTA 6 Brasil","https://discord.com/servers/roblox-brasil-blox-fruits-grow-a-garden-brainrot-1245963987225546753","Outros jogos","br056"],["LEAGUE of Hu3BR","https://discord.com/servers/524951730534744076","Outros jogos","br057"],["Comunidade Valorant BR","https://discord.com/servers/708719358704222298","Outros jogos","br058"],["BRALORANT - VALORANT BR","https://discord.com/servers/1166125893094232125","Outros jogos","br059"],["VALORANT - BR","https://discord.com/servers/valorant-br-701867552946782260","Outros jogos","br060"],["VDC Community | VAVA DOS CRIA・VALORANT","https://discord.com/servers/927348475086127164","Outros jogos","br061"],["🔨 Forja do E-sport (BR)","https://discord.com/servers/348485645091602432","Outros jogos","br062"],["Mentora.gg","https://discord.com/servers/mentoragg-899809622112739359","Outros jogos","br063"],["Nintendo Brasil Online","https://discord.com/servers/nintendo-brasil-online-453039479108927499","Variedades","br065"],["🇧🇷 Crossing & Coffee ☕","https://discord.com/servers/953320294595063828","Variedades","br066"],["Driscord Brasil™ 🍪","https://discord.com/servers/320705589049163776","Variedades","br067"],["Final Fantasy XIV Brasil","https://discord.com/servers/329043063500701696","RPG e aventura","br068"],["Alpha Force BR - 2026","https://discord.com/servers/alpha-force-br-2026-900878630882779156","RPG e aventura","br069"],["Wuthering Waves Brasil","https://discord.com/servers/wuthering-waves-brasil-1195047856717955162","RPG e aventura","br070"],["SUNVOID | Zenless Zone Zero","https://discord.com/servers/sunvoid-zenless-zone-zero-1305971961981042789","RPG e aventura","br071"],["Mut Wut","https://discord.com/servers/mut-wut-ren-1330479704007905360","Outros jogos","br072"],["ARAM BRASIL","https://discord.com/servers/410485105367318538","Outros jogos","br073"],["LOUD","https://discord.com/servers/loud-550143369184280607","Outros jogos","br074"],["GTA Online Brasil","https://discord.com/servers/gta-online-brasil-1196832109340405830","Outros jogos","br075"],["BVBSERVER.COM","https://discord.com/servers/bvbserver-com-562405062534496334","Outros jogos","br076"],["Terraria Brasil - O começo da Jornada","https://discord.com/servers/855128192364838932","Outros jogos","br077"],["DERPONCE","https://discord.com/servers/376174829486735360","Outros jogos","br078"],["Overwatch Brasil","https://discord.com/servers/overwatch-brasil-1212930914842181693","Outros jogos","br079"],["Warframe Brasil","https://discord.com/servers/148763228699230209","Outros jogos","br080"],["Soulframe Brasil","https://discord.com/servers/soulframe-brasil-1283927164768616509","RPG e aventura","br081"],["Clash of Clans Brasil","https://discord.com/servers/311142888836694016","Outros jogos","br082"],["Clash Royale Brasil","https://discord.com/servers/clash-royale-brasil-356942472628142081","Outros jogos","br083"],["Elden Ring & Nightreign Brasil","https://discord.com/servers/elden-ring-brasil-nightreigndark-souls-24-1164010856078659634","RPG e aventura","br084"],["Monster Hunter Brasil","https://discord.com/servers/406431387756003329","RPG e aventura","br085"],["AIZEN OFC | Free Fire Brasil","https://discord.com/servers/aizen-ofc-888540650851663884","Outros jogos","br086"],["Dead by Daylight Brasil","https://discord.com/servers/dead-by-daylight-brasil-242729925826707458","Outros jogos","br087"],["Diablo Brasil","https://discord.com/servers/702567305913172028","RPG e aventura","br089"],["Albion Online Brasil","https://discord.com/servers/albion-online-brasil-1148957744842416221","RPG e aventura","br090"],["Blox Fruits Brasil | ITS","https://discord.com/servers/its-a-trap-801894798641332254","Outros jogos","br091"],["Steam BRASIL","https://discord.me/steambrasil","Variedades","br092"],["Jeni & Amigos 💜 | Roblox Brasil","https://discord.me/jenibr","Outros jogos","br093"],["CHECKPOINT BRASIL","https://discord.me/9wacz4zux","Variedades","br095"],["ALL GAMES BRASIL","https://discord.me/allgamesbrasil","Variedades","br096"],["Galera Gamer Brasil","https://discord.me/ggbr","Variedades","br097"],["ARENA","https://discord.me/glock1ngx","Outros jogos","br098"],["❖ Gamers De Playstation Brasil ❖","https://discord.me/qq75hr8hyy","Variedades","br100"],["Strelar Discord Brasil","https://discord.me/discordbrasil","Variedades","br101"],["Just click🎯 (GD BRASIL)","https://discord.me/justclick","Outros jogos","br103"],["Gamers Brasil","https://discord.me/gamersbrasill","Variedades","br105"],["NOIZJOGADETUDO","https://discord.me/noizjogadetudo","Variedades","br106"],["Cyberpunk 2077 Brasil","https://discord.me/7nn3mnwffw","RPG e aventura","br107"],["TBE - Tropa Brasileira na Europa","https://discord.me/tbe","Variedades","br108"],["Macaquitos Brasilenõs 🐒","https://discord.me/macaquitosbr","Variedades","br109"],["Parsec Brasil","https://discord.me/parsecbrasil","Variedades","br116"],["Castor Creations","https://discord.me/hsfd2pnbgp","Indie e criação","br117"],["TTS Brasil","https://discord.me/ttsbrasil","Variedades","br118"],["§moking §nakes・Brasil・Jogos・WW2","https://discord.me/heroesandgenerals","Outros jogos","br119"],["soulslike brasil","https://discord.me/vanyt","RPG e aventura","br120"],["Vice City Brasil","https://discord.me/vicecitybrasil","Outros jogos","br122"],["Roblox BR | Brazilian Community","https://discord.me/roblox-br","Outros jogos","br124"],["AMONG-US BRASIL","https://discord.me/castellano","Outros jogos","br125"],["Comunidade Battlefield Brasil","https://discord.me/spqwzfbngk","Outros jogos","br126"],["Valorant BRASIL","https://discord.me/valorantbrasilpro","Outros jogos","br127"],["Synth Esports","https://discord.me/synthesports","Outros jogos","br128"],["Renascer Brasil RPG - GTA","https://discord.me/renascerbrasilrpg","RPG e aventura","br130"],["♈ Lost Ark Brasil ♈","https://discord.me/8fnrd","RPG e aventura","br132"]]
const paths=new Set([path,path+'/radar',path+'/publicacao',path+'/canais',path+'/dados',path+'/estilo.css',path+'/painel.js'])
const live=require('./live-events.cjs')
const village=require('./village.cjs')
const {current}=require('./events.cjs')
const headers={
 'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow',
 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
}
const html=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Painel privado da Vila Aurora</title><link rel="stylesheet" href="${path}/estilo.css"><script defer src="${path}/painel.js"></script><body><main>
<header><p>ETERNAL MONSTERS ONLINE</p><h1>Painel da Vila Aurora</h1><p>Área privada do administrador · Murilo Arts</p></header>
<form id="entrar" hidden><label for="senha">Senha de administrador</label><input id="senha" type="password" autocomplete="current-password" maxlength="256" required><button>Entrar</button></form>
<p id="mensagem" role="status">Conferindo a sessão…</p>
<section id="painel" hidden><nav><button id="atualizar" type="button">Atualizar agora</button><button id="sair" type="button">Sair</button></nav><section id="radar"><small>DIVULGAÇÃO • BRASIL</small><h2>Buscar jogadores</h2>
<p id="radState" role="status">Consultando…</p>
<button type="button" id="radStart">Ligar divulgação</button> <button type="button" id="radStop">Pausar tudo</button>
<p id="radInfo"></p><small>Busca no Bluesky a cada 30 minutos. Revise as sugestões antes de responder. A busca automática do Reddit exige aprovação da plataforma. A tarefa do Facebook consulta a permissão a cada rodada de 2h30 e depende da sessão e das regras dos grupos.</small>
<details><summary>Conectar contas e canais</summary>
<p>Envios entre 19h e 20h de Brasília, com a divulgação ligada. Até uma publicação diária por destino (Reddit: uma por semana em comunidade autorizada). Credenciais de aplicativos salvas de forma criptografada. Salvar substitui a conexão da mesma plataforma. Nenhum campo aceita sua senha pessoal do Facebook ou Reddit.</p>
<form id="radForm"><label>Plataforma <select id="radKind"><option value="discord">Discord</option><option value="telegram">Telegram</option><option value="facebook">Facebook • Página</option><option value="bluesky">Bluesky</option><option value="reddit">Reddit • API aprovada</option></select></label>
<label id="radD">URL do webhook do canal<input type="password" id="radHook" autocomplete="off" placeholder="https://discord.com/api/webhooks/…"></label>
<div id="radT" hidden><label>Token do bot<input type="password" autocomplete="off" id="radToken"></label><label>Canal do bot com permissão de publicar<input id="radChat" placeholder="@meucanal ou -100…"></label></div>
<div id="radF" hidden><p><a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">Abrir Facebook e entrar</a><a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener noreferrer">Obter token de Página (Graph API)</a> A Página deve permitir criação de conteúdo. O token precisa de pages_manage_posts e pages_read_engagement.</p><label>ID da Página<input id="radPage" inputmode="numeric" autocomplete="off"></label><label>Token de acesso da Página<input id="radAccess" type="password" autocomplete="off"></label><small>O acesso por token serve para Páginas. A divulgação em grupos continua pela tarefa existente e respeita a sessão do Facebook.</small></div>
<div id="radB" hidden><p><a href="https://bsky.app/settings/app-passwords" target="_blank" rel="noopener noreferrer">Entrar no Bluesky e criar senha de aplicativo</a></p><label>Usuário Bluesky (ex.: murilo.bsky.social)<input id="radHandle" autocomplete="off"></label><label>Senha exclusiva de aplicativo<input id="radAppPassword" type="password" autocomplete="off"></label></div>
<div id="radR" hidden><p><a href="https://www.reddit.com/login/" target="_blank" rel="noopener noreferrer">Entrar no Reddit</a><a href="https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy" target="_blank" rel="noopener noreferrer">Como obter aprovação para integração externa</a> Só configure após obter permissão explícita do Reddit para publicar por API externa e da moderação da comunidade. Use as credenciais OAuth do aplicativo autorizado (escopo submit). Uma comunidade por conexão.</p><label>Nome da comunidade sem r/<input id="radSub" autocomplete="off"></label><label>Client ID<input id="radClientId" autocomplete="off"></label><label>Client secret<input id="radSecret" type="password" autocomplete="off"></label><label>Refresh token OAuth<input id="radRefresh" type="password" autocomplete="off"></label><label><input type="checkbox" id="radApproved"> O Reddit aprovou explicitamente esta integração externa e o aplicativo está registrado.</label></div>
<label><input required type="checkbox" id="radAuth"> Administro este destino ou tenho permissão para os envios na frequência indicada.</label>
<button>Salvar canal</button></form></details>
<p><a href="https://www.facebook.com/groups/feed/" target="_blank" rel="noopener noreferrer">Abrir meus grupos no Facebook</a> <a href="https://www.reddit.com/search/?q=mmorpg%20recomenda%C3%A7%C3%A3o&amp;sort=new" target="_blank" rel="noopener noreferrer">Buscar pedidos de MMORPG no Reddit</a></p>
<div id="radChannels"></div><p id="radMsg" role="status"></p>
<h3>Pedidos dos últimos 7 dias</h3><div id="radPosts"></div>
<h3>Resultados por origem</h3><small>Visitas de hoje por navegador e novos perfis acumulados desde o início da medição. O primeiro acesso do dia define a origem.</small><div id="radStats"></div>
<details><summary>Últimos envios das plataformas</summary><div id="radLog"></div></details></section>
<dl>
<div><dt>Jogadores reais online</dt><dd id="online">—</dd><small>Sessões de jogadores nos últimos 30 segundos; não incluem NPCs.</small></div>
<div><dt>NPCs ativos</dt><dd id="npcs">—</dd><small>Guardiões controlados pelo servidor.</small></div>
<div><dt>Total de personagens online</dt><dd id="total">—</dd><small>Jogadores conectados + NPCs ativos.</small></div>
<div><dt>Guardiões salvos</dt><dd id="guardians">—</dd><small>Guardiões salvos, incluindo os de convidado antigos.</small></div>
<div><dt>Jogaram nas últimas 24 h</dt><dd id="day">—</dd></div>
<div><dt>Jogaram nos últimos 7 dias</dt><dd id="week">—</dd></div>
<div><dt>Batalhas registradas</dt><dd id="battles">—</dd><small>Inclui capturas que encerraram batalhas.</small></div>
<div><dt>Capturas registradas</dt><dd id="captures">—</dd></div>
<div><dt>Campanhas concluídas</dt><dd id="stories">—</dd></div>
<div><dt>Contas cadastradas no site</dt><dd id="accounts">—</dd><small>Contas do Murilo Arts, separadas dos guardiões da vila.</small></div>
</dl><details open><summary>Jogadores reais conectados</summary><ul id="online-list"></ul></details><details><summary>NPCs ativos e atividades</summary><ul id="npc-list"></ul></details><h2>Atividade da vila</h2><p id="agenda"></p><p id="clima"></p><p id="semanal"></p><small id="hora"></small><details id="br"><summary>Divulgação • 100 comunidades</summary><p>Lista de pesquisa. Cada link abre uma comunidade ou diretório. Verifique as regras e a sala permitida antes de divulgar. Nenhum envio é feito por esta lista.</p><input type="search" id="buscar" placeholder="Buscar comunidade" aria-label="Buscar comunidade"><select id="filtro" aria-label="Tema"><option value="">Todos os temas</option><option>Divulgação</option><option>Indie e criação</option><option>RPG e aventura</option><option>Variedades</option><option>Outros jogos</option></select><p id="brstatus" role="status"></p><div id="brlist"></div></details></section></main></body></html>`
const css=`#radar{background:#152821;border:1px solid #456856;padding:clamp(12px,3vw,24px);margin:18px 0;border-radius:20px;overflow-wrap:anywhere}#radar article{padding:16px;margin:12px 0;border-radius:14px;background:#223c32}#radar a{color:#c1f3ce;display:block;margin:10px 0}#radar textarea{width:100%;min-height:145px;font:inherit;border-radius:10px;padding:10px}#radar label{display:block;margin:14px 0}#radar input:not([type=checkbox]){width:100%}#radar input[type=checkbox]{width:auto}#radar button{margin:5px 6px 5px 0}#radar #radStop{color:#ffe7c0;background:#59392a}*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:#101c18;color:#f4f3e8;font:1rem system-ui;line-height:1.55}main{max-width:980px;margin:auto;padding:clamp(20px,5vw,60px)}header>p:first-child{color:#ddcf9f;letter-spacing:.13em;font-weight:700}h1{font-size:clamp(1.9rem,6vw,3rem);margin:.1em 0;line-height:1.12}header>p,small{color:#c6d3c9}form,nav{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:24px 0}form label{width:100%;font-weight:600}input,button{font:inherit;border:1px solid #536e59;border-radius:12px;padding:10px 14px}input{background:#263a30;color:white;max-width:100%}button{background:#e8d5a5;color:#18241d;font-weight:700;cursor:pointer}button:disabled{opacity:.55}button:focus-visible,input:focus-visible{outline:2px solid #fff2c2;outline-offset:3px}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:12px}dl>div{background:#1b2c24;border:1px solid #3c574a;border-radius:15px;padding:15px}dd{font-size:2rem;margin:0;font-weight:750;color:#b8e3cc}p[role=status]{color:#ffdc9e}h2{margin-bottom:4px}details{margin-top:24px}summary{cursor:pointer;font-size:1.2rem;font-weight:bold;color:#ffdc9e}#brlist article{margin:10px 0;padding:16px;background:#1b2c24;border-radius:16px;overflow-wrap:anywhere}#brlist a{color:#b8e3cc;display:block;font-weight:bold}#brlist small{display:block;margin:6px 0}#brlist button,select{font:inherit;border:0;border-radius:9px;padding:9px;margin:6px 6px 0 0}#brlist button{font-size:.9rem}#brlist textarea{width:100%;min-height:130px;font:inherit}`
const js=`'use strict';
const q=id=>document.getElementById(id),root=${JSON.stringify(path)};
const numbers=['online','npcs','total','guardians','day','week','battles','captures','stories','accounts'];
const counts=new Intl.NumberFormat('pt-BR'),local=new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});
const names={pvp:'Arena PvP',race:'Corrida da Vila',invasion:'Invasão das Marés'};
const climates={clear:'Céu limpo',mist:'Neblina',rain:'Chuva',golden:'Fim de tarde',night:'Noite'};
const weekly={guardians:'Guardiões da Vila',bonds:'Festival dos Vínculos',patrol:'Patrulha das Marés'};
let timer,busy=false,generation=0;
function notice(message){q('mensagem').textContent=message}
function lock(message){q('painel').hidden=true;q('entrar').hidden=false;notice(message)}
async function call(url,body){
 const opts=body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
 const r=await fetch(url,opts), j=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(j.erro||'Não foi possível carregar agora.'),{status:r.status});return j;
}
function prospectUI(){
 let busy=false,version=0,previous=''
 const add=(box,tag,text)=>{const n=document.createElement(tag);n.textContent=text;box.append(n);return n}
 const btn=(box,label,cb)=>{const b=add(box,'button',label);b.type='button';b.onclick=cb}
 function show(r){
  q('radState').textContent=(r.on?'Ligado':'Busca pausada')+' · Facebook '+(r.facebook?'permitido':'pausado')+' · '+r.channels.length+' conexão(ões) salva(s)'
  q('radStart').disabled=r.on;q('radStop').disabled=!r.facebook&&!r.on
  q('radInfo').textContent=(r.running?'Buscando…':r.scan?'Última busca às '+local.format(r.scan)+' de Brasília':'Sem busca ainda')+' · '+r.sources.join(' / ')
  const list=q('radChannels');list.replaceChildren()
  for(const name of r.channels)btn(list,'Desconectar '+name,()=>{if(confirm('Desconectar '+name+'?'))refresh({action:'remove',kind:name})})
  const stats=q('radStats'),log=q('radLog')
  stats.replaceChildren();log.replaceChildren()
  for(const x of r.stats)add(stats,'p',x.src+' · '+x.visits+' visitas hoje · '+x.players+' novos perfis acumulados')
  if(!r.stats.length)stats.textContent='Ainda sem visitas registradas.'
  for(const x of r.deliveries)add(log,'p',x.day+' · '+x.platform+' · '+({sent:'envio confirmado',failed:'falhou',pending:'sem confirmação'})[x.status])
  if(!r.deliveries.length)log.textContent='Sem envios registrados.'
  if(JSON.stringify(r.posts)===previous)return
  previous=JSON.stringify(r.posts)
  const posts=q('radPosts');posts.replaceChildren()
  if(!r.posts.length)posts.textContent='Nenhum pedido encontrado até agora.'
  for(const p of r.posts){
   const el=add(posts,'article','')
   add(el,'small',p.src+' · '+new Date(p.ts).toLocaleDateString('pt-BR'))
   const a=add(el,'a',p.title);a.href=p.url;a.target='_blank';a.rel='noopener noreferrer'
   const input=add(el,'textarea',p.draft);input.setAttribute('aria-label','Sugestão de resposta')
   btn(el,'Copiar resposta',async()=>{try{await navigator.clipboard.writeText(input.value);q('radMsg').textContent='Copiado.'}catch{input.select()}})
   btn(el,'Arquivar',()=>refresh({action:'hide',id:p.id}))
  }
 }
 async function refresh(body){
  if(busy&&body){q('radMsg').textContent='Aguarde a operação atual e tente novamente.';return}
  if(busy)return
  if(body)busy=true
  const v=++version,session=generation
  try{
   const r=await call(root+'/radar',body)
   if(session!==generation||v!==version)return
   show(r)
   if(body)q('radMsg').textContent=body.action==='connect'?'Conexão salva. O acesso será validado no primeiro envio; confira o histórico.':'Alteração salva.'
  }catch(e){if(e.status===401)lock('Entre novamente.');else q('radMsg').textContent=e.message}
  finally{if(body)busy=false}
 }
 q('radStart').onclick=()=>refresh({action:'start'})
 q('radStop').onclick=()=>refresh({action:'stop'})
 q('radKind').onchange=()=>{for(const [id,kind] of [['radD','discord'],['radT','telegram'],['radF','facebook'],['radB','bluesky'],['radR','reddit']])q(id).hidden=q('radKind').value!==kind}
 q('radForm').onsubmit=e=>{
  e.preventDefault()
  const x={action:'connect',kind:q('radKind').value,authorized:q('radAuth').checked,webhook:q('radHook').value.trim(),token:q('radToken').value.trim(),chat:q('radChat').value.trim()}
  const fields={facebook:{page:'radPage',access:'radAccess'},bluesky:{handle:'radHandle',appPassword:'radAppPassword'},reddit:{subreddit:'radSub',clientId:'radClientId',clientSecret:'radSecret',refreshToken:'radRefresh'}}
  for(const [key,id] of Object.entries(fields[x.kind]||{}))x[key]=q(id).value.trim()
  if(x.kind==='reddit')x.approved=q('radApproved').checked
  q('radForm').reset();q('radKind').onchange();refresh(x)
 }
 return refresh
}
const refreshRadar=prospectUI()
let directoryBR=[]
function showBR(){
 const box=q('brlist'),topic=q('filtro').value,find=q('buscar').value.toLowerCase().trim()
 box.replaceChildren()
 const rows=directoryBR.filter(([name,url,group])=>(!topic||group===topic)&&name.toLowerCase().includes(find))
 q('brstatus').textContent=rows.length+' comunidades • acesso e autorização a verificar'
 for(const [name,url,group,code] of rows){
  const card=document.createElement('article'),a=document.createElement('a'),caption=document.createElement('small')
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=name+' ↗'
  caption.textContent=group+' · '+(url.includes('discord.me/')?'Discord.me':'Discord')+' · '+code
  card.append(a,caption)
  const link='https://muriloarts.art/?utm_source=discord&utm_campaign='+code
  for(const [label,msg] of [['Copiar pedido','Olá, equipe da '+name+'! Posso apresentar meu RPG de navegador Eternal Monsters Online à comunidade? Qual sala e frequência vocês permitem?'],['Copiar convite','Oi, pessoal da '+name+'! Criei Eternal Monsters Online, um RPG gratuito de navegador com captura de criaturas, batalhas e eventos. Queria saber como foi a primeira batalha de vocês. Jogue aqui '+link]]){
   const b=document.createElement('button');b.textContent=label
   b.onclick=async()=>{try{await navigator.clipboard.writeText(msg);b.textContent='Copiado';setTimeout(()=>b.textContent=label,1800)}catch{const t=document.createElement('textarea');t.readOnly=true;t.value=msg;card.append(t);t.select()}}
   card.append(b)
  }
  box.append(card)
 }
}
q('buscar').oninput=q('filtro').onchange=showBR
q('br').ontoggle=async()=>{
 if(!q('br').open||directoryBR.length)return
 try{directoryBR=await call(root+'/canais');showBR()}catch{q('brstatus').textContent='Sessão indisponível. Entre novamente.'}
}
async function load(){
 if(busy)return;busy=true;clearTimeout(timer);const version=generation;
 try{
  const d=await call(root+'/dados');if(version!==generation)return;
  for(const key of numbers)q(key).textContent=Number.isFinite(d[key])?counts.format(d[key]):'—';
  const roles={online:'Explorando',hunt:'Treinando',patrol:'Patrulhando',rest:'Descansando',battle:'Batalhando'};
  for(const [id,rows] of [['online-list',d.players],['npc-list',d.bots]]){
   const list=q(id);list.replaceChildren();
   if(!rows?.length){const li=document.createElement('li');li.textContent='Nenhum no momento.';list.append(li)}
   for(const person of rows||[]){const li=document.createElement('li');li.textContent=person.name+' · Nv. '+person.level+' · '+(roles[person.role]||'Ativo')+(id==='npc-list'?' · '+person.wins+' vitórias · '+person.captures+' capturas':'');list.append(li)}
  }
  const {active,next}=d.schedule;
  q('agenda').textContent=(active?'Agora: '+names[active.kind]+'. ':'Entre eventos. ')+
   'Próximo: '+names[next.kind]+' às '+local.format(next.starts*1000)+' (Brasília).';
  q('clima').textContent='Clima: '+climates[d.weather.id]+'.';
  q('semanal').textContent='Desafio semanal: '+weekly[d.weekly.id]+'.';
  q('hora').textContent='Atualizado às '+local.format(d.now*1000)+' (Brasília). Atualização a cada 15 segundos.';
  q('entrar').hidden=true;q('painel').hidden=false;notice('');refreshRadar();
 }catch(e){if(version!==generation)return;if(e.status===401)lock('Entre com a senha do painel de administração do Murilo Arts.');else notice(e.message)}
 finally{busy=false;if(version===generation&&!q('painel').hidden)timer=setTimeout(load,15000)}
}
q('entrar').addEventListener('submit',async e=>{
 e.preventDefault();const button=e.submitter;button.disabled=true;
 try{await call('/api/admin/entrar',{senha:q('senha').value});q('senha').value='';await load()}
 catch(e){notice(e.message)}
 finally{button.disabled=false}
});
q('atualizar').addEventListener('click',load);
q('sair').addEventListener('click',async()=>{try{await call('/api/admin/sair',{});generation++;clearTimeout(timer);lock('Sessão encerrada.')}catch(e){notice(e.message)}});
load();
`
const metrics=`
 SELECT count(*)::int AS guardians,
 count(*) FILTER(WHERE ts >= $1::double precision - 86400 AND ts <= $1)::int AS day,
 count(*) FILTER(WHERE ts >= $1::double precision - 604800 AND ts <= $1)::int AS week,
 COALESCE(sum(wins),0)::text AS battles, COALESCE(sum(catches),0)::text AS captures,
 count(*) FILTER(WHERE finished)::int AS stories
 FROM (SELECT CASE WHEN jsonb_typeof(state->'last')='number' THEN (state->>'last')::double precision END AS ts,
 CASE WHEN jsonb_typeof(state->'wins')='number' THEN (state->>'wins')::numeric ELSE 0 END AS wins,
 CASE WHEN jsonb_typeof(state->'catches')='number' THEN (state->>'catches')::numeric ELSE 0 END AS catches,
 state #> '{story,ending}' IN ('0'::jsonb,'1'::jsonb) AS finished FROM aurora_guardians) games`
async function count(pool,sql,args,fallback){
 try{return (await pool.query(sql,args)).rows[0]}catch(e){if(e.code==='42P01')return fallback;throw e}
}
function create({pool,isAdmin,online,presence}){
 return async function handle(req,res,pathname){
  function send(status,type,body,more={}){res.writeHead(status,{...headers,'Content-Type':type+'; charset=utf-8',...more});return res.end(req.method==='HEAD'?undefined:body)}
  if(pathname===path+'/publicacao'&&req.method==='GET'){
   const allowed=require('./br.cjs').radar?.facebook()===true
   return send(200,'application/json',JSON.stringify({facebook:allowed,agora:Date.now()}))
  }
  if(pathname===path+'/radar'){
   const json=(code,x)=>send(code,'application/json',JSON.stringify(x))
   if(!isAdmin(req))return json(401,{erro:'Acesso restrito.'})
   const api=require('./br.cjs').radar
   if(!api)return json(503,{erro:'Divulgação indisponível.'})
   if(req.method==='POST'){
    if(req.headers.origin!=='https://muriloarts.art'||req.headers['content-type']?.split(';')[0]!=='application/json')return json(403,{erro:'Use o painel em muriloarts.art.'})
    try{
     let raw=''
     for await(const part of req){raw+=part;if(raw.length>8192)return json(413,{erro:'Dados grandes demais.'})}
     api.change(JSON.parse(raw))
    }catch{return json(400,{erro:'Não foi possível salvar. Confira os dados e a autorização do canal.'})}
   }else if(req.method!=='GET')return json(405,{erro:'Método inválido.'})
   try{return json(200,api.status())}catch{return json(503,{erro:'Painel de divulgação indisponível.'})}
  }
  if(!['GET','HEAD'].includes(req.method))return send(405,'application/json','{"erro":"Método não permitido."}',{Allow:'GET, HEAD'})
  if(pathname===path)return send(200,'text/html',html)
  if(pathname===path+'/painel.js')return send(200,'text/javascript',js)
  if(pathname===path+'/estilo.css')return send(200,'text/css',css)
  if(!isAdmin(req))return send(401,'application/json','{"erro":"Acesso restrito."}')
  if(pathname===path+'/canais')return send(200,'application/json',JSON.stringify(directory))
  if(req.method==='HEAD')return send(200,'application/json','')
  try{
   const now=Date.now()/1000
   const [m,site]=await Promise.all([
    count(pool,metrics,[now],{guardians:0,day:0,week:0,battles:0,captures:0,stories:0}),
    count(pool,'SELECT count(*)::int AS accounts FROM sol_users',[],{accounts:0})
   ])
   const livePresence=presence?presence(Date.now()/1000,true):{real:online(now),npcs:0,total:online(now),players:[],bots:[]};
   return send(200,'application/json',JSON.stringify({...m,...site,...livePresence,battles:Number(m.battles),captures:Number(m.captures),online:livePresence.real,now,schedule:live.schedule(now),weather:village.weather(now),weekly:current(now)}))
  }catch{return send(503,'application/json','{"erro":"Números temporariamente indisponíveis. Nenhum dado foi alterado."}')}
 }
}
module.exports={paths,path,create}

