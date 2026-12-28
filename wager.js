/* ---------- showdown car wagers and repair bills ---------- */
function loseCar(c){save.owned=save.owned.filter(x=>x!==c);if(!save.lost.includes(c))save.lost.push(c);save.car=save.owned[save.owned.length-1]}
/* true while a car is at stake and the result is not yet settled */
function wagerLive(){return !!(P1&&R&&!R.done&&EV&&EV.type==='show'&&!EV.practice&&EV.i===save.beaten&&save.owned.length>1)}
/* leaving or restarting a live Showdown loses it */
function forfeit(){if(!wagerLive())return;loseCar(save.car);EV=null;persist()}
const beforeQuit=toMenu;
toMenu=function(){forfeit();beforeQuit()};
const beforeWagerStart=start;
start=function(m,ci){
 forfeit();
 if(typeof ci==='string'&&ci[0]==='w'&&ci.endsWith(':3')&&save.owned.length<2){showGarage(1);$('menu').insertAdjacentHTML('afterbegin','<p class="sub"><b>Showdowns need a backup car. Buy one first.</b></p>');return}
 beforeWagerStart(m,ci);
 /* the showdown is over 8 s after the rival finishes, so it cannot be left hanging */
 if(EV&&EV.type==='show'){let wait=8;EV.tick=dt=>{if(rivals[0].fin&&(wait-=dt)<=0)finish()}}};
const beforeWagerFinish=finish;
finish=function(){
 if(!EV||EV.practice)return beforeWagerFinish();
 const show=EV.type==='show',i=EV.i,mine=save.car,win=show&&position()===1&&(!rivals[0].fin||R.t<=rivals[0].fin),T=tierOf(i);
 let note='';
 if(show&&i===save.beaten){
  if(win){const prize=5+i,back=save.lost.filter(c=>!save.owned.includes(c));
   if(save.owned.includes(prize)){save.credits+=PURSE[T];note+='<br>You already own a '+CARS[prize].n+', so you get its value: '+PURSE[T]+' cr.'}
   else{save.owned.push(prize);note+='<br><b>The '+CARS[prize].n+' is yours.</b>'}
   if(back.length){save.owned.push(...back);note+='<br>Won back: '+back.map(c=>CARS[c].n).join(', ')+'.'}
   save.lost=[]}
  else if(save.owned.length>1){loseCar(mine);
   note+='<br><b>'+WANTED[i][0]+' takes your '+CARS[mine].n+'.</b> Win a rematch to get it back.'}}
 const lv=P1.dm?P1.dm.lv:0,bill=Math.round(PRIZE[T]*.025*lv);
 EV.note=note;beforeWagerFinish();
 /* repairs are billed after the prize money is paid, and never push credits below zero */
 if(bill){const paid=Math.min(save.credits,bill);save.credits-=paid;EV.note+='<br>Repairs: -'+paid+' cr'}
 persist()};
