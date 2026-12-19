'use strict';
const {renderEditor,initEditor,PROFILE_CSS}=require('./studio_video_profile_form');
const {website:safeProfileSite}=require('./studio_video_profiles');
const videoFeedPaths={pt:'/videos',en:'/en/videos',fr:'/fr/videos',es:'/es/videos'};
const locales=Object.keys(videoFeedPaths), key=/^[a-f0-9]{32}$/;
const {regionChoices}=require('./video_regions');
const {accountDialog}=require('./studio_dashboard');
const root='https://muriloarts.art';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const names={pt:'Português',en:'English',fr:'Français',es:'Español'};
const codes={pt:'pt-BR',en:'en',fr:'fr',es:'es'};
function safeMedia(value,source,audio){
 let u;
 if(typeof value!=='string'||value.length>1500||/[\u0000-\u0020\\]/.test(value))return null;
 try{u=new URL(value,root)}catch{return null}
 if(u.protocol!=='https:'||u.port||u.username||u.password)return null;
 if(source==='file'){
  if(u.origin!==root||u.search||u.hash)return null;
  const path=u.pathname, file=path.match(/^\/(?:cartas|episodios|video-assets)\/[A-Za-z0-9_-]+\.(mp4|webm|mp3|ogg|m4a)$/i);
  if(!file&&!/^\/midia\/[a-f0-9]{32}$/.test(path))return null;
  return {type:file?(/^(mp3|ogg|m4a)$/i.test(file[1])?'audio':'video'):audio?'audio':'video',src:path};
 }
 if(source!=='youtube')return null;
 let id;
 if(u.hostname==='youtu.be')id=u.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
 else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(u.hostname))id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
 if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return null;
 return {type:'youtube',id,src:'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0&autoplay=1',external:'https://www.youtube.com/watch?v='+id};
}
function cleanCanonical(value){
 if(typeof value!=='string'||value.length>1000||/[\u0000-\u0020\\]/.test(value))return null;
 try{const u=new URL(value,root);return u.origin===root&&!u.username&&!u.password&&/^\/(?:videos|en\/videos|fr\/videos|es\/videos)(?:\/|$)/.test(u.pathname)?u.pathname+u.search+u.hash:null}catch{return null}
}
function publicPosts(posts,mode){
 const ids=new Set(), out=[];
 for(const raw of Array.isArray(posts)?posts:[]){
  if(!raw||raw.kind!==mode||out.length>=50)continue;
  const id=typeof raw.id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(raw.id)?raw.id:null;
  const title=typeof raw.title==='string'?raw.title.trim().slice(0,120):'';
  if(!id||!title||ids.has(id))continue;
  const player=safeMedia(raw.mediaUrl,raw.source,raw.mediaType==='audio'||typeof raw.mime==='string'&&raw.mime.startsWith('audio/'));
  if(!player)continue;
  ids.add(id);
  const authorName=typeof raw.authorName==='string'?raw.authorName.trim().slice(0,80):'';
  out.push({id,title,player,desc:typeof raw.description==='string'?raw.description.trim().slice(0,500):'',lang:locales.includes(raw.lang??raw.language)?(raw.lang??raw.language):null,canonical:cleanCanonical(raw.canonical),authorName,authorKey:typeof raw.authorKey==='string'&&key.test(raw.authorKey)?raw.authorKey:null,socialKey:typeof raw.socialKey==='string'&&key.test(raw.socialKey)?raw.socialKey:null,poster:typeof raw.posterUrl==='string'&&(/^\/(?:cartas|episodios)\/[A-Za-z0-9_-]+\.(?:webp|jpg|jpeg|png)$/i.test(raw.posterUrl)||/^\/capa-video\/[a-f0-9]{32}$/.test(raw.posterUrl))?raw.posterUrl:null});
 }
 return out;
}
function boot(){
 const page=document.querySelector('[data-video-feed]');
 if(!page)return;
 const reset=(article)=>{article.querySelectorAll('iframe[data-fed-player]').forEach(x=>x.remove());const launch=article.querySelector('[data-open-youtube]');if(launch)launch.hidden=false;};
 const pause=(except)=>{for(const article of page.querySelectorAll('[data-post]'))if(article!==except){article.querySelectorAll('video,audio').forEach(m=>m.pause());reset(article);}};
 const watch=new WeakMap(), visible=new Set(), hydrated=new WeakMap();
 const api=async (key,x)=>{try {const res=await fetch('/api/catalog-video'+(x?'':'?key='+encodeURIComponent(key)),{credentials:'same-origin',cache:'no-store',...(x?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,...x})}:{})});return {status:res.status,data:res.ok?await res.json():null}}catch{return {status:0,data:null}}};
 const fmt=new Intl.NumberFormat(document.documentElement.lang);
 const announce=(article,text)=>{const label=article.querySelector('[data-feed-status]');if(label) label.textContent=text;};
 const auth=trigger=>document.dispatchEvent(new CustomEvent('catalog:account-request',{detail:{trigger}}));
 const paint=(article,data)=>{if(!data)return;const counters=article.querySelector('[data-feed-counts]');if(counters){for(const leaf of counters.querySelectorAll('[data-count]'))leaf.textContent=fmt.format(Math.max(0,Number(data[leaf.dataset.count])||0));counters.hidden=false;}
 const b=article.querySelector('[data-repost]');if(b){b.setAttribute('aria-pressed',String(!!data.reposted));b.textContent=data.reposted?b.dataset.remove:b.dataset.add;}const m=hydrated.get(article);if(m)m.signedIn=data.signedIn===true;};
 const load=(article,force=false)=>{const key=article.dataset.metricKey;if(!key)return Promise.resolve(null);const current=hydrated.get(article);if(current&&!force)return current.promise;const currentRecord={signedIn:false};hydrated.set(article,currentRecord);currentRecord.promise=api(key).then(r=>{if(hydrated.get(article)===currentRecord){if(r.data)paint(article,r.data);else hydrated.delete(article);}return r.data});return currentRecord.promise;};
 const updateLike=async(button,article)=>{
  const key=article.dataset.metricKey;if(!key)return;
  button.disabled=true;
  const endpoint='/api/catalogo/social';
  try{
   const prev=await fetch(endpoint+'?key='+encodeURIComponent(key),{credentials:'same-origin',cache:'no-store'});
   if(!prev.ok)throw Error('load');
   const state=await prev.json();
   if(!state.signedIn){auth(button);return;}
   const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,action:'react',reaction:state.myReaction==='like'?null:'like'})});
   if(!response.ok)throw Error('like');
   const next=await response.json();button.setAttribute('aria-pressed',String(next.myReaction==='like'));
   await load(article,true);
  }catch{announce(article,page.dataset.feedError);}finally{button.disabled=false;}
 };
 page.addEventListener('click',e=>{const b=e.target.closest('[data-quick-like]');if(b)updateLike(b,b.closest('[data-post]'));});
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{
  for(const entry of es){const article=entry.target;if(entry.isIntersecting&&entry.intersectionRatio>=.24){visible.add(article);load(article);}else{visible.delete(article);if(!entry.isIntersecting){article.querySelectorAll('video,audio').forEach(m=>m.pause());reset(article);}}}
 },{threshold:[0,.24]}):null;
 page.querySelectorAll('[data-post]').forEach((article,i)=>{if(observer)observer.observe(article);else if(i<3)load(article);});
 page.addEventListener('play',e=>{const post=e.target.closest('[data-post]');if(post)pause(post);},true);
 page.addEventListener('playing',async e=>{const el=e.target, a=el.closest('[data-post]'), key=a?.dataset.metricKey;if(el.tagName!=='VIDEO'||!key||document.hidden||observer&&!visible.has(a)||watch.has(el))return;const w={last:el.currentTime,tick:performance.now(),seconds:0,counted:false,sending:false};watch.set(el,w);const data=await load(a);if(!data?.signedIn||el.paused||document.hidden){watch.delete(el);return;}const r=await api(key,{action:'start'});if(!r.data?.signedIn){watch.delete(el);return;}w.started=true;w.last=el.currentTime;w.tick=performance.now();paint(a,r.data);},true);
 page.addEventListener('timeupdate',async e=>{const el=e.target,w=watch.get(el);if(!w?.started||w.counted)return;const a=el.closest('[data-post]'),p=el.currentTime,now=performance.now(),elapsed=(now-w.tick)/1000,delta=p-w.last;w.tick=now;w.last=p;if(document.hidden||el.paused||el.seeking||el.readyState<2||observer&&!visible.has(a)||elapsed<=0||elapsed>2||delta<=0||delta>elapsed*(el.playbackRate||1)*1.5+.15)return;w.seconds+=Math.min(elapsed,delta/(el.playbackRate||1));if(!w.sending&&w.seconds>=(w.retryAt||10.2)){w.sending=true;const r=await api(a.dataset.metricKey,{action:'view',watchedSeconds:Math.floor(w.seconds)});w.sending=false;w.counted=!!r.data?.qualified||!r.data||w.seconds>=20;w.retryAt=w.seconds+3;if(r.data)paint(a,r.data);}},true);
 document.addEventListener('catalog:account-ready',()=>{loadOwn();for(const article of visible)load(article,true);});
 page.addEventListener('click',async e=>{
  const repost=e.target.closest('[data-repost]'),share=e.target.closest('[data-share]');
  if(repost){const article=repost.closest('[data-post]');repost.disabled=true;const r=await api(article.dataset.metricKey,{action:repost.getAttribute('aria-pressed')==='true'?'unrepost':'repost'});repost.disabled=false;if(r.status===401)auth(repost);else if(r.data){paint(article,r.data);if(!r.data.publicProfileKey)loadOwn();announce(article,repost.getAttribute('aria-pressed')==='true'?repost.dataset.added:repost.dataset.removed);}else announce(article,page.dataset.feedError);return;}
  if(share){const article=share.closest('[data-post]'), u=new URL(share.dataset.canonical||location.href,location.origin);if(!share.dataset.canonical)u.hash=article.id;try{if(navigator.share){await navigator.share({title:article.querySelector('h2').textContent,url:u.href});return;}await navigator.clipboard.writeText(u.href);announce(article,share.dataset.copied);}catch(error){if(error?.name!=='AbortError'){const fld=article.querySelector('[data-share-link]');fld.value=u.href;fld.hidden=false;fld.focus();fld.select();}}return;}
  const button=e.target.closest('[data-open-youtube]');if(!button)return;
  const u=new URL(button.dataset.openYoutube);
  if(u.origin!=='https://www.youtube-nocookie.com'||!/^\/embed\/[A-Za-z0-9_-]{11}$/.test(u.pathname))return;
  const article=button.closest('[data-post]');if(!article)return;pause(article);
  const frame=document.createElement('iframe');frame.dataset.fedPlayer='1';frame.src=u.href;frame.title=button.getAttribute('aria-label')||'YouTube';
  frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;
  button.hidden=true;button.parentNode.append(frame);frame.focus();
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(null);});
}
function renderVideoFeed({locale='pt', mode='short', posts=[], featuredKey=null, profileKey=null, tab='discover', profile=null, profilePosts='uploads', signedIn=false, search='', region=null, incoming=[], connectionsEnabled=true, relationships=connectionsEnabled}={}){
 if(!locales.includes(locale))locale='pt';mode=mode==='long'?'long':'short';
 const t=(...s)=>s[locales.indexOf(locale)], url=videoFeedPaths[locale], tail=mode==='long'?'?modo=long':'', home=locale==='pt'?'/':'/'+locale, items=publicPosts(posts,mode);
 profileKey=typeof profileKey==='string'&&key.test(profileKey)?profileKey:null;
 const tabs={discover:null,following:'seguindo',friends:'amigos',inbox:'mensagens',own:'perfil',nearby:'perto',search:'buscar',profile:null};
 if(!Object.hasOwn(tabs,tab))tab='discover';
 const isProfile=tab==='own'||tab==='profile';
 const lane=(base,which,who=profileKey,destination=tab,list=profilePosts,query=search)=>{
  const p=new URLSearchParams();
  if(which==='long')p.set('modo','long');
  if(who&&destination==='profile')p.set('perfil',who);
  if(tabs[destination])p.set('aba',tabs[destination]);
  if((destination==='profile'||destination==='own')&&list==='reposts')p.set('lista','republicados');
  if(destination==='search'&&query)p.set('q',query);
  if(destination==='nearby'&&region)p.set('pais',region);
  return base+(p.size?'?'+esc(p.toString()):'');
 };
 if(typeof featuredKey==='string'&&key.test(featuredKey)){const at=items.findIndex(p=>p.socialKey===featuredKey);if(at>0)items.unshift(items.splice(at,1)[0]);}
 const short=t('Curtos','Shorts','Courts','Cortos'), long=t('Longos','Long-form','Formats longs','Largos'), heading=({own:t('Meu perfil','My profile','Mon profil','Mi perfil'),profile:t('Perfil','Profile','Profil','Perfil'),following:t('Seguindo','Following','Abonnements','Siguiendo'),friends:t('Amigos','Friends','Amis','Amigos'),inbox:t('Mensagens','Inbox','Messages','Mensajes'),nearby:t('Perto','Nearby','Proche','Cerca'),search:t('Buscar','Search','Rechercher','Buscar')})[tab]||t('Para você','For you','Pour toi','Para ti');
 const play=t('Reproduzir','Play','Lire','Reproducir'), talk=t('Reagir e comentar','React and comment','Réagir et commenter','Reaccionar y comentar');
 const connections=t('Conexões','Connections','Relations','Conexiones'), catalog=t('Catálogo','Catalog','Catalogue','Catálogo');
 const submit={pt:'/enviar',en:'/en/submit',fr:'/fr/proposer',es:'/es/enviar'}[locale]+'?tipo='+mode;
 const producer={pt:'/produtor',en:'/en/producer',fr:'/fr/producteur',es:'/es/productor'}[locale];
 const shop={pt:'/loja',en:'/en/shop',fr:'/en/shop',es:'/en/shop'}[locale];
 const hint=mode==='short'?t('Deslize para descobrir mais vídeos.','Swipe for more videos.','Faites défiler pour voir d’autres vidéos.','Desliza para descubrir más vídeos.'):t('Escolha o que assistir no seu ritmo.','Pick what to watch at your own pace.','Choisissez quoi regarder à votre rythme.','Elige qué ver a tu ritmo.');
 const load=t('Carregar player do YouTube','Load YouTube player','Charger le lecteur YouTube','Cargar reproductor de YouTube');
 const onYT=t('Abrir no YouTube','Open on YouTube','Ouvrir sur YouTube','Abrir en YouTube');
 const like=t('Curtir','Like','J’aime','Me gusta');
 const files=t('Abrir arquivo','Open file','Ouvrir le fichier','Abrir archivo');
 const action=t('Ver conexões','View connections','Voir les relations','Ver conexiones');
 const metricWords={views:t('visualizações','views','vues','vistas'),likes:t('curtidas','likes','mentions J’aime','me gusta'),comments:t('comentários','comments','commentaires','comentarios'),shares:t('republicações','reposts','republications','republicaciones')};
 const rep=t('Republicar','Repost','Republier','Republicar'), unrep=t('Retirar republicação','Undo repost','Annuler la republication','Deshacer republicación');
 const profileLabel=t('Ver perfil','View profile','Voir le profil','Ver perfil');
 const repYes=t('Republicado no seu feed público.','Reposted to your public feed.','Republié dans votre fil public.','Republicado en tu feed público.'), repNo=t('Republicação retirada.','Repost removed.','Republication retirée.','Republicación retirada.');
 const shareText=t('Compartilhar link','Share link','Partager le lien','Compartir enlace'), copied=t('Link copiado.','Link copied.','Lien copié.','Enlace copiado.');
 const footer='<footer class="feed-footer"><a href="'+(locale==='pt'?'/privacidade':'/en/privacy')+'">'+t('Privacidade','Privacy','Confidentialité','Privacidad')+'</a><a href="/regras-da-comunidade?lang='+locale+'">'+t('Regras da comunidade','Community rules','Règles de la communauté','Reglas de la comunidad')+'</a></footer>';
 const renderer=a=>{
  const title=esc(a.title), label=esc(play+' · '+a.title), player=a.player, image=a.poster?' poster="'+esc(a.poster)+'"':'';
  const picture=a.poster?'<img loading="lazy" decoding="async" src="'+esc(a.poster)+'" alt="">':'<i aria-hidden="true">▶</i>';
  const content=player.type==='youtube'?'<button type="button" class="feed-load" data-open-youtube="'+esc(player.src)+'" aria-label="'+label+'">'+picture+'<span>'+load+'</span></button>':player.type==='audio'?'<audio controls preload="none" src="'+esc(player.src)+'" aria-label="'+label+'"></audio>':'<video controls playsinline preload="none" src="'+esc(player.src)+'"'+image+' aria-label="'+label+'"></video>';
  const iconSmall=(path)=>'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  const heart=iconSmall('<path d="M12 21S3 16 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 7-9 12-9 12z"/>');
  const commentIcon=iconSmall('<path d="M21 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2v3l4-3h8a2 2 0 0 0 2-2zM8 11h8"/>');
  const shareIcon=iconSmall('<path d="m14 4 7 6-7 6v-4c-5 0-8 2-10 6 0-7 4-10 10-10z"/>');
  const source='<a class="source" href="'+esc(player.external||player.src)+'"'+(player.external?' target="_blank" rel="noopener noreferrer"':'')+'>'+ (player.external?onYT:files) +' ↗</a>';
  const discussion=a.socialKey?'<button type="button" class="catalog-social-open feed-button" data-social-key="'+a.socialKey+'" data-social-title="'+title+'" aria-haspopup="dialog" aria-label="'+talk+'">'+commentIcon+'</button>':'';
  const rel=relationships&&a.authorKey?'<button type="button" class="video-rel-open feed-button" data-rel-user="'+a.authorKey+'" data-rel-title="'+esc(a.authorName)+'"'+(a.socialKey?' data-rel-work="'+a.socialKey+'"':'')+'>'+action+'</button>':'';
  const author=a.authorKey?'<a class="source" href="'+lane(url,mode,a.authorKey,'profile','uploads')+'">'+profileLabel+'</a>':'';
  const counts=a.socialKey?'<div class="feed-counts" data-feed-counts hidden>'+Object.keys(metricWords).map(k=>'<span><strong data-count="'+k+'"></strong> '+metricWords[k]+'</span>').join('')+'</div>':'';
  const repost=a.socialKey?'<button type="button" class="feed-button" data-repost aria-pressed="false" data-add="'+rep+'" data-remove="'+unrep+'" data-added="'+repYes+'" data-removed="'+repNo+'">'+rep+'</button>':'';
  const share='<button type="button" class="feed-button" data-share '+(a.canonical?'data-canonical="'+esc(a.canonical)+'" ':'')+'data-copied="'+copied+'" aria-label="'+shareText+'">'+shareIcon+'</button>';
  const quick=(a.socialKey?'<button type="button" class="feed-button" data-quick-like aria-pressed="false" aria-label="'+like+'">'+heart+'</button>':'')+discussion+share;
  return '<article class="feed-post" data-post'+(a.socialKey?' data-metric-key="'+a.socialKey+'"':'')+' id="video-'+a.id+'"><div class="feed-media '+player.type+'">'+content+'<div class="feed-quick">'+quick+'</div></div><div class="feed-info"><div class="feed-kicker">'+(mode==='long'?long:short)+(a.lang?' • '+names[a.lang]:'')+'</div><h2>'+title+'</h2>'+(a.authorName?'<p class="feed-author">'+esc(a.authorName)+'</p>':'')+(a.desc?'<p class="feed-desc">'+esc(a.desc)+'</p>':'')+'<div class="feed-actions">'+author+rel+repost+source+'</div>'+counts+'<p data-feed-status role="status"></p><input data-share-link hidden readonly aria-label="'+shareText+'"></div></article>';
 };
 const options=locales.map(l=>'<a href="'+lane(videoFeedPaths[l],mode)+'" hreflang="'+codes[l]+'" lang="'+codes[l]+'"'+(l===locale?' aria-current="page"':'')+'>'+names[l]+'</a>').join('');
 const route=lane(url,mode,null,'discover'), externalSocial=items.some(a=>a.socialKey), submitText=t('Publicar','Post','Publier','Publicar');
 const assets=(name,enabled)=>enabled?'<link rel="stylesheet" href="/cartas/'+name+'.css"><script defer src="/cartas/'+name+'.js"></script>':'';
 const paths={
 home:'<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 friends:'<circle cx="9" cy="7" r="3"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2zM17 4a3 3 0 0 1 0 6m5 11v-2a5 5 0 0 0-5-5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 messages:'<path d="M21 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2v3l4-3h8a2 2 0 0 0 2-2zM8 11h8"/>',
 profile:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v3z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'
 };
 const icon=id=>'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[id]+'</svg>';
 const navLink=(dest,label,glyph)=>'<a href="'+lane(url,mode,null,dest,'uploads','')+'"'+(tab===dest?' aria-current="page"':'')+'>'+ (glyph?icon(glyph):'')+'<span>'+label+'</span></a>';
 const langMenu='<details><summary aria-label="'+t('Idioma','Language','Langue','Idioma')+'">'+locale.toUpperCase()+'</summary><div>'+options+'</div></details>';
 const tabsTop='<nav class="feed-tabs" aria-label="'+t('Explorar vídeos','Explore videos','Explorer les vidéos','Explorar vídeos')+'">'+navLink('nearby',t('Perto','Nearby','Proche','Cerca'))+navLink('following',t('Seguindo','Following','Abonnements','Siguiendo'))+'<a href="'+shop+'"><span>'+t('Loja','Shop','Boutique','Tienda')+'</span></a>'+navLink('discover',t('Para você','For you','Pour toi','Para ti'))+navLink('search','<span class="feed-sr">'+t('Buscar','Search','Rechercher','Buscar')+'</span>','search')+'</nav>';
 const tabsBottom='<nav class="feed-dock" aria-label="'+t('Navegação de vídeos','Video navigation','Navigation vidéo','Navegación de vídeos')+'">'+navLink('discover',t('Início','Home','Accueil','Inicio'),'home')+navLink('friends',t('Amigos','Friends','Amis','Amigos'),'friends')+'<a class="feed-create" href="'+submit+'" aria-label="'+submitText+'">'+icon('plus')+'<span>'+submitText+'</span></a>'+navLink('inbox',t('Mensagens','Inbox','Messages','Mensajes'),'messages')+navLink('own',t('Perfil','Profile','Profil','Perfil'),'profile')+'</nav>';
 const signin='<button class="feed-button" type="button" data-account-open="login">'+t('Entrar ou criar conta','Sign in or create an account','Se connecter ou créer un compte','Iniciar sesión o crear una cuenta')+'</button>';
 const notSigned=!signedIn&&['own','friends','inbox','following'].includes(tab);
 const formats='<nav aria-label="'+t('Formato','Format','Format','Formato')+'"><a href="'+lane(url,'short')+'"'+(mode==='short'?' aria-current="page"':'')+'>'+short+'</a><a href="'+lane(url,'long')+'"'+(mode==='long'?' aria-current="page"':'')+'>'+long+'</a></nav>';
 const fmt=new Intl.NumberFormat(codes[locale]), member=t('Membro','Member','Membre','Miembro');
 const handle=profile&&typeof profile.id==='string'&&key.test(profile.id)?profile.id:null;
 const display=handle?String(profile.name||member+' '+handle.slice(0,8).toUpperCase()).trim().slice(0,80):'';
 const actionProfile=handle&&relationships?'<button type="button" class="video-rel-open feed-button" data-rel-user="'+handle+'" data-rel-title="'+esc(display)+'">'+t('Seguir ou adicionar','Follow or add friend','Suivre ou ajouter','Seguir o añadir')+'</button>':'';
 const mayEdit=!!handle&&signedIn&&(tab==='own'||profile.isOwner===true);
 const pageSite=handle?safeProfileSite(profile.website):null;
 const avatar=profile?.hasAvatar?'<img width="80" height="80" src="/perfil-video/'+handle+'.jpg" alt="">':esc(display.slice(0,1).toUpperCase());
 const bioLine=profile?.bio?'<p class="feed-profile-bio">'+esc(profile.bio)+'</p>':'';
 const siteLine=pageSite?'<a class="feed-profile-site" target="_blank" rel="noopener noreferrer nofollow ugc" href="'+esc(pageSite)+'">'+esc(new URL(pageSite).hostname)+' ↗</a>':'';
 const editProfile=mayEdit?renderEditor(t,profile):'';
 const profileTop=handle?'<section class="feed-profile"><div class="feed-avatar" aria-hidden="true">'+avatar+'</div><h2>'+esc(display)+'</h2><p class="feed-handle">@'+esc(profile.handle||handle.slice(0,10))+'</p>'+bioLine+siteLine+'<div class="feed-profile-counts"><div><strong>'+fmt.format(Math.max(0,Number(profile.followers)||0))+'</strong>'+t('Seguidores','Followers','Abonnés','Seguidores')+'</div><div><strong>'+fmt.format(Math.max(0,Number(profile.following)||0))+'</strong>'+t('Seguindo','Following','Abonnements','Siguiendo')+'</div></div><div class="feed-profile-actions">'+(tab==='own'?'<a class="feed-button" href="'+producer+'">'+t('Meus envios','My submissions','Mes envois','Mis envíos')+'</a><a class="feed-button" href="'+lane(url,mode,handle,'profile','uploads')+'">'+t('Ver perfil público','View public profile','Voir le profil public','Ver perfil público')+'</a>':mayEdit?'':actionProfile)+'</div>'+editProfile+'<nav class="feed-profile-tabs"><a '+(profilePosts==='uploads'?'aria-current="page" ':'')+'href="'+lane(url,mode,profileKey,tab,'uploads')+'">'+t('Publicações','Posts','Publications','Publicaciones')+'</a><a '+(profilePosts==='reposts'?'aria-current="page" ':'')+'href="'+lane(url,mode,profileKey,tab,'reposts')+'">'+t('Republicações','Reposts','Republications','Republicaciones')+'</a></nav></section>':'';
 const searchBox=tab==='search'?'<form class="feed-search-form" method="get" action="'+url+'"><input type="hidden" name="aba" value="buscar"><input type="hidden" name="modo" value="'+mode+'"><input type="search" name="q" maxlength="80" aria-label="'+heading+'" placeholder="'+t('Vídeos ou criadores','Videos or creators','Vidéos ou créateurs','Vídeos o creadores')+'" value="'+esc(search)+'"><button class="feed-button" type="submit">'+heading+'</button></form>':'';
 const nearbyForm=tab==='nearby'?'<form class="feed-search-form" method="get" action="'+url+'"><input type="hidden" name="aba" value="perto"><input type="hidden" name="modo" value="'+mode+'"><select name="pais" required aria-label="'+t('País','Country','Pays','País')+'"><option value="">'+t('Escolha um país','Choose a country','Choisir un pays','Elige un país')+'</option>'+regionChoices(locale).map(([v,n])=>'<option value="'+v+'"'+(region===v?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select><button class="feed-button" type="submit">'+t('Ver vídeos','Show videos','Voir les vidéos','Ver vídeos')+'</button></form>':'';
 const emptyMessage=tab==='following'?t('Os vídeos de quem você segue aparecem aqui.','Videos from people you follow appear here.','Les vidéos des comptes suivis s’affichent ici.','Aquí verás vídeos de las cuentas que sigues.'):tab==='friends'?t('Quando um amigo publicar um vídeo aprovado, ele aparece aqui.','Approved videos posted by friends appear here.','Les vidéos approuvées de vos amis s’affichent ici.','Aquí aparecen los vídeos aprobados de tus amigos.'):tab==='search'&&search?t('Nenhum vídeo encontrado para essa busca.','No videos matched your search.','Aucune vidéo ne correspond à la recherche.','No hay vídeos que coincidan con tu búsqueda.'):tab==='nearby'?t('Só aparecem vídeos aprovados com o país escolhido pelo criador.','Only approved videos tagged with the selected country appear here.','Seules les vidéos approuvées associées au pays sélectionné apparaissent ici.','Solo aparecen vídeos aprobados etiquetados con el país seleccionado.'):t('Vídeos aprovados aparecem nesta seção.','Approved videos appear here.','Les vidéos approuvées s’affichent ici.','Aquí aparecen vídeos aprobados.');
 const empty='<div class="feed-empty"><p>'+emptyMessage+'</p></div>';
 const friendsButton=tab==='friends'&&signedIn&&relationships?'<button type="button" class="video-rel-manage feed-button" data-rel-manage>'+connections+'</button>':'';
 const inboxPanel=tab==='inbox'&&signedIn?'<section class="feed-empty"><h2>'+t('Pedidos de amizade','Friend requests','Demandes d’amis','Peticiones de amistad')+'</h2>'+(incoming.length?'<ul class="feed-inbox">'+incoming.slice(0,100).filter(x=>key.test(x.id)).map(x=>'<li><span>'+member+' '+x.id.slice(0,8).toUpperCase()+'</span><button type="button" class="video-rel-open feed-button" data-rel-user="'+x.id+'" data-rel-title="'+member+'">'+t('Ver pedido','View request','Voir la demande','Ver solicitud')+'</button></li>').join('')+'</ul>':'<p>'+t('Nenhum pedido novo.','No new requests.','Aucune nouvelle demande.','No hay nuevas solicitudes.')+'</p>')+'</section>':'';
 return '<!doctype html><html lang="'+codes[locale]+'" class="feed-'+mode+'-page"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#111114"><meta name="referrer" content="strict-origin-when-cross-origin"><title>'+heading+' | Murilo Arts</title><link rel="canonical" href="'+root+route+'">'+locales.map(l=>'<link rel="alternate" hreflang="'+codes[l]+'" href="'+root+lane(videoFeedPaths[l],mode,null,'discover')+'">').join('')+assets('catalog-social',externalSocial)+assets('catalog-account',true)+assets('video-relations',relationships)+'<style>'+CSS+APP_CSS+PROFILE_CSS+'</style></head><body><header class="feed-top"><a class="feed-brand" href="'+home+'">MURILO<b>ARTS</b></a>'+tabsTop+langMenu+'</header><main class="feed-main '+mode+'" data-video-feed data-feed-error="'+t('Não foi possível concluir.','Could not finish.','Action impossible.','No se pudo completar.')+'"><div class="feed-head"><div><p>MURILO ARTS / FEED</p><h1>'+heading+'</h1></div>'+(tab!=='inbox'?formats:'')+(tab==='discover'?'<p class="feed-hint">'+hint+'</p>':'')+friendsButton+'</div>'+profileTop+searchBox+nearbyForm+(notSigned?'<section class="feed-empty">'+signin+'</section>':tab==='inbox'?inboxPanel:tab==='profile'&&!handle?'<section class="feed-empty">'+t('Perfil indisponível.','Profile unavailable.','Profil indisponible.','Perfil no disponible.')+'</section>':items.length?'<div class="feed-list">'+items.map(renderer).join('')+'</div>':tab==='search'&&!search?'':empty)+'</main>'+footer+tabsBottom+accountDialog(t)+'<script>('+boot.toString()+')()</script>'+(mayEdit?'<script>('+initEditor.toString()+')()</script>':'')+'</body></html>';
}
const CSS=':root{color-scheme:dark;--bg:#111114;--dim:#b8b2bc;--hot:#ff6769;--pad:clamp(12px,4vw,48px);--top:65px}*{box-sizing:border-box}[hidden]{display:none!important}html{background:var(--bg)}html.feed-short-page{scroll-snap-type:y proximity}body{margin:0;color:#faf8f8;font:500 15px/1.5 system-ui,sans-serif}a{color:inherit;text-decoration:none}a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid #ffbb9b;outline-offset:3px}.feed-top{position:sticky;z-index:5;top:0;min-height:var(--top);display:flex;align-items:center;gap:clamp(8px,2vw,24px);padding:10px var(--pad);background:#111114f5;border-bottom:1px solid #ffffff20}.feed-brand{font-size:clamp(15px,2.4vw,22px);font-weight:950;letter-spacing:-.07em;white-space:nowrap}.feed-brand b{color:var(--hot)}.feed-upload{margin-left:auto;color:#ff9e9c}.feed-top details{position:relative}.feed-top summary{cursor:pointer;white-space:nowrap}.feed-top details div{position:absolute;right:0;top:calc(100% + 10px);padding:6px;min-width:132px;border-radius:8px;background:#222029;border:1px solid #ffffff30}.feed-top details a{display:block;padding:7px}.feed-top details a[aria-current]{color:#ffb1ad}.feed-main{max-width:1360px;margin:auto;padding:20px var(--pad) 45px}.feed-head{display:grid;grid-template-columns:1fr auto;align-items:end;gap:9px;margin:0 auto 15px}.feed-head h1{margin:0;font-size:clamp(28px,5vw,55px);line-height:1;letter-spacing:-.06em}.feed-head p{margin:0 0 4px;color:var(--dim);font-size:12px}.feed-head div p{color:#ffa5a1;letter-spacing:.13em;font-weight:850;font-size:10px}.feed-head .feed-hint,.feed-links{grid-column:1/-1}.feed-links{display:flex;gap:8px;flex-wrap:wrap}.feed-head nav{display:flex;padding:3px;background:#211e24;border-radius:999px;white-space:nowrap}.feed-head nav a{padding:7px 12px;border-radius:999px;font-weight:800}.feed-head nav a[aria-current]{background:#faf7f8;color:#161218}.feed-list{display:grid;gap:17px}.feed-main.short .feed-head{max-width:540px}.feed-main.short .feed-list{max-width:480px;margin:auto;scroll-snap-type:y proximity}.feed-post{min-width:0;background:#19191d;border-radius:13px;border:1px solid #ffffff12;overflow:hidden}.short .feed-post{scroll-snap-align:start;scroll-margin-top:calc(var(--top) + 10px)}.feed-media{position:relative;display:grid;place-items:center;overflow:hidden;aspect-ratio:16/9;background:#08080b}.short .feed-media{height:min(68vh,750px);height:min(68svh,750px);aspect-ratio:unset}.feed-media.audio{aspect-ratio:16/7;background:radial-gradient(at 66% 20%,#733657,#17131e)}.short .feed-media.audio{height:min(45vh,500px)}.feed-media video,.feed-media iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;border:0}.feed-media audio{width:90%}.feed-load{position:absolute;inset:0;border:0;background:radial-gradient(at 65% 35%,#65324d,#181323 72%);color:#fff;font:inherit;display:grid;place-content:center;gap:10px;justify-items:center;cursor:pointer}.feed-load img{position:absolute;width:100%;height:100%;inset:0;object-fit:cover;opacity:.68}.feed-load i{font-style:normal;font-size:clamp(35px,8vw,95px);line-height:1}.feed-load span{position:relative;background:#141118de;padding:9px 13px;border-radius:5px;font-weight:850}.feed-info{padding:12px 14px 15px}.feed-info h2{margin:3px 0;font-size:17px;line-height:1.28;overflow-wrap:anywhere}.feed-info p{margin:5px 0;color:var(--dim);overflow-wrap:anywhere}.feed-info .feed-author{color:#ffbeb6;font-size:13px}.feed-kicker{color:#ffaba3;font-size:11px;font-weight:800}.feed-actions{display:flex;flex-wrap:wrap;gap:7px 11px;align-items:center;margin-top:8px}.feed-button{border:1px solid #ffffff38;background:#26222b;color:#faf8f8;border-radius:7px;padding:7px 10px;display:inline-flex;font:700 12px/1.4 system-ui,sans-serif;cursor:pointer}.source{font-size:12px;color:#ffada5}.feed-main.long .feed-list{grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))}.feed-empty{max-width:540px;margin:20px auto;padding:24px;border:1px dashed #ffffff33;border-radius:12px;color:var(--dim)}.feed-empty strong{color:#fff}.feed-counts{display:flex;flex-wrap:wrap;gap:4px 12px;color:#c5bec5;font-size:12px;margin-top:8px}.feed-footer{padding:0 var(--pad) 30px;max-width:1360px;margin:auto;display:flex;gap:15px;flex-wrap:wrap;color:#c5bec5;font-size:13px}.feed-info input[data-share-link]{max-width:100%;width:100%;padding:6px;border-radius:4px;border:1px solid #ffffff44;background:#26222b;color:#fff}.feed-info [data-feed-status]:empty{display:none}@media(max-width:580px){:root{--top:57px}.feed-top{gap:9px;font-size:12px}.feed-top .feed-upload{display:none}.feed-top .video-rel-manage{margin-left:auto;font-size:11px}.feed-head nav a{font-size:12px}.short .feed-media{height:min(64vh,650px);height:min(64svh,650px)}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}';
const APP_CSS=`
:root{--dock:66px}.feed-top{justify-content:space-between}.feed-tabs{display:flex;align-items:center;gap:clamp(10px,2.2vw,28px);font-size:13px;font-weight:650;overflow:auto;scrollbar-width:none;white-space:nowrap;min-width:0}.feed-tabs a{display:grid;place-items:center;min-height:44px;color:#c5bec5;border-bottom:2px solid transparent}.feed-tabs a[aria-current]{color:#fff;border-bottom-color:#ff6769}.feed-tabs svg{width:20px;height:20px}.feed-sr{position:absolute;width:1px;height:1px;clip-path:inset(100%);overflow:hidden}.feed-profile{max-width:680px;margin:12px auto 24px;text-align:center;padding:24px 12px 0;background:radial-gradient(ellipse at 50% 0,#452328 0%,#17161b 72%);border:1px solid #ffffff20;border-radius:20px}.feed-avatar{display:grid;place-items:center;margin:auto;width:72px;height:72px;border-radius:50%;background:#fd5a64;color:#151013;font-size:32px;font-weight:900}.feed-profile h2{margin:8px 0 0;overflow-wrap:anywhere}.feed-handle{margin:1px 0 14px;color:var(--dim);font-size:13px}.feed-profile-counts,.feed-profile-actions,.feed-profile-tabs{display:flex;justify-content:center;gap:18px;flex-wrap:wrap}.feed-profile-counts div{min-width:92px;color:var(--dim);font-size:12px}.feed-profile-counts strong{color:#fff;display:block;font-size:22px;line-height:1.15}.feed-profile-actions{margin:14px 0}.feed-profile-tabs a{padding:10px 12px;border-bottom:2px solid transparent}.feed-profile-tabs a[aria-current]{color:#fff;border-color:#ff6769}.feed-dock{position:fixed;left:0;right:0;bottom:0;z-index:6;min-height:calc(var(--dock) + env(safe-area-inset-bottom,0px));padding:5px max(5px,env(safe-area-inset-left,0px)) calc(5px + env(safe-area-inset-bottom,0px));background:#0e0e12f7;border-top:1px solid #ffffff22;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;justify-items:stretch}.feed-dock a{display:grid;min-height:47px;justify-items:center;align-content:center;gap:3px;color:#b6afb9;font-size:clamp(9px,2.5vw,12px);font-weight:730}.feed-dock a[aria-current]{color:#fff}.feed-dock .feed-create svg{width:40px;height:27px;padding:4px;border-radius:9px;background:#ff686d;color:#181218}.feed-footer{padding-bottom:calc(var(--dock) + 32px + env(safe-area-inset-bottom,0px))}.feed-search-form{display:flex;gap:10px;max-width:620px;margin:0 auto 18px}.feed-search-form input[type=search],.feed-search-form select{min-width:0;flex:1;background:#24202a;color:#fff;border:1px solid #ffffff45;border-radius:10px;padding:10px;font:inherit}.feed-inbox{list-style:none;padding:0}.feed-inbox li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #ffffff22}.feed-empty h2{margin:0;color:#fff;font-size:17px}.feed-quick{position:absolute;z-index:2;right:9px;bottom:40px;display:grid;gap:6px}.feed-quick .feed-button{border-radius:50%;width:42px;height:42px;display:grid;place-items:center;padding:0;background:#111014d9;box-shadow:0 2px 6px #0005}.feed-quick .feed-button[aria-pressed=true]{color:#ff696d}.feed-quick .feed-button[aria-pressed=true] svg{fill:currentColor}
@media(max-width:620px){:root{--top:94px}.feed-top{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;gap:2px 6px;padding:5px var(--pad) 0}.feed-brand{grid-row:1;align-self:center}.feed-top details{grid-column:2;grid-row:1;z-index:1}.feed-tabs{grid-column:1/-1;grid-row:2;justify-content:space-between;font-size:clamp(10px,2.85vw,13px);line-height:1.2;gap:8px}.feed-top details div{z-index:2}.feed-main{padding-top:13px}.feed-main.short:not(:has(.feed-profile)) .feed-post{margin-inline:calc(-1 * var(--pad));border-radius:0;border-left:0;border-right:0}.short .feed-media{height:min(62svh,720px);height:clamp(180px,calc(100svh - var(--top) - var(--dock) - 155px),680px)}.feed-head h1{font-size:clamp(25px,6.5vw,40px)}.feed-actions{gap:7px}.feed-button{min-height:36px;align-items:center}.feed-post{scroll-margin-bottom:calc(var(--dock) + 8px)}}
@media(min-width:1000px){.feed-dock{left:50%;right:auto;width:460px;transform:translateX(-50%);border-radius:16px 16px 0 0;border:1px solid #ffffff22;border-bottom:0}}
`;
module.exports={renderVideoFeed,videoFeedPaths,safeMedia};
