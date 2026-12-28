/* ---------- Wanted List career ----------
   Names, cars and numbers all live here so they are easy to change.
   [name, car, difficulty 1-10, bounty, body shape 0-4, colour, intro, challenge events] */
const WANTED=[
 ['Chintu "Spark"','Nissan 370Z',2,10000,0,0xff8c1a,'Talks big at every red light. Brakes early when it counts.',['sprint','trial','speed']],
 ['Meera Volt','Subaru WRX STI',2,15000,0,0x1b4dff,'An engineer who never drives the same corner two ways.',['circuit','trial','sprint']],
 ['Bruno Kane','Ford Mustang',3,22000,1,0xc1121f,'Believes a straight road settles every argument.',['speed','sprint','drift']],
 ['Kenji Ash','Mitsubishi Lancer Evolution',3,30000,0,0xd9dde3,'Waits for bad weather, then collects wagers.',['trial','circuit','sprint']],
 ['Nadia Frost','Mazda RX-7',4,40000,2,0x7fdcff,'Sideways into every bend, and somehow faster for it.',['drift','trial','circuit']],
 ['Tank Oberoi','Dodge Challenger',4,55000,1,0x2b2d31,'Ex-stunt driver. Treats your bumper as public property.',['sprint','circuit','drift']],
 ['Lena Cross','BMW M3',5,70000,0,0x0f8b8d,'Keeps a notebook on every racer. You have a page now.',['trial','circuit','speed']],
 ['Ravi "Ghost"','Toyota Supra',5,90000,3,0xf2f4f8,'Seen at night, gone before the timer stops.',['speed','sprint','trial']],
 ['Sora Vale','Honda NSX',6,115000,3,0xff3b30,'Brakes later than anyone who is still on the list.',['circuit','trial','drift']],
 ['Viktor Hale','Mercedes-AMG GT',6,145000,3,0x6b7078,'The organisation\u2019s enforcer. Newcomers are his job.',['sprint','speed','circuit']],
 ['Ayesha Blaze','Chevrolet Corvette',7,180000,3,0xffc400,'Has not lost a sprint since the harbour road opened.',['sprint','trial','speed']],
 ['Duke Moreno','Porsche 911 Turbo',8,230000,2,0x2ecc71,'Outran the city\u2019s whole night shift. Twice.',['circuit','speed','trial']],
 ['Isha Raven','Lamborghini Huracan',8,300000,4,0x8a2be2,'Knows every metre of the loop with her eyes closed.',['trial','drift','sprint']],
 ['Silas Vane','McLaren 720S',9,400000,4,0xff6a00,'The Regent\u2019s right hand. Studies how you drive.',['speed','circuit','trial']],
 ['The Regent','Bugatti Chiron',10,600000,4,0x0a1f5c,'Owns the streets, the bets and the people on this list.',['circuit','speed','sprint']]];
const rankOf=i=>15-i, tierOf=i=>i<5?0:i<10?1:i<14?2:3;
const PRIZE=[2000,5000,12000,25000],FEE=[200,600,1500,3000],PURSE=[5000,12000,30000,100000];
const ENAME={sprint:'Sprint',circuit:'Circuit',trial:'Time Trial',speed:'Speed Trap',drift:'Drift',show:'SHOWDOWN'};
const EMODE={sprint:'street',circuit:'circuit',trial:'trial',speed:'speed',drift:'drift',show:'circuit'};
const target=(t,d)=>t==='trial'?(102-d*2.6)*TIMEK:t==='speed'?130+d*6:t==='drift'?1000+d*500:0;
let goalText=(t,d)=>t==='trial'?'Lap under '+fmt(target(t,d)):t==='speed'?'Average '+target(t,d)+' km/h over 3 traps':t==='drift'?'Score '+target(t,d)+' drift points':'Finish 1st';
const eventType=(i,k)=>k===3?'show':WANTED[i][7][k];
let EV=null;

function makeRival(i,ahead,off,weaker){const [n,,d,,prof,col]=WANTED[i],c=Object.assign({},CARS[prof]),dd=d-(weaker||0);
 return{m:buildCar(c,col),name:n,s:R.s0+ahead,off,lane:off,kick:0,v:0,split:[],def:0,block:0,
  top:54+dd*3.3,acc:36/(6-dd*.28),lat:230+dd*13,x:0,z:0,fin:0}}

const baseStart=start;
start=function(m,ci){
 const w=typeof ci==='string'&&ci[0]==='w'?ci.slice(1).split(':').map(Number):null;EV=null;
 if(w){const [i,k]=w;if(k===3){if(save.credits<FEE[tierOf(i)])return showWanted();save.credits-=FEE[tierOf(i)];persist()}}
 baseStart(m,ci);if(!w)return;
 const [i,k]=w,type=eventType(i,k);EV={i,k,type};
 if(rivals.length){rivals.forEach(removeCar);rivals=type==='show'?[makeRival(i,8,-3)]:[makeRival(i,8,-3),makeRival(i,15,3,1),makeRival(i,22,-3,1.5)];
  rivals.forEach(a=>moveRail(a,0));setupGrid(R.s0,[[0,3],...rivals.map(a=>[a.s-R.s0,a.off])])}};

const baseFinish=finish;
finish=function(){
 if(!EV)return baseFinish();
 const {i,k,type}=EV,T=tierOf(i),d=WANTED[i][2];R.done=true;
 let win,res;
 const own=EV.judge&&EV.judge();
 if(own)({win,res}=own);
 else if(rivals.length){const pos=position();win=pos===1;res='Position '+pos+' of '+(rivals.length+1)+' · '+fmt(R.t)}
 else if(type==='trial'){win=R.t<=target(type,d);res='Time '+fmt(R.t)}
 else if(type==='speed'){const s=R.speeds,a=s.length===3?Math.round((s[0]+s[1]+s[2])/3):0;win=a>=target(type,d);res=a?'Average '+a+' km/h':'Time ran out'}
 else{const sc=Math.round(R.score);win=sc>=target(type,d);res='Score '+sc}
 let cr=R.earn,extra='';const current=i===save.beaten;R.earn=0;
 if(win){
  if(type==='show'){cr+=PURSE[T];if(current){save.beaten++;save.ev=[false,false,false];save.bounty+=WANTED[i][3];
    extra=save.beaten>=15?'<br><b>You are the Most Wanted.</b> The Regent\u2019s list is yours. The city is open: drive it.':'<br>'+WANTED[i][0]+' is off the list. Next: #'+rankOf(save.beaten)+' '+WANTED[save.beaten][0]+'.'}}
  else{const first=current&&!save.ev[k];cr+=Math.round(PRIZE[T]*(first?1:.35));if(first){save.ev[k]=true;if(save.ev.every(x=>x))extra='<br><b>Showdown unlocked.</b>'}}}
 save.credits+=cr;save.xp+=win?400:50;persist();
 flash(win?'WIN!':'DEFEAT',1.4);beep(win?990:220);
 const m=mode,ci=careerIdx;
 setTimeout(()=>{if(!R||!R.done||state!=='drive')return;state='result';
  overlay(`<h2>${win?'Victory':'Defeat'}: #${rankOf(i)} ${ENAME[type]}</h2><p class="sub">${res}<br><i>${win?'"Fine. You drive better than you look."':'"Come back when you can keep up."'} \u2014 ${WANTED[i][0]}</i><br>+${cr} credits${extra}${EV&&EV.note||''}</p>`,
  [[win?'Continue':'Try again',win?showWanted:()=>start(m,ci),'go'],['Wanted List',showWanted],['Main menu',showMain]],el=>{if(win&&type==='show')confetti(el)})},1400)};

function briefing(i,k){const [n,car,d,,,,intro]=WANTED[i],type=eventType(i,k),T=tierOf(i),show=type==='show';
 toMenu();overlay(`<h2>#${rankOf(i)} ${n}</h2><p class="sub">${car} · difficulty ${d}/10<br>${intro}${show?'<br><i>"One on one. Two laps. Do not waste my night."</i><br><b>Wager: your '+CARS[save.car].n+' against the '+car+'. The loser hands over the car.</b>':''}<br><br><b>${ENAME[type]}</b>: ${goalText(type,d)}<br>${show?'Entry '+FEE[T]+' · Prize '+PURSE[T]+' · Bounty +'+WANTED[i][3]:'Prize '+PRIZE[T]+' (replays pay 35%)'}</p>`,
  [['Start',()=>start(EMODE[type],'w'+i+':'+k),'go'],['Back',showWanted]])}

function showWanted(){toMenu();
 const i=Math.min(14,save.beaten),done=save.beaten>=15,[n,car,d]=WANTED[i],T=tierOf(i),open=save.ev.every(x=>x),btns=[];
 if(!done){[0,1,2].forEach(k=>btns.push([(save.ev[k]?'✓ ':'')+ENAME[eventType(i,k)],()=>briefing(i,k),'',goalText(eventType(i,k),d)]));
  btns.push(['SHOWDOWN',()=>briefing(i,3),open?'go':'',!open?'Win all 3 events first':save.credits<FEE[T]?'Entry '+FEE[T]+': not enough credits':'Entry '+FEE[T],!open||save.credits<FEE[T]])}
 btns.push(['Garage',()=>showGarage(save.car)],['Back',showMain],'The list');
 for(let j=14;j>=0;j--){const w=WANTED[j],beat=j<save.beaten;btns.push(['#'+rankOf(j)+' '+(j<=save.beaten?w[0]:'???'),()=>{},'',(beat?'Defeated':j===save.beaten?'Current target':'Locked')+' · '+w[1]+' · '+w[2]+'/10 · '+w[3].toLocaleString(),true])}
 overlay(head('Wanted List')+`<p class="sub">Bounty ${save.bounty.toLocaleString()} · ${save.beaten}/15 defeated<br>${done?'You are the Most Wanted. Free roam is yours.':save.beaten||save.ev.some(x=>x)?'Target: #'+rankOf(i)+' '+n+' ('+car+')':'You arrive with a cheap car and no name. One organisation runs every race in this city, and its list has fifteen places. Take them all.'}</p>`,btns)}
