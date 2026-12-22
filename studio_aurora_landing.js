'use strict';

const {homes,localeOf}=require('./studio_eternal_home');
const {languages,publisher,webSite}=require('./studio_discovery');
const play='/eternal-monsters-online';
const events=require('./aurora/events.cjs');
const live=require('./aurora/live-events.cjs');
const village=require('./aurora/village.cjs');
const cover='/cartas/monsters-aurora-v2.webp';
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const content={
 pt:{
  locale:'Idioma',skip:'Ir para o conteúdo',road:'Roadmap',play:'Entrar na Vila Aurora',more:'Como jogar',tag:'MURILO ARTS / RPG 3D DE CAPTURA',
  desc:'Jogue Eternal Monsters Online no navegador. Explore a Vila Aurora com Lumiri em O Sino das Marés, uma campanha de 30 capítulos com batalhas, captura e escolhas.',
  lead:'O sino toca debaixo d’água. Cada vez que ele toca, a vila esquece alguém.',
  intro:'Entre na Vila Aurora com Lumiri, crie vínculos com criaturas originais e descubra por que ninguém se lembra da sua irmã.',
  gameLang:'Grátis no navegador · Conta gratuita · Em português',
  artwork:'Cena do jogo na Vila Aurora, com o guardião e Lumiri.',
  visual:'01 / VILA AURORA',stats:['CAPÍTULOS JOGÁVEIS','CRIATURAS ORIGINAIS','FINAIS POSSÍVEIS'],
  how:'Seu primeiro vínculo',cards:[
   ['01','Abra a história','Siga o botão O Sino das Marés. Ele mostra o próximo objetivo, seja uma visita, um enigma ou um confronto.'],
   ['02','Lute e capture','Use o joystick no celular ou WASD no computador. Enfraqueça a criatura e toque em Vínculo para tentar capturá-la.'],
   ['03','Monte sua equipe','Abra Equipe e mochila para trocar de companheiro. Lá você também troca 10 de ouro do jogo por 3 cristais.']
  ],
  roadmapTitle:'O caminho daqui em diante',roadLead:'O que já dá para jogar e o que ainda precisa de trabalho. As próximas etapas não têm data anunciada.',
  stages:[
   ['DISPONÍVEL','O Sino das Marés','A Vila Aurora, 30 capítulos, criaturas capturáveis, combate manual ou automático, eventos semanais e escolhas que mudam o final.'],
   ['EM DESENVOLVIMENTO','Uma aventura mais fluida no celular','Melhorar o ritmo das batalhas, reduzir travamentos e dar mais personalidade às criaturas sem pesar no aparelho.'],
   ['PLANEJADO','Além da Vila Aurora','Novas regiões e histórias, melhorias na evolução das criaturas e testes de cooperação antes de uma abertura maior.']
  ],
  faq:'Antes de jogar',questions:[
   ['Preciso criar uma conta?','Sim, e é grátis: nome no jogo, e-mail e senha. Seu progresso fica salvo na conta e abre em qualquer aparelho. Se você já jogava como convidado, crie a conta no mesmo navegador para levar tudo com você.'],
   ['Como deixo o jogo mais leve?','Abra a engrenagem dentro do jogo. Em Qualidade gráfica, experimente Baixa se a câmera ou as batalhas estiverem engasgando.'],
   ['A loja cobra dinheiro real?','Quase tudo usa ouro e pontos ganhos no jogo. Há um único pacote opcional de R$ 30 com duas auras visuais, sem assinatura e sem vantagem em combate.'],
   ['Como funciona o modo idle?','O botão AUTO luta enquanto o jogo está aberto. Ao voltar, você coleta ouro, XP e cristais pelas ausências, até o limite de 24 horas.'],
   ['Onde vejo meu progresso no evento?','Abra Eventos dentro da vila. Batalhas vencidas ou capturas, conforme a meta, contam automaticamente. A coleta offline não conta para o desafio.']
  ],
  end:'O primeiro toque já ecoou.',privacy:'Privacidade'
 },
 en:{
  locale:'Language',skip:'Skip to content',road:'Roadmap',play:'Enter Vila Aurora',more:'How to play',tag:'MURILO ARTS / 3D CREATURE RPG',
  desc:'Play Eternal Monsters Online in your browser. Explore Vila Aurora with Lumiri in O Sino das Marés, a 30-chapter campaign with battles, capture and choices.',
  lead:'A bell rings underwater. Every time it rings, the town forgets someone.',
  intro:'Enter Vila Aurora with Lumiri, bond with original creatures and find out why no one remembers your sister.',
  gameLang:'Free in your browser · Free account · Gameplay in Portuguese',
  artwork:'In-game scene of the guardian and Lumiri in Vila Aurora.',
  visual:'01 / VILA AURORA',stats:['PLAYABLE CHAPTERS','ORIGINAL CREATURES','POSSIBLE ENDINGS'],
  how:'Your first bond',cards:[
   ['01','Open the story','Tap O Sino das Marés to see your next objective: a visit, a riddle or a battle.'],
   ['02','Battle and capture','Use the joystick on mobile or WASD on desktop. Weaken a creature, then tap Vínculo to try to capture it.'],
   ['03','Build your team','Open Equipe e mochila to switch companions or exchange 10 in-game gold for 3 crystals.']
  ],
  roadmapTitle:'The road ahead',roadLead:'See what you can play now and what still needs work. Upcoming stages have no announced release dates.',
  stages:[
   ['PLAYABLE','O Sino das Marés','Vila Aurora, 30 chapters, creatures to capture, manual or automatic battles, and choices that change the ending.'],
   ['IN DEVELOPMENT','Smoother play on mobile','Improve battle pacing, reduce stutter and give each creature more personality without weighing down the device.'],
   ['PLANNED','Beyond Vila Aurora','New regions and stories, more creature evolution, and co-op tests before a wider release.']
  ],
  faq:'Before you play',questions:[
   ['Do I need an account?','Yes, and it is free: a player name, email and password. Your progress is saved to the account and opens on any device. If you played as a guest, sign up in the same browser to keep everything.'],
   ['How can I make the game run better?','Open the gear menu in the game and choose Baixa under Qualidade gráfica if the camera or battles stutter.'],
   ['Does the shop use real money?','Almost everything uses gold and points earned in-game. One optional R$30 pack has two visual auras, with no subscription and no combat advantage.']
  ],
  end:'The first bell has already rung.',privacy:'Privacy'
 },
 fr:{
  locale:'Langue',skip:'Aller au contenu',road:'Feuille de route',play:'Entrer à Vila Aurora',more:'Comment jouer',tag:'MURILO ARTS / RPG 3D DE CAPTURE',
  desc:'Jouez à Eternal Monsters Online dans votre navigateur. Explorez Vila Aurora avec Lumiri dans O Sino das Marés, une campagne de 30 chapitres.',
  lead:'Une cloche sonne sous l’eau. À chaque sonnerie, le village oublie quelqu’un.',
  intro:'Entrez à Vila Aurora avec Lumiri, liez-vous d’amitié avec des créatures originales et découvrez pourquoi personne ne se souvient de votre sœur.',
  gameLang:'Gratuit dans votre navigateur · Compte gratuit · Jeu en portugais',
  artwork:'Scène du jeu : le gardien et Lumiri à Vila Aurora.',
  visual:'01 / VILA AURORA',stats:['CHAPITRES JOUABLES','CRÉATURES ORIGINALES','FINS POSSIBLES'],
  how:'Votre premier lien',cards:[
   ['01','Ouvrez l’histoire','Touchez O Sino das Marés pour connaître le prochain objectif : visite, énigme ou combat.'],
   ['02','Combattez et capturez','Utilisez le joystick sur mobile ou le clavier sur ordinateur. Affaiblissez une créature, puis touchez Vínculo pour tenter de la capturer.'],
   ['03','Formez votre équipe','Ouvrez Equipe e mochila pour changer de compagnon ou échanger 10 pièces du jeu contre 3 cristaux.']
  ],
  roadmapTitle:'La suite de l’aventure',roadLead:'Ce qui est jouable aujourd’hui et ce qui reste à développer. Aucune date annoncée pour les prochaines étapes.',
  stages:[
   ['DISPONIBLE','O Sino das Marés','Vila Aurora, 30 chapitres, créatures à capturer, combats manuels ou automatiques et choix qui modifient la fin.'],
   ['EN DÉVELOPPEMENT','Un jeu plus fluide sur mobile','Améliorer le rythme des combats, réduire les saccades et donner plus de caractère aux créatures sans alourdir le jeu.'],
   ['PRÉVU','Au-delà de Vila Aurora','Nouvelles régions et histoires, évolution des créatures et tests en coopération avant une ouverture plus large.']
  ],
  faq:'Avant de jouer',questions:[
   ['Faut-il un compte ?','Oui, et c’est gratuit : un pseudo, un e-mail et un mot de passe. Votre progression est enregistrée sur le compte et s’ouvre sur tous vos appareils. Si vous jouiez en invité, créez le compte dans le même navigateur pour tout conserver.'],
   ['Comment rendre le jeu plus fluide ?','Dans le jeu, ouvrez le menu avec la roue dentée. Sélectionnez Baixa dans Qualidade gráfica si la caméra ou les combats saccadent.'],
   ['La boutique utilise-t-elle de l’argent réel ?','Presque tout s’achète avec l’or et les points gagnés en jeu. Un seul pack facultatif à 30 R$ contient deux auras visuelles, sans abonnement ni avantage en combat.']
  ],
  end:'La cloche a déjà sonné.',privacy:'Confidentialité'
 },
 es:{
  locale:'Idioma',skip:'Ir al contenido',road:'Hoja de ruta',play:'Entrar en Vila Aurora',more:'Cómo jugar',tag:'MURILO ARTS / RPG 3D DE CAPTURA',
  desc:'Juega Eternal Monsters Online en tu navegador. Explora Vila Aurora con Lumiri en O Sino das Marés, una campaña de 30 capítulos.',
  lead:'Una campana suena bajo el agua. Cada vez que suena, el pueblo olvida a alguien.',
  intro:'Entra en Vila Aurora con Lumiri, crea vínculos con criaturas originales y descubre por qué nadie recuerda a tu hermana.',
  gameLang:'Gratis en el navegador · Cuenta gratuita · Juego en portugués',
  artwork:'Escena del juego con el guardián y Lumiri en Vila Aurora.',
  visual:'01 / VILA AURORA',stats:['CAPÍTULOS JUGABLES','CRIATURAS ORIGINALES','FINALES POSIBLES'],
  how:'Tu primer vínculo',cards:[
   ['01','Abre la historia','Pulsa O Sino das Marés para ver tu siguiente objetivo: una visita, un enigma o un combate.'],
   ['02','Combate y captura','Usa el joystick en el móvil o WASD en el ordenador. Debilita a una criatura y pulsa Vínculo para intentar capturarla.'],
   ['03','Forma tu equipo','Abre Equipe e mochila para cambiar de compañero o canjear 10 monedas de oro del juego por 3 cristales.']
  ],
  roadmapTitle:'El camino que queda',roadLead:'Lo que puedes jugar hoy y lo que queda por desarrollar. No hay fechas anunciadas para las próximas etapas.',
  stages:[
   ['DISPONIBLE','O Sino das Marés','Vila Aurora, 30 capítulos, criaturas que puedes capturar, combate manual o automático y decisiones que cambian el final.'],
   ['EN DESARROLLO','Un juego más fluido en el móvil','Mejorar el ritmo de los combates, reducir los tirones y dar más personalidad a las criaturas sin sobrecargar el dispositivo.'],
   ['PREVISTO','Más allá de Vila Aurora','Nuevas regiones e historias, más evolución de criaturas y pruebas cooperativas antes de una apertura más amplia.']
  ],
  faq:'Antes de jugar',questions:[
   ['¿Necesito una cuenta?','Sí, y es gratis: un nombre de jugador, correo y contraseña. Tu progreso se guarda en la cuenta y se abre en cualquier dispositivo. Si jugabas como invitado, crea la cuenta en el mismo navegador para conservarlo todo.'],
   ['¿Cómo hago que el juego vaya más fluido?','Abre el menú del engranaje en el juego. Selecciona Baixa bajo Qualidade gráfica si la cámara o los combates dan tirones.'],
   ['¿La tienda usa dinero real?','Casi todo usa el oro y los puntos que ganas en el juego. Hay un único paquete opcional de R$ 30 con dos auras visuales, sin suscripción ni ventaja en combate.']
  ],
  end:'La primera campanada ya ha sonado.',privacy:'Privacidad'
 }
};

const eventCopy={
 pt:{tab:'Eventos',heading:'Desafio da semana',badge:'EM ANDAMENTO',auto:'Novo desafio toda segunda-feira, às 00h UTC. Você recebe o prêmio virtual automaticamente ao cumprir a meta.',until:'Próxima troca',zone:'BRT',tz:'America/Sao_Paulo',units:['ouro','XP','cristais'],names:['Guardiões da Vila','Festival dos Vínculos','Patrulha das Marés'],goals:['Vença {n} batalhas.','Capture {n} criaturas.','Vença {n} batalhas.']},
 en:{tab:'Events',heading:'Weekly challenge',badge:'LIVE NOW',auto:'A new challenge starts every Monday at 00:00 UTC. Your in-game reward is granted automatically when you reach the goal.',until:'Next rotation',zone:'UTC',tz:'UTC',units:['gold','XP','crystals'],names:['Village Guardians','Bond Festival','Tide Patrol'],goals:['Win {n} battles.','Catch {n} creatures.','Win {n} battles.']},
 fr:{tab:'Événements',heading:'Défi de la semaine',badge:'EN COURS',auto:'Un nouveau défi commence chaque lundi à 00 h UTC. La récompense virtuelle est attribuée automatiquement.',until:'Prochain défi',zone:'Paris',tz:'Europe/Paris',units:['or','XP','cristaux'],names:['Gardiens du village','Festival des liens','Patrouille des marées'],goals:['Gagnez {n} combats.','Capturez {n} créatures.','Gagnez {n} combats.']},
 es:{tab:'Eventos',heading:'Desafío semanal',badge:'EN CURSO',auto:'Un nuevo desafío empieza cada lunes a las 00:00 UTC. Recibes el premio virtual automáticamente al alcanzar la meta.',until:'Próximo desafío',zone:'UTC',tz:'UTC',units:['oro','XP','cristales'],names:['Guardianes de la aldea','Festival de los vínculos','Patrulla de las mareas'],goals:['Gana {n} batallas.','Captura {n} criaturas.','Gana {n} batallas.']}
};
function render({base,locale,verification='',now=Date.now()/1000,presence}) {
 const l=Object.hasOwn(content,locale)?locale:'pt',c=content[l],lang=languages[l];
 const f=eventCopy[l],event=events.current(now),next=events.current(event.ends);
 const i=['guardians','bonds','patrol'].indexOf(event.id),j=['guardians','bonds','patrol'].indexOf(next.id);
 const date=new Intl.DateTimeFormat(lang,{timeZone:f.tz,dateStyle:'medium',timeStyle:'short'}).format(event.ends*1000);
 const schedule=live.schedule(now),climate=village.weather(now);
 const liveNames={pvp:'Arena PvP',race:'Corrida da Vila',invasion:'Invasão das Marés'};
 const weatherNames={clear:'Céu limpo',mist:'Neblina',rain:'Chuva',golden:'Fim de tarde',night:'Noite'};
 const liveTime=n=>new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'}).format(n*1000);
 const prime=live.prime(now);
 const pt=l==='pt'? `<section class="emh-section emh-shell" id="hora-nobre"><p class="emh-kicker">${prime.active?'ACONTECENDO AGORA':'TODA NOITE'}</p><h2>Hora Nobre: das 19h às 22h</h2><p class="emh-section-lead">No horário de Brasília, a Corrida da Vila e a Invasão das Marés pagam ${prime.rate}× mais ouro, XP e cristais. É a melhor hora para encontrar gente e chamar os amigos.</p></section>
 <section class="emh-section emh-shell" id="mural"><p class="emh-kicker">MURAL DA VILA</p><h2>O que está rolando na Vila Aurora</h2><p class="emh-section-lead">${schedule.active?'Agora: '+liveNames[schedule.active.kind]:'Entre eventos'} · Próximo: ${liveNames[schedule.next.kind]} às ${liveTime(schedule.next.starts)} (Brasília). Clima: ${weatherNames[climate.id]}.</p><div class="emh-grid"><article><h3>Arena PvP</h3><p>Entre na fila e dispute um duelo de habilidade contra outro guardião. Sem apostas.</p></article><article><h3>Corrida da Vila</h3><p>Siga os pontos do circuito na ordem e termine antes do tempo acabar.</p></article><article><h3>Invasão das Marés</h3><p>Enfrente o invasor durante a janela do evento. A luta é individual e o prêmio é virtual.</p></article></div></section>
 <section class="emh-section emh-shell"><p class="emh-kicker">BOAS-VINDAS</p><h2>Seu primeiro guardião ganha 48 horas de VIP</h2><p class="emh-section-lead">Você já começa com o Conjunto da Aurora: asas douradas, +${village.starter.attack} de ataque e +${village.starter.bonus*100}% de XP e ouro contra criaturas. Também ganha 500 pontos para trocar por visuais. Sem cartão, assinatura, cobrança automática ou vantagem em PvP.</p></section>
 <section class="emh-section emh-shell" data-aurora-share><h2>Chame sua galera</h2><p class="emh-section-lead">Manda o link para quem curte capturar criaturas, explorar e jogar com os amigos.</p><label for="aurora-share-url">Link do jogo</label><div class="emh-share"><input id="aurora-share-url" type="url" readonly data-share-url value="https://muriloarts.art/eternal-monsters-online"><button class="emh-button" type="button" data-share-native hidden>Compartilhar</button><button class="emh-button neutral" type="button" data-share-copy hidden>Copiar link</button></div><p role="status" aria-live="polite" data-share-status></p></section><script src="/cartas/aurora-share.js?v=1" defer></script>`:'';
 const community={wa:{pt:'Grupo do WhatsApp',en:'WhatsApp group',fr:'Groupe WhatsApp',es:'Grupo de WhatsApp'}[l]};
 const presenceCopy={pt:'Personagens ativos na vila · inclui NPCs',en:'Active characters in the village · includes NPCs',fr:'Personnages actifs au village · PNJ inclus',es:'Personajes activos en la aldea · incluye PNJ'}[l];
 const title='Eternal Monsters Online · O Sino das Marés | Murilo Arts';
 const url=base+homes[l];
 const icon='<img width="35" height="35" src="/cartas/monsters-emblem.svg" alt="">';
 const langs=Object.entries(homes).map(([k,p])=>'<a href="'+p+'" lang="'+languages[k]+'" hreflang="'+languages[k]+'"'+(k===l?' aria-current="page"':'')+'>'+k.toUpperCase()+'</a>').join('');
 const alternates=Object.entries(homes).map(([k,p])=>'<link rel="alternate" hreflang="'+languages[k]+'" href="'+esc(base+p)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+esc(base+'/')+'">';
 const schema={'@context':'https://schema.org','@graph':[publisher(base),webSite(base),{
  '@type':'VideoGame','@id':base+'/#eternal-monsters-online',name:'Eternal Monsters Online',url:base+'/',description:c.desc,
  image:base+cover,genre:['RPG','Fantasy'],gamePlatform:'Web browser',inLanguage:'pt-BR',isAccessibleForFree:true,publisher:{'@id':base+'/#studio'}
 }]};
 const button='<a class="emh-button" href="'+play+'" data-game-entry><svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path fill="currentColor" d="M1 1v12l10-6z"/></svg> <span>'+esc(c.play)+'</span></a>';
 return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#111a16"><title>${title}</title><meta name="description" content="${esc(c.desc)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${esc(url)}">${alternates}<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${esc(c.desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(base+cover)}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/cartas/monsters-emblem.svg"><link rel="stylesheet" href="/cartas/monsters-landing.css?v=3"><link rel="manifest" href="/murilo-arts.webmanifest?lang=${l}">${verification}<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script></head><body data-aurora-landing>
 <a class="emh-skip" href="#main">${esc(c.skip)}</a>
 <header><nav class="emh-shell emh-top" aria-label="Murilo Arts"><a class="emh-brand" href="${homes[l]}">${icon}<span>ETERNAL <b>MONSTERS</b><small>MURILO ARTS</small></span></a><div class="emh-nav"><a class="emh-road-link" href="#eventos">${esc(f.tab)}</a><a class="emh-road-link" href="#roadmap">${esc(c.road)}</a><details><summary aria-label="${esc(c.locale)}: ${l.toUpperCase()}"><span class="emh-lang-label">${esc(c.locale)} ·&nbsp;</span>${l.toUpperCase()}</summary><div>${langs}</div></details></div></nav></header>
 <main id="main"><section class="emh-hero emh-shell"><div class="emh-intro"><p class="emh-kicker"><span></span>${esc(c.tag)}</p><h1>Eternal Monsters <i>Online</i></h1><p class="emh-season">O SINO DAS MARÉS</p><p class="emh-tagline">${esc(c.lead)}</p><p class="emh-pitch">${esc(c.intro)}</p><div class="emh-actions">${button}<a class="emh-button neutral" href="#como-jogar">${esc(c.more)}</a></div>${l==='pt'?'<p><a class="emh-button neutral" href="/aurora/convites.html">Convide amigos • Ranking BR</a></p>':''}<div class="emh-actions emh-group"><a class="emh-button emh-wa" href="https://chat.whatsapp.com/Ego5uIL4Fs4GRNb3DORRd3" target="_blank" rel="noopener noreferrer">${esc(community.wa)}</a><a class="emh-button emh-dc" href="https://discord.gg/hJyCmtwdHt" target="_blank" rel="noopener noreferrer">Discord</a></div><p class="emh-game-lang">${esc(c.gameLang)}</p></div>
 <figure class="emh-visual"><img src="${cover}" alt="${esc(c.artwork)}" width="1080" height="675" fetchpriority="high"><figcaption>${esc(c.visual)}</figcaption></figure></section>
 <div class="emh-stats emh-shell" id="aurora-presence" style="grid-template-columns:1fr" aria-label="${esc(presenceCopy)}"><div style="display:flex;align-items:center;justify-content:center;gap:14px"><strong data-presence="total">${Number.isFinite(presence?.total)?presence.total:'—'}</strong><span>${esc(presenceCopy)}</span></div></div><script src="/aurora/presence.js" defer></script>
 <div class="emh-stats emh-shell">${['30','10','02'].map((n,i)=>'<div><strong>'+n+'</strong><span>'+esc(c.stats[i])+'</span></div>').join('')}</div>
 <section id="como-jogar" class="emh-section emh-shell"><h2>${esc(c.how)}</h2><div class="emh-grid">${c.cards.map(([n,h,p])=>'<article><p class="emh-index">'+n+'</p><h3>'+esc(h)+'</h3><p>'+esc(p)+'</p></article>').join('')}</div></section>
 <section id="eventos" class="emh-section emh-shell"><p class="emh-kicker"><span></span>${esc(f.badge)}</p><h2>${esc(f.heading)}</h2><p class="emh-section-lead">${esc(f.auto)}</p><article class="emh-event"><div><h3>${esc(f.names[i])}</h3><p>${esc(f.goals[i].replace('{n}',event.goal))}</p><ul>${[event.gold,event.xp,event.crystals].map((n,k)=>'<li>+'+n+' '+esc(f.units[k])+'</li>').join('')}</ul></div><div class="emh-next"><p>${esc(f.until)} · <time datetime="${new Date(event.ends*1000).toISOString()}">${esc(date+' '+f.zone)}</time></p><strong>${esc(f.names[j])}</strong><p><a href="${play}">${esc(c.play)} →</a></p></div></article></section>
 ${pt}<section id="roadmap" class="emh-section emh-shell"><p class="emh-kicker">${esc(c.road)}</p><h2>${esc(c.roadmapTitle)}</h2><p class="emh-section-lead">${esc(c.roadLead)}</p><ol class="emh-timeline">${c.stages.map(([s,h,p],i)=>'<li data-step="'+i+'"><span class="emh-step" aria-hidden="true">0'+(i+1)+'</span><article><p class="emh-index">'+esc(s)+'</p><h3>'+esc(h)+'</h3><p>'+esc(p)+'</p></article></li>').join('')}</ol></section>
 <section class="emh-section emh-shell"><h2>${esc(c.faq)}</h2><div class="emh-questions">${c.questions.map(([q,a])=>'<details><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join('')}</div></section>
 <section class="emh-final emh-shell"><h2>${esc(c.end)}</h2>${button}</section></main>
 <footer class="emh-shell"><span>© Murilo Arts · Eternal Monsters Online</span><a href="${l==='pt'?'/privacidade':'/en/privacy'}">${esc(c.privacy)}</a></footer>
 <script src="/aurora/br.js"></script></body></html>`;
}

module.exports={render,homes,localeOf,play,cover};
