'use strict';
(()=>{
 const root=document.querySelector('[data-rewards]'),config=document.getElementById('rewards-config');
 if(!root||!config)return;
 const {apiPath,copy}=JSON.parse(config.textContent);
 const by=s=>root.querySelector(s),total=by('[data-total]'),balance=by('[data-balance]'),status=by('[data-status]'),claim=by('[data-claim]'),retry=by('[data-retry]'),login=by('[data-login]'),slots=[...root.querySelectorAll('[data-slot]')];
 const locale=document.documentElement.lang;
 let state=null,working=false;
 const number=s=>{try{return new Intl.NumberFormat(locale).format(BigInt(s));}catch{return String(s);}};
 function reset(){
  state=null;total.textContent='';balance.hidden=login.hidden=claim.hidden=retry.hidden=true;
  slots.forEach(el=>{delete el.dataset.state;el.removeAttribute('aria-current');el.querySelector('[data-slot-state]').textContent='';});
 }
 function render(value,message=''){
  if(!value||!/^\d{4}-\d{2}-\d{2}$/.test(value.day)||!/^\d+$/.test(value.balance)||!Number.isInteger(value.cycleDay)||value.cycleDay<1||value.cycleDay>7||typeof value.claimedToday!=='boolean')throw Error('state');
  state=value;total.textContent=number(state.balance);balance.hidden=claim.hidden=false;login.hidden=retry.hidden=true;
  claim.disabled=state.claimedToday;claim.textContent=state.claimedToday?copy.done:copy.claim;status.textContent=message;
  slots.forEach((el,i)=>{
   const n=i+1,stateName=n<state.cycleDay||(n===state.cycleDay&&state.claimedToday)?'claimed':n===state.cycleDay?'active':'future';
   el.dataset.state=stateName;
   el.querySelector('[data-slot-state]').textContent=stateName==='claimed'?copy.claimed:stateName==='active'?copy.available:copy.upcoming;
   if(n===state.cycleDay)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
 }
 function renderGuest(){reset();status.textContent=copy.guest;login.hidden=false;}
 function renderError(){reset();status.textContent=copy.error;retry.hidden=false;}
 async function request(options){
  const c=new AbortController(),timeout=setTimeout(()=>c.abort(),9000);
  try{
   const res=await fetch(apiPath,{cache:'no-store',credentials:'same-origin',signal:c.signal,...options});
   const data=await res.json();return {code:res.status,...data};
  }finally{clearTimeout(timeout);}
 }
 async function refresh(){
  if(working)return;
  working=true;
  if(claim.hidden)status.textContent=copy.loading;
  try{
   const r=await request();
   if(r.code===401)renderGuest();else if(r.code!==200)renderError();else render(r.state);
  }catch{renderError();}finally{working=false;}
 }
 retry.addEventListener('click',refresh);
 claim.addEventListener('click',async()=>{
  if(working||!state||state.claimedToday)return;
  working=true;claim.disabled=true;status.textContent=copy.loading;
  try{
   const r=await request({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({day:state.day})});
   if(r.code===401)renderGuest();
   else if(r.code===409&&r.state)render(r.state,copy.changed);
   else if(r.code===200)render(r.state,r.awarded>0?copy.received+' '+number(r.awarded):copy.done);
   else renderError();
  }catch{renderError();}finally{working=false;if(state)claim.disabled=state.claimedToday;}
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
 refresh();
})();
