// Confere se algum pedido físico pode dar prejuízo. Uso: node testes/margem.js
const s=require('fs').readFileSync(require('path').join(__dirname,'..','loja.js'),'utf8');
const pega=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const {ITENS,FRETE,EMBALAGEM,frete}=new Function('process',pega('const PRECO','const key=')+pega('function frete','\n')+';return{ITENS,FRETE,EMBALAGEM,frete}')({env:{}});
const CAMBIO=6.5,TAXA=.0325+.02+.124; // Stripe + conversão + encargos da micro-entreprise (venda)
const faixas=[[4,1.51],[5,1.11],[10,1.01],[30,.95],[50,.7],[Infinity,.6]]; // por carta, conferido: 1=1,51 3=4,53 10<=12,60 18=20,68 36<=37,16
const grafica=n=>{let c=0,r=n;for(const[q,p]of faixas){const k=Math.min(q,r);c+=k*p;r-=k}return c+(n<=4?2.5:4)};
const correio={FR:[[100,3.84],[250,6.26],[500,8.48]],BR:[[100,8.05],[250,15.35],[500,20.8]]};correio.PT=correio.BR;
let pior=[9e9],n=0;
for(const pais in FRETE)for(let b=0;b<=7;b++)for(let c=0;c<=90;c++)for(const id of['f6','f4','f2','f5','f1']){if(!b&&!c)continue;
 const it=[['baralho',b],[id,c]].filter(x=>x[1]),fr=frete(it,pais);if(fr===null)continue;const g=b*60+c*5+EMBALAGEM;
 const total=(it.reduce((t,[i,q])=>t+ITENS[i].p*q,0)+fr)/100/CAMBIO,custo=grafica(b*18+c)+.9+correio[pais].find(x=>g<=x[0])[1];
 const l=(total*(1-TAXA)-.25-custo)*CAMBIO;n++;if(l<pior[0])pior=[l,pais,b+' baralho(s)',c+'x '+ITENS[id].n]}
console.log(n+' pedidos conferidos. Pior lucro: R$ '+pior[0].toFixed(2),pior.slice(1).join(' | '));
for(const[k,v]of Object.entries(ITENS))if(!v.g){const l=v.p/100*(1-.0325-.02-.213)-.25*CAMBIO;if(l<=0)process.exitCode=1;if(['d6','d4','d2','d5','d1','pack'].includes(k))console.log(v.n,'lucro R$',l.toFixed(2))}
if(pior[0]<=0){console.log('PREJUÍZO');process.exitCode=1}
