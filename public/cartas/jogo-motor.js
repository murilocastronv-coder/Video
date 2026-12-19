/* Motor das lutas do jogo completo: só regras, sem tela. A tela lê a lista de acontecimentos. */
const MOTOR=(()=>{
 const need=n=>Math.round(100*n),xpEp=n=>98*n,xpRe=n=>22*n;
 const CL={portador:['kael','esp',.15],lamina:['sira','cr',.1],mare:['taina','cura',.25],forja:['brann','def',.12],cancao:['lis','len',.1],raio:['zafir','vel',.12],engenho:['naia','tec',.2]};
 const COM={sopa:['vida',.2],espeto:['dano',.18],pao:['rev',1],bolo:['xp',.25],cha:['cura',.3]};
 const OBR={casas:.02,oficina:.02,escola:.04,cozinha:.02};
 /* soma tudo que o jogador conquistou: itens, comida, forja, classe, obras, lembranças */
 function bonus(s,itens){const b={dano:0,vida:0,naia:0,sira:0,xp:0,en:0,chama:0,tre:0,reg:0,chefe:0,cr:0,prim:0,fogo:0,onda:0,esp:0,cura:0,def:0,len:0,vel:0,tec:0,rev:0};for(const i of itens||[])if(i.de<=s.ep&&i.e[1])b[i.e[1]]+=i.e[2];
  const c=CL[s.cl];if(c)b[c[1]]+=c[2];if(s.com&&s.com.n>0&&COM[s.com.k])b[COM[s.com.k][0]]+=COM[s.com.k][1];b.dano+=.04*(s.forja||0);b.vida+=.005*Math.min(200,s.ep||0);const o=s.obra||{};b.vida+=OBR.casas*(o.casas||0);b.dano+=OBR.oficina*(o.oficina||0);b.xp+=OBR.escola*(o.escola||0);b.cura+=OBR.cozinha*(o.cozinha||0)*2;if(s.ep>=140)b.dano+=.05;return b}
 const elem=(h,el)=>h.bom.includes('*')||h.bom.includes(el)?1.5:h.ru.includes(el)?.7:1;
 const heroi=(h,nv,b)=>{const mx=Math.round((80+15*nv)*h.vd*(1+b.vida));return{h,id:h.id,n:h.n,lado:0,mx,hp:mx,at:(10+4*nv)*h.at*(1+b.dano)*(h.id==='naia'?1+b.naia:h.id==='sira'?1+b.sira:1),en:1+b.en,esc:0,cor:0,def:0,ped:0}};
 const AJ={mh:1.15,ma:2.2,ch:9.5,ca:2.2,gh:260,ga:210},DF=n=>.68+.32*Math.min(1,n/25)+.4*Math.min(1,n/130);
 const monstro=(m,nv,k=1)=>{const hp=Math.round((40+12*nv)*AJ.mh*(1+nv/AJ.gh)*k);return{n:m.n,im:m.im,el:m.el,lado:1,mx:hp,hp,at:(6+1.6*nv)*AJ.ma*DF(nv)*(1+nv/AJ.ga)*k,ecl:m.ecl,tp:m.ecl?'A':'',cal:0,par:0,len:0,fr:m.fr}};
 const chefe=(c,nv,qt=1)=>{const P=c[3]==='P'||c[3]==='D',hp=Math.round((40+12*nv)*AJ.ch*(1+nv/AJ.gh)*c[4]);return{n:c[1],im:c[0],el:c[2],lado:1,mx:hp,hp,at:(6+1.6*nv)*1.5*AJ.ca*DF(nv)*(1+nv/AJ.ga)*(P?.85:1)*(qt>1?.7:1),boss:1,gr:c[5]||0,tp:c[3],cal:0,par:0,len:0,carg:0,vez:0,du:P?5:0}};
 class Luta{
  constructor(o){this.o=o;this.b=o.b;this.nv=o.nv;this.rn=o.rnd||Math.random;this.sc=!!o.sc;/* no grupo online cada herói traz o nível e os bônus de quem joga com ele */this.her=o.her.map(h=>{const u=heroi(h,h._nv||o.nv,h._b||o.b);if(h._b)u.b=h._b;return u});this.ondas=o.ondas;this.w=-1;this.foe=[];this.chama=o.b.chama;this.rod=0;this.salvos=[];this.mortos=[];this.fim=0;this.conf=o.conf||0;this.amigos=o.amigos||0;this.prim=o.b.prim;this.rev=o.b.rev}
  r(a=0,b=1){return a+this.rn()*(b-a)}
  vivos(l){return(l?this.foe:this.her).filter(x=>x.hp>0&&!x.fora)}
  onda(){this.w++;if(this.w>=this.ondas.length){this.fim=1;return null}this.foe=this.ondas[this.w];this.rod=0;const ev=[{t:'onda',w:this.w+1,de:this.ondas.length}];if(this.w&&this.b.onda)for(const h of this.vivos(0))ev.push(this.cura(h,h.mx*this.b.onda));return ev}
  cura(u,v){v=Math.round(Math.min(u.mx-u.hp,v*(1+this.b.cura)));u.hp+=v;return{t:'cura',em:u,v}}
  fere(de,em,v,ex={}){v=Math.max(1,Math.round(v));const ev=[];if(em.lado===0||em.h){if(em.esc>0)v=Math.round(v*.35);if(em.def)v=Math.round(v*.4);v=Math.round(v*(1-(em.lado?em.b:this.b).def));if(this.b.fogo&&de&&de.el==='Fogo')v=Math.round(v*.5)}
   if(em.tp==='P'||em.tp==='D')v=Math.min(v,Math.max(0,em.hp-Math.round(em.mx*.08)));em.hp=Math.max(0,em.hp-v);ev.push({t:'dano',de,em,v,...ex});
   if(em.hp<=0){if(em.lado===0&&this.rev>0){this.rev--;em.hp=Math.round(em.mx*.5);ev.push({t:'volta',em});return ev}if(em.lado===0&&em.ult){em.ult=0;em.hp=Math.round(em.mx*.25);ev.push({t:'volta',em});return ev}ev.push({t:'morre',em});if(em.lado&&!em.h)this.mortos.push(em)}return ev}
  opcoes(u){const f=this.vivos(1),r=[['golpe',1]];r.push(['esp',u.en>=2]);const s=u.h.s;if(!this.sc&&s&&this.ep>=s.de)r.push(['sup',this.chama>=100]);if(f.some(x=>x.tp==='A'||x.tp==='D'))r.push(['nome',1]);r.push(['defende',1]);return r}
  get ep(){return this.o.ep}
  age(u,a,alvo){const ev=[];u.def=0;let f=alvo&&alvo.hp>0&&!alvo.fora?alvo:this.vivos(1)[0];if(!f||u.hp<=0)return ev;const b=u.b||this.b,h=u.h;
   if(a==='defende'){u.def=1;u.en=Math.min(4,u.en+1);ev.push({t:'defende',u});for(const x of this.vivos(1))if(x.tp==='D')x.cal+=8;return this.ver(ev)}
   if(a==='nome'){ev.push({t:'nome',u,em:f});if(f.tp==='A'||f.tp==='D'){f.cal+=f.boss?(f.tp==='D'?10:16)+(h.id==='naia'?5:0):h.id==='naia'?70:50;u.en=Math.min(4,u.en+1);if(f.cal>=100){f.fora=1;if(!f.boss||f.tp==='A')this.salvos.push(f);ev.push({t:'salvo',em:f})}}return this.ver(ev)}
   let g={m:1};if(a==='esp'&&u.en>=2){g=this.sc&&!['naia','auren','doran','agata'].includes(u.id)?{m:1.7,n:'Juntos'}:h.e;if(!(b.eco&&this.r()<b.eco))u.en-=2}else if(a==='sup'&&this.chama>=100&&!this.sc){g=(this.o.form||{})[u.id]||h.s;this.chama=0}else{a='golpe';u.en=Math.min(4,u.en+1);g={m:h.gx?.62:1,x:h.gx||1}}
   this.chama=Math.min(100,this.chama+(a==='sup'?0:a==='esp'?11:8));ev.push({t:'golpe',u,em:f,a,n:g.n||h.g,g});
   let m=g.m;if(g.sv)m+=Math.min(3,this.amigos*.02);if(a==='esp')m*=1+b.esp+(h.id==='naia'?b.tec:0);if(u.cor>0)m*=1.4;if(this.sc&&u.id!=='naia')m*=.8;if(this.prim){this.prim=0;m*=2}
   if(g.p)for(const x of this.vivos(0)){x.cor=Math.max(x.cor,3);if(g.p>1){x.en=Math.min(4,x.en+1)}}
   if(g.p)ev.push({t:'coragem',u});if(g.b){for(const x of g.b>0?this.vivos(0):[u])x.esc=Math.max(x.esc,g.b);ev.push({t:'escudo',u})}
   const vz=(g.x||1)+(b.vel&&this.r()<b.vel?1:0);
   if(m>0)for(let k=0;k<vz;k++){const al=g.t?this.vivos(1):[f.hp>0?f:this.vivos(1)[0]].filter(Boolean);for(const x of al){const cr=this.r()<.08+b.cr,e=g.q?Math.max(1.2,elem(h,x.el)):elem(h,x.el);let v=u.at*m*e*(cr?1.8:1)*this.r(.9,1.1)*(x.boss?1+b.chefe:1);if(x.tp==='C')v*=.45;if(x.tp==='D'){v=0}ev.push(...this.fere(u,x,v,{cr,e,a}));if(x.tp==='A')x.cal=Math.max(0,x.cal-10)}}
   for(const x of g.t||!m?this.vivos(1):[f])if(x.hp>0){if(g.z&&this.r()<g.z*(x.boss?.55:1)){x.par=1;if(x.carg)x.carg=0;ev.push({t:'parou',em:x})}if(g.l){x.len=Math.max(x.len,g.l+(this.r()<b.len*3?1:0));ev.push({t:'lento',em:x})}}
   if(g.c){const c=g.t||g.cT?this.vivos(0):[this.vivos(0).sort((p,q)=>p.hp/p.mx-q.hp/q.mx)[0]];let tot=0;for(const x of c){const e=this.cura(x,x.mx*g.c*(g.t&&!g.cT?.75:1));tot+=x.mx*g.c;ev.push(e)}for(const x of this.vivos(1))if(x.tp==='C')ev.push(...this.fere(u,x,u.at*(g.t?5:4.2),{luz:1}))}
   if(g.f)for(const x of this.vivos(0))if(x!==u){const p=Math.min(x.hp-1,x.mx*g.f);if(p>0){x.hp-=Math.round(p);ev.push({t:'dano',de:u,em:x,v:Math.round(p)})}}
   return this.ver(ev)}
  ver(ev){if(!this.vivos(0).length){this.fim=-1}else if(!this.vivos(1).length)this.limpa=1;return ev}
  inimigo(x){const ev=[];if(x.hp<=0||x.fora)return ev;if(x.par>0){x.par--;ev.push({t:'perdeu',em:x});return ev}let al=this.vivos(0);if(!al.length)return ev;if((x.el==='Eclipse'||x.el==='Sombra')&&al.length>1)al=al.filter(h=>h.id!=='naia');const fr=x.len>0?.6:1;if(x.len>0)x.len--;
   if(x.boss){x.vez++;if(x.carg){x.carg=0;ev.push({t:'pesado',de:x});for(const h of this.vivos(0))ev.push(...this.fere(x,h,x.at*1.25*fr*this.r(.9,1.1)));return this.ver(ev)}if(x.vez%4===3){x.carg=1;ev.push({t:'prepara',de:x});return ev}}
   const nb=x.boss&&!x.so?2:1;for(let k=0;k<nb;k++){al=al.filter(h=>h.hp>0);if(!al.length)break;const h=al[Math.floor(this.r()*al.length)];ev.push({t:'ataca',de:x,em:h});ev.push(...this.fere(x,h,x.at*fr*this.r(.85,1.15)*(x.ecl?.6:1)))}return this.ver(ev)}
  vira(){const ev=[];this.rod++;for(const h of this.vivos(0)){if(h.esc>0)h.esc--;if(h.cor>0)h.cor--;h.def=0;if(this.b.reg&&h.hp<h.mx)ev.push(this.cura(h,h.mx*this.b.reg))}
   for(const x of this.vivos(1))if((x.tp==='P'||x.tp==='D')&&this.rod>=x.du){x.fora=1;ev.push({t:'aguentou',em:x})}if(this.o.max&&this.rod>=this.o.max&&!this.fim)this.fim=1;return this.ver(ev)}
  auto(u){const f=this.vivos(1),o=Object.fromEntries(this.opcoes(u)),h=u.h,v=this.vivos(0),fr=v.filter(x=>x.hp<x.mx*.55);const A=f.find(x=>x.tp==='A'&&!x.boss)||f.find(x=>x.tp==='A'||x.tp==='D');
   const carg=f.some(x=>x.carg);const alvo=f.slice().sort((a,b)=>(elem(h,b.el)-elem(h,a.el))||a.hp-b.hp)[0];
   if(o.sup&&(!h.s.c||fr.length>1||f.some(x=>x.tp==='C')||h.id==='auren'))return['sup',alvo];if(A&&(!h.e.c||!fr.length||u.en<2))return['nome',A];
   if(carg&&u.hp<u.mx*.5&&!u.esc)return['defende'];if(h.e.c)return u.en>=2&&(fr.length||f.some(x=>x.tp==='C'))?['esp',alvo]:['golpe',alvo];if(h.e.p)return u.en>=2&&!u.cor?['esp',alvo]:['golpe',alvo];if(h.e.b&&u.en>=2&&!carg&&v.some(x=>x.esc))return['golpe',alvo];
   return u.en>=2?['esp',alvo]:['golpe',alvo]}
 }
 /* monta as ondas de um episódio */
 function ondas(e,mon,rnd=Math.random){const M=n=>mon.find(m=>m.n===n),nv=e.n,ds=[];const i=e.i.map(M).filter(Boolean),k=(e.sc?.72:1)*({2:.82,13:.6,18:.45,46:.85,48:.9,51:.88,104:.6,118:.3,123:.4,161:.68,164:.72}[e.n]||1),so=e.so?1:0,q=so?1:nv<3?2:3;
  if(i.length){const nw=e.c.length||e.mi?so?1:2:so?2:3;for(let w=0;w<nw;w++){const n=Math.min(3,q-(w===0&&q>1&&!so?1:0)),l=[];for(let j=0;j<Math.max(1,n);j++)l.push(monstro(i[(j+w)%i.length],nv,k*(so?.8:1)));ds.push(l)}}
  if(e.c.length){const q=e.c.length;if(q===2&&!e.c.some(c=>c[3])||e.n===192){/* dois chefes juntos */ds.push(...(e.n===192?[e.c.slice(0,2),e.c.slice(2)]:[e.c]).map(g=>g.map(c=>{const x=chefe(c,nv,2);x.so=1;x.hp=x.mx=Math.round(x.mx*k);return x})))}else for(const c of e.c)ds.push([(x=>{x.hp=x.mx=Math.round(x.mx*k*(so?.45:1));x.at*=k;if(so)x.so=1;return x})(chefe(c,nv))])}return ds}
 const semChama=n=>n>=161&&n<=179;
 const podem=(her,ep,so)=>so?her.filter(h=>so.includes(h.id)):her.filter(h=>h.de.some(([a,b])=>ep>=a&&ep<=b));
 return{AJ,need,xpEp,xpRe,bonus,Luta,ondas,semChama,podem,elem,monstro,chefe,heroi,CL,COM,OBR}
})();
if(typeof module!=='undefined')module.exports=MOTOR;
