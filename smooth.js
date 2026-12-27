/* ---------- smooth rendering ----------
   Physics runs at a fixed 90 Hz. Each frame is drawn part-way between the last two steps,
   then the true state is put back, so smoothing never changes the simulation. */
const others=()=>[...rivals,...traffic,...cops];
let held=null;
function snapshot(){P1.prev=[P1.x,P1.y,P1.z,P1.h];for(const a of others()){const r=a.m.root;a.prev=[r.position.x,r.position.z,r.rotation.y]}}
const mix=(a,b,t)=>a+(b-a)*t, mixAng=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
function blendFrame(t){const P=P1,q=P.prev;held={P,p:[P.x,P.y,P.z,P.h],o:[]};
 /* big jumps (reset, police respawn) are shown at once */
 if(q&&Math.hypot(P.x-q[0],P.z-q[2])<5){P.x=mix(q[0],P.x,t);P.y=mix(q[1],P.y,t);P.z=mix(q[2],P.z,t);P.h=mixAng(q[3],P.h,t)}
 for(const a of others()){const r=a.m.root,b=a.prev;if(!b||Math.hypot(r.position.x-b[0],r.position.z-b[1])>5)continue;
  held.o.push([r,r.position.x,r.position.z,r.rotation.y]);r.position.x=mix(b[0],r.position.x,t);r.position.z=mix(b[1],r.position.z,t);r.rotation.y=mixAng(b[2],r.rotation.y,t)}}
function unblend(){if(!held)return;const{P,p,o}=held;[P.x,P.y,P.z,P.h]=p;for(const [r,x,z,h] of o){r.position.x=x;r.position.z=z;r.rotation.y=h}held=null}
