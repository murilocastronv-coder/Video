'use strict';
function accountDialog(t){
 return `<dialog id="catalog-account-dialog" class="catalog-account-dialog" aria-labelledby="account-dialog-title">
 <div class="account-dialog-head"><div><p class="label">MURILO ARTS</p><h2 id="account-dialog-title">${t('Sua conta','Your account','Votre compte','Tu cuenta')}</h2></div><form method="dialog"><button class="media-close" aria-label="${t('Fechar','Close','Fermer','Cerrar')}">×</button></form></div>
 <div class="account-dialog-content"><div class="account-choice" role="group" aria-label="${t('Acesso à conta','Account access','Accès au compte','Acceso a la cuenta')}"><button type="button" data-account-mode="login" aria-pressed="true">${t('Entrar','Sign in','Se connecter','Iniciar sesión')}</button><button type="button" data-account-mode="signup" aria-pressed="false">${t('Criar conta','Create account','Créer un compte','Crear cuenta')}</button></div>
 <form id="catalog-account-form">
 <label id="catalog-account-name" hidden>${t('Nome','Name','Nom','Nombre')}<input name="name" autocomplete="name" maxlength="80"></label>
 <label>${t('E-mail','Email','E-mail','Correo electrónico')}<input type="email" name="email" autocomplete="email" inputmode="email" maxlength="254" required></label>
 <label id="catalog-account-pass">${t('Senha','Password','Mot de passe','Contraseña')}<input type="password" name="password" autocomplete="current-password" maxlength="128" required></label>
 <small id="catalog-account-hint" hidden>${t('Use pelo menos 8 caracteres.','Use at least 8 characters.','Utilisez au moins 8 caractères.','Usa al menos 8 caracteres.')}</small>
 <button type="submit" class="cta" id="catalog-account-submit">${t('Entrar','Sign in','Se connecter','Iniciar sesión')}</button>
 <button type="button" class="account-text-button" data-account-mode="reset">${t('Esqueci a senha','Forgot password','Mot de passe oublié','Olvidé mi contraseña')}</button>
 <p id="catalog-account-error" role="status" hidden></p>
 </form></div></dialog>`;
}
function dashboardFeature({t,esc,user,home,label,paths,displayed,unavailable}){
 const title=t('Minha biblioteca','My library','Ma bibliothèque','Mi biblioteca');
 const signed=!!user;
 const categories={game:'jogo',series:'series',film:'filmes',music:'musicas'};
 const symbols={game:'✦',series:'▤',film:'◈',music:'♫'};
 const counts=Object.keys(paths).map(k=>[k,displayed(k).length]);
 const name=String(user?.name||'').trim().split(/\s+/)[0].slice(0,32);
 return `<section class="library-hero"><div><p class="label">${t('ESPAÇO PESSOAL','YOUR SPACE','ESPACE PERSONNEL','TU ESPACIO')} / MURILO ARTS</p><h1>${title}</h1>
 <p>${signed?t('Volte aos jogos, episódios, filmes e faixas que você salvou. Só você vê sua lista.','Return to your saved games, episodes, films and tracks. Only you can see your list.','Retrouvez vos jeux, épisodes, films et titres enregistrés. Cette liste est privée.','Vuelve a tus juegos, episodios, películas y pistas guardadas. Solo tú puedes ver tu lista.'):t('Guarde suas descobertas e volte quando quiser. Crie uma conta ou entre para salvar sua lista em outros aparelhos.','Keep your discoveries and return anytime. Create an account or sign in to keep your list across devices.','Gardez vos découvertes à portée de main. Créez un compte ou connectez-vous pour retrouver votre liste sur vos appareils.','Guarda tus descubrimientos y vuelve cuando quieras. Crea una cuenta o inicia sesión para guardar tu lista en otros dispositivos.')}</p>
 ${!signed?`<div class="actions"><button type="button" class="cta" data-account-open="signup">${t('Criar conta','Create account','Créer un compte','Crear cuenta')}</button><button type="button" class="cta secondary" data-account-open="login">${t('Entrar','Sign in','Se connecter','Iniciar sesión')}</button></div>`:''}</div>
 <aside class="library-profile"><div class="library-mark" aria-hidden="true">${signed&&name?esc(name[0].toLocaleUpperCase()):'✦'}</div><div><p class="label">${signed?t('Perfil privado','Private profile','Profil privé','Perfil privado'):t('Sua coleção','Your collection','Votre collection','Tu colección')}</p><h2>${signed?esc(name||title):t('Favoritos em um só lugar','All your favorites in one place','Tous vos favoris au même endroit','Tus favoritos en un solo lugar')}</h2>${signed?`<p>${esc(user.email||'')}</p><button class="account-text-button" type="button" data-account-logout>${t('Sair','Sign out','Se déconnecter','Cerrar sesión')}</button>`:''}</div></aside></section>
 ${signed&&!unavailable?`<nav class="library-stats" aria-label="${title}">${counts.map(([k,n])=>`<a href="#${categories[k]}" data-library-kind="${k}"><span aria-hidden="true">${symbols[k]}</span><b data-library-count="${k}">${n}</b><small>${label(k)}</small></a>`).join('')}</nav>`:''}
 ${unavailable?`<p class="library-notice" role="status">${t('Sua biblioteca não carregou. Atualize a página daqui a pouco.','Your library could not load. Try refreshing in a moment.','Impossible de charger votre bibliothèque. Réessayez dans un instant.','No se pudo cargar tu biblioteca. Vuelve a intentarlo en un momento.')}</p>`:''}`;
}
module.exports={accountDialog,dashboardFeature};
