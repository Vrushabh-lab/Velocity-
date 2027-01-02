/* ---------- police pursuit ----------
   Used by Police Chase (starts hot) and Free Roam (patrols that spot speeding). */
/* unit types: mass for ramming, speed and pull multipliers, body size */
const UNITS=[{car:1,col:0x16181d,mass:1.4,k:1,pull:0,size:[1,1,1]},
 {car:2,col:0x0d1b3d,mass:1,k:1.07,pull:2,size:[.96,.92,1]},
 {car:1,col:0x33373f,mass:2.4,k:.93,pull:-1,size:[1.12,1.3,1.06]}];
const COPS=[0,2,3,4,4,4,5], CTOP=[0,.84,.88,.92,.96,1,1.04];
const RADIO=['','All units, one street racer on the loop.','Backup is joining. Box him in.','Set up a roadblock ahead.','Spike strips authorised.','Air unit is overhead.','Every unit. Stop that car.'];
let PU=null;
const onPolice=()=>mode==='police'||mode==='free';
const prop=(w,h,d,col,x,y,z,parent)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col}));m.position.set(x,y,z);parent.add(m);return m};
function group(s,off){const g=new THREE.Group(),p=at(s,off);g.position.set(p.x,0,p.z);g.rotation.y=p.h;scene.add(g);return{g,x:p.x,z:p.z,s}}
const drop=o=>{scene.remove(o.g);o.g.traverse(m=>{if(m.geometry){m.geometry.dispose();m.material.dispose()}})};
function newCop(s,off,type){const u=UNITS[type||0],p=at(s,off),m=buildCar(CARS[u.car],u.col,true);m.body.scale.set(...u.size);
 m.glow2=new THREE.Mesh(new THREE.PlaneGeometry(11,11).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial(additive({map:glowTex,color:0xff0000,opacity:.35})));m.glow2.position.y=.16;m.glow2.visible=false;m.root.add(m.glow2);
 const c={m,type:type||0,x:p.x,z:p.z,h:p.h,v:0,s,vx:0,vz:0,yr:0,stun:0,off,out:false};syncBody(c);cops.push(c);return c}
const radio=t=>{flash('RADIO: '+t,2.6);beep(420)};
function chase(){PU.on=true;PU.t=0;PU.heat=1;PU.cool=0;PU.block=20;PU.spike=30;PU.kills=0;PU.pts=0;R.bust=0;radio(RADIO[1])}

function drivePolice(dt){if(!PU||R.count>0)return;const P=P1,ps=nearestAny(P.x,P.z)*STEP,pv=P.vx*Math.sin(P.h)+P.vz*Math.cos(P.h),dirP=Math.sign(wrap(at(ps,0).h-P.h)===0?1:Math.cos(P.h-at(ps,0).h))||1;
 const H=PU.on?PU.heat:1,active=cops.filter(c=>!c.out&&!c.parked);
 /* reinforcements always arrive from well out of reach */
 if(PU.on&&active.length<COPS[H]&&(PU.wait-=dt)<=0){PU.wait=6;const has=t=>active.some(c=>c.type===t);newCop(ps-dirP*(170+Math.random()*60),(Math.random()-.5)*8,H>=3&&!has(2)?2:H>=2&&!has(1)?1:0)}
 const wet=S.rain?.72:1;
 let n=0;for(const c of cops){const dx=P.x-c.x,dz=P.z-c.z,d=Math.hypot(dx,dz);c.d=d;
  if(!c.out&&!c.parked){c.s=nearestAny(c.x,c.z)*STEP;let tx,tz,top;
   const gap=wrap(ps-c.s),way=PU.on?Math.sign(gap)||1:1;
   if(PU.on&&d<45){const lead=Math.min(d/35,1),side=[-3.2,3.2,0,-1.6,1.6][n%5],ahead=n%3===2?9:0;
    tx=P.x+P.vx*lead+Math.cos(P.h)*side+Math.sin(P.h)*ahead;tz=P.z+P.vz*lead-Math.sin(P.h)*side+Math.cos(P.h)*ahead;top=Math.abs(pv)+4+d*.6}
   else{const q=at(c.s+way*22,c.off);tx=q.x;tz=q.z;top=PU.on?99:17}
   n++;const u=UNITS[c.type];top=Math.min(top,PU.on?CTOP[H]*Math.min(P.st.top,85)*u.k:17);
   const dh=Math.atan2(Math.sin(Math.atan2(tx-c.x,tz-c.z)-c.h),Math.cos(Math.atan2(tx-c.x,tz-c.z)-c.h));if(Math.abs(dh)>1)top=Math.min(top,14);
   let fx=Math.sin(c.h),fz=Math.cos(c.h),v=c.vx*fx+c.vz*fz,side=c.vx*fz-c.vz*fx;c.stun=Math.max(0,c.stun-dt);
   if(c.stun){c.yr*=Math.exp(-1.5*dt);v*=Math.exp(-.3*dt)}else{c.yr+=(clamp(dh*3,-2,2)*(S.rain?.85:1)*clamp(Math.abs(v)/5,.3,1)-c.yr)*Math.min(1,dt*8);v+=clamp(top-v,-30*wet*dt,(6+H*.6+u.pull)*(S.rain?.92:1)*dt)}
   side*=Math.exp(-(c.stun?2:7*wet)*dt);c.h+=c.yr*dt;c.vx=fx*v+fz*side;c.vz=fz*v-fx*side;c.v=v;c.x+=c.vx*dt;c.z+=c.vz*dt;
   const i=nearestAny(c.x,c.z),p=path[i],off=-(c.x-p.x)*p.tz+(c.z-p.z)*p.tx,over=Math.abs(off)-HW;if(over>0){c.x+=p.tz*Math.sign(off)*over;c.z-=p.tx*Math.sign(off)*over}
   /* a unit left far behind is withdrawn and replaced */
   if(d>380){removeCar(c);c.gone=true;continue}
   c.m.wheels.forEach(w=>w.rotation.x+=v*dt/.42)}
  else{c.vx*=Math.exp(-2*dt);c.vz*=Math.exp(-2*dt);c.yr*=Math.exp(-2*dt);c.x+=c.vx*dt;c.z+=c.vz*dt;c.h+=c.yr*dt}
  if(d<8){const hard=Math.hypot(P.vx-c.vx,P.vz-c.vz);if(!PU.on&&hard>3)chase();collide(P,c,P.st.mass,c.parked?2.5:UNITS[c.type].mass)}
  if(!c.out&&c.dm&&c.dm.lv>=3){c.out=true;PU.kills++;PU.pts+=500;radio('Unit down!')}
  if(!c.parked)npcSolids(c);syncBody(c);npcRamp(c,dt)}
 cops=cops.filter(c=>!c.gone);
 const blue=(performance.now()/160|0)%2===1;for(const c of cops)if(c.m.lights){c.m.lights[0].visible=c.out||!blue;c.m.lights[1].visible=c.out||blue;
  const g=c.m.glow2;g.visible=PU.on&&!c.out&&(tod>0||S.rain);g.material.color.set(blue?0x1a4dff:0xff1a1a)}
 if(PU.on)pit(dt);
 for(let i=0;i<cops.length;i++)for(let j=i+1;j<cops.length;j++)if(!cops[i].parked&&!cops[j].parked)collide(cops[i],cops[j],1.4,1.4)}

/* PIT: a unit on your rear quarter warns, then spins you. Pull clear before it lands. */
function quarter(c){const P=P1,dx=c.x-P.x,dz=c.z-P.z;return{fwd:dx*Math.sin(P.h)+dz*Math.cos(P.h),lat:dx*Math.cos(P.h)-dz*Math.sin(P.h)}}
function pit(dt){const P=P1,sp=Math.hypot(P.vx,P.vz),ready=c=>{const q=quarter(c);return!c.out&&!c.parked&&!c.stun&&q.fwd<.5&&q.fwd>-5.5&&Math.abs(q.lat)>1&&Math.abs(q.lat)<4.8};
 PU.pitWait=Math.max(0,(PU.pitWait||0)-dt);
 if(PU.pit){if((PU.pit.t-=dt)>0)return;const c=PU.pit.c;PU.pit=null;PU.pitWait=9;
  if(cops.includes(c)&&ready(c)&&above(P)<.3){P.yr=clamp(P.yr+Math.sign(quarter(c).lat)*2.4,-3,3);P.vx*=.85;P.vz*=.85;impact(14,c.x,c.z);flash('PIT HIT!',1.2)}else flash('PIT DODGED',1.2);return}
 if(PU.heat<2||PU.pitWait||sp<22||above(P)>.3)return;const c=cops.find(ready);if(c){PU.pit={c,t:.9};flash('PIT INCOMING!',.9);beep(990)}}

function policeRules(dt){if(!PU)return;const P=P1,sp=Math.hypot(P.vx,P.vz),ps=nearestAny(P.x,P.z)*STEP,near=o=>Math.hypot(o.x-P.x,o.z-P.z);
 if(!PU.on){if(cops.some(c=>near(c)<45)&&sp>31)chase();return}
 PU.t+=dt;const heat=Math.min(6,1+(PU.t/35|0));if(heat>PU.heat){PU.heat=heat;radio(RADIO[heat])}PU.pts+=dt*40*PU.heat;
 const dirP=Math.sign(Math.cos(P.h-at(ps,0).h))||1;
 if(PU.heat>=3&&(PU.block-=dt)<=0){PU.block=28;cops.filter(c=>c.parked).forEach(c=>{removeCar(c);c.gone=true});cops=cops.filter(c=>!c.gone);
  /* one side of the road is always left open */
  const side=Math.random()<.5?-1:1;for(const k of[.8,3.6]){const c=newCop(ps+dirP*210,side*k*1.7);c.parked=true;c.h+=Math.PI/2;syncBody(c)}radio('Roadblock ahead of the suspect.')}
 if(PU.heat>=4&&(PU.spike-=dt)<=0){PU.spike=22;if(PU.strip)drop(PU.strip);const side=Math.random()<.5?-1:1,o=group(ps+dirP*170,side*HW/2);prop(HW-1,.12,1,0xb9c0c8,0,.08,0,o.g);PU.strip=o}
 if(PU.strip&&near(PU.strip)<HW/2&&above(P)<.3&&!P.spiked){const st=P.st;P.spiked={t:7,mu:st.mu,top:st.top};st.mu*=.62;st.top*=.65;flash('TYRES SPIKED',1.5);drop(PU.strip);PU.strip=null}
 if(P.spiked&&(P.spiked.t-=dt)<=0){P.st.mu=P.spiked.mu;P.st.top=P.spiked.top;P.spiked=null}
 if(PU.heat>=5&&!PU.heli){const g=new THREE.Group();prop(2,1.6,5,0x1c2430,0,0,0,g);PU.rotor=prop(10,.1,.5,0x333333,0,1.2,0,g);prop(.4,.4,4,0x1c2430,0,.2,-4,g);const beam=(geo,op,y)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial(additive({color:0xcfe4ff,opacity:op,side:THREE.DoubleSide})));m.position.y=y;g.add(m);return m};
  PU.cone=beam(new THREE.ConeGeometry(6,22,20,1,true),.07,-11);PU.spot=beam(new THREE.CircleGeometry(6,24).rotateX(-Math.PI/2),.16,-21.8);g.position.set(P.x,22,P.z-30);scene.add(g);PU.heli={g}}
 if(PU.heli){const g=PU.heli.g,k=Math.min(1,dt*1.2);g.position.x+=(P.x-g.position.x)*k;g.position.z+=(P.z-g.position.z)*k;g.rotation.y=P.h;PU.rotor.rotation.y+=dt*25;PU.cone.visible=PU.spot.visible=(tod>0||S.rain)&&!PU.hid}
 for(const b of PU.breakers)if(!b.used&&near(b)<5&&sp>12){b.used=true;b.g.rotation.z=1.4;let k=0;for(const c of cops)if(!c.out&&Math.hypot(c.x-b.x,c.z-b.z)<40){c.out=true;k++}PU.kills+=k;PU.pts+=1000+k*500;flash('PURSUIT BREAKER',1.6);thud(1)}
 const seen=cops.some(c=>!c.out&&!c.parked&&Math.hypot(c.x-P.x,c.z-P.z)<120);PU.hid=PU.hides.some(h=>near(h)<7)&&sp<6;
 /* inside a hideout you are lost to everyone beyond 30 m, helicopter included */
 const visible=PU.hid?cops.some(c=>!c.out&&!c.parked&&near(c)<30):seen||!!PU.heli&&sp>8;
 PU.cool=visible?0:PU.cool+dt/(PU.hid?5:14);
 const close=cops.some(c=>!c.out&&near(c)<8);R.bust=clamp(R.bust+(close&&sp<7?dt/3.5:-dt/4),0,1);
 if(R.bust>=1)endPursuit(false);else if(PU.cool>=1)endPursuit(true)}

function endPursuit(ok){const heat=PU.heat,pts=Math.round(PU.pts),s=save.pur;PU.on=false;s[0]++;s[ok?1:2]++;s[3]=Math.max(s[3],heat);
 let text;if(ok){const cr=heat*600+PU.kills*150;save.bounty+=pts;save.credits+=cr;text='ESCAPED! +'+cr+' CR · BOUNTY +'+pts}else{const fine=Math.min(save.credits,heat*300);save.credits-=fine;text='BUSTED · FINE '+fine+' CR'}
 const t=Math.round(PU.t),b=save.prec,rec=t>b[0]||PU.kills>b[1];b[0]=Math.max(b[0],t);b[1]=Math.max(b[1],PU.kills);
 R.sum='Chase '+fmt(t)+' · Units wrecked '+PU.kills+' · Top heat '+heat+'<br>Records: longest '+fmt(b[0])+' · most wrecks '+b[1]+(rec?' · NEW RECORD!':'');
 persist();flash(mode==='police'?text:text+' · '+fmt(t)+' · WRECKED '+PU.kills,4);R.heatEnd=heat;if(mode==='police')finish();else{clearPolice();setupPolice()}}

function clearPolice(){cops.forEach(removeCar);cops=[];if(!PU)return;if(P1&&P1.spiked){P1.st.mu=P1.spiked.mu;P1.st.top=P1.spiked.top;P1.spiked=null}
 [...PU.breakers,...PU.hides,PU.strip,PU.heli].forEach(o=>o&&drop(o));PU=null}
function setupPolice(){const L=path.len,s0=R.s0;PU={on:false,heat:1,wait:0,pts:0,
  breakers:[.18,.52,.81].map((f,i)=>{const o=group(s0+L*f,(i%2?1:-1)*(HW-2));for(const x of[-1.5,1.5])prop(.4,5,.4,0x8a5a2b,x,2.5,0,o.g);prop(4.5,2,1.5,0xc0392b,0,5.6,0,o.g);return o}),
  hides:[.3,.64,.93].map((f,i)=>{const o=group(s0+L*f,(i%2?-1:1)*(HW-3));prop(7,.06,9,0x1f9d55,0,.05,0,o.g);return o})};
 if(mode==='police'){chase();newCop(s0-40,-4);newCop(s0-60,4)}else{newCop(s0+L*.25,4);newCop(s0+L*.7,-4)}}
function policeHud(){if(!PU||!PU.on)return'';const d=Math.min(...PU.hides.map(h=>Math.hypot(h.x-P1.x,h.z-P1.z)));
 return'🚨 HEAT '+PU.heat+(R.bust>0?' · BUST '+Math.round(R.bust*100)+'%':'')+(PU.cool>0?' · ESCAPING '+Math.round(PU.cool*100)+'%':'')+' · HIDEOUT '+Math.round(d)+' m'}

const beforePolice=start;
start=function(m,ci){clearPolice();beforePolice(m,ci);if(state!=='menu'&&onPolice()&&!EV){cops.forEach(removeCar);cops=[];setupPolice()}};
const beforeMenu=toMenu;
toMenu=function(){clearPolice();beforeMenu()};
