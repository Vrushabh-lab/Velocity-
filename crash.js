/* ---------- physical rivals, car-to-car collisions and damage ---------- */
const LEVELS=[0,4,20,45,80], LNAME=['','SCRATCHED','DAMAGED','HEAVY DAMAGE','SEVERE DAMAGE'];
const scratchMat=new THREE.MeshBasicMaterial({color:0x1b1d21,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
const scratchGeo=shared(new THREE.PlaneGeometry(1,1));

/* v is closing speed in m/s. Light taps do nothing. */
function damage(o,h,px,pz,v,x,z,w){if(v<7)return 0;
 const d=o.dm||(o.dm={pts:0,lv:0,n:0,col:o.m.paint.color.clone()});d.pts+=Math.pow(v-6,1.25);
 let lv=0;while(lv<4&&d.pts>=LEVELS[lv+1])lv++;
 const dx=x-px,dz=z-pz,lz=dx*Math.sin(h)+dz*Math.cos(h),lx=dx*Math.cos(h)-dz*Math.sin(h),side=Math.abs(lx)>Math.abs(lz)*.4;
 for(let i=0;i<Math.min(3,1+v/10|0)&&d.n<24;i++,d.n++){const s=new THREE.Mesh(scratchGeo,scratchMat),r=Math.random;
  if(side){s.position.set(Math.sign(lx||1)*(w/2+.02),.5+r()*.35,clamp(lz+r()-.5,-1.9,1.9));s.rotation.set(r()*.5-.25,Math.PI/2,0,'YXZ')}
  else{s.position.set(clamp(lx+r()-.5,-w/2+.3,w/2-.3),.45+r()*.3,Math.sign(lz||1)*(2.35+r()*.08))}
  s.rotation.z=r()*.6-.3;s.scale.set(.25+r()*.6,.025+r()*.05,1);o.m.body.add(s)}
 if(lv>=2&&!side){if(lz>0){o.m.lamps[0].visible=false;d.front=true}else o.m.lamps[1].visible=false}
 const up=lv>d.lv;d.lv=lv;o.m.paint.color.copy(d.col).multiplyScalar(1-.08*lv);
 /* the side that takes a hard side hit is the side the steering then pulls to */
 if(side&&v>12)d.side=Math.sign(lx)||d.side;
 if(v>12)for(let i=0;i<5;i++)puff(x+Math.random()-.5,.9,z+Math.random()-.5,0xbfe8ff,.25,.35,.9);
 return up?lv:0}
function playerDamage(v,x,z){const P=P1,up=damage(P,P.h,P.x,P.z,v,x,z,CARS[save.car].w);if(!up)return;
 /* while spiked, the unspiked top speed is kept in P.spiked.top */
 if(!P.base)P.base={power:P.st.power,top:P.spiked?P.spiked.top:P.st.top};const k=1-[0,0,.03,.06,.1][up];P.st.power=P.base.power*k;const top=P.base.top*(1-(1-k)/2);if(P.spiked)P.spiked.top=top;P.st.top=top*(P.spiked?.65:1);
 flash(LNAME[up],1.2)}

const along=s=>((s%path.len)+path.len)%path.len;
function syncBody(a){a.m.root.position.set(a.x,0,a.z);a.m.root.rotation.y=a.h}
function wake(a){if(a.vx!==undefined)return;a.h=a.m.root.rotation.y;a.vx=Math.sin(a.h)*a.v;a.vz=Math.cos(a.h)*a.v;a.yr=0;a.stun=0;a.stuck=0}
/* position along the loop and sideways offset, from where the car really is */
function track(a){const i=nearestAny(a.x,a.z),p=path[i],dx=a.x-p.x,dz=a.z-p.z;
 a.s+=wrap(i*STEP+dx*p.tx+dz*p.tz-a.s);return{p,off:-dx*p.tz+dz*p.tx}}

/* other cars obey the same ramps and obstacles as the player */
function npcRamp(a,dt){let y=a.y||0,vy=a.vy||0;const g=groundH(a.x,a.z,y);
 if(y-g<1.2&&onSlope(a.x,a.z)){vy=0;y=g}
 else if(y<=g+.02&&vy<=(g-y)/dt+.5){vy=Math.min(14,Math.max(0,(g-y)/dt));y=g}else{vy-=20*dt;y+=vy*dt;if(y<=g){y=g;vy=0}}
 a.y=y;a.vy=vy;a.m.root.position.y=y}
function npcSolids(a){if(a.y>2)return;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=solids.get(cellKey(a.x+i*40,a.z+j*40));if(l)for(const o of l){if(Math.abs(o.x-a.x)>o.r+4||Math.abs(o.z-a.z)>o.r+4)continue;
  for(const end of[1.25,-1.25]){const px=a.x+Math.sin(a.h)*end,pz=a.z+Math.cos(a.h)*end;
   let dx=px-(o.box?clamp(px,o.x-o.r,o.x+o.r):o.x),dz=pz-(o.box?clamp(pz,o.z-o.r,o.z+o.r):o.z),d=Math.hypot(dx,dz),min=o.box?1.05:o.r+1.05;
   if(d>=min)continue;
   /* a point inside a box leaves by the nearest face */
   if(o.box&&!d){const ex=o.r-Math.abs(px-o.x),ez=o.r-Math.abs(pz-o.z);dx=ex<ez?Math.sign(px-o.x)||1:0;dz=ex<ez?0:Math.sign(pz-o.z)||1;d=1;min=1+Math.min(ex,ez)+1.05}
   d=d||1;
   const nx=dx/d,nz=dz/d,into=a.vx*nx+a.vz*nz;a.x+=nx*(min-d);a.z+=nz*(min-d);
   if(into<0){a.vx-=nx*into*1.15;a.vz-=nz*into*1.15;if(-into>6){a.stun=Math.min(1,-into*.05);damage(a,a.h,a.x,a.z,-into,px-nx,pz-nz,2)}}}}}}

function driveRival(a,dt){wake(a);const r=steerRival(a,dt),gap=a.s-(R.s0+P1.prog),band=clamp(1-gap/900,.9,1.08);
 const hurt=1-.03*(a.dm?a.dm.lv:0),wet=S.rain?.72:1,want=Math.min(r.cap,Math.sqrt((a.lat||400)*wet/Math.max(r.turn,.01))*DIFF[S.diff].pace,a.top*hurt*clamp(1-r.turn*DIFF[S.diff].corner/wet,.55,1)*band);
 let fx=Math.sin(a.h),fz=Math.cos(a.h),v=a.vx*fx+a.vz*fz,side=a.vx*fz-a.vz*fx;
 a.stun=Math.max(0,a.stun-dt);const look=8+Math.abs(v)*.4,q=at(a.s+look,a.off),dh=Math.atan2(Math.sin(Math.atan2(q.x-a.x,q.z-a.z)-a.h),Math.cos(Math.atan2(q.x-a.x,q.z-a.z)-a.h));
 if(!a.stun){a.yr+=(clamp(dh*Math.max(6,v)*2.4/look,-2.2,2.2)-a.yr)*Math.min(1,dt*8);
  v+=clamp(want-v,-28*wet*dt,(S.rain?.92:1)*a.acc*Math.max(.25,1-v/a.top)*hurt*dt)}else{a.yr*=Math.exp(-1.5*dt);v*=Math.exp(-.3*dt)}
 side*=Math.exp(-(a.stun?2:8)*dt);a.m.setBrake(want<v-2);
 a.h+=a.yr*dt;a.vx=fx*v+fz*side;a.vz=fz*v-fx*side;a.x+=a.vx*dt;a.z+=a.vz*dt;a.v=Math.max(0,v);
 const t=track(a),over=Math.abs(t.off)-(HW-1);
 if(over>0){const sg=Math.sign(t.off),out=(-a.vx*t.p.tz+a.vz*t.p.tx)*sg;a.x+=t.p.tz*sg*over;a.z-=t.p.tx*sg*over;if(out>0){a.vx+=t.p.tz*sg*out*1.2;a.vz-=t.p.tx*sg*out*1.2}}
 /* a car left stranded or facing backwards is put back on its line */
 a.stuck=v<3&&R.t>3?a.stuck+dt:0;
 if(a.stuck>2.5){const p=at(a.s,a.off);Object.assign(a,{x:p.x,z:p.z,h:p.h,yr:0,stun:0,stuck:0,vx:Math.sin(p.h)*10,vz:Math.cos(p.h)*10})}
 a.m.wheels.forEach(w=>w.rotation.x+=v*dt/.42);npcSolids(a);syncBody(a);npcRamp(a,dt)}

/* Open City side-street traffic: follows the road graph near the player, keeps right */
const cityLeg=(r,from)=>({r,to:from===r.a?r.b:r.a,pts:from===r.a?r.pts:r.pts.slice().reverse()});
function cityTarget(a){const p=a.leg.pts[a.k],q=a.leg.pts[a.k+1],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,f=a.u/l,o=a.leg.r.w>=22?6:a.leg.r.w*.22;
 return{x:p.x+dx*f-dz/l*o,z:p.z+dz*f+dx/l*o,h:Math.atan2(dx,dz),l}}
function placeCity(a,dt){const t=cityTarget(a),k=dt?Math.min(1,6*dt):1;a.x=dt?a.x+(t.x-a.x)*k:t.x;a.z=dt?a.z+(t.z-a.z)*k:t.z;
 const m=a.m.root;m.rotation.y=dt?m.rotation.y+Math.atan2(Math.sin(t.h-m.rotation.y),Math.cos(t.h-m.rotation.y))*k:t.h;
 m.position.set(a.x,m.position.y,a.z);a.m.wheels.forEach(w=>w.rotation.x+=a.v*dt/.42)}
/* put a car on a random road 70 to 260 m from (x,z) */
function citySpawn(a,x,z){for(let n=0;n<60;n++){const r=roads[Math.random()*roads.length|0],k=Math.random()*(r.pts.length-1)|0,p=r.pts[k],d=Math.hypot(p.x-x,p.z-z);
  if(d<70||d>260&&n<59)continue;const back=Math.random()<.5;a.leg=cityLeg(r,back?r.b:r.a);a.k=back?r.pts.length-2-k:k;break}
 a.u=0;a.v=a.cruise;a.loose=0;a.vx=undefined;a.y=groundH(cityTarget(a).x,cityTarget(a).z,99);a.vy=0;placeCity(a,0);a.m.root.position.y=a.y}
function cityTraffic(n){for(let i=0;i<n;i++){const a={m:buildCar(CARS[i%3],[0xd0d4da,0x3b6ea8,0x8d2f2f,0x444a52,0x2f7d5a][i%5]),city:true,dir:1,s:0,off:99,x:0,z:0,v:0,cruise:10+Math.random()*5};
  citySpawn(a,P1.x,P1.z);traffic.push(a)}}
/* next road at a junction: never a U-turn, and straight on through the flyover crossing */
function cityTurn(a){const end=a.leg.pts[a.leg.pts.length-1],before=a.leg.pts[a.leg.pts.length-2],h=Math.atan2(end.x-before.x,end.z-before.z),node=a.leg.to;
 let next=roads.filter(r=>r!==a.leg.r&&(r.a===node||r.b===node)).map(r=>cityLeg(r,node));
 const straight=l=>Math.cos(Math.atan2(l.pts[1].x-l.pts[0].x,l.pts[1].z-l.pts[0].z)-h);
 if(Math.hypot(end.x-FLY.x,end.z-FLY.z)<5)next=next.filter(l=>straight(l)>.9);
 else{const ahead=next.filter(l=>straight(l)>-.3);if(ahead.length)next=ahead}
 a.leg=next.length?next[Math.random()*next.length|0]:cityLeg(a.leg.r,node);a.k=0}
function driveCity(a,dt){const h=a.m.root.rotation.y,blocks=(o,reach)=>{const dx=o.x-a.x,dz=o.z-a.z,f=dx*Math.sin(h)+dz*Math.cos(h);return f>0&&f<reach&&Math.abs(dx*Math.cos(h)-dz*Math.sin(h))<2.8&&Math.abs((o.y||0)-(a.y||0))<2};
 if(Math.hypot(a.x-P1.x,a.z-P1.z)>360){citySpawn(a,P1.x,P1.z);return}
 const stop=blocks(P1,24)||traffic.some(o=>o!==a&&o.city&&Math.cos(o.m.root.rotation.y-h)>.5&&blocks(o,9));
 a.m.setBrake(stop);a.v+=clamp((stop?0:a.cruise*(a.leg.r.w>=22?1.6:1))-a.v,-22*dt,6*dt);a.u+=a.v*dt;
 for(let l=cityTarget(a).l;a.u>l;l=cityTarget(a).l){a.u-=l;if(++a.k>a.leg.pts.length-2)cityTurn(a)}
 placeCity(a,dt);npcRamp(a,dt)}
/* after a crash, rejoin the closest road */
function cityRejoin(a){let best=1e9;for(const r of roads)for(let k=0;k<r.pts.length-1;k++){const d=Math.hypot(r.pts[k].x-a.x,r.pts[k].z-a.z);if(d<best){best=d;a.leg=cityLeg(r,r.a);a.k=k}}a.u=0;a.v=0;a.vx=undefined}

/* traffic stays on its lane until it is hit hard, then slides freely for a moment */
function driveTraffic(a,dt){
 if(a.loose>0){a.loose-=dt;const k=Math.exp(-1.4*dt);a.vx*=k;a.vz*=k;a.yr*=k;a.x+=a.vx*dt;a.z+=a.vz*dt;a.h+=a.yr*dt;npcSolids(a);syncBody(a);npcRamp(a,dt);
  if(a.loose<=0&&a.city)cityRejoin(a);else if(a.loose<=0){const t=track(a);a.off=clamp(t.off,-HW+1,HW-1);a.v=0;a.vx=undefined}return}
 if(a.city){driveCity(a,dt);return}
 const h=a.m.root.rotation.y,dx=P1.x-a.x,dz=P1.z-a.z,ahead=dx*Math.sin(h)+dz*Math.cos(h),sd=Math.abs(dx*Math.cos(h)-dz*Math.sin(h)),stop=ahead>0&&ahead<28&&sd<2.8;
 a.off+=clamp(a.dir*4.5-a.off,-1.5*dt,1.5*dt);a.m.setBrake(stop);a.v+=clamp((stop?0:a.cruise)-a.v,-22*dt,6*dt);a.s+=a.v*a.dir*dt;moveRail(a,dt);npcRamp(a,dt)}

/* two circles per car, impulse shared by mass, off-centre hits spin both cars */
function collide(a,b,ma,mb){if(Math.abs(a.x-b.x)>6||Math.abs(a.z-b.z)>6||Math.abs((a.y||0)-(b.y||0))>2)return;
 for(const ea of[1.25,-1.25])for(const eb of[1.25,-1.25]){
  const ax=a.x+Math.sin(a.h)*ea,az=a.z+Math.cos(a.h)*ea,bx=b.x+Math.sin(b.h)*eb,bz=b.z+Math.cos(b.h)*eb,dx=ax-bx,dz=az-bz,d=Math.hypot(dx,dz);
  if(d>=2.1||d<.01)continue;const nx=dx/d,nz=dz/d,pen=2.1-d,sh=mb/(ma+mb);
  a.x+=nx*pen*sh;a.z+=nz*pen*sh;b.x-=nx*pen*(1-sh);b.z-=nz*pen*(1-sh);
  if(b.dir!==undefined)wake(b);
  const vn=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(vn>=0)continue;
  const j=-1.25*vn/(1/ma+1/mb),hard=-vn;
  a.vx+=nx*j/ma;a.vz+=nz*j/ma;b.vx-=nx*j/mb;b.vz-=nz*j/mb;
  a.yr=clamp(a.yr+(Math.cos(a.h)*nx-Math.sin(a.h)*nz)*ea*j/ma*.06,-3,3);
  b.yr=clamp(b.yr-(Math.cos(b.h)*nx-Math.sin(b.h)*nz)*eb*j/mb*.06,-3,3);
  const cx=(ax+bx)/2,cz=(az+bz)/2;
  for(const c of[a,b]){if(c===P1)continue;if(hard>6){if(c.dir!==undefined)c.loose=2.5;else c.stun=Math.min(1.2,hard*.06);damage(c,c.h,c.x,c.z,hard,cx,cz,2)}else if(c.dir!==undefined)c.v=Math.hypot(c.vx,c.vz)}
  if(a===P1)impact(hard,cx,cz)}}

function carContacts(){const list=[...rivals,...traffic];
 for(const a of list){if(a.vx===undefined){if(Math.abs(a.x-P1.x)>8||Math.abs(a.z-P1.z)>8)continue;wake(a)}
  collide(P1,a,P1.st.mass,1.2);
  if(a.dir!==undefined&&!(a.loose>0))a.vx=undefined}
 for(let i=0;i<rivals.length;i++){const a=rivals[i];if(a.vx===undefined)continue;
  for(const b of list.slice(i+1)){if(Math.abs(a.x-b.x)>6||Math.abs(a.z-b.z)>6)continue;wake(b);collide(a,b,1.2,1.2);if(b.dir!==undefined&&!(b.loose>0))b.vx=undefined}
  syncBody(a);a.m.root.position.y=a.y||0}
 if(P1.dm&&P1.dm.lv>=3&&Math.random()<.06)puff(P1.x+Math.sin(P1.h)*1.8,.9,P1.z+Math.cos(P1.h)*1.8,0x45474c,.9,1,.6)}
