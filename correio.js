'use strict';
/* Envio de e-mail pelo Resend. RESEND_API_KEY no Render.
   Para os clientes, o domínio precisa estar verificado no Resend: o site confere sozinho (ou use EMAIL_DE). */
const DOM='muriloarts.art';
const chave=()=>(process.env.RESEND_API_KEY||'').trim(),temChave=()=>/^re_/.test(chave());
const proprio=()=>{const d=(process.env.EMAIL_DE||'').trim();return /@/.test(d)&&!/@resend\.dev/i.test(d)?d:null};
let verificado=false,visto=0;
async function confere(){if(!temChave()||verificado||Date.now()-visto<60000)return;visto=Date.now();try{const r=await fetch('https://api.resend.com/domains',{headers:{Authorization:'Bearer '+chave()},signal:AbortSignal.timeout(10000)});if(!r.ok)return;const j=await r.json();if((j.data||[]).some(d=>d.name===DOM&&d.status==='verified')){verificado=true;console.log('E-mail: domínio verificado, recuperação de senha ligada')}}catch{}}
setTimeout(confere,1500).unref();setInterval(confere,300000).unref();
const remetente=()=>proprio()||(verificado?'Murilo Arts <conta@'+DOM+'>':null);
/* clientes só recebem com o domínio verificado */
const clientes=()=>temChave()&&!!remetente();
async function manda({para,assunto,texto,html,unica}){const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+chave(),'Content-Type':'application/json',...(unica?{'Idempotency-Key':unica}:{})},body:JSON.stringify({from:remetente()||'Murilo Arts <onboarding@resend.dev>',to:[para],subject:assunto,text:texto,...(html?{html}:{})}),signal:AbortSignal.timeout(15000)});if(!r.ok){const j=await r.json().catch(()=>({}));throw Error('e-mail '+r.status+' '+String(j.message||j.name||'').replace(/\S+@\S+/g,'…').slice(0,160))}}
module.exports={manda,temChave,clientes,confere};
