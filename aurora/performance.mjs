export function renderProfile(choice,{touch=false,ratio=1,width=390,height=844,lowPower=false}={}){
 const automatic=choice==='auto'
 let preset=automatic?(touch||lowPower?0:1):Number(choice)
 if(!Number.isInteger(preset)||preset<0||preset>3)preset=touch?0:1
 // Automatic mode starts sharp on phones; the scene lowers it if frames get slow.
 const crisp=automatic&&touch
 const cap=crisp?1.3:[.78,1,1.35,1.7][preset],pixels=crisp?640000:[590000,1050000,1740000,2400000][preset]
 return {preset,ratio:Math.max(.4,Math.min(ratio,cap,Math.sqrt(pixels/Math.max(1,width*height)))),
  shadows:preset>=2||preset===1&&!touch&&!lowPower,detail:preset>=1,
  rain:[50,95,120,150][preset],distance:[16,24,32,45][preset]}
}
export function delay({hidden=false,failed=false,commands=false,moving=false,combat=false,auto=false,duel=false}={}){
 if(hidden)return failed?3500:2500
 if(failed)return 1400
 if(commands)return 0
 if(moving||combat||auto||duel)return 80
 return 650
}
export function blocked(x,z,houses){
 return Math.abs(x)>=18||Math.abs(z)>=22||houses.some(([a,b])=>Math.abs(x-a)<=2.85&&Math.abs(z-b)<=2.85)
}
