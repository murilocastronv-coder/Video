// Filtro da conversa e apelidos. Uso: node testes/vila.js
process.env.DATABASE_URL='';const v=require('../vila.js');let ruim=0;
const diz=(t,ok)=>{const r=v.filtra(t),a=r.erro?'barra':/\*\*\*/.test(r.t)?'censura':'passa';if(a!==ok){ruim++;console.log('ERRADO',JSON.stringify(t),a,'esperado',ok)}};
for(const t of['oi, tudo bem?','Vai, Kael!','quer trocar o elmo?','tenho 3 espadas','nível 50 já','bora lutar contra o Vorak','minha vida tá em 12000','how are you?','esse computador é bom','que legal essa capa!','discutir','curso','espetacular'])diz(t,'passa');
for(const t of['me chama no zap','meu insta é fulano','06 12 34 56 78','0.6.1.2.3.4.5.6','https://x.com','joao@gmail.com','onde você mora?','quantos anos vc tem','manda foto','site ponto com','discord.gg/abc','where do you live'])diz(t,'barra');
for(const t of['que merda','seu viado','fuck you','p0rra'])diz(t,'censura');
for(const t of['c a r a l h o'])diz(t,'barra');
for(const[n,ok]of[['Kael Fã',1],['João_22',1],['ab',0],['admin',0],['Murilo',0],['12345678',0],['puta',0],['<b>oi</b>',0],['nome muito grande mesmo',0]])if(!!v.nick(n)!==!!ok){ruim++;console.log('ERRADO nick',n)}
console.log(ruim?ruim+' erros':'Filtro ok');process.exit(ruim?1:0);
