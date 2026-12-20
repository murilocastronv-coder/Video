'use strict';
(()=>{
 const panel=document.querySelector('[data-estimator]');
 if(!panel)return;
 const ids=['buyers','episodes','price'];
 const fields=ids.map(id=>document.getElementById(id));
 const [gross,share]=['gross','share'].map(id=>document.getElementById(id));
 const currency=new Intl.NumberFormat(panel.dataset.estimator,{style:'currency',currency:'EUR'});
 const update=()=>{
  if(fields.some(input=>!input.validity.valid||!Number.isFinite(input.valueAsNumber))){gross.textContent=share.textContent='—';return;}
  const [buy,ep,price]=fields.map(field=>field.valueAsNumber);
  const cents=buy*ep*Math.round(price*100);
  gross.textContent=currency.format(cents/100);
  share.textContent=currency.format(Math.round(cents*70/100)/100);
 };
 fields.forEach(input=>input.addEventListener('input',update));
 update();
})();
