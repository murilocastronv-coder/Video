'use strict';
/* mensagens de conta e senha: [francês, inglês]; as páginas da galeria já nascem nas duas línguas */
const D=new Map([
[
"Cadastro temporariamente indisponível.",
[
"Les comptes sont momentanément indisponibles.",
"Accounts are temporarily unavailable."
]
],
[
"Origem inválida.",
[
"Origine non valide.",
"Invalid origin."
]
],
[
"Método inválido.",
[
"Méthode non valide.",
"Invalid method."
]
],
[
"Muitas tentativas seguidas. Espere 10 minutos e tente de novo.",
[
"Trop de tentatives. Attendez 10 minutes et réessayez.",
"Too many attempts. Wait 10 minutes and try again."
]
],
[
"Confira o e-mail. Exemplo: nome@gmail.com",
[
"Vérifiez l’e-mail. Exemple : nom@gmail.com",
"Check the email address. Example: name@gmail.com"
]
],
[
"A senha precisa ter de 8 a 128 caracteres.",
[
"Le mot de passe doit contenir de 8 à 128 caractères.",
"The password needs 8 to 128 characters."
]
],
[
"Informe seu nome.",
[
"Indiquez votre nom.",
"Enter your name."
]
],
[
"Este e-mail já tem conta. Digite a senha para entrar.",
[
"Cet e-mail a déjà un compte. Connectez-vous avec son mot de passe.",
"This email already has an account. Sign in with its password."
]
],
[
"E-mail ou senha incorretos.",
[
"E-mail ou mot de passe incorrect.",
"Wrong email or password."
]
],
[
"Entre na sua conta.",
[
"Connectez-vous à votre compte.",
"Sign in to your account."
]
],
[
"Senha incorreta.",
[
"Mot de passe incorrect.",
"Wrong password."
]
],
[
"Não encontrado.",
[
"Introuvable.",
"Not found."
]
],
[
"Não foi possível concluir a operação.",
[
"L’opération n’a pas abouti. Réessayez.",
"That could not be completed. Try again."
]
],
[
"A recuperação por e-mail ainda não está disponível.",
[
"La récupération par e-mail n’est pas encore disponible.",
"Password recovery by email is not available yet."
]
],
[
"Se esse e-mail tiver conta, o link chega em instantes. Olhe também o spam.",
[
"Si cet e-mail a un compte, le lien arrive dans un instant. Regardez aussi les indésirables.",
"If that email has an account, the link arrives in a moment. Check spam too."
]
],
[
"Este link não vale mais. Peça outro.",
[
"Ce lien n’est plus valable. Demandez-en un autre.",
"This link has expired. Request another one."
]
]
]);
const t=(s,en)=>D.has(s)?D.get(s)[en?1:0]:s;
const en=(req,url)=>url.searchParams.get('lang')==='en'||/^\/en(\/|$)/.test(url.pathname)||(()=>{try{return /^\/en(\/|$)/.test(new URL(req.headers.referer||'').pathname)}catch{return false}})();
module.exports={t,en};
