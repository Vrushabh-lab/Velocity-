/* ---------- drag, tollbooth, knockout and highway events ---------- */
Object.assign(ENAME,{drag:'Drag Race',toll:'Tollbooth',knock:'Knockout',highway:'Highway Battle'});
Object.assign(EMODE,{drag:'circuit',toll:'street',knock:'circuit',highway:'street'});
const NEW=['drag','toll','knock','highway'];
const EVTEXT={drag:'Beat one rival over 500 m',toll:'Reach all 4 tollbooths before time runs out',knock:'3 laps: last place is out every lap',highway:'Lead by 150 m, or be ahead at the end'};
[['sprint','trial','drag'],['circuit','toll','sprint'],['drag','speed','knock'],['highway','trial','sprint'],['drift','knock','circuit'],
 ['sprint','drag','knock'],['trial','toll','speed'],['highway','drag','toll'],['circuit','knock','drift'],['sprint','highway','knock'],
 ['drag','toll','highway'],['knock','highway','trial'],['toll','drift','knock'],['highway','knock','trial'],['knock','toll','highway']].forEach((e,i)=>WANTED[i][7]=e);
const oldGoal=goalText;goalText=(t,d)=>EVTEXT[t]||oldGoal(t,d);

/* start of the straightest 500 m on the loop */
const DRAG_S=(()=>{let best=0,bd=1e9;for(let i=0;i<N;i+=3){let bend=0;for(let m=0;m<500;m+=20){const a=at(i*STEP+m,0).h,b=at(i*STEP+m+20,0).h;bend+=Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))}if(bend<bd){bd=bend;best=i*STEP}}return best})();

function place(list){list.forEach(a=>moveRail(a,0));setupGrid(R.s0,[[0,3],...rivals.map(a=>[a.s-R.s0,a.off])]);placeGate(finishG,R.cps[R.cps.length-1]);placeGate(cpGate,R.cps[0]);finishG.visible=true}
function setupEvent(){const t=EV.type,L=path.len,i=EV.i;if(!NEW.includes(t))return;
 rivals.forEach(removeCar);rivals=[];
 if(t==='drag'){R.s0=DRAG_S;R.cps=[DRAG_S+500];traffic.forEach(removeCar);traffic=[];const p=at(DRAG_S,3);
  Object.assign(P1,{x:p.x,z:p.z,h:p.h,idx:nearestAny(p.x,p.z),prog:0});rivals=[makeRival(i,0,-3)];syncPlayer(0);snapCam();
  EV.tick=()=>{if(rivals[0].fin)finish()};
  EV.hud=()=>Math.max(0,Math.ceil(R.cps[0]-R.s0-P1.prog))+' m'}
 if(t==='toll'){R.cps=[1,2,3,4].map(k=>R.s0+L*.6*k/4);const each=L*.15/(25+WANTED[i][2]*2);let seen=0;EV.left=each+5;
  EV.tick=dt=>{if(R.cp>seen){seen=R.cp;EV.left+=each}if((EV.left-=dt)<=0){EV.out=true;finish()}};
  EV.hud=()=>'TOLL '+R.cp+'/4 · '+Math.max(0,EV.left).toFixed(1)+'s';EV.judge=()=>({win:!EV.out&&R.cp>=4,res:EV.out?'Out of time at booth '+(R.cp+1):'All booths in '+fmt(R.t)})}
 if(t==='knock'){R.laps=3;R.cps=[];for(let k=1;k<=24;k++)R.cps.push(R.s0+L*k/8);rivals=[makeRival(i,8,-3),makeRival(i,15,3,.7),makeRival(i,22,-3,1.3)];let lap=1;
  EV.tick=()=>{const end=R.s0+L*lap,me=R.s0+P1.prog,cars=[{me:true,s:me},...rivals.map(a=>({a,s:a.s}))],through=cars.filter(c=>c.s>=end);
   if(through.length<cars.length-1||!rivals.length)return;const out=cars.find(c=>c.s<end)||cars.sort((a,b)=>a.s-b.s)[0];lap++;
   if(out.me){EV.out=true;return finish()}flash(out.a.name+' IS OUT',1.6);removeCar(out.a);rivals=rivals.filter(a=>a!==out.a);if(!rivals.length)finish()};
  EV.hud=()=>'KNOCKOUT · '+(rivals.length+1)+' LEFT';EV.judge=()=>({win:!EV.out,res:EV.out?'Eliminated':'Last car standing'})}
 if(t==='highway'){R.cps=[1,2,3,4,5,6].map(k=>R.s0+L*.9*k/6);rivals=[makeRival(i,8,-3)];const gap=()=>R.s0+P1.prog-rivals[0].s;
  EV.tick=()=>{if(Math.abs(gap())>=150){EV.lead=gap()>0;finish()}};
  EV.hud=()=>{const g=Math.round(gap());return(g>=0?'LEAD ':'BEHIND ')+Math.abs(g)+' m'};
  EV.judge=()=>{const w=EV.lead!==undefined?EV.lead:gap()>0;return{win:w,res:w?'You broke away':'Your rival got away'}}}
 place(rivals)}

/* practice from the Challenges menu uses ci "x:type" and pays nothing */
const careerStart=start;
start=function(m,ci){careerStart(m,ci);const x=typeof ci==='string'&&ci[0]==='x'?ci.slice(2):null;
 if(x)EV={type:x,i:Math.min(14,save.beaten),k:0,practice:true};if(EV)setupEvent()};
const careerFinish=finish;
finish=function(){if(!EV||!EV.practice)return careerFinish();
 const r=EV.judge?EV.judge():{win:position()===1,res:'Position '+position()+' · '+fmt(R.t)},m=mode,ci=careerIdx;R.done=true;R.earn=0;flash(r.win?'WIN!':'DEFEAT',1.4);
 setTimeout(()=>{if(!R||!R.done||state!=='drive')return;state='result';overlay(`<h2>Practice: ${r.win?'Win':'Defeat'}</h2><p class="sub">${r.res}</p>`,[['Again',()=>start(m,ci),'go'],['Challenges',showChallenges],['Main menu',showMain]])},1400)};
const baseRules=rules;
rules=function(dt){if(EV&&EV.tick&&R.count<=0&&!R.done)EV.tick(dt);if(!R.done)baseRules(dt)};
const oldChallenges=showChallenges;
showChallenges=function(){oldChallenges();const g=$('menu').querySelector('.grid');
 for(const t of NEW){const b=document.createElement('button');b.className='b';b.innerHTML=ENAME[t]+'<small>Practice · '+EVTEXT[t]+'</small>';b.onclick=()=>{initAudio();start(EMODE[t],'x:'+t)};g.insertBefore(b,g.lastChild)}};
