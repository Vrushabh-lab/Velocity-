/* ---------- camera & visuals ---------- */
const CAMS=['CHASE','CLOSE','COCKPIT','HOOD','CINEMATIC'];
let ch=0,blend=1,cineT=0;const camFrom=new THREE.Vector3(),camAt=new THREE.Vector3(),atFrom=new THREE.Vector3(),wantPos=new THREE.Vector3(),wantAt=new THREE.Vector3();
function snapCam(){ch=P1.h;blend=1;cineT=0;camUpdate(10)}
function nextCam(){camFrom.copy(cam.position);atFrom.copy(camAt);camMode=(camMode+1)%CAMS.length;blend=0;cineT=0;flash(CAMS[camMode]+' CAMERA',.9)}
function camUpdate(dt){const P=P1,sp=Math.abs(P.v||0),k=S.camDist/100;
 /* in a slide the camera follows the direction of travel more than the nose */
 let want=P.h;if(sp>8&&(P.v||0)>0){const vh=Math.atan2(P.vx,P.vz);want=P.h+Math.atan2(Math.sin(vh-P.h),Math.cos(vh-P.h))*.6}
 ch+=Math.atan2(Math.sin(want-ch),Math.cos(want-ch))*Math.min(1,dt*5.5*S.camSpeed/100);
 const fx=Math.sin(ch),fz=Math.cos(ch),hx=Math.sin(P.h),hz=Math.cos(P.h);
 if(camMode<2){const d=(camMode?5.6:8.2)*k+sp*.008;wantPos.set(P.x-fx*d,P.y-above(P)*.15+(camMode?2:3.1)*k,P.z-fz*d);wantAt.set(P.x+fx*6,P.y+(camMode?.5:.35),P.z+fz*6)}
 else if(camMode<4){const fwd=camMode===2?-.25:1.15,side=camMode===2?.32:0,y=camMode===2?1.42:1.38;
  wantPos.set(P.x+hx*fwd+hz*side,P.y+y,P.z+hz*fwd-hx*side);wantAt.set(P.x+hx*22+hz*side,P.y+1,P.z+hz*22-hx*side)}
 else{cineT+=dt;const shot=(cineT/5|0)%3,a=P.h+[2.45,-1.75,.45][shot]+Math.sin(cineT*.4)*.15,d=[9,8,12][shot]*k;
  wantPos.set(P.x+Math.sin(a)*d,P.y+[2.2,1.3,5][shot],P.z+Math.cos(a)*d);wantAt.set(P.x,P.y+.7,P.z)}
 if(blend<1){blend=Math.min(1,blend+dt*2.5);const e=blend*blend*(3-2*blend);cam.position.copy(camFrom).lerp(wantPos,e);camAt.copy(atFrom).lerp(wantAt,e)}
 else{cam.position.copy(wantPos);camAt.copy(wantAt)}
 if(S.shake&&P.shake>0){cam.position.y+=(Math.random()-.5)*P.shake*.25;cam.position.x+=(Math.random()-.5)*P.shake*.2}P.shake=Math.max(0,P.shake-dt*3);
 /* road buzz above about 180 km/h */
 const buzzAmt=S.shake&&state==='drive'?clamp((Math.abs(P.v||0)-50)/45,0,1)*(P.boost?1.6:1):0;if(buzzAmt){cam.position.y+=(Math.random()-.5)*buzzAmt*.045;cam.position.x+=(Math.random()-.5)*buzzAmt*.03}
 cam.lookAt(camAt);
 if(S.shake&&P.shake>0)cam.rotateZ((Math.random()-.5)*P.shake*.07);
 /* edge blur grows above about 120 km/h; High and Ultra only */
 const mb=S.preset>1&&state==='drive'?clamp((Math.abs(P.v||0)-33)/35+(P.boost?.35:0),0,1):0;$('blur').style.opacity=mb;$('blur').style.display=mb>.03?'block':'none';
 const inside=camMode===2&&state==='drive';P.m.body.visible=!(inside&&blend>.6);for(const w of P.m.wheels)w.parent.visible=P.m.body.visible;
 $('cockpit').classList.toggle('hide',!(inside&&blend>.6));$('wheel').style.transform='translateX(-50%) rotate('+(-P.steer*100|0)+'deg)';
 const fov=(camMode===4?52:camMode>1?70:60)+sp*.14+(P.boost?8:0);cam.fov+=(fov-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix()}
/* suspension: roll, pitch and heave are damped springs driven by cornering and braking forces */
function syncPlayer(dt){const P=P1,c=P.m,v=P.v||0,k=P.st.spring,damp=2*Math.sqrt(k)*.45;
 c.root.position.set(P.x,P.y,P.z);c.root.rotation.y=P.h;
 const step=Math.min(dt,.05),ax=dt?clamp((v-P.pv2)/dt,-50,50):0;P.pv2=v;
 const rollT=clamp(P.yr*v*.0011*P.st.mass,-.11,.11),pitchT=above(P)>.3?-clamp(P.vy*.025,-.25,.25):onSlope(P.x,P.z)?-Math.atan2(groundH(P.x+Math.sin(P.h)*1.5,P.z+Math.cos(P.h)*1.5,P.y)-groundH(P.x-Math.sin(P.h)*1.5,P.z-Math.cos(P.h)*1.5,P.y),3):clamp(-ax*.0017*P.st.mass,-.07,.07);
 for(let i=0;i<3;i++){const h=step/3;
  P.rv+=((rollT-P.roll)*k-P.rv*damp)*h;P.roll+=P.rv*h;
  P.pvel=(P.pvel||0)+((pitchT-P.pitch)*k-(P.pvel||0)*damp)*h;P.pitch+=P.pvel*h;
  P.hv+=(-P.heave*k-P.hv*damp)*h;P.heave+=P.hv*h}
 P.heave=clamp(P.heave,-.2,.12);
 c.body.rotation.set(P.pitch,0,P.roll);c.body.position.y=P.heave+Math.sin(performance.now()*.03)*.005*Math.min(1,Math.abs(v)/30);
 c.wheels.forEach(w=>w.rotation.x+=v*dt/.42);c.front.forEach(f=>f.rotation.y=P.steer*.45*(P.drift&&P.steer*P.drift<0?1.3:1));
 if(dt&&P.gear>(P.lastGear||1)&&v>15)P.pop=.12;P.lastGear=P.gear;P.pop=Math.max(0,(P.pop||0)-dt);
 popGlow.visible=P.pop>0;popGlow.position.set(P.x-Math.sin(P.h)*2.6,P.y+.5,P.z-Math.cos(P.h)*2.6);
 c.flames.forEach(f=>{f.visible=P.boost||P.pop>0;f.scale.set(1,1,.75+Math.random()*.55)});
 c.setBrake(state==='drive'&&R.count<=0&&(!!input.brake&&v>.5||!!input.hand&&Math.abs(v)>2));
 c.blob.position.y=.12-above(P);c.blob.visible=!renderer.shadowMap.enabled;
 const ground=above(P)<.1,sliding=(P.drift&&P.slip>5)||P.slip>9,off=roadDist(P.x,P.z)>HW+.5;
 const rear=s=>[P.x-Math.sin(P.h)*1.45-Math.cos(P.h)*s,P.z-Math.cos(P.h)*1.45+Math.sin(P.h)*s];
 [-.9,.9].forEach((s,w)=>{const [x,z]=rear(s);
  if(ground&&!off&&(sliding||(input.brake&&v>20)))skid(w,x,z,P.h);else skidLast[w]=null;
  if(!dt||!ground||R.count>0)return;
  if(off&&Math.abs(v)>7&&Math.random()<.45)puff(x,.3,z,P.x<-240&&P.z>-220?0xd9ae6c:P.x>540?0xe6d3a0:0x8d7b5c,1.1,.7,.65);
  else if(S.rain&&Math.abs(v)>18&&Math.random()<.5)puff(x,.3,z,0xc8d8f0,.9,.45,.4);
  else if(sliding){puff(x,.35,z,0xe6e6eb,1.2,1.1,.6);if(Math.random()<.5)puff(x,.55,z,0xbfc2c8,1.7,1.5,.35)}});
 sun.position.set(P.x+40,70,P.z+20);sun.target.position.set(P.x,0,P.z)}
function effects(dt){for(const k of sparks)if(k.life>0){k.life-=dt;k.vy-=20*dt;k.m.position.x+=k.vx*dt;k.m.position.y+=k.vy*dt;k.m.position.z+=k.vz*dt;if(k.life<=0)k.m.visible=false}
 if(flashT>0&&(flashT-=dt)<=0)flashSprite.visible=false;
 for(const p of pool)if(p.life>0){p.life-=dt;const a=1-p.life/p.max;p.s.scale.setScalar(p.size*(.8+a*3.2));p.s.material.opacity=Math.max(0,p.life/p.max)*p.op;p.s.position.y+=dt*.9;if(p.life<=0)p.s.visible=false}
 ambience(dt)}
/* things that also move behind the menu: sky, sea and rain */
function ambience(dt){sky.position.set(cam.position.x,0,cam.position.z);seaTex.offset.y=(seaTex.offset.y+dt*.12)%1;
 if(rain.visible){const n=PRE[S.preset].rain;for(let i=0;i<n;i++){const k=i*6;let y=rainPos[k+1]-30*dt;if(y<0)y+=25;rainPos[k+1]=y;rainPos[k+4]=y+.9}rainGeo.attributes.position.needsUpdate=true;rain.position.set(cam.position.x,0,cam.position.z);
  for(let i=0;i<splashPos.length;i+=3){splashPos[i]=cam.position.x+Math.random()*40-20;splashPos[i+1]=.14+Math.random()*.12;splashPos[i+2]=cam.position.z+Math.random()*40-20}splashGeo.attributes.position.needsUpdate=true}}
let lodT=0;
function lod(){const far=PRE[S.preset].far,near=S.preset?75:45;
 /* other cars lose small parts, then disappear into the fog, as they get further away */
 for(const a of[...rivals,...traffic,...cops]){const m=a.m,d=Math.hypot(m.root.position.x-cam.position.x,m.root.position.z-cam.position.z);
  m.root.visible=d<far*.65;const t=d<near,l=d<near*1.8;m.trim.forEach(o=>o.visible=t);m.lamps.forEach(o=>o.visible=l);m.beam.visible=d<90}for(const c of chunks)c.m.visible=Math.hypot(c.x-cam.position.x,c.z-cam.position.z)<(c.detail?far*.55:far)+160}

/* ---------- HUD ---------- */
const mapC=$('map').getContext('2d');
/* minimap scale and centre follow the map's size */
const MK=TOWN?.09:.16,MX=TOWN?100+325*MK:100,MZ=TOWN?100-355*MK:100;
const mapBase=(()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.strokeStyle='#aab';x.lineWidth=4;x.beginPath();x.save();x.lineWidth=2;for(const [a,b] of TOWN?STREETS:[]){x.beginPath();x.moveTo(MX-a.x*MK,MZ-a.z*MK);x.lineTo(MX-b.x*MK,MZ-b.z*MK);x.stroke()}x.restore();path.forEach((p,i)=>x[i?'lineTo':'moveTo'](MX-p.x*MK,MZ-p.z*MK));x.closePath();x.stroke();x.lineWidth=2;for(const [a,b] of CROSS){x.beginPath();x.moveTo(MX-a.x*MK,MZ-a.z*MK);x.lineTo(MX-b.x*MK,MZ-b.z*MK);x.stroke()}return c})();
function dot(x,z,col,r){mapC.fillStyle=col;mapC.beginPath();mapC.arc(MX-x*MK,MZ-z*MK,r,0,TAU);mapC.fill()}
let area='';
let hudT=0,frames=0,fpsT=0;
const shown={};function put(id,prop,v){const k=id+prop;if(shown[k]===v)return;shown[k]=v;const el=$(id);if(prop==='text')el.textContent=v;else el.style[prop]=v}
function hud(dt){
 put('spd','text',''+Math.round(Math.abs(P1.v||0)*3.6));put('gear','text','GEAR '+P1.gear+' · KM/H');
 put('rpm','width',(P1.rpm*100|0)+'%');put('nit','width',(P1.nitro*100|0)+'%');
 /* the speed-line overlay is costly on phone screens, so battery saver skips it */
 const lines=S.preset?Math.round(clamp((Math.abs(P1.v||0)-50)/45+(P1.boost?.4:0),0,.7)*20)/20:0;
 put('lines','display',lines?'block':'none');put('lines','opacity',''+lines);
 lamps();R.msgT-=dt;put('msg','text',R.msgT>0?R.msg:'');
 if((hudT-=dt)>0)return;hudT=.1;
 if(TOWN&&mode==='free'){const d=district(P1.x,P1.z);if(d!==area){area=d;flash(d,2)}}
 const L=[];if(mode!=='free')L.push(fmt(R.t));
 if(rivals.length)L.push('POS '+position()+'/'+(rivals.length+1));
 if(mode==='circuit')L.push('LAP '+Math.min(R.laps,1+(R.cp/8|0))+'/'+R.laps);
 if(R.cps.length)L.push((mode==='speed'?'TRAP ':'CP ')+R.cp+'/'+R.cps.length);
 let line='';if(mode==='drift')line=Math.round(R.score)+(R.combo>0?' +'+Math.round(R.combo):'')+' · '+Math.max(0,60-R.t|0)+'s';
 if(mode==='stunt')line=R.score+' PTS · '+Math.max(0,75-R.t|0)+'s';
 if(onPolice())line=policeHud()||line;
 if(mode==='free')line='FREE ROAM · '+save.credits+' CR'+(R.combo>60?' · +'+Math.round(R.combo):'');
 if(EV&&EV.hud)line=EV.hud();
 $('info').innerHTML=`<div>${L.join(' &nbsp; ')}</div><div class="big">${line}</div>`;
 mapC.clearRect(0,0,200,200);mapC.drawImage(mapBase,0,0);
 if(R.cps.length&&R.cp<R.cps.length){const p=at(R.cps[R.cp],0);dot(p.x,p.z,'#19e3ff',7)}
 traffic.forEach(a=>dot(a.x,a.z,'#999',3));rivals.forEach(a=>dot(a.x,a.z,'#ff7a00',5));cops.forEach(a=>dot(a.x,a.z,'#f33',6));
 if(PIN)dot(PIN.x,PIN.z,'#ffd23a',6);
    const h=P1.h,px=MX-P1.x*MK,pz=MZ-P1.z*MK;mapC.fillStyle='#fff';mapC.beginPath();mapC.moveTo(px-Math.sin(h)*11,pz-Math.cos(h)*11);mapC.lineTo(px+Math.sin(h-.7)*8,pz+Math.cos(h-.7)*8);mapC.lineTo(px+Math.sin(h+.7)*8,pz+Math.cos(h+.7)*8);mapC.fill()}
