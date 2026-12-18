'use strict';

const codes=['pt','en','fr','es'];
const locales={
  pt:{tag:'pt-BR',name:'Português',home:'/',submit:'/enviar',producer:'/produtor'},
  en:{tag:'en',name:'English',home:'/en',submit:'/en/submit',producer:'/en/producer'},
  fr:{tag:'fr',name:'Français',home:'/fr',submit:'/fr/proposer',producer:'/fr/producteur'},
  es:{tag:'es',name:'Español',home:'/es',submit:'/es/enviar',producer:'/es/productor'}
};
const copy={
  pt:{
    categories:{game:'Jogo',series:'Série',film:'Filme',music:'Música'},
    statuses:{pending:'Pendente',approved:'Aprovada',rejected:'Recusada',unpublished:'Oculta'},
    languages:{pt:'Português (Brasil)',en:'Inglês',fr:'Francês',es:'Espanhol'},
    catalog:'← Catálogo', languageNav:'Idioma da página', language:'Idioma da obra', languageHint:'Escolha o idioma principal da obra, não o idioma desta página.', chooseLanguage:'Escolha um idioma', unspecified:'Idioma não informado',
    community:'Comunidade', submitTitle:'Envie sua obra', submitIntro:'Envie o link de um jogo, série, filme ou música original que você criou com IA. A obra só aparece no catálogo após revisão.',
    title:'Título', category:'Categoria', chooseCategory:'Escolha uma categoria', creator:'Nome artístico ou estúdio', url:'Link público da obra (HTTPS)', description:'Descrição para o catálogo', ai:'Como a IA participou da criação?',
    aiHint:'Descreva as ferramentas e o que foi gerado ou transformado. Não coloque dados pessoais ou links privados.',
    confirmAI:'Confirmo que usei IA na criação desta obra.', confirmRights:'Aceito as regras da comunidade e confirmo que criei a obra ou tenho autorização para compartilhar e reproduzir seu conteúdo no catálogo.',
    aiConsent:'Aceito a triagem opcional pela OpenAI. Só o título, a categoria, a descrição, o domínio do link e o uso de IA declarado são enviados. A decisão de publicar continua na curadoria.',
    rights:'Você mantém seus direitos. Se aprovada, a obra pode ser reproduzida no catálogo quando a fonte autorizar.', submit:'Enviar para revisão',
    producer:'Painel do produtor', producers:'Produtores', accountIntro:'Entre com a mesma conta do site para enviar obras e acompanhar a revisão.',
    js:'O login neste painel precisa de JavaScript. Você também pode entrar pela conta no site e voltar.',
    login:'Entrar', signup:'Criar conta', name:'Seu nome', email:'E-mail', password:'Senha',
    loginFail:'Não foi possível concluir. Confira seus dados e tente novamente.', credentials:'E-mail ou senha incorretos.', existingAccount:'Este e-mail já tem conta. Digite a senha para entrar.',
    privateArea:'Área privada', ownerIntro:'Aqui você acompanha apenas as obras que enviou com esta conta.', newWork:'＋ Enviar obra', submitted:'Enviado para revisão.', noWorks:'Você ainda não enviou nenhuma obra.',
    method:'Método não permitido', denied:'Envio não autorizado', unavailable:'Envios temporariamente indisponíveis.', rateLimit:'Muitas tentativas. Tente de novo mais tarde.',
    fields:'Confira os campos obrigatórios, o idioma da obra, o link HTTPS público e as declarações.', duplicate:'Esse link já foi enviado.', formError:'Não foi possível ler o formulário. Confira os campos e tente de novo.',
    retry:'Temporariamente indisponível. Tente novamente mais tarde.'
  },
  en:{
    categories:{game:'Game',series:'Series',film:'Film',music:'Music'},
    statuses:{pending:'Pending',approved:'Approved',rejected:'Declined',unpublished:'Hidden'},
    languages:{pt:'Brazilian Portuguese',en:'English',fr:'French',es:'Spanish'},
    catalog:'← Catalog', languageNav:'Page language',language:'Work language',languageHint:'Choose the main language of the work, not the language of this page.',chooseLanguage:'Choose a language',unspecified:'Language not specified',
    community:'Community',submitTitle:'Submit your work',submitIntro:'Send a link to an original AI-created game, series, film or track. Submitted work only appears in the catalog after review.',
    title:'Title',category:'Category',chooseCategory:'Choose a category',creator:'Creator or studio name',url:'Public HTTPS link to the work',description:'Catalog description',ai:'How did AI contribute to the work?',
    aiHint:'Describe the tools and what they generated or transformed. Do not include personal data or private links.',
    confirmAI:'I confirm I used AI to create this work.',confirmRights:'I accept the community rules and confirm I created the work or have permission to share and play it in the catalog.',
    aiConsent:'I agree to optional OpenAI screening. Only the title, category, description, link domain and declared AI use are sent. Editors still decide whether to publish.',
    rights:'You keep ownership. Once approved, works can play in the catalog if the source permits embedding.',submit:'Submit for review',
    producer:'Creator dashboard',producers:'Creators',accountIntro:'Use your existing site account to submit work and track its review.',
    js:'Sign-in here requires JavaScript. You can also sign in on the site and return.',
    login:'Sign in',signup:'Create an account',name:'Your name',email:'Email',password:'Password',
    loginFail:'Could not continue. Check your details and try again.',credentials:'Incorrect email or password.',existingAccount:'This email is already registered. Enter your password to sign in.',
    privateArea:'Private area',ownerIntro:'Only the works submitted from this account appear here.',newWork:'＋ Submit a work',submitted:'Submitted for review.',noWorks:'You have not submitted any work yet.',
    method:'Method not allowed',denied:'Submission not authorized',unavailable:'Submissions are temporarily unavailable.',rateLimit:'Too many attempts. Please try again later.',
    fields:'Check the required fields, work language, public HTTPS link and declarations.',duplicate:'This link has already been submitted.',formError:'Could not read the form. Check the fields and try again.',
    retry:'Temporarily unavailable. Please try again later.'
  },
  fr:{
    categories:{game:'Jeu',series:'Série',film:'Film',music:'Musique'},
    statuses:{pending:'En attente',approved:'Approuvée',rejected:'Refusée',unpublished:'Masquée'},
    languages:{pt:'Portugais (Brésil)',en:'Anglais',fr:'Français',es:'Espagnol'},
    catalog:'← Catalogue', languageNav:'Langue de la page',language:'Langue de l’œuvre',languageHint:'Choisissez la langue principale de l’œuvre, et non celle de cette page.',chooseLanguage:'Choisissez une langue',unspecified:'Langue non renseignée',
    community:'Communauté',submitTitle:'Proposer votre œuvre',submitIntro:'Envoyez un lien vers un jeu, une série, un film ou un morceau original créé avec l’IA. L’œuvre n’apparaît dans le catalogue qu’après validation.',
    title:'Titre',category:'Catégorie',chooseCategory:'Choisissez une catégorie',creator:'Nom d’artiste ou de studio',url:'Lien public HTTPS vers l’œuvre',description:'Description pour le catalogue',ai:'Comment l’IA a-t-elle participé à la création ?',
    aiHint:'Précisez les outils utilisés et ce qui a été généré ou transformé. N’incluez ni données personnelles ni liens privés.',
    confirmAI:'Je confirme avoir utilisé l’IA pour créer cette œuvre.',confirmRights:'J’accepte le règlement et confirme avoir créé cette œuvre ou disposer des autorisations nécessaires pour la partager et la diffuser dans le catalogue.',
    aiConsent:'J’accepte la présélection facultative par OpenAI. Seuls le titre, la catégorie, la description, le domaine du lien et l’usage déclaré de l’IA sont transmis. La décision de publier revient à l’équipe éditoriale.',
    rights:'Vous conservez vos droits. Une œuvre approuvée peut être lue dans le catalogue si la source l’autorise.',submit:'Envoyer pour validation',
    producer:'Espace créateur',producers:'Créateurs',accountIntro:'Connectez-vous avec votre compte du site pour proposer vos œuvres et suivre leur validation.',
    js:'La connexion dans cet espace nécessite JavaScript. Vous pouvez aussi vous connecter sur le site, puis revenir ici.',
    login:'Se connecter',signup:'Créer un compte',name:'Votre nom',email:'Adresse e-mail',password:'Mot de passe',
    loginFail:'Impossible de continuer. Vérifiez vos informations et réessayez.',credentials:'Adresse e-mail ou mot de passe incorrect.',existingAccount:'Cette adresse e-mail est déjà inscrite. Saisissez votre mot de passe pour vous connecter.',
    privateArea:'Espace privé',ownerIntro:'Seules les œuvres proposées depuis ce compte apparaissent ici.',newWork:'＋ Proposer une œuvre',submitted:'Œuvre envoyée pour validation.',noWorks:'Vous n’avez pas encore proposé d’œuvre.',
    method:'Méthode non autorisée',denied:'Envoi non autorisé',unavailable:'Les envois sont temporairement indisponibles.',rateLimit:'Trop de tentatives. Réessayez plus tard.',
    fields:'Vérifiez les champs obligatoires, la langue de l’œuvre, le lien HTTPS public et les déclarations.',duplicate:'Ce lien a déjà été proposé.',formError:'Impossible de lire le formulaire. Vérifiez les champs et réessayez.',
    retry:'Service temporairement indisponible. Réessayez plus tard.'
  },
  es:{
    categories:{game:'Juego',series:'Serie',film:'Película',music:'Música'},
    statuses:{pending:'Pendiente',approved:'Aprobada',rejected:'Rechazada',unpublished:'Oculta'},
    languages:{pt:'Portugués (Brasil)',en:'Inglés',fr:'Francés',es:'Español'},
    catalog:'← Catálogo', languageNav:'Idioma de la página',language:'Idioma de la obra',languageHint:'Elige el idioma principal de la obra, no el de esta página.',chooseLanguage:'Elige un idioma',unspecified:'Idioma no indicado',
    community:'Comunidad',submitTitle:'Envía tu obra',submitIntro:'Envía el enlace a un juego, serie, película o canción original que hayas creado con IA. La obra solo aparece en el catálogo después de la revisión.',
    title:'Título',category:'Categoría',chooseCategory:'Elige una categoría',creator:'Nombre artístico o del estudio',url:'Enlace HTTPS público a la obra',description:'Descripción para el catálogo',ai:'¿Cómo contribuyó la IA a la creación?',
    aiHint:'Indica las herramientas y qué elementos generaron o transformaron. No incluyas datos personales ni enlaces privados.',
    confirmAI:'Confirmo que utilicé IA para crear esta obra.',confirmRights:'Acepto las reglas de la comunidad y confirmo que creé la obra o tengo permiso para compartirla y reproducirla en el catálogo.',
    aiConsent:'Acepto la evaluación preliminar opcional de OpenAI. Solo se envían el título, la categoría, la descripción, el dominio del enlace y el uso de IA declarado. El equipo editorial decide si se publica.',
    rights:'Conservas tus derechos. Las obras aprobadas pueden reproducirse en el catálogo cuando la fuente lo autorice.',submit:'Enviar a revisión',
    producer:'Panel del creador',producers:'Creadores',accountIntro:'Entra con tu cuenta del sitio para enviar obras y consultar el estado de la revisión.',
    js:'Para entrar aquí necesitas JavaScript. También puedes iniciar sesión en el sitio y volver.',
    login:'Iniciar sesión',signup:'Crear una cuenta',name:'Tu nombre',email:'Correo electrónico',password:'Contraseña',
    loginFail:'No se pudo continuar. Revisa tus datos e inténtalo de nuevo.',credentials:'Correo electrónico o contraseña incorrectos.',existingAccount:'Este correo ya está registrado. Introduce tu contraseña para iniciar sesión.',
    privateArea:'Área privada',ownerIntro:'Aquí solo aparecen las obras que has enviado desde esta cuenta.',newWork:'＋ Enviar una obra',submitted:'Obra enviada a revisión.',noWorks:'Todavía no has enviado ninguna obra.',
    method:'Método no permitido',denied:'Envío no autorizado',unavailable:'Los envíos no están disponibles temporalmente.',rateLimit:'Demasiados intentos. Inténtalo más tarde.',
    fields:'Revisa los campos obligatorios, el idioma de la obra, el enlace HTTPS público y las declaraciones.',duplicate:'Este enlace ya se ha enviado.',formError:'No se pudo leer el formulario. Revisa los campos e inténtalo de nuevo.',
    retry:'Servicio temporalmente no disponible. Inténtalo más tarde.'
  }
};
module.exports={codes,locales,copy};
