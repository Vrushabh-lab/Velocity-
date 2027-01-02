/* ---------- game state ---------- */
let state='menu',mode='free',careerIdx=-1,P1=null,rivals=[],traffic=[],cops=[],camMode=0,R=null,menuCar=null,menuCarKey='';
function stats(i){const c=CARS[i],u=Object.assign({e:0,t:0,s:0,g:0,b:0,n:0,a:0},save.up[i]);return{brake:c.brake*(1+u.b*.08),bl:u.b,tl:u.t,mass:c.mass,slide:c.slide,spring:c.spring*(1+u.s*.1),top:c.top*(1+u.e*.045+u.a*.015),acc:c.acc*(1+u.e*.08),grip:c.grip*(1+u.g*.1+u.a*.02),turn:c.turn*(1+u.g*.035+u.s*.03),nitro:1+u.n*.25}}
const fullStats=i=>powertrain(i,stats(i),(save.up[i]||{}).e||0);
const paintOf=i=>save.paint[i]!==undefined?save.paint[i]:CARS[i].col;
function freeCar(m){scene.remove(m.root);m.root.traverse(o=>{if(o.isMesh&&!o.geometry.userData.shared)o.geometry.dispose();if(o.isSprite)o.material.dispose()});m.paint.dispose();m.tail.dispose();if(m.lights)m.lights.forEach(o=>o.material.dispose());if(m.glow2)m.glow2.material.dispose()}
function removeCar(c){if(c)freeCar(c.m)}

function start(m,ci){
 if(R&&mode==='free'&&R.earn){save.credits+=R.earn;save.xp+=R.earn;persist()}
 initAudio();clearMenuCar();clearSkids();if(S.tilt)askTilt();[P1,...rivals,...traffic,...cops].forEach(removeCar);rivals=[];traffic=[];cops=[];
 mode=m;careerIdx=ci===undefined?-1:ci;const c=CARS[save.car],L=path.len;
 const s0={street:L*.02,free:L*.01}[m]||0, p=at(s0,3);
 P1={m:buildCar(c,paintOf(save.car)),st:fullStats(save.car),x:p.x,z:p.z,y:0,vy:0,h:p.h,vx:0,vz:0,nitro:1,rpm:0,gear:1,slip:0,air:0,boost:false,steer:0,roll:0,pitch:0,rv:0,pv2:0,heave:0,hv:0,yr:0,throttle:0,drift:0,settle:0,wo:null,shake:0,idx:nearestAny(p.x,p.z),prog:0};
 R={t:0,count:m==='free'?0:3.2,last:4,score:0,combo:0,cp:0,cps:[],laps:m==='circuit'?2:1,trap:0,speeds:[],bust:0,maxBust:0,done:false,msg:'',msgT:0,earn:0,s0};
 if(m==='circuit'||m==='trial'){for(let l=0;l<R.laps;l++)for(let k=1;k<=8;k++)R.cps.push(s0+L*(l+k/8))}
 if(m==='street')for(let k=1;k<=6;k++)R.cps.push(s0+L*.6*k/6);
 if(m==='speed'){R.cps=[.16,.4,.68].map(f=>L*f);R.cps.forEach((s,i)=>placeGate(traps[i],s))}else traps.forEach(g=>g.visible=false);
 if(m==='circuit'||m==='street'){const lv=careerIdx>=0?careerIdx*.012:0;
  [[0xff7a00,1,8,-3,.82],[0x2ecc71,3,15,3,.86],[0xff2d95,2,22,-3,.9]].forEach(([col,ci2,ahead,off,sk])=>{const car=CARS[ci2%5];rivals.push({m:buildCar(car,col),s:s0+ahead,off,lane:off,kick:0,v:0,split:[],def:0,block:0,top:clamp(Math.min(P1.st.top,car.top+10)*(sk+lv)*DIFF[S.diff].pace,45,100),acc:36/P1.st.t100*(sk+lv+.1),x:0,z:0,fin:0})})}
 if(m==='free'||m==='street'||m==='police'){const n=PRE[S.preset].traffic;for(let i=0;i<n;i++){const dir=i%2?1:-1;traffic.push({m:buildCar(CARS[i%3],[0xd0d4da,0x3b6ea8,0x8d2f2f,0x444a52,0x2f7d5a][i%5]),s:s0+80+i*(L-140)/n,dir,off:dir*4.5,v:14+rnd()*8,cruise:14+rnd()*8,x:0,z:0})}if(TOWN&&m!=='street')cityTraffic(n)}
 if(m==='police'){for(let i=0;i<2;i++){const q=at(s0-25-i*14,i?4:-4);cops.push({m:buildCar(CARS[1],0x16181d,true),x:q.x,z:q.z,h:q.h,v:0,s:s0-25-i*14})}}
 finishG.visible=gridG.visible=false;lampState='';
 if(['circuit','street','trial'].includes(m)){placeGate(finishG,R.cps[R.cps.length-1]);setupGrid(s0,[[0,3],...rivals.map(a=>[a.s-s0,a.off])])}
 cpGate.visible=false;if(R.cps.length&&m!=='speed')placeGate(cpGate,R.cps[0]);
 [...rivals,...traffic].forEach(a=>moveRail(a,0));cops.forEach(syncCop);syncPlayer(0);
 state='drive';tiltBase=null;tilt=0;dynT=dynN=0;dynWait=1;clearInput();$('menu').classList.add('hide');$('hud').classList.remove('hide');$('msg').textContent='';delete shown.msgtext;if(isTouch)$('touch').classList.remove('hide');
 snapCam();goFull();checkRotate()}
function askTilt(done){const D=window.DeviceOrientationEvent;if(D&&D.requestPermission)D.requestPermission().then(x=>done&&done(x==='granted')).catch(()=>done&&done(false));else done&&done(!!D)}
function goFull(){if(!isTouch)return;const el=document.documentElement;try{const p=el.requestFullscreen&&!document.fullscreenElement?el.requestFullscreen():null;const lock=()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}};p?p.then(lock).catch(()=>{}):lock()}catch(e){}}
function checkRotate(){const need=isTouch&&innerHeight>innerWidth&&(state==='drive'||state==='paused'||state==='edit');$('rot').classList.toggle('hide',!need);if(need)clearInput()}
const portraitBlocked=()=>isTouch&&innerHeight>innerWidth;

function flash(t,d){R.msg=t;R.msgT=d||1.2}
function action(a){if(state!=='drive')return;if(a==='pause')pause();if(a==='cam')nextCam();
 if(a==='reset'){const i=nearestAny(P1.x,P1.z);let p=path[i];if(TOWN){let best=Math.hypot(p.x-P1.x,p.z-P1.z);for(const r of roads)for(const q of r.pts){const d=Math.hypot(q.x-P1.x,q.z-P1.z);if(d<best){best=d;p={x:q.x,z:q.z,tx:q.tx,tz:q.tz,h:Math.atan2(q.tx,q.tz)}}}}Object.assign(P1,{x:p.x-p.tz*3,z:p.z+p.tx*3,h:p.h,vx:0,vz:0,y:0,vy:0,idx:i,air:0,yr:0,drift:0,wo:null,hv:0,heave:0});R.combo=0;skidLast[0]=skidLast[1]=null;snapCam()}}

function moveRail(a,dt){if(a.city){placeCity(a,dt);return}const p=at(a.s,a.off);a.x=p.x;a.z=p.z;const h=p.h+(a.dir<0?Math.PI:0);a.m.root.position.set(p.x,0,p.z);a.m.root.rotation.y=h;a.m.wheels.forEach(w=>w.rotation.x+=a.v*dt/.42)}
function syncCop(c){c.m.root.position.set(c.x,0,c.z);c.m.root.rotation.y=c.h}

function impact(v,x,z){if(v<4)return;const P=P1;playerDamage(v,x,z);thud(v);P.shake=Math.min(1,v/30);P.hv-=v*.012;R.combo=0;
 for(let i=0;i<Math.min(8,v/3);i++)spark(x,P.y+.5,z);
 crashFlash(x,P.y+.6,z,v);for(let i=0;i<Math.min(4,v/6);i++)puff(x,P.y+.5,z,0x8a8a90,.9,.5,.6);
 buzz(Math.min(60,v*3))}
/* the player is two circles (nose and tail), so off-centre hits turn the car */
function hit(o,hard,other){const P=P1;if(above(P)>2)return false;let touched=false;
 for(const end of[1.25,-1.25]){const px=P.x+Math.sin(P.h)*end,pz=P.z+Math.cos(P.h)*end;let nx,nz,pen;
  if(o.box){const qx=clamp(px,o.x-o.r,o.x+o.r),qz=clamp(pz,o.z-o.r,o.z+o.r);let dx=px-qx,dz=pz-qz,d=Math.hypot(dx,dz);
   if(d>0){if(d>=1.05)continue;nx=dx/d;nz=dz/d;pen=1.05-d}
   else{const ex=o.r-Math.abs(px-o.x),ez=o.r-Math.abs(pz-o.z);if(ex<ez){nx=Math.sign(px-o.x)||1;nz=0;pen=ex+1.05}else{nx=0;nz=Math.sign(pz-o.z)||1;pen=ez+1.05}}}
  else{const dx=px-o.x,dz=pz-o.z,d=Math.hypot(dx,dz)||.01,min=o.r+1.05;if(d>=min)continue;nx=dx/d;nz=dz/d;pen=min-d}
  touched=true;P.x+=nx*pen;P.z+=nz*pen;
  const ovx=other?Math.sin(other.h)*other.v:0,ovz=other?Math.cos(other.h)*other.v:0;
  const into=(P.vx-ovx)*nx+(P.vz-ovz)*nz;if(into>=0)continue;
  const share=other?1.3/(1+P.st.mass):1, j=-into*1.15*share;
  P.vx+=nx*j;P.vz+=nz*j;
  const scrub=Math.min(.3,-into*.008);P.vx*=1-scrub;P.vz*=1-scrub; /* glancing hits keep most speed */
  P.yr+=clamp((Math.cos(P.h)*nx-Math.sin(P.h)*nz)*end*-into*.05/P.st.mass,-2.2,2.2);
  if(other){other.v=Math.max(0,other.v+into*.35*P.st.mass*(Math.sin(other.h)*nx+Math.cos(other.h)*nz));other.hit=-into}
  impact(-into,px-nx,pz-nz)}
 return touched}

/* ---------- drivetrain and tyres ----------
   Power-limited engine with a torque curve and 6 gears, air drag, and a two-axle tyre model
   with load transfer. Speeds are m/s, accelerations m/s². */
const GEARS=[.2,.34,.48,.63,.8,1.03]; /* speed at the red line, as a share of top speed */
const torque=r=>clamp(.7+.9*r-.75*r*r,.5,1);
const dragK=(pw,top)=>pw*torque(1/1.03)/(top*top*top);
const gearPull=(pw,top,v,g)=>pw*torque(clamp(v/(top*GEARS[g]),.25,1))/Math.max(v,top*GEARS[g]*.45);
/* engine power that gives the car its 0-100 km/h time */
function solvePower(top,t100,limit){let lo=50,hi=3000;
 for(let n=0;n<24;n++){const pw=(lo+hi)/2,c=dragK(pw,top);let v=0,t=0,g=0,cut=0;
  while(v<27.78&&t<20){if(g<5&&v>top*GEARS[g]*.93){g++;cut=.16}cut-=.02;v+=(Math.max(0,cut>0?0:Math.min(limit,gearPull(pw,top,v,g)))-c*v*v)*.02;t+=.02}
  if(t>t100)lo=pw;else hi=pw}
 return hi}
const T100=[5,4.3,3.7,3.2,2.6];
function powertrain(i,st,level){st.t100=(CARS[i].t100||T100[i])*(1-.06*level)*(1-.02*(st.tl||0));st.mu=.75+st.grip*.065;st.limit=st.mu*9.81*.9;st.power=solvePower(st.top,st.t100,st.limit);return st}
/* tyre force against slip angle: rises, peaks near 7 degrees, then slowly falls away */
function tyre(a){const f=a/.12,m=Math.abs(f);return m<1?f*(1.5-.5*f*f):Math.sign(f)*Math.max(.82,1-(m-1)*.07)}

function physics(dt){
 const P=P1,st=P.st,fx=Math.sin(P.h),fz=Math.cos(P.h);
 let v=P.vx*fx+P.vz*fz,side=P.vx*fz-P.vz*fx; /* side and yaw are positive to the left */
 const go=R.count<=0&&!R.done, gas=go&&input.gas, br=go&&input.brake, hand=go&&input.hand;
 let target=go?input.left-input.right:0;const analog=go&&!target&&(wheelId!==null||S.tilt);
 if(analog)target=(wheelId!==null?wheelVal:tilt)*S.sens/100;target=clamp(target,-1,1);
 const rate=(analog?9:target&&target*P.steer>=0?3.5:8)*S.sens/100;
 P.steer+=clamp(target-P.steer,-rate*dt,rate*dt);
 P.throttle+=clamp((gas?1:0)-P.throttle,-10*dt,5*dt);
 const air=above(P)>.25, off=roadDist(P.x,P.z)>HW+.5, wet=S.rain?.72:1, av=Math.abs(v);
 P.boost=!!(go&&input.nitro&&P.nitro>.02&&!air);
 if(P.boost)P.nitro=Math.max(0,P.nitro-dt*.28/st.nitro);else P.nitro=Math.min(1,P.nitro+dt*(.035+(P.drift&&av>15?.12:0)));
 /* gearbox */
 if(typeof P.g!=='number'){P.g=0;P.cut=0;P.ax=0}
 P.cut=Math.max(0,P.cut-dt);
 if(!P.cut){if(P.g<5&&v>st.top*GEARS[P.g]*.93){P.g++;P.cut=.16*(1-.22*(st.tl||0))}else if(P.g>0&&v<st.top*GEARS[P.g-1]*.72){P.g--;P.cut=.08}}
 if(!air){
  const grip=st.mu*wet*(off?.65:1), limit=st.limit*wet*(off?.65:1);let drive=0;const v0=v;
  if(v>-.5&&(gas||P.boost)){drive=P.cut?0:Math.min(limit,gearPull(st.power,st.top,Math.max(0,v),P.g)*(P.boost?1.8:P.throttle));if(!hand)drive*=1-clamp((Math.abs(Math.atan2(side,Math.max(6,v)))-.16)*2,0,.4); /* traction control */v+=drive*dt}
  else if(gas&&v<0)v=Math.min(0,v+st.brake*.35*dt);
  if(br){if(v>.5)v=Math.max(0,v-Math.min(st.brake*.34,grip*9.81*(1.05+.05*(st.bl||0)))*dt);else v=Math.max(-16,v-6*dt)}
  if(R.done)v-=clamp(v,-1,1)*14*dt;
  const roll=(.15+dragK(st.power,st.top)*v*v+(off?2+av*.08:0)+(!gas&&!br?.9:0)+(hand?3:0))*dt;
  v-=Math.sign(v)*Math.min(Math.abs(v),roll);
  P.ax+=((v-v0)/dt-P.ax)*Math.min(1,dt*8);
  /* load moves forward under braking and back under power */
  const wf=clamp(.5-P.ax*.006,.45,.56), wr=1-wf;
  const u=Math.max(6,Math.abs(v)), k=1+(st.mass-1)*.45, L=2.7, a=L/2;
  const slipNow=Math.atan2(side,u);
  const maxSteer=Math.min(.5*st.turn/2.15,Math.atan(L*grip*9.81/(u*u))+.085);
  const pull=P.dm&&P.dm.lv>=3&&av>8?(P.dm.side||0)*.035*(P.dm.lv-2):0; /* bent steering */
  const delta=(P.steer+pull)*maxSteer+clamp(slipNow,-.45,.45)*(Math.abs(slipNow)>.1?.55:0); /* counter-steer help */
  const af=Math.atan2(side+a*P.yr,u)-delta, ar=Math.atan2(side-a*P.yr,u);
  const Ff=-grip*9.81*wf*tyre(af);
  /* power uses up rear grip; the handbrake takes most of it */
  const used=Math.min(1,drive/Math.max(1,limit));
  const Fr=-grip*9.81*wr*1.14*tyre(ar)*(hand?.38:1-used*used*(.34-st.grip*.016));
  side+=(Ff+Fr)*dt; /* rotating the velocity into the new heading next step supplies the turning term */
  P.yr+=(a*Ff-a*Fr)/(a*a*k)*dt;
  if(Math.abs(slipNow)>.55)P.yr*=Math.exp(-3.5*dt); /* stops a slide turning into a spin */
  if(!hand&&Math.abs(slipNow)>.18){const help=1-.8*Math.abs(P.steer);P.yr*=Math.exp(-2.2*help*dt);side*=Math.exp(-1.2*help*dt)}
  /* at walking pace and in reverse, follow the wheels */
  const low=clamp((Math.abs(v)-3)/5,0,1)*(v<0?0:1);
  if(low<1){const yk=v*Math.tan(delta)/L;P.yr=yk+(P.yr-yk)*low;side*=low+(1-low)*Math.exp(-10*dt)}
  const slide=Math.abs(Math.atan2(side,u));
  if(!P.drift){if(v>12&&(slide>.16||hand&&Math.abs(P.steer)>.3))P.drift=Math.sign(P.yr)||1;P.settle=0}
  else{P.settle=slide<.09&&!hand?P.settle+dt:0;if(P.settle>.25||v<9)P.drift=0}
 }else{P.yr*=1-dt*.5;P.ax=0}
 P.vx=fx*v+fz*side;P.vz=fz*v-fx*side;P.h+=P.yr*dt;
 P.x+=P.vx*dt;P.z+=P.vz*dt;P.slip=Math.abs(side);
 /* vertical */
 flyRail(P);
 const gh=groundH(P.x,P.z,P.y);
 if(P.air<.1&&P.y-gh<1.2&&onSlope(P.x,P.z)){P.vy=clamp((gh-P.y)/dt,-14,14);P.y=gh;P.air=0}
 else if(P.y<=gh+.02&&P.vy<=(gh-P.y)/dt+.5){const nvy=Math.max(0,(gh-P.y)/dt);if(P.air>.45){const pts=Math.round(P.air*600);thud(12);P.hv-=2.2;P.shake=.5;buzz(35);flash('BIG AIR +'+pts);if(mode==='stunt')R.score+=pts;R.earn+=Math.round(pts/20)}P.y=gh;P.vy=Math.min(nvy,14);P.air=0}
 else{P.vy-=20*dt;P.y+=P.vy*dt;if(P.y<=gh){P.y=gh;P.hv+=clamp(P.vy*.12,-2,0);P.vy=0}if(P.y-gh>.6)P.air+=dt}
 /* world collisions */
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=solids.get(cellKey(P.x+a*40,P.z+b*40));if(l)for(const o of l)if(Math.abs(o.x-P.x)<o.r+4&&Math.abs(o.z-P.z)<o.r+4)hit(o,true)}
 P.x=clamp(P.x,BOUNDS[0],BOUNDS[1]);P.z=clamp(P.z,BOUNDS[2],BOUNDS[3]);
 const nr=nearest(P.x,P.z);
 if(nr.i>=0){P.idx=nr.i;const w=WALLED.find(q=>nr.i>=q[0]&&nr.i<q[1]);if(w){const p=path[nr.i],o=-(P.x-p.x)*p.tz+(P.z-p.z)*p.tx,was=P.wo;
   if(was!==null&&Math.abs(was)<=HW&&Math.abs(o)>HW-1){const sg=Math.sign(o),ex=Math.abs(o)-(HW-1);P.x+=p.tz*sg*ex;P.z-=p.tx*sg*ex;const n=(-P.vx*p.tz+P.vz*p.tx)*sg;
    if(n>0){P.vx+=p.tz*sg*n*1.2;P.vz-=p.tx*sg*n*1.2;const k=Math.min(.25,n*.01);P.vx*=1-k;P.vz*=1-k;P.yr*=.5;impact(n,P.x-p.tz*sg,P.z+p.tx*sg)}P.wo=sg*(HW-1)}
   else P.wo=o}else P.wo=null}
 /* drift scoring */
 if(P.drift&&P.slip>5&&av>15&&!air&&(!off||mode==='drift')){R.combo+=P.slip*av*dt*.6}
 else if(R.combo>0&&!P.drift){if(R.combo>60){const n=Math.round(R.combo);if(mode==='drift')R.score+=n;R.earn+=Math.round(n/40);flash('DRIFT +'+n)}R.combo=0}
 P.gear=v<-1?'R':Math.abs(v)<.6?'N':P.g+1;
 P.rpm=typeof P.gear==='number'?clamp(Math.abs(v)/(st.top*GEARS[P.g]),.25,1):gas?.6:.12;
 P.v=v}

function traffics(dt){
 for(const a of rivals){if(R.count>0)break;driveRival(a,dt);
  R.cps.forEach((c,i)=>{if(a.split[i]===undefined&&a.s>=c)a.split[i]=R.t});
  if(!a.fin&&a.s>=R.cps[R.cps.length-1])a.fin=R.t}
 for(const a of traffic)driveTraffic(a,dt);
 if(R.count<=0)carContacts();
 drivePolice(dt);}

const fmt=t=>(t/60|0)+':'+(t%60).toFixed(2).padStart(5,'0');
function position(){const me=R.s0+P1.prog;return 1+rivals.filter(a=>a.fin||a.s>me).length}
function rules(dt){
 /* progress along the loop, in metres since the start */
 const raw=P1.idx*STEP-R.s0,L=path.len;let d=raw-P1.prog;d=((d%L)+L*1.5)%L-L/2;if(Math.abs(d)<60)P1.prog+=d;
 if(R.count>0){R.count-=dt;const n=Math.ceil(R.count);if(n<R.last&&n>0){R.last=n;flash(''+n,.9);beep(440)}if(R.count<=0){flash('GO!',.8);beep(880)}return}
 if(R.done)return;R.t+=dt;
 if(R.cps.length){const p=at(R.cps[R.cp],0);if(Math.hypot(P1.x-p.x,P1.z-p.z)<HW+5){
   if(mode==='speed'){const k=Math.round(Math.abs(P1.v)*3.6);R.speeds.push(k);traps[R.cp].visible=false;flash(k+' KM/H')}
   P1.prog=R.cps[R.cp]-R.s0; /* resync after shortcuts or resets */
   R.cp++;beep(660);
   if(R.cp>=R.cps.length)return finish();
   if(mode!=='speed'){placeGate(cpGate,R.cps[R.cp]);cpNote()}}}
 if(mode==='drift'&&R.t>=60){R.score+=Math.round(R.combo);return finish()}
 if(mode==='stunt'&&R.t>=75)return finish();
 if(mode==='speed'&&R.t>=90)return finish();
 if(onPolice())policeRules(dt);
 if(mode==='free'&&R.earn>=25){save.credits+=R.earn;save.xp+=R.earn;R.earn=0;persist()}}

function finish(){
 R.done=true;let stars=0,result='';const M=MODES[mode];
 if(mode==='circuit'||mode==='street'){const pos=position();stars=4-pos;result='Position '+pos+' of 4 · '+fmt(R.t)}
 else if(mode==='trial'){stars=R.t<=M.medal[2]?3:R.t<=M.medal[1]?2:R.t<=M.medal[0]?1:0;result='Time '+fmt(R.t)}
 else if(mode==='police'){const ok=R.bust<1;stars=ok?Math.min(3,R.heatEnd||1):0;result=(ok?'You escaped!':'BUSTED')+(R.sum?'<br>'+R.sum:'')}
 else{const sc=mode==='speed'?(R.speeds.length===3?Math.round((R.speeds[0]+R.speeds[1]+R.speeds[2])/3):0):Math.round(R.score);stars=M.medal.filter(m=>sc>=m).length;result=mode==='speed'?(sc?'Average '+sc+' km/h':'Time ran out'):'Score '+sc;R.score=sc}
 const race=mode==='circuit'||mode==='street',cr=Math.round([100,500,900,1500][stars]*(race||mode==='police'?DIFF[S.diff].pay:1))+R.earn,xp=[50,300,500,800][stars];save.credits+=cr;save.xp+=xp;R.earn=0;
 const key=mode+MAPKEY,old=save.best[key];
 if(stars){save.stars[mode]=Math.max(save.stars[mode]||0,stars);save.done++}
 if(mode==='trial'||(stars&&(mode==='circuit'||mode==='street')))save.best[key]=Math.min(save.best[key]||1e9,R.t);
 else if(mode!=='circuit'&&mode!=='street'&&mode!=='police')save.best[key]=Math.max(save.best[key]||0,R.score);
 let extra='';if(careerIdx>=0&&careerIdx===save.career&&stars){save.career++;extra=save.career>=CAREER.length?' · CAREER COMPLETE!':' · Next event unlocked'}
 const lower=mode==='trial'||race,now=save.best[key];if(old!==undefined&&now!==undefined&&(lower?now<old:now>old))extra+=' · NEW BEST!';
 if(mode==='trial')extra+='<br>Targets: ★ '+M.medal.map(fmt).join(' · ★ ');
 const table=race?standings():'';flash(stars?'FINISH!':'RACE OVER',1.4);
 persist();beep(stars?990:220);
 const m=mode,ci=careerIdx;
 setTimeout(()=>{if(!R||!R.done||state!=='drive')return;state='result';overlay(`<h2>${M.n}: ${stars?'★'.repeat(stars)+'☆'.repeat(3-stars):'No medal'}</h2><p class="sub">${result}<br>+${cr} credits · +${xp} XP${extra}</p>${table}`,
  [['Race again',()=>start(m,ci),'go'],ci>=0?['Career',showCareer]:['Challenges',showChallenges],['Main menu',showMain]],el=>{if(stars===3)confetti(el)})},1400)}
