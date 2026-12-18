'use strict';
// Editorial market of the video, not the viewer or creator's physical location.
const regions=Object.freeze(['BR','FR','PT','ES','US','GB','CA','BE','CH','DE','IT','MX','AR']);
const region=value=>typeof value==='string'&&regions.includes(value)?value:null;
function regionChoices(locale){
 const display=new Intl.DisplayNames([locale==='pt'?'pt-BR':locale],{type:'region'});
 return regions.map(code=>[code,display.of(code)]).sort((a,b)=>a[1].localeCompare(b[1],locale));
}
module.exports={region,regionChoices};
