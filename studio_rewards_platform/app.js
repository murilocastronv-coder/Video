'use strict';

(() => {
 const page=document.body, html=document.documentElement;
 const get=selector=>document.querySelector(selector);
 const node=(name,value)=>{const a=document.createElement(name);if(value!==undefined)a.textContent=value;return a;};
 let cfg;try{cfg=JSON.parse(page.dataset.config)}catch{return;}
 const t=cfg.text, view=page.dataset.view, lang=html.lang||'en';
 const money=new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}), day=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'});
 const regionNames=new Intl.DisplayNames(lang,{type:'region'});
 const date=value=>{const time=new Date(value||'');return Number.isFinite(time.getTime())?day.format(time):'—'};
 const euro=value=>Number.isSafeInteger(value)?money.format(value/100):'—';
 const read=async(path,init={})=>{
  const response=await fetch(path,{credentials:'same-origin',cache:'no-store',...init});
  let data;try{data=await response.json()}catch{data=null;}
  if(!response.ok||!data||typeof data!=='object')throw Object.assign(new Error('request'),{status:response.status,body:data});
  return data;
 };
 const same=p=>typeof p==='string'&&/^\/(?![\/\\])[^\\\u0000-\u0020]*$/.test(p)?p:null;
 const defaultMode=()=>matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 const keyTheme='murilo-rewards-theme';
 function savedTheme(){try{return localStorage.getItem(keyTheme)}catch{return null;}}
 const activateTheme=(mode,button)=>{html.dataset.theme=mode;button.setAttribute('aria-pressed',String(mode==='dark'));};
 const theme=get('[data-theme-button]');
 if(theme){theme.hidden=false;activateTheme(savedTheme()==='dark'?'dark':savedTheme()==='light'?'light':defaultMode(),theme);theme.addEventListener('click',()=>{const m=html.dataset.theme==='dark'?'light':'dark';activateTheme(m,theme);try{localStorage.setItem(keyTheme,m)}catch{}});}
 const current=get('.rail [aria-current]');
 if(current&&matchMedia('(max-width:680px)').matches)current.parentElement.scrollLeft=Math.max(0,current.offsetLeft-current.parentElement.offsetLeft-9);
 const txt=(selector,value)=>{const el=get(selector);if(el)el.textContent=String(value??'');};
 const modeBadge=get('[data-status]');
 const testAllowed=s=>cfg.sandboxAllowed===true&&s.mode==='sandbox'&&s.realMoneyEnabled===false;
 function moneyEntry(value){
  const n=String(value??'').trim().replace(',','.');
  if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(n))return null;
  const [whole,frac='']=n.split('.');
  const cents=Number(whole)*100+Number(frac.padEnd(2,'0'));
  return Number.isSafeInteger(cents)?cents:null;
 }
 function walletRows(items,key){
  const holder=get('[data-table="'+key+'"]'),empty=get('[data-empty="'+key+'"]');
  if(!holder||!empty||!Array.isArray(items))return;
  const rows=holder.querySelector('tbody');rows.replaceChildren();
  const aliases={award:'reward',withdrawal_hold:'requested',withdrawal_paid:'paid',withdrawal_release:'reversal',in_review:'review',declined:'rejected',canceled:'cancelled'};
  for(const entry of items.slice(0,100)){
   if(!entry||typeof entry!=='object')continue;
   const tr=node('tr');
   const name=[entry.status,entry.kind,entry.type].map(v=>typeof v==='string'&&Object.hasOwn(aliases,v)?aliases[v]:v).find(v=>typeof v==='string'&&Object.hasOwn(t.statuses,v));
   [date(entry.at??entry.createdAt??entry.created_at),name?t.statuses[name]:'—',euro(entry.cents??entry.amountCents)].forEach(value=>tr.append(node('td',value)));
   rows.append(tr);
  }
  holder.hidden=!rows.children.length;empty.hidden=!holder.hidden;
 }
 function wallet(data){
  ['availableCents','pendingCents','totalEarnedCents','totalWithdrawnCents'].forEach((key,i)=>txt('[data-metric="'+i+'"]',euro(data[key])));
  walletRows(data.history,'activity');walletRows(data.withdrawals,'withdrawals');
 }
 function formWithdraw(w,s){
  const box=get('[data-withdrawal]'),min=s.minimumWithdrawalCents;
  if(!box||!Number.isSafeInteger(min)||min<1||!Number.isSafeInteger(w.availableCents)||!crypto.randomUUID)return;
  const form=node('form');form.className='withdraw-form';
  const heading=node('h3',t.request),label=node('label',t.requestAmount),field=node('input'),controls=node('div'),button=node('button',t.request),feedback=node('p',t.min+': '+euro(min));
  controls.className='actions';label.htmlFor='test-amount';field.id='test-amount';field.inputMode='decimal';field.autocomplete='off';field.required=true;field.maxLength=13;
  button.type='submit';button.className='button';feedback.setAttribute('role','status');
  controls.append(field,button);form.append(heading,label,controls,feedback);box.append(form);
  const retryKey='murilo-rewards-test-withdrawal';
  let attempt,balance=w.availableCents,busy=false;
  try{const x=JSON.parse(sessionStorage.getItem(retryKey)||'null');if(x&&typeof x.key==='string'&&Number.isSafeInteger(x.cents))attempt=x}catch{}
  const persist=value=>{try{value?sessionStorage.setItem(retryKey,JSON.stringify(value)):sessionStorage.removeItem(retryKey)}catch{}};
  if(attempt){field.value=(attempt.cents/100).toFixed(2);field.readOnly=true;}
  const enable=()=>{const disabled=busy||(!attempt&&balance<min);button.disabled=disabled;field.disabled=disabled;};
  enable();if(button.disabled)feedback.textContent=t.retryFunds;
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(busy)return;
   const cents=moneyEntry(field.value);
   if(cents===null||cents<min){feedback.textContent=t.invalid;return;}
   if(!attempt&&cents>balance){feedback.textContent=t.retryFunds;return;}
   if(!attempt){attempt={cents,key:crypto.randomUUID()};persist(attempt);}
   field.readOnly=true;busy=true;enable();feedback.textContent=t.working;
   try{
    const response=await read(cfg.withdrawalsPath,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(attempt)});
    if(response.mode!=='sandbox')throw Error('not sandbox');
    feedback.textContent=t.done;balance=Math.max(0,balance-attempt.cents);
    attempt=null;persist(null);field.value='';field.readOnly=false;
    try{const next=await read(cfg.walletPath);if(next.mode==='sandbox'&&Number.isSafeInteger(next.availableCents)){balance=next.availableCents;wallet(next);}}catch{}
   }catch(error){
    if([400,401,403,422].includes(error.status)){attempt=null;persist(null);field.readOnly=false;}
    feedback.textContent=t.error;
   }finally{busy=false;enable();}
  });
 }
 function accessNote(s){
  const a=get('[data-account-note]');if(!a)return;
  if(s.mode==='sandbox')a.textContent=t.signedOut;
  const path=same(s.accountPath);
  if(!s.authenticated&&path){
   const link=node('a',cfg.accountLabel);link.href=path;a.append(' ',link);
  }
 }
 function profile(data){
  const container=get('[data-profile]');if(!container||!data||typeof data!=='object')return;
  txt('[data-value="name"]',typeof data.name==='string'?data.name.slice(0,100):'—');
  const country=typeof data.country==='string'&&/^[A-Z]{2}$/.test(data.country)?regionNames.of(data.country):'—';
  txt('[data-value="country"]',country);
  const lc=typeof data.locale==='string'&&/^(pt|fr|en|es|de|it)(-[A-Z]{2})?$/.test(data.locale)?data.locale.toUpperCase():'—';
  txt('[data-value="locale"]',lc);container.hidden=false;
 }
 const safeText=(x,max=200)=>typeof x==='string'?x.slice(0,max):'';
 function offerCard(offer){
  if(!offer||typeof offer!=='object'||!safeText(offer.title))return null;
  const card=node('article');card.className='offer';
  card.append(node('span',t.test));
  card.append(node('h3',safeText(offer.title)));
  const summary=node('dl');
  const row=(label,value)=>{const a=node('div');a.append(node('dt',label),node('dd',value));summary.append(a);};
  if(Number.isSafeInteger(offer.rewardCents)&&offer.rewardCents>=0)row(t.amount,euro(offer.rewardCents));
  if(Number.isSafeInteger(offer.minutes)&&offer.minutes>0)row(t.estimate,String(offer.minutes));
  if(Number.isSafeInteger(offer.approvalDays)&&offer.approvalDays>=0)row(cfg.approval,String(offer.approvalDays));
  if(safeText(offer.partner))row(t.partner,safeText(offer.partner,110));
  card.append(summary);return card;
 }
 function filterBody(filters){
  const selected=filters.querySelector('#country').value;
  const parameters=new URLSearchParams({country:selected});
  const min=moneyEntry(filters.querySelector('#minAmount').value);
  if(min!==null)parameters.set('minCents',String(min));
  const max=Number(filters.querySelector('#maxMinutes').value);
  if(Number.isInteger(max)&&max>0&&max<=1440)parameters.set('maxMinutes',String(max));
  const device=filters.querySelector('#device').value;
  if(device)parameters.set('device',device);
  if(filters.querySelector('#free').checked)parameters.set('free','true');
  if(filters.querySelector('#noCard').checked)parameters.set('noCard','true');
  return parameters;
 }
 function catalog(status){
  const filters=get('[data-filters]'), msg=get('[data-offer-status]'), result=get('[data-offers]');
  if(!filters||!msg||!result)return;
  let seq=0;
  async function load(e){
   if(e)e.preventDefault();
   const token=++seq,p=filterBody(filters);
   msg.hidden=false;msg.textContent=t.loading;result.replaceChildren();
   try{
    const batches=await Promise.all((cfg.categories.length?cfg.categories:['']).map(category=>{
     const x=new URLSearchParams(p);if(category)x.set('category',category);
     return read(cfg.offersPath+'?'+x.toString());
    }));
    if(token!==seq)return;
    const seen=new Set(), fragment=document.createDocumentFragment();
    if(testAllowed(status)){
     for(const batch of batches){
      if(batch.mode!=='sandbox'||batch.country!==p.get('country')||!Array.isArray(batch.offers))continue;
      for(const offer of batch.offers.slice(0,100)){
       if(!offer||typeof offer.id!=='string'||seen.has(offer.id))continue;
       const card=offerCard(offer);if(card){fragment.append(card);seen.add(offer.id);}
      }
     }
    }
    result.replaceChildren(fragment);msg.hidden=Boolean(result.children.length);msg.textContent=t.empty;
    const locationUrl=new URL(location.href);locationUrl.searchParams.set('country',p.get('country'));
    history.replaceState(null,'',locationUrl);
    document.querySelectorAll('a[href*="country="]').forEach(a=>{const url=new URL(a.href);if(url.origin===location.origin){url.searchParams.set('country',p.get('country'));a.href=url;}});
   }catch{if(token===seq)msg.textContent=t.fail;}
  }
  filters.addEventListener('submit',load);load();
 }
 async function start(){
  let s;try{s=await read(cfg.statusPath)}catch{
   if(get('[data-filters]'))catalog({mode:'disabled'});
   return;
  }
  if(testAllowed(s))modeBadge.textContent=t.test;
  if(get('[data-filters]'))catalog(s);
  if(['wallet','history','withdrawals','profile'].includes(view))accessNote(s);
  if(!testAllowed(s)||s.authenticated!==true)return;
  try{
   if(['wallet','history','withdrawals'].includes(view)){
    const w=await read(cfg.walletPath);
    if(w.mode!=='sandbox')return;
    const n=get('[data-account-note]');if(n)n.textContent=t.test;
    wallet(w);if(view==='withdrawals')formWithdraw(w,s);
   }else if(view==='profile'){
    const p=await read(cfg.profilePath);
    if(p.mode==='sandbox'&&p.authenticated===true&&p.profile){const n=get('[data-account-note]');if(n)n.textContent=t.test;profile(p.profile);}
   }else if(view==='referrals'){
    // Referrals are intentionally disabled here until a real authorized campaign exposes a usable contract.
    await read(cfg.referralsPath);
   }
  }catch{}
 }
 start();
})();

if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/rewards/service-worker.js',{scope:'/rewards/'}).catch(()=>{});
