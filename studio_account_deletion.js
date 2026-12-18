'use strict';
function deletionPage(en=false){
 const l=en?{
  title:'Delete your Murilo Arts account', intro:'Use this page for Murilo Arts: AI Catalog on Google Play, published by Fly Games MMORPG.',
  before:'Sign in to the account you want to delete. Open the account settings, choose Delete account and confirm with your password.',
  deleted:'Deleting your account removes your sign-in details, sessions, saved list, reactions, comments, and works submitted through that account.',
  retained:'Order and payment records may be kept where needed for refunds, support, fraud prevention or accounting. Independent sites or an external game may maintain their own data.',
  help:'Cannot access your account? Contact support from the email linked to the account. Do not send your password.',
  action:'Open account settings', support:'Contact support', privacy:'Privacy policy'
 }:{
  title:'Excluir sua conta do Murilo Arts',intro:'Esta página é para o app Murilo Arts: AI Catalog no Google Play, publicado por Fly Games MMORPG.',
  before:'Entre na conta que você quer excluir. Na área da conta, escolha Excluir conta e confirme com sua senha.',
  deleted:'A exclusão remove seus dados de acesso, sessões, lista salva, reações, comentários e obras enviadas por essa conta.',
  retained:'Registros de pedidos e pagamentos podem ser mantidos quando necessários para reembolso, suporte, prevenção de fraude ou obrigações contábeis. Jogos ou sites externos podem manter seus próprios dados.',
  help:'Não consegue acessar a conta? Fale com o suporte usando o e-mail ligado à conta. Não envie sua senha.',
  action:'Abrir configurações da conta',support:'Falar com o suporte',privacy:'Política de privacidade'
 };
 return `<!doctype html><html lang="${en?'en':'pt-BR'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${l.title}</title><style>body{margin:0;background:#14121b;color:#f9f2f4;font:16px/1.6 system-ui}main{max-width:640px;margin:auto;padding:35px 20px}h1{font-size:clamp(35px,8vw,60px);line-height:1;letter-spacing:-.06em}a{color:#ffb5af}.action{display:inline-block;background:#ffb5af;color:#20151e;padding:10px 15px;border-radius:8px;font-weight:800;text-decoration:none}.tag{font-weight:850;font-size:12px;letter-spacing:.13em;color:#ffb5af}nav{display:flex;flex-wrap:wrap;gap:15px;margin-top:22px;align-items:center}</style><main><p class="tag">MURILO ARTS</p><h1>${l.title}</h1><p>${l.intro}</p><p>${l.before}</p><p>${l.deleted}</p><p>${l.retained}</p><p>${l.help}</p><nav><a class="action" href="${en?'/en/shop':'/loja'}#conta">${l.action}</a><a href="mailto:murilocastronv@gmail.com">${l.support}</a><a href="${en?'/en/privacy':'/privacidade'}">${l.privacy}</a></nav></main></html>`;
}
module.exports={deletionPage};
