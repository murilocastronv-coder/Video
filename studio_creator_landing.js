'use strict';

const {locales,codes}=require('./community_locale');
const paths={pt:'/criadores',en:'/en/creators',fr:'/fr/createurs',es:'/es/creadores'};
const creatorByPath=new Map(codes.map(k=>[paths[k],k]));
const base='https://muriloarts.art';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const content={
pt:{
kicker:'PARA CRIADORES DE CINEMA COM IA',title:'Sua história merece uma tela.',intro:'Publique séries, filmes e curtas feitos com IA no Murilo Arts. Envie seu arquivo ou um link do YouTube e acompanhe a curadoria pelo painel, sem tirar suas produções do ar em outras plataformas.',start:'Enviar minha obra',dashboard:'Meu painel',catalog:'Assistir',how:'Como funciona',ready:'Disponível',planned:'Em preparação',steps:[
['Envie sua produção','Use o link do YouTube ou envie o arquivo, quando o envio direto estiver disponível. Informe o idioma, como usou IA e confirme os direitos.'],
['Acompanhe a curadoria','Veja no seu painel o status de cada envio. Só as obras aprovadas entram no catálogo público.'],
['Ofereça episódios de estreia','O modelo planejado permite deixar os primeiros episódios abertos e vender acesso aos seguintes. Nenhuma obra gratuita mudou de preço.'],
['Receba pelas suas obras','Vendas, gorjetas e repasses ainda não estão ativos. Planeje um cenário com o simulador abaixo.']],
calc:'Simule a venda de episódios',calcIntro:'Compare cenários antes de definir seu preço. O cálculo usa uma divisão ilustrativa de 70% para o criador e 30% para a plataforma.',inputs:['Compradores','Episódios por comprador','Preço por episódio (€)'],gross:'Total das vendas',share:'Parte do criador (70%)',note:'Simulação, não previsão de renda. Não inclui impostos, estornos ou taxas de pagamento.',faq:'Perguntas frequentes',qas:[
['Tenho que tirar meus vídeos do YouTube?','Não. Você pode enviar o link sem apagar o original. A sincronização automática de canal ainda não está disponível.'],
['Quais obras posso enviar?','Séries, filmes e curtas feitos com IA. Você precisa ter autorização para usar os vídeos, músicas, vozes e demais materiais. Todo envio passa por curadoria.'],
['Já dá para cobrar ou sacar?','Não. Desbloqueio pago, gorjetas e saques dependem da integração de pagamentos e do cadastro dos criadores. O site não cobra nada por esta página.']],
end:'Já tem uma série ou um curta pronto?',send:'Publicação sujeita à curadoria.',series:'Séries',films:'Filmes',shorts:'Curtas',skip:'Ir para o conteúdo',lang:'Idiomas',currency:'pt-BR'},
en:{
kicker:'FOR AI FILMMAKERS',title:'Your story deserves a screen.',intro:'Publish AI-made series, films and shorts on Murilo Arts. Send a file or a YouTube link and track the review in your dashboard without removing releases from other platforms.',start:'Submit my work',dashboard:'My dashboard',catalog:'Watch',how:'How it works',ready:'Available',planned:'In preparation',steps:[
['Submit your work','Send a YouTube link or upload a file where direct upload is available. Specify the language, explain your use of AI, and confirm the rights.'],
['Track your review','See the status of each submission in your dashboard. Only approved works appear in the public catalog.'],
['Offer free premieres','The planned model would let you offer the first episodes free and charge for access to later ones. No existing free titles changed price.'],
['Earn from your work','Sales, tips and payouts are not active yet. Explore a scenario with the calculator below.']],
calc:'Estimate episode sales',calcIntro:'Compare scenarios before setting a price. The calculator uses an illustrative split of 70% for the creator and 30% for the platform.',inputs:['Buyers','Episodes per buyer','Price per episode (€)'],gross:'Total sales',share:'Creator share (70%)',note:'Illustration, not an earnings forecast. Excludes taxes, refunds and processing fees.',faq:'Frequently asked questions',qas:[
['Do I have to remove my YouTube videos?','No. Submit the link without removing the original. Automatic channel sync is not available yet.'],
['What can I submit?','AI-made series, films and shorts. You must have the rights to the video, music, voices and other materials. All submissions are reviewed.'],
['Can I charge or withdraw money now?','Not yet. Paid unlocks, tips and payouts require payment integration and creator onboarding. This page does not charge you.']],
end:'Have a series or a short ready?',send:'Publication is subject to review.',series:'Series',films:'Films',shorts:'Shorts',skip:'Skip to content',lang:'Languages',currency:'en-IE'},
fr:{
kicker:'POUR LES CINÉASTES IA',title:'Votre histoire mérite un écran.',intro:'Publiez vos séries, films et courts métrages réalisés avec l’IA sur Murilo Arts. Déposez un fichier ou un lien YouTube et suivez la validation depuis votre espace, sans retirer vos œuvres des autres plateformes.',start:'Proposer mon œuvre',dashboard:'Mon espace',catalog:'Regarder',how:'Comment ça marche',ready:'Disponible',planned:'En préparation',steps:[
['Proposez votre œuvre','Partagez un lien YouTube ou un fichier si le dépôt direct est disponible. Indiquez la langue, l’usage de l’IA et confirmez vos droits.'],
['Suivez la validation','Consultez le statut de chaque envoi dans votre espace. Seules les œuvres validées apparaissent dans le catalogue public.'],
['Offrez les premiers épisodes','Le modèle prévu permettra de proposer les premiers épisodes en accès libre, puis de vendre les suivants. Aucun titre gratuit existant n’a changé de prix.'],
['Touchez des revenus','Ventes, pourboires et versements ne sont pas encore actifs. Testez un scénario avec le simulateur ci-dessous.']],
calc:'Simulez les ventes d’épisodes',calcIntro:'Comparez des scénarios avant de fixer un prix. Le calcul utilise un partage indicatif : 70 % pour le créateur et 30 % pour la plateforme.',inputs:['Acheteurs','Épisodes par acheteur','Prix par épisode (€)'],gross:'Total des ventes',share:'Part du créateur (70 %)',note:'Simulation, sans garantie de revenus. Hors taxes, remboursements et frais de paiement.',faq:'Questions fréquentes',qas:[
['Dois-je retirer mes vidéos de YouTube ?','Non. Proposez votre lien sans supprimer la vidéo originale. La synchronisation automatique d’une chaîne n’est pas encore disponible.'],
['Quelles œuvres puis-je proposer ?','Des séries, films et courts métrages réalisés avec l’IA. Vous devez détenir les droits sur la vidéo, la musique, les voix et les autres éléments. Chaque envoi est validé.'],
['Puis-je vendre ou retirer de l’argent maintenant ?','Pas encore. L’accès payant, les pourboires et les versements nécessitent une intégration de paiement et l’inscription des créateurs. Cette page ne prélève aucun paiement.']],
end:'Votre série ou votre court métrage est prêt ?',send:'Publication soumise à validation.',series:'Séries',films:'Films',shorts:'Courts',skip:'Aller au contenu',lang:'Langues',currency:'fr-FR'},
es:{
kicker:'PARA CINEASTAS DE IA',title:'Tu historia merece una pantalla.',intro:'Publica series, películas y cortos hechos con IA en Murilo Arts. Envía un archivo o un enlace de YouTube y sigue la revisión sin retirar tus obras de otras plataformas.',start:'Enviar mi obra',dashboard:'Mi panel',catalog:'Ver',how:'Cómo funciona',ready:'Disponible',planned:'En preparación',steps:[
['Envía tu obra','Comparte un enlace de YouTube o sube un archivo si la carga directa está disponible. Indica el idioma, cómo usaste la IA y confirma tus derechos.'],
['Sigue la revisión','Consulta el estado de cada envío desde tu panel. Solo las obras aprobadas entran en el catálogo público.'],
['Ofrece estrenos gratuitos','El modelo previsto permitirá ofrecer los primeros episodios gratis y cobrar por los siguientes. Ninguna obra gratuita existente cambió de precio.'],
['Gana con tus obras','Las ventas, propinas y retiros aún no están activos. Prueba un escenario con la calculadora.']],
calc:'Simula las ventas de episodios',calcIntro:'Compara escenarios antes de fijar un precio. El cálculo usa un reparto ilustrativo: 70 % para el creador y 30 % para la plataforma.',inputs:['Compradores','Episodios por comprador','Precio por episodio (€)'],gross:'Ventas totales',share:'Parte del creador (70 %)',note:'Simulación, no pronóstico de ingresos. No incluye impuestos, reembolsos ni comisiones de pago.',faq:'Preguntas frecuentes',qas:[
['¿Debo retirar mis videos de YouTube?','No. Envía el enlace sin borrar el video original. La sincronización automática del canal aún no está disponible.'],
['¿Qué obras puedo enviar?','Series, películas y cortos hechos con IA. Debes tener los derechos de video, audio, voces y demás materiales. Revisamos todos los envíos.'],
['¿Ya puedo cobrar o retirar dinero?','Aún no. El acceso de pago, las propinas y los retiros requieren una pasarela de pago y el registro de los creadores. Esta página no realiza cobros.']],
end:'¿Ya tienes una serie o un corto listo?',send:'Publicación sujeta a revisión.',series:'Series',films:'Películas',shorts:'Cortos',skip:'Saltar al contenido',lang:'Idiomas',currency:'es-ES'}
};
const cats={
pt:['/catalogo/series','/catalogo/filmes','/videos'],en:['/en/catalog/series','/en/catalog/films','/en/videos'],
fr:['/fr/catalogue/series','/fr/catalogue/films','/fr/videos'],es:['/es/catalogo/series','/es/catalogo/peliculas','/es/videos']};
function render(locale){
 const c=content[locale], loc=locales[locale], e=k=>esc(c[k]), money=new Intl.NumberFormat(c.currency,{style:'currency',currency:'EUR'});
 const alternates=codes.map(k=>'<link rel="alternate" hreflang="'+locales[k].tag+'" href="'+base+paths[k]+'">').join('');
 const languages=codes.map(k=>'<a href="'+paths[k]+'" hreflang="'+locales[k].tag+'" lang="'+locales[k].tag+'" aria-label="'+esc(locales[k].name)+'"'+(k===locale?' aria-current="page"':'')+'>'+k.toUpperCase()+'</a>').join('');
 const steps=c.steps.map(([title,desc],i)=>'<li><span class="step-no">0'+(i+1)+'</span><span class="status'+(i<2?' live':'')+'">'+e(i<2?'ready':'planned')+'</span><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p></li>').join('');
 const input=(i,id,value,min,max,step)=>'<label for="'+id+'">'+esc(c.inputs[i])+'<input id="'+id+'" type="number" inputmode="'+(step===1?'numeric':'decimal')+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" required></label>';
 const cta='<a class="button primary" href="'+loc.submit+'">'+e('start')+' <span aria-hidden="true">→</span></a>';
 return '<!doctype html><html lang="'+loc.tag+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0c0b10"><title>'+e('title')+' | Murilo Arts</title><meta name="description" content="'+e('intro')+'"><link rel="canonical" href="'+base+paths[locale]+'">'+alternates+'<link rel="alternate" hreflang="x-default" href="'+base+paths.pt+'"><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/cartas/creator-studio.css?v=1"><script src="/cartas/creator-estimator.js?v=1" defer></script></head><body>'+
 '<a href="#main" class="skip">'+e('skip')+'</a><header class="mast"><div class="shell bar"><a class="brand" href="'+loc.home+'">MURILO<b>ARTS</b></a><nav class="browse" aria-label="'+e('catalog')+'">'+['series','films','shorts'].map((k,i)=>'<a href="'+cats[locale][i]+'">'+e(k)+'</a>').join('')+'</nav><nav class="languages" aria-label="'+e('lang')+'">'+languages+'</nav><a class="dash" href="'+loc.producer+'">'+e('dashboard')+'</a></div></header>'+
 '<main id="main"><section class="hero"><div class="shell hero-body"><div class="eyebrow"><span aria-hidden="true"></span>'+e('kicker')+'</div><h1>'+e('title')+'</h1><p>'+e('intro')+'</p><div class="actions">'+cta+'<a class="button secondary" href="'+loc.home+'">'+e('catalog')+'</a></div></div></section>'+
 '<section class="shell section" id="como-funciona"><h2>'+e('how')+'</h2><ol class="steps">'+steps+'</ol></section>'+
 '<section class="section calculator" id="simulador"><div class="shell calc-grid"><div><div class="eyebrow">MURILO ARTS STUDIO</div><h2>'+e('calc')+'</h2><p>'+e('calcIntro')+'</p></div><div class="calc-card" data-estimator="'+e('currency')+'"><div class="fields">'+input(0,'buyers',100,0,10000000,1)+input(1,'episodes',3,1,200,1)+input(2,'price',0.99,0,100,0.01)+'</div><dl class="results" aria-live="polite"><div><dt>'+e('gross')+'</dt><dd id="gross">'+money.format(297)+'</dd></div><div><dt>'+e('share')+'</dt><dd id="share">'+money.format(207.90)+'</dd></div></dl><p class="fine">'+e('note')+'</p></div></div></section>'+
 '<section class="shell section faq"><h2>'+e('faq')+'</h2>'+c.qas.map(([q,a])=>'<details><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join('')+'</section>'+
 '<section class="closing"><div class="shell section"><h2>'+e('end')+'</h2><p>'+e('send')+'</p><div class="actions">'+cta+'<a class="button secondary" href="'+loc.producer+'">'+e('dashboard')+'</a></div></div></section></main>'+
 '<footer><div class="shell"><a class="brand" href="'+loc.home+'">MURILO<b>ARTS</b></a><span>Murilo Arts &amp; Studios</span></div></footer></body></html>';
}
function serve(req,res,locale){
 const get=req.method==='GET',head=req.method==='HEAD';
 if(!get&&!head){res.writeHead(405,{'Allow':'GET, HEAD','Cache-Control':'no-store'});return res.end();}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Language':locales[locale].tag,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
 res.end(head?undefined:render(locale));
}
module.exports={paths,creatorByPath,serve};
