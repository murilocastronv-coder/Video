'use strict';
const paths={pt:'/eternal-monsters-online',en:'/en/eternal-monsters-online',fr:'/fr/eternal-monsters-online',es:'/es/eternal-monsters-online'};
const byPath=new Map(Object.entries(paths).map(([l,p])=>[p,l]));
const assets=new Set(['world.js','client.js','story.js','combat.js','regions.js','audio.js','adventure.js','css','cover.webp'].map(a=>'/cartas/eternal'+(a==='css'?'.':'-')+a));
const account={pt:'/minha-conta',en:'/en/my-library',fr:'/fr/ma-bibliotheque',es:'/es/mi-biblioteca'};
const copy={
pt:['Prévia jogável · Fase 1','O Primeiro Vínculo','O Coração de Aether se partiu. Comece no Vale das Origens, escolha seu companheiro, caminhe até Élia e descubra como usar os Núcleos de Vínculo.','Nome do treinador','Escolha seu inicial','Entrar no Vale','Minha conta Murilo Arts','Ativar presença online','Desativar presença online','Pular','Interagir','Correr','Qualidade gráfica','Baixa','Média','Alta','Ultra','Missão atual','Vá até Élia na praça.','Chegue perto de uma criatura selvagem para interagir.','Coleção','Voltar','Mapa do Vale','Fase 1 em teste. Outras regiões e sistemas ainda não estão abertos.','Idiomas'],
en:['Playable preview · Phase 1','The First Bond','The Heart of Aether has shattered. Start in Origin Valley, choose your companion, walk to Élia, and learn how Bond Cores work.','Trainer name','Choose your starter','Enter the valley','My Murilo Arts account','Enable online presence','Disable online presence','Jump','Interact','Run','Graphics quality','Low','Medium','High','Ultra','Current quest','Find Élia in the plaza.','Get close to a wild creature to interact.','Collection','Back','Valley map','Phase 1 is in testing. More regions and systems are not yet open.','Languages'],
fr:['Aperçu jouable · Phase 1','Le premier lien','Le Cœur d’Aether s’est brisé. Dans la Vallée des Origines, choisissez votre compagnon, allez voir Élia et apprenez à utiliser les Noyaux de Lien.','Nom du dresseur','Choisissez votre première créature','Entrer dans la vallée','Mon compte Murilo Arts','Activer la présence en ligne','Désactiver la présence en ligne','Sauter','Interagir','Courir','Qualité graphique','Basse','Moyenne','Haute','Ultra','Quête actuelle','Retrouvez Élia sur la place.','Approchez une créature sauvage pour interagir.','Collection','Retour','Carte de la vallée','Phase 1 en test. Les autres régions et systèmes ne sont pas encore ouverts.','Langues'],
es:['Vista previa jugable · Fase 1','El Primer Vínculo','El Corazón de Aether se rompió. Comienza en el Valle de los Orígenes, elige a tu compañero, busca a Élia y aprende a usar los Núcleos de Vínculo.','Nombre del entrenador','Elige a tu criatura inicial','Entrar al valle','Mi cuenta de Murilo Arts','Activar la presencia en línea','Desactivar la presencia en línea','Saltar','Interactuar','Correr','Calidad gráfica','Baja','Media','Alta','Ultra','Misión actual','Busca a Élia en la plaza.','Acércate a una criatura salvaje para interactuar.','Colección','Volver','Mapa del valle','Fase 1 en pruebas. Otras regiones y sistemas aún no están disponibles.','Idiomas']
};
const controls={
 pt:['Controles do jogo','Arraste o joystick para andar. Arraste a cena para girar a câmera.','Tela cheia','Sair da tela cheia','Vista frontal','Voltar à câmera de jogo','Ajustes','Aproximar','Afastar','Joystick de movimento'],
 en:['Game controls','Drag the joystick to move. Drag the scene to rotate the camera.','Full screen','Exit full screen','Front view','Return to game camera','Settings','Zoom in','Zoom out','Movement joystick'],
 fr:['Commandes du jeu','Faites glisser le joystick pour avancer et la scène pour tourner la caméra.','Plein écran','Quitter le plein écran','Vue de face','Revenir à la caméra de jeu','Réglages','Zoom avant','Zoom arrière','Joystick de déplacement'],
 es:['Controles del juego','Arrastra el joystick para moverte y la escena para girar la cámara.','Pantalla completa','Salir de pantalla completa','Vista frontal','Volver a la cámara de juego','Ajustes','Acercar','Alejar','Joystick de movimiento']
};
function render(locale='pt',{onlinePreview=false}={}){
 const l=Object.hasOwn(paths,locale)?locale:'pt', s=copy[l], c=controls[l];
 const alpha={
 pt:['Jogo oficial Murilo Arts · Prévia jogável','Explore, lute e capture no modo solo. O progresso fica neste navegador. O modo online ainda está em desenvolvimento.'],
 en:['Murilo Arts official game · Playable preview','Explore, battle and capture in solo mode. Progress stays in this browser. Online play is still in development.'],
 fr:['Jeu officiel Murilo Arts · Aperçu jouable','Explorez, combattez et capturez en solo. La progression reste dans ce navigateur. Le mode en ligne est en développement.'],
 es:['Juego oficial de Murilo Arts · Vista previa jugable','Explora, lucha y captura en solitario. El progreso se guarda en este navegador. El modo en línea sigue en desarrollo.']
 }[l];
 return `<!doctype html><html lang="${l==='pt'?'pt-BR':l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#11181a"><title>Eternal Monsters Online | Murilo Arts</title><link rel="stylesheet" href="/cartas/eternal.css?v=4"><script defer src="/cartas/eternal-story.js?v=1"></script><script defer src="/cartas/eternal-regions.js?v=1"></script><script defer src="/cartas/eternal-combat.js?v=1"></script><script defer src="/cartas/eternal-audio.js?v=1"></script><script defer src="/cartas/eternal-adventure.js?v=1"></script><script defer src="/cartas/eternal-client.js?v=4"></script></head><body data-eternal-locale="${l}" data-eternal-mode="${onlinePreview?'online':'guest'}"><header><a class="brand" href="/">MURILO<b>ARTS</b></a><nav aria-label="${s[24]}">${Object.entries(paths).map(([k,p])=>`<a href="${p}"${k===l?' aria-current="page"':''} hreflang="${k}">${k.toUpperCase()}</a>`).join('')}</nav></header><main><section class="intro"><p class="kicker">${alpha[0]}</p><h1>Eternal Monsters <i>Online</i></h1><p class="subtitle">${s[1]}</p><p>${s[2]}</p>${onlinePreview?'':'<p>'+alpha[1]+'</p>'}</section><p id="em-status" role="status"></p><section id="em-profile" class="panel"><form id="em-create"><label>${s[3]} <input id="em-name" name="name" minlength="2" maxlength="24" autocomplete="nickname" required></label><fieldset><legend>${s[4]}</legend><div class="starters" id="em-starters"></div></fieldset><button type="submit" class="primary">${s[5]}</button> <a class="ordinary" id="em-account"${onlinePreview?'':' hidden'} href="${account[l]}">${s[6]}</a></form></section><section id="em-play" hidden>
 <section class="world-stage" id="em-stage" aria-label="${c[0]}">
  <div class="world"><canvas id="em-canvas" tabindex="0" aria-label="3D"></canvas></div>
  <div class="world-top"><div><strong id="em-alias"></strong><p id="em-live"></p></div><canvas id="em-map" width="100" height="100" aria-label="${s[22]}"></canvas></div>
  <div class="world-tools">
   <button id="em-full" type="button" aria-label="${c[2]}" title="${c[2]}" data-on="${c[2]}" data-off="${c[3]}" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>
   <details class="world-settings"><summary aria-label="${c[6]}" title="${c[6]}">⚙</summary><div>
    <label>${s[12]} <select id="em-quality">${['low','medium','high','ultra'].map((q,i)=>`<option value="${q}"${i===1?' selected':''}>${s[13+i]}</option>`).join('')}</select></label>
    <div class="world-zoom" role="group" aria-label="Zoom"><button id="em-near" type="button" aria-label="${c[7]}" title="${c[7]}">＋</button><button id="em-far" type="button" aria-label="${c[8]}" title="${c[8]}">−</button></div>
    <button id="em-online" type="button" data-start="${s[7]}" data-stop="${s[8]}" hidden>${s[7]}</button>
   </div></details>
  </div>
  <div class="adventure-tools" id="em-adventure-tools" hidden></div>
  <p id="em-world-message" role="status" hidden></p>
  <div class="game-controls">
   <div id="em-joystick" class="analog-stick" role="group" aria-label="${c[9]}"><svg class="analog-mark" viewBox="0 0 80 80" aria-hidden="true"><path d="M36 13l4-5 4 5m23 23 5 4-5 4M44 67l-4 5-4-5M13 44l-5-4 5-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="analog-thumb" aria-hidden="true"></span></div>
   <div class="action-cluster">
    <button type="button" id="em-interact" class="primary" disabled><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16v12H9l-5 4zM8 9h8m-8 3h6"/></svg><span>${s[10]}</span></button>
    <button type="button" id="em-jump"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 11 6-6 6 6m-6-6v15"/></svg><span>${s[9]}</span></button>
    <button type="button" id="em-run" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m13 3-9 12h7l-1 6 10-12h-7z"/></svg><span>${s[11]}</span></button>
    <button type="button" id="em-portrait" aria-label="${c[4]}" title="${c[4]}" data-on="${c[4]}" data-off="${c[5]}" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 7h5l2-3h4l2 3h5v13H3z"/><circle cx="12" cy="13" r="3.2"/></svg></button>
   </div>
  </div>
  <dialog class="adventure-dialog" id="em-adventure-dialog"></dialog>
  <dialog class="adventure-dialog battle-dialog" id="em-battle-dialog"></dialog>
  <dialog id="em-dialog"><h2 id="em-dialog-title"></h2><p id="em-dialog-text"></p><progress id="em-meter" max="100" hidden></progress><div id="em-choices"></div><button type="button" id="em-close">${s[21]}</button></dialog>
 </section><p id="em-touch-help">${c[1]}</p><section id="em-adventure-summary" class="panel adventure-summary" hidden></section><div class="details"><section class="panel"><p class="kicker">${s[17]}</p><p id="em-quest" data-first="${s[18]}" data-next="${s[19]}">${s[18]}</p></section><section class="panel"><p class="kicker">${s[20]}</p><ul id="em-roster"></ul></section></div><section id="em-idle" class="panel" hidden></section></section></main><footer>${onlinePreview?s[23]:alpha[1]}</footer></body></html>`;
}
module.exports={paths,byPath,assets,render};
