'use strict';
/* Versão em inglês: um só dicionário (ingles.txt) traduz páginas, jogo, loja e mensagens do servidor. */
const {readFileSync}=require('node:fs');
const D=new Map(readFileSync(__dirname+'/ingles.txt','utf8').split('\n').filter(Boolean).map(l=>{const i=l.indexOf('=>');return[l.slice(0,i),l.slice(i+2)]}));
const REGRAS=[
 [/^(.+) · carta (digital|física)$/,(m,a,b)=>t(a)+' · '+(b==='digital'?'digital':'physical')+' card'],
 [/^(\d+) × (.+)$/,(m,a,b)=>a+' × '+t(b)],[/^Baixar (.+)$/,(m,a)=>'Download '+t(a)],[/^Carta (.+)$/,(m,a)=>t(a)+' card'],
 [/^(.+), personagem de Crônicas do Sol Partido$/,(m,a)=>t(a)+', Chronicles of the Broken Sun character'],
 [/^(.+) · item (épico|lendário)$/,(m,a,b)=>t(a)+' · '+(b==='épico'?'epic':'legendary')+' item'],[/^(Digital|Física|Baralho físico|Pack digital|Conjunto|Item) · (R\$ [\d,]+)$/,(m,a,p)=>({Conjunto:'Set',Item:'Item',Digital:'Digital','Física':'Physical','Baralho físico':'Physical deck','Pack digital':'Digital pack'})[a]+' · '+preco(p)],
 [/^\+ frete \(Brasil: (R\$ [\d,]+)\)$/,(m,p)=>'+ shipping (Brazil: '+preco(p)+')'],[/^em vez de (R\$ [\d,]+) separadas$/,(m,p)=>'instead of '+preco(p)+' separately'],
 [/^(.+) \| Murilo Arts &amp; Studios$/,(m,a)=>t(a)+' | Murilo Arts &amp; Studios'],[/^R\$ [\d,]+$/,m=>preco(m)]];
const preco=p=>p.replace(/R\$ (\d+),(\d\d)/g,'R$$$1.$2');
const faltas=new Set();
function t(s){if(D.has(s))return D.get(s);for(const[r,f]of REGRAS)if(r.test(s))return s.replace(r,f);return s}
const CHAVES=[...D.keys()].sort((a,b)=>b.length-a.length),q=v=>v.replace(/'/g,"\\'");
/* troca só textos inteiros entre aspas; o resto do código fica igual */
function js(src){for(const k of CHAVES){const v=D.get(k);for(const a of["'",'"'])if(src.includes(a+k+a))src=src.split(a+k+a).join(a+(a==="'"?q(v):v.replace(/"/g,'\\"'))+a)}return src.replace(/'(R\$ \d+,\d\d)'/g,(m,p)=>"'"+preco(p)+"'").replaceAll("'pt-BR'","'en-US'").replace('/…$|medo|perder|não…/i','/…$|afraid|losing|no…/i')}
const ROTAS=[['/series/cronicas-do-sol-partido/temporada-1/episodio-1','/en/series/chronicles-of-the-broken-sun/season-1/episode-1'],['/personagens','/en/characters'],['/privacidade','/en/privacy'],['/jogo','/en/game'],['/','/en']];
const rota=u=>{if(u==='/loja')return '/en/shop';const i=u.search(/[#?]/),p=i<0?u:u.slice(0,i),r=ROTAS.find(x=>x[0]===p);return r?r[1]+(i<0?'':u.slice(i)):u};
const BASE='https://muriloarts.art';
function dados(o){if(typeof o==='string')return o.startsWith(BASE+'/')&&!/\.(webp|jpg|svg)$|\/#/.test(o)?BASE+rota(o.slice(BASE.length)):o==='pt-BR'?'en':t(o);if(Array.isArray(o))return o.map(dados);if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=k==='video'?{...dados(o[k]),inLanguage:'pt-BR'}:dados(o[k]);return r}return o}
function html(h){
 const partes=h.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/);
 return partes.map(p=>{if(p.startsWith('<style'))return p;
  if(p.startsWith('<script')){const m=p.match(/^(<script[^>]*>)([\s\S]*)<\/script>$/);if(/ld\+json/.test(m[1]))return m[1]+JSON.stringify(dados(JSON.parse(m[2]))).replace(/</g,'\\u003c')+'</script>';if(/ src=/.test(m[1]))return m[1].replace(/\/cartas\/(compras|jogo)\.js/,'/cartas/$1.en.js')+'</script>';return m[1]+js(m[2])+'</script>'}
  return p.replace(/(^|>)([^<>]+)(?=<|$)/g,(m,a,x)=>{const s=x.trim();if(!/[A-Za-zÀ-ú$]/.test(s))return m;const v=t(s);if(v===s)faltas.add(s);return a+x.replace(s,()=>v)})
   .replace(/ (alt|aria-label|placeholder|title|data-t|content)="([^"]+)"/g,(m,a,v)=>' '+a+'="'+t(v).replace(/"/g,'&quot;')+'"')
   .replace(/ href="(\/[^"]*)"/g,(m,u)=>' href="'+rota(u)+'"').replace(/(canonical" href|og:url" content)="https:\/\/muriloarts\.art([^"]*)"/g,(m,a,u)=>a+'="'+BASE+rota(u)+'"')
   .replace(/\/cartas\/carta-(\d+)\.webp/g,'/cartas/carta-en-$1.webp').replace('/cartas/amostra.jpg','/cartas/amostra-en.jpg')
   .replace(/lang="pt-BR"/g,'lang="en"').replace('content="pt_BR"','content="en_US"')}).join('')}
/* o visitante está na versão em inglês? */
const en=(req,url)=>url.searchParams.get('lang')==='en'||/^\/en(\/|$)/.test(url.pathname)||(()=>{try{const r=new URL(req.headers.referer||'');return r.host===req.headers.host&&(/^\/en(\/|$)/.test(r.pathname)||r.searchParams.get('lang')==='en')}catch{return false}})();
module.exports={t,js,html,rota,ROTAS,en,faltas,BASE,D};
