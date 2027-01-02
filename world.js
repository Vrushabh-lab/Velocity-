/* ---------- renderer & scene ---------- */
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:!isTouch,powerPreference:'high-performance'})}
catch(e){bootFail('This browser could not start 3D graphics (WebGL). Close other tabs or try Chrome.');throw e}
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(65,1,1,1000);
const hemi=new THREE.HemisphereLight(0xcfe8ff,0x55524a,.85), sun=new THREE.DirectionalLight(0xfff0d8,.8);
sun.position.set(60,90,30);scene.add(hemi,sun,sun.target);
sun.shadow.camera.left=sun.shadow.camera.bottom=-35;sun.shadow.camera.right=sun.shadow.camera.top=35;sun.shadow.camera.far=250;
scene.fog=new THREE.Fog(0x9fd0ff,100,700);scene.background=new THREE.Color(0x9fd0ff);

let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const mat=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o));
function canvasTex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return new THREE.CanvasTexture(c)}

/* ---------- road ---------- */
/* 0 the original loop, 1 the city. Changing map reloads the page, so the world is only built once. */
const MAPS=['Coast Loop','Velocity City','Open City (preview)'],CITY=S.map===1,TOWN=S.map===2,MAPKEY=['','_city','_elm'][S.map];
const CTRL=TOWN?[[0,-460],[300,-450],[470,-320],[475,0],[470,320],[300,460],[0,480],[-250,460],[-350,360],[-500,390],[-560,290],[-420,220],[-340,130],[-470,60],[-560,-50],[-440,-120],[-350,-200],[-480,-290],[-440,-420],[-250,-470]]:CITY?[[-300,-500],[0,-505],[220,-495],[300,-420],[300,-300],[400,-240],[520,-170],[525,80],[430,180],[500,320],[420,440],[200,470],[-150,475],[-400,470],[-520,385],[-420,265],[-540,145],[-450,20],[-540,-130],[-525,-400],[-440,-495]]:[[0,-480],[260,-470],[430,-330],[500,-80],[440,160],[520,360],[350,500],[120,420],[-80,520],[-320,470],[-420,270],[-520,40],[-470,-250],[-300,-450]];
const N=720,HW=9,path=[],BASE_LEN=3517;
(function(){const c=CTRL,n=c.length,raw=[];
 for(let i=0;i<n;i++)for(let j=0;j<60;j++){const t=j/60,p=[0,1].map(k=>{const a=c[(i+n-1)%n][k],b=c[i][k],d=c[(i+1)%n][k],e=c[(i+2)%n][k];return .5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t)});raw.push(p)}
 const len=[0];for(let i=1;i<=raw.length;i++){const a=raw[i-1],b=raw[i%raw.length];len[i]=len[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1])}
 const L=len[raw.length];let j=0;
 for(let i=0;i<N;i++){const s=L*i/N;while(len[j+1]<s)j++;const a=raw[j],b=raw[(j+1)%raw.length],f=(s-len[j])/(len[j+1]-len[j]);path.push({x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f})}
 for(let i=0;i<N;i++){const p=path[i],a=path[(i+N-1)%N],b=path[(i+1)%N],l=Math.hypot(b.x-a.x,b.z-a.z);p.tx=(b.x-a.x)/l;p.tz=(b.z-a.z)/l;p.h=Math.atan2(p.tx,p.tz)}
 path.len=L})();
/* lap-time targets grow with the length of the loop (the original is about 3300 m) */
const TIMEK=CITY||TOWN?path.len/BASE_LEN:1;
const STEP=path.len/N, CROSS=[[0,Math.round(N*.5)],[Math.round(N*.22),Math.round(N*.76)]].map(([a,b])=>[path[a],path[b]]);
const cellKey=(x,z)=>Math.floor(x/40)+','+Math.floor(z/40), pgrid=new Map();
path.forEach((p,i)=>{const k=cellKey(p.x,p.z);(pgrid.get(k)||pgrid.set(k,[]).get(k)).push(i)});
function nearest(x,z){let bi=-1,bd=1e9;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=pgrid.get(cellKey(x+a*40,z+b*40));if(l)for(const i of l){const d=(path[i].x-x)**2+(path[i].z-z)**2;if(d<bd){bd=d;bi=i}}}return{i:bi,d:Math.sqrt(bd)}}
function nearestAny(x,z){const r=nearest(x,z);if(r.i>=0)return r.i;let bi=0,bd=1e12;for(let i=0;i<N;i+=4){const d=(path[i].x-x)**2+(path[i].z-z)**2;if(d<bd){bd=d;bi=i}}return bi}
function segDist(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
/* side roads: polylines, plus their segments as [a,b,halfWidth] */
const roads=[],STREETS=[],sgrid=new Map();
/* Ironquay flyover: eased ramps and a flat deck over the x=950 cross street */
const FLY={x:950,z:-870,flat:16,L:60,H:5.5,w:9.5};
const flyH=x=>{const t=clamp((FLY.flat+FLY.L-Math.abs(x-FLY.x))/FLY.L,0,1);return FLY.H*t*t*(3-2*t)};
/* drivable area and district names; only Elmridge's map is enlarged */
const BOUNDS=TOWN?[-700,1350,-1350,640]:[-700,640,-660,640];
const district=(x,z)=>z<-600?(x<470?'HARBOUR CENTRAL':'IRONQUAY'):x>540?'SALTMARSH POINT':'ELMRIDGE';
if(TOWN){const node=n=>{const [x,z,main]=NODES[n],p=main?path[nearestAny(x,z)]:null;return p?[p.x,p.z]:[x,z]};
 for(const [a,b,w,v] of EDGES){const A=node(a),B=node(b),C=v||[(A[0]+B[0])/2,(A[1]+B[1])/2],n=Math.ceil((Math.hypot(C[0]-A[0],C[1]-A[1])+Math.hypot(B[0]-C[0],B[1]-C[1]))/5),pts=[];
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,q=k=>u*u*A[k]+2*u*t*C[k]+t*t*B[k],d=k=>2*u*(C[k]-A[k])+2*t*(B[k]-C[k]),l=Math.hypot(d(0),d(1))||1;pts.push({x:q(0),z:q(1),tx:d(0)/l,tz:d(1)/l})}
  roads.push({a,b,w,pts});for(let i=0;i<n;i++)STREETS.push([pts[i],pts[i+1],w/2])}}
else CROSS.forEach(([a,b])=>STREETS.push([a,b,HW]));
/* Saltmarsh hill: the forest road f0-f1-f2 climbs and descends, with earth slopes either side */
const HILL={H:10,ramp:180,c:7.5,skirt:18,pts:[]};
if(TOWN){for(const [a,b] of[['f0','f1'],['f1','f2']])for(const p of roads.find(r=>r.a===a&&r.b===b).pts){const q=HILL.pts[HILL.pts.length-1],d=q?Math.hypot(p.x-q.x,p.z-q.z):0;if(!q||d>.1)HILL.pts.push({x:p.x,z:p.z,tx:p.tx,tz:p.tz,s:q?q.s+d:0})}
 const len=HILL.pts[HILL.pts.length-1].s;for(const p of HILL.pts){const t=clamp(Math.min(p.s,len-p.s)/HILL.ramp,0,1);p.h=HILL.H*t*t*(3-2*t)}}
function hillH(x,z){const {pts,c,skirt}=HILL;if(x<690||x>1135||z<440)return 0;let best=1e9,h=0;
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);if(d<best){best=d;h=a.h+(b.h-a.h)*t}}
 return h*clamp((c+skirt-best)/skirt,0,1)}
/* segments are bucketed so a lookup only checks nearby roads */
for(const s of STREETS){const [a,b]=s,c=v=>Math.floor(v/40);for(let i=c(Math.min(a.x,b.x)-60);i<=c(Math.max(a.x,b.x)+60);i++)for(let j=c(Math.min(a.z,b.z)-60);j<=c(Math.max(a.z,b.z)+60);j++){const k=i+','+j;(sgrid.get(k)||sgrid.set(k,[]).get(k)).push(s)}}
/* measured so that "more than HW away" means off the road, whatever its width */
const roadDist=(x,z)=>{let m=nearest(x,z).d;for(const [a,b,h] of sgrid.get(cellKey(x,z))||[]){const d=segDist(x,z,a,b)-h+HW;if(d<m)m=d}return m};
/* sample along the loop: s in metres, off = metres to the right */
function at(s,off){const u=((s/STEP)%N+N)%N,i=Math.floor(u),f=u-i,a=path[i],b=path[(i+1)%N];return{x:a.x+(b.x-a.x)*f-a.tz*off,z:a.z+(b.z-a.z)*f+a.tx*off,h:Math.atan2(a.tx+(b.tx-a.tx)*f,a.tz+(b.tz-a.tz)*f)}}

const aniso=Math.min(4,renderer.capabilities.getMaxAnisotropy());
function tiled(t,rx,ry){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=aniso;return t}
function speckle(c,w,h,n,lo,hi,a){for(let i=0;i<n;i++){const v=lo+rnd()*(hi-lo)|0;c.fillStyle=`rgba(${v},${v},${v},${a})`;c.fillRect(rnd()*w|0,rnd()*h|0,1+rnd()*2|0,1+rnd()*2|0)}}
/* asphalt: grain, darker tyre lanes and a few repair patches */
const roadTex=tiled(canvasTex(512,512,(c,w,h)=>{c.fillStyle='#cecece';c.fillRect(0,0,w,h);
 speckle(c,w,h,16000,90,255,.6);speckle(c,w,h,2600,30,90,.7); /* stone chips and pits */
 for(const u of[.14,.36,.64,.86]){const g=c.createLinearGradient((u-.07)*w,0,(u+.07)*w,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(0,0,0,.24)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect((u-.07)*w,0,.14*w,h)}
 for(let i=0;i<5;i++){c.fillStyle='rgba(0,0,0,.13)';c.fillRect(rnd()*440,rnd()*420,24+rnd()*50,40+rnd()*80)}
 c.strokeStyle='rgba(20,20,20,.55)';c.lineWidth=1.6;for(let i=0;i<14;i++){let x=rnd()*w,y=rnd()*h;c.beginPath();c.moveTo(x,y);for(let k=0;k<7;k++){x+=rnd()*22-11;y+=rnd()*18;c.lineTo(x,y)}c.stroke()}}));
roadTex.anisotropy=8;
/* Open City only: long, branching cracks for worn asphalt */
if(TOWN){const c=roadTex.image.getContext('2d');c.strokeStyle='rgba(15,12,8,.4)';c.lineWidth=1.3;for(let i=0;i<22;i++){let x=rnd()*512,y=rnd()*512;c.beginPath();c.moveTo(x,y);for(let k=0;k<9;k++){x+=rnd()*36-18;y+=rnd()*24-8;c.lineTo(x,y);if(k%4===2){c.lineTo(x+rnd()*40-20,y+rnd()*10);c.moveTo(x,y)}}c.stroke()}}
const grainTex=tiled(canvasTex(128,128,(c,w,h)=>{c.fillStyle='#e6e6e6';c.fillRect(0,0,w,h);speckle(c,w,h,1800,150,255,.6)}),160,160);
/* one set of road materials; rain swaps to a glossy one */
const roadDry=mat(0x5a5e68,{map:roadTex,side:THREE.DoubleSide});
const roadWet=new THREE.MeshPhongMaterial({color:0x343a46,map:roadTex,side:THREE.DoubleSide,specular:0x8899aa,shininess:55});
const roadMeshes=[];
function ribbon(pts,off,width,y,color,closed,dash,surface){const v=[],uv=[],idx=[];const n=pts.length,len=n*STEP,reps=Math.max(1,Math.round((closed?len:(n-1)*5)/16));
 for(let i=0;i<n+(closed?1:0);i++){const p=pts[i%n],t=i/(closed?n:n-1)*reps;v.push(p.x-p.tz*(off-width/2),y,p.z+p.tx*(off-width/2),p.x-p.tz*(off+width/2),y,p.z+p.tx*(off+width/2));uv.push(0,t,1,t)}
 for(let i=0;i<v.length/6-1;i++){if(dash&&i%4>1)continue;const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,surface?roadDry:mat(color,{side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m);if(surface)roadMeshes.push(m);return m}
for(const o of[-HW-1,HW+1])ribbon(path,o,2,.03,0x77736a,true); /* gravel shoulders */
ribbon(path,0,HW*2,.06,0,true,false,true);
for(const o of[-.28,.28])ribbon(path,o,.2,.09,0xffd23f,true);
for(const o of[-HW/2,HW/2])ribbon(path,o,.18,.09,0xd8d8d8,true,true);
ribbon(path,-HW+.4,.3,.09,0xeeeeee,true);ribbon(path,HW-.4,.3,.09,0xeeeeee,true);
/* side roads are drawn as three meshes (asphalt, centre lines, pavements), not one per road */
if(TOWN){const tar=[],line=[],walk=[],take=(list,m)=>{scene.remove(m);list.push([m.geometry])};
 roads.forEach((r,k)=>{take(tar,ribbon(r.pts,0,r.w,.03+k*.0006,0,false));if(r.pts.length<=8)return;const mid=r.pts.slice(3,-3);take(line,ribbon(mid,0,.22,.057,0,false,true));
  if(r.w<=14)for(const s of[-1,1])take(walk,ribbon(mid,s*(r.w/2+1.1),1.6,.025,0,false))});
 for(const [list,m] of[[tar,roadDry],[line,mat(0xdddddd,{side:THREE.DoubleSide})],[walk,mat(0xa9a9a4,{side:THREE.DoubleSide})]]){const o=new THREE.Mesh(merge(list),m);o.receiveShadow=true;scene.add(o);if(m===roadDry)roadMeshes.push(o)}}
if(!TOWN)CROSS.forEach(([a,b],k)=>{const l=Math.hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/l,tz=(b.z-a.z)/l,pts=[];for(let s=0;s<=l;s+=5)pts.push({x:a.x+tx*s,z:a.z+tz*s,tx,tz});ribbon(pts,0,13,.04+k*.004,0,false,false,true);ribbon(pts,0,.3,.08,0xdddddd,false,true)});

/* signed bend strength: heading change over about 25 m */
const bend=i=>{const a=path[(i+N-3)%N].h,b=path[(i+3)%N].h;return Math.atan2(Math.sin(b-a),Math.cos(b-a))};
/* red and white kerbs on the bends */
(function(){const v=[],col=[];
 for(let i=0;i<N;i++){if(Math.abs(bend(i))<.16)continue;const a=path[i],b=path[(i+1)%N],c=i%2?[.85,.12,.1]:[.95,.95,.95];
  for(const side of[-1,1]){const q=(p,o)=>[p.x-p.tz*o,.1,p.z+p.tx*o],A=q(a,side*HW),B=q(a,side*(HW+1)),C=q(b,side*HW),D=q(b,side*(HW+1));v.push(...A,...B,...C,...B,...D,...C);for(let k=0;k<6;k++)col.push(...c)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 const nm=g.attributes.normal;for(let i=0;i<nm.count;i++)nm.setXYZ(i,0,1,0);
 const m=new THREE.Mesh(g,mat(0xffffff,{vertexColors:true,side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m)})();

/* ground coloured by region, blended at the borders and broken up with grain */
let seaTex,groundMesh;
(function(){const g=new THREE.PlaneGeometry(TOWN?3400:1800,TOWN?3400:1800,TOWN?110:60,TOWN?110:60);g.rotateX(-Math.PI/2);if(TOWN)g.translate(320,0,-350);const p=g.attributes.position,col=[],C=h=>new THREE.Color(h);
 const K={dock:C(0x7a746c),sand:C(0xe2cd93),city:C(0x666b73),desert:C(0xcf9d58),forest:C(0x45743e),grass:C(0x649a48)},mix=(e,v)=>clamp((v-e)/30+.5,0,1);
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),c=TOWN?K.grass.clone().lerp(K.forest,mix(270,-x)).lerp(K.city,Math.max(mix(600,-z),0)).lerp(K.sand,mix(1390,x)):CITY?K.city.clone().lerp(K.forest,Math.min(mix(250,-x),mix(-100,z))).lerp(K.dock,mix(260,x)).lerp(K.grass,mix(520,z)).lerp(K.sand,mix(580,x)):K.grass.clone().lerp(K.forest,mix(220,z)).lerp(K.desert,mix(240,-x)).lerp(K.city,mix(220,-z)).lerp(K.sand,mix(555,x));
  c.multiplyScalar(.93+rnd()*.14);col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const m=groundMesh=new THREE.Mesh(g,mat(0xffffff,{vertexColors:true,map:grainTex}));m.receiveShadow=true;m.renderOrder=1;scene.add(m);if(TOWN)m.material.color.set(0xd2b890);
 seaTex=tiled(canvasTex(128,128,(c,w,h)=>{c.fillStyle='#c4d4e4';c.fillRect(0,0,w,h);for(let i=0;i<90;i++){c.fillStyle=rnd()<.5?'rgba(255,255,255,.6)':'rgba(60,100,150,.35)';c.fillRect(rnd()*w,rnd()*h,8+rnd()*22,2)}}),24,48);
 const sea=new THREE.Mesh(new THREE.PlaneGeometry(900,1800),new THREE.MeshPhongMaterial({color:0x2288c8,map:seaTex,shininess:90,specular:0x99bbdd}));sea.rotation.x=-Math.PI/2;sea.position.set(TOWN?1850:1080,.3,0);scene.add(sea);
 const surf=new THREE.Mesh(new THREE.PlaneGeometry(5,1800),new THREE.MeshBasicMaterial({color:0xe8f6ff,transparent:true,opacity:.6}));surf.rotation.x=-Math.PI/2;surf.position.set(TOWN?1401:631,.34,0);scene.add(surf)})();

/* ---------- scenery (instanced, chunked for culling + LOD) ---------- */
const solids=new Map(), chunks=[];
function solid(x,z,r,box){const k=cellKey(x,z);(solids.get(k)||solids.set(k,[]).get(k)).push({x,z,r,box})}
/* join several shapes into one mesh: fewer draw calls. parts: [geometry, colour?] */
function merge(parts){const P=[],Nn=[],U=[],C=[],col=new THREE.Color();let hasC=false;
 for(const [geo,c] of parts){const g=geo.index?geo.toNonIndexed():geo,n=g.attributes.position.count;P.push(...g.attributes.position.array);Nn.push(...g.attributes.normal.array);
  if(g.attributes.uv)U.push(...g.attributes.uv.array);else for(let i=0;i<n;i++)U.push(0,0);
  if(c!==undefined){hasC=true;col.set(c);for(let i=0;i<n;i++)C.push(col.r,col.g,col.b)}if(g!==geo)g.dispose();geo.dispose()}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(hasC)o.setAttribute('color',new THREE.Float32BufferAttribute(C,3));o.computeBoundingSphere();return o}
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x||0,y||0,z||0);
const vMat=mat(0xffffff,{vertexColors:true});
/* facades: the same window grid drives daytime glass and night lights */
const facade=(()=>{const lit=[];for(let y=0;y<12;y++)for(let x=0;x<6;x++)lit.push(rnd());
 const draw=night=>canvasTex(64,128,(c,w,h)=>{c.fillStyle=night?'#000':'#e8e8e8';c.fillRect(0,0,w,h);let i=0;for(let y=3;y<h;y+=10.6)for(let x=3;x<w;x+=10.4){const r=lit[i++%lit.length];
   c.fillStyle=night?(r<.45?(r<.22?'#ffd98a':'#9fd8ff'):'#000'):(r<.5?'#3f5670':'#5d7790');c.fillRect(x,y,7,7)}});
 return{day:draw(false),night:draw(true)}})();
const bMat=mat(0xffffff,{map:facade.day,emissive:0xffffff,emissiveMap:facade.night,emissiveIntensity:.15});
function instanced(geo,material,list,detail){const by=new Map();list.forEach(o=>{const k=Math.floor(o.x/220)+','+Math.floor(o.z/220);(by.get(k)||by.set(k,[]).get(k)).push(o)});
 const d=new THREE.Object3D();
 by.forEach((arr,k)=>{const [a,b]=k.split(',').map(Number),cx=(a+.5)*220,cz=(b+.5)*220,g=geo.clone();g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,20,0),210);
  const m=new THREE.InstancedMesh(g,material,arr.length);m.position.set(cx,0,cz);
  arr.forEach((o,i)=>{d.position.set(o.x-cx,o.y,o.z-cz);d.scale.set(o.sx,o.sy,o.sz);d.rotation.set(0,o.r||0,0);d.updateMatrix();m.setMatrixAt(i,d.matrix);if(o.c!==undefined)m.setColorAt(i,new THREE.Color(o.c))});
  scene.add(m);chunks.push({m,x:cx,z:cz,full:arr.length,detail})})}
/* night lighting shared by every lamp */
const glowTex=canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});
const additive=o=>Object.assign({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending},o);
const poolMat=new THREE.MeshBasicMaterial(additive({map:glowTex,color:0xffc878,opacity:.42,polygonOffset:true,polygonOffsetFactor:-2}));
/* long smears of lamp light on the road, and faint shafts under each lamp */
const streakMat=new THREE.MeshBasicMaterial(additive({map:glowTex,color:0xffc070,opacity:.5,polygonOffset:true,polygonOffsetFactor:-3}));
const coneMat=new THREE.MeshBasicMaterial(additive({color:0xffc988,opacity:.035,side:THREE.DoubleSide}));
const lampMat=new THREE.MeshBasicMaterial({color:0x777f8a});
const haloMat=new THREE.PointsMaterial(additive({map:glowTex,color:0xffc98a,size:3.5}));

(function(){
 const builds=[],roofs=[],trunks=[],leaves=[],palms=[],cacti=[],rocks=[];
 const free=(x,z,r)=>roadDist(x,z)>HW+r+4;
 const pick=a=>a[rnd()*a.length|0];
 const boxes=[];
 if(TOWN){town(builds,boxes,trunks,leaves,free,pick);dressDistricts(builds,boxes,pick)}
 else if(!CITY){
 for(let x=-330;x<=380;x+=38)for(let z=-640;z<=-240;z+=38){const w=14+rnd()*12;if(rnd()<.85&&free(x,z,w*.8)){const h=14+rnd()*rnd()*65,c=pick([0x8b95a8,0x5d6b85,0xc4b9a8,0x7f93a6,0xa87f6c,0x9aa9b8]);builds.push({x,z,y:h/2,sx:w,sy:h,sz:w,c});solid(x,z,w/2,true);
   roofs.push({x:x+(rnd()-.5)*w*.3,z:z+(rnd()-.5)*w*.3,y:h,sx:w*.5,sy:2+rnd()*5,sz:w*.45,c:pick([0x4a5060,0x6a6f7a,0x3a3f4a])})}}
 for(let i=0;i<1100;i++){const x=rnd()*1080-540,z=rnd()*1300-600;if(!free(x,z,3))continue;
  if(x<-240&&z>-220&&z<260){const h=2+rnd()*3;cacti.push({x,z,y:0,sx:1,sy:h,sz:1,r:rnd()*6});solid(x,z,.6)}
  else if(z>-200){const h=2+rnd()*2;
   if(x>430)palms.push({x,z,y:0,sx:1,sy:.8+rnd()*.5,sz:1,r:rnd()*6});
   else{const k=.8+rnd()*.6;trunks.push({x,z,y:h/2,sx:1,sy:h,sz:1});leaves.push({x,z,y:h*.7,sx:2.2*k,sy:6*k,sz:2.2*k,r:rnd()*6,c:pick([0x2e7d46,0x3c8f4a,0x256b3f,0x4f9440,0x2f7a55])})}solid(x,z,.7)}}
 for(let i=0;i<120;i++){const x=rnd()*1200-650,z=rnd()*1400-650;if(free(x,z,6)&&z>-200){const s=1+rnd()*2.5;rocks.push({x,z,y:s*.4,sx:s,sy:s*(.6+rnd()*.5),sz:s,r:rnd()*3,c:pick([0x8a7f70,0x756c62,0x9a8b76])});solid(x,z,s)}}
 }else{
 city(builds,roofs,boxes,trunks,leaves,rocks,free,pick)}
 /* skyline detail, industry and planting; own random stream so existing placement is unchanged */
 const bushes=[],crowns=[],stacks=[];
 (function(){let q=99;const r=()=>(q=(q*16807)%2147483647)/2147483647,sel=a=>a[r()*a.length|0];
  for(const b of builds.slice()){const h=b.sy,top=b.y+h/2,put=(list,dx,y,dz,sx,sy,sz,c)=>{const a=b.r||0;list.push({x:b.x+dx*Math.cos(a)+dz*Math.sin(a),z:b.z-dx*Math.sin(a)+dz*Math.cos(a),y,sx,sy,sz,r:a,c})};
   put(boxes,0,top+.4,0,b.sx+.5,.8,b.sz+.5,sel([0x505257,0x41444b,0x5f5b55])); /* parapet */
   put(boxes,0,b.y-h/2+2,0,b.sx+.5,4,b.sz+.5,sel([0x2c2f36,0x4b3f38,0x39424a])); /* street-level storey */
   put(boxes,0,b.y-h/2+4.2,0,b.sx+1.4,.35,b.sz+1.4,sel([0x8a2f2a,0x2f4f6a,0x6b6b66,0xa08a5a]));
   if(h>34&&r()<.6){const th=h*(.18+r()*.22);put(builds,0,top+th/2,0,b.sx*.66,th,b.sz*.66,b.c);put(boxes,0,top+th+.3,0,b.sx*.7,.6,b.sz*.7,0x55585f);if(r()<.5)put(boxes,0,top+th+5,0,.3,9,.3,0x8a8f99)}
   else for(let i=0;i<3;i++)put(boxes,(r()-.5)*b.sx*.6,top+1.4,(r()-.5)*b.sz*.6,1.5+r()*2.5,1.2+r()*1.4,1.5+r()*2.5,sel([0x8d9096,0x666a72,0xaaa79e]))}
  const clear=(x,z,d)=>!builds.some(b=>Math.abs(b.x-x)<b.sx/2+d&&Math.abs(b.z-z)<b.sz/2+d);
  /* warehouses with corrugated roofs, chimneys and storage tanks */
  for(let i=0,n=0;i<1500&&n<22;i++){const x=r()*1100-700,z=r()*1200-700;if(roadDist(x,z)>HW+90||!free(x,z,16)||!clear(x,z,13)||stacks.some(o=>Math.hypot(o.x-x,o.z-z)<34))continue;n++;
   const c=sel([0x7d8288,0x8a5f4c,0x66757a,0x9b927f]);boxes.push({x,z,y:4.5,sx:22,sy:9,sz:22,c});solid(x,z,11,true);
   for(let k=-9;k<=9;k+=3)boxes.push({x:x+k,z,y:9.3,sx:1.6,sy:.6,sz:22.6,c:0x4a4e55});
   for(const k of[-6,0,6])boxes.push({x:x+k,z:z+11.05,y:2.6,sx:4,sy:5.2,sz:.2,c:0x2a2d33});
   if(n%2)stacks.push({x:x+8,z:z-8,y:0,sx:1.3,sy:24+r()*14,sz:1.3,c:0x9a6a58});else stacks.push({x:x-6,z:z-6,y:9,sx:4.5,sy:5,sz:4.5,c:0xb9bcc0})}
  /* bushes and broadleaf trees beside the loop */
  for(let i=0;i<N;i+=3)for(const s of[-1,1]){const p=path[i],o=s*(HW+6+r()*9),x=p.x-p.tz*o,z=p.z+p.tx*o;if(!free(x,z,1)||!clear(x,z,2))continue;
   const c=sel([0x3f5f36,0x4c6b3a,0x5a6e3c,0x34523a]);
   if(r()<.3){trunks.push({x,z,y:1.6,sx:1,sy:3.2,sz:1});for(const [dx,dy,k] of[[0,4.4,2.4],[1.3,3.7,1.6],[-1.2,3.9,1.7]])crowns.push({x:x+dx,z,y:dy,sx:k,sy:k*.85,sz:k,r:r()*6,c});solid(x,z,.6)}
   else{const k=.5+r()*.8;bushes.push({x,z,y:k*.45,sx:k*1.4,sy:k*.8,sz:k*1.2,r:r()*6,c})}}})();
 instanced(new THREE.IcosahedronGeometry(1,1),mat(0xffffff),crowns,true);
 instanced(new THREE.IcosahedronGeometry(1,0),mat(0xffffff),bushes);
 instanced(new THREE.CylinderGeometry(.8,1,1,10).translate(0,.5,0),mat(0xffffff),stacks,true);
 instanced(box(1,1,1),mat(0xffffff),boxes);
 if(TOWN)instanced(new THREE.ConeGeometry(.75,1,4).rotateY(Math.PI/4).translate(0,.5,0),mat(0xffffff),boxes.filter(b=>b.roof).map(b=>({x:b.x,z:b.z,y:b.y+b.sy/2,sx:b.sx,sy:3,sz:b.sz,r:b.r,c:b.roof})));
 instanced(box(1,1,1),bMat,builds);
 instanced(box(1,1,1,0,.5),mat(0xffffff),roofs,true);
 instanced(new THREE.CylinderGeometry(.22,.4,1,5),mat(0x6b4a2b),trunks,true);
 /* three stacked tiers per tree */
 instanced(merge([[new THREE.ConeGeometry(1,.55,7).translate(0,.28,0)],[new THREE.ConeGeometry(.8,.5,7).translate(0,.55,0)],[new THREE.ConeGeometry(.55,.45,7).translate(0,.8,0)]]),mat(0xffffff),leaves,true);
 const palm=[[new THREE.CylinderGeometry(.16,.34,6,6).translate(0,3,0),0x8a6a45]];
 for(let i=0;i<6;i++)palm.push([new THREE.ConeGeometry(.55,3.4,4).scale(1,1,.15).rotateX(Math.PI/2+.32).translate(0,0,1.6).rotateY(i*TAU/6).translate(0,6,0),i%2?0x3f9a4a:0x57ad52]);
 instanced(merge(palm),vMat,palms,true);
 instanced(merge([[new THREE.CylinderGeometry(.45,.55,1,7).translate(0,.5,0)],[box(1.5,.1,.35,.55,.45,0)],[box(.35,.32,.35,1.15,.62,0)],[box(1.3,.1,.35,-.5,.62,0)],[box(.35,.25,.35,-1,.76,0)]]),mat(0x3d8c40),cacti,true);
 instanced(new THREE.DodecahedronGeometry(1),mat(0xffffff),rocks,true);

 /* mountains: broken cones with snow, all in one mesh */
 const peaks=[],rock=new THREE.Color(0x54657f),rock2=new THREE.Color(0x6b7488),snow=new THREE.Color(0xeef3fb);
 for(let i=0;i<(TOWN?34:22);i++){const x=-800+i*70+rnd()*40,z=680+rnd()*170,h=110+rnd()*150,w=80+rnd()*60;
  const g=new THREE.ConeGeometry(w,h,11,6,true).toNonIndexed(),p=g.attributes.position,col=[];
  for(let k=0;k<p.count;k++){const vx=p.getX(k),vy=p.getY(k),vz=p.getZ(k),t=vy/h+.5,j=t>.97?0:Math.sin(Math.round(vx)*12.9+Math.round(vz)*78.2+Math.round(vy)*3.7+i)*.2;p.setXYZ(k,vx*(1+j),vy,vz*(1+j))}
  for(let k=0;k<p.count;k+=3){const t=(p.getY(k)+p.getY(k+1)+p.getY(k+2))/3/h+.5,c=t>.7?snow:(k/3%3?rock:rock2);for(let q=0;q<3;q++)col.push(c.r,c.g,c.b)}
  g.computeVertexNormals();g.translate(x,h/2,z);g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));peaks.push(g)}
 const pos=[],nor=[],col=[];peaks.forEach(g=>{pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);col.push(...g.attributes.color.array);g.dispose()});
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));mg.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));mg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 scene.add(new THREE.Mesh(mg,mat(0xffffff,{vertexColors:true,fog:false})));

 /* roadside: street lamps, marker posts and bend arrows */
 const lamps=[],pools=[],halos=[],posts=[],arrows=[];
 const covered=i=>!TOWN&&(i>=N*.49&&i<N*.56)||(i>=N*.19&&i<N*.28);
 const clearCross=(x,z)=>STREETS.every(([a,b,h])=>segDist(x,z,a,b)>h);
 for(let i=0,k=0;i<N;i+=9,k++){if(covered(i))continue;const p=path[i],side=k%2?1:-1,o=side*(HW+2.4),x=p.x-p.tz*o,z=p.z+p.tx*o;
  if(!clearCross(x,z)||nearest(x,z).d<HW+2)continue;
  /* the arm points back over the road */
  const r=p.h+(side>0?-Math.PI/2:Math.PI/2)+Math.PI,dx=Math.sin(r),dz=Math.cos(r);
  lamps.push({x,z,y:0,sx:1,sy:1,sz:1,r});halos.push(x+dx*2.6,7.55,z+dz*2.6);pools.push({x:x+dx*4,z:z+dz*4,y:.13,sx:17,sy:1,sz:17});solid(x,z,.3)}
 for(let i=0;i<N;i+=3){if(covered(i))continue;const p=path[i];for(const side of[-1,1]){const x=p.x-p.tz*side*(HW+1.6),z=p.z+p.tx*side*(HW+1.6);if(clearCross(x,z)&&nearest(x,z).d>HW+1)posts.push({x,z,y:0,sx:1,sy:1,sz:1,r:p.h})}}
 for(let i=0;i<N;i+=4){const t=bend(i);if(Math.abs(t)<.24||covered(i))continue;const p=path[i],side=t>0?1:-1,x=p.x-p.tz*side*(HW+3.2),z=p.z+p.tx*side*(HW+3.2);
  if(!clearCross(x,z)||nearest(x,z).d<HW+2)continue;arrows.push({x,z,y:1.9,sx:side,sy:1,sz:1,r:p.h+Math.PI});solid(x,z,.3)}
 instanced(merge([[new THREE.CylinderGeometry(.11,.17,7.8,6).translate(0,3.9,0)],[box(.14,.14,2.8,0,7.8,1.3)]]),mat(0x59606c),lamps);
 instanced(box(.45,.18,.8,0,7.72,2.6),lampMat,lamps);
 instanced(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),poolMat,pools);
 instanced(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),streakMat,lamps.map((l,i)=>({x:pools[i].x,z:pools[i].z,y:.15,sx:24,sy:1,sz:2.2,r:l.r})));
 instanced(new THREE.ConeGeometry(3.6,7.5,14,1,true).translate(0,3.85,2.6),coneMat,lamps,true);
 const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(halos,3));scene.add(new THREE.Points(hg,haloMat));
 instanced(merge([[box(.14,.8,.14,0,.4,0),0xe9edf2],[box(.16,.14,.16,0,.72,0),0xff5a2a]]),new THREE.MeshBasicMaterial({vertexColors:true}),posts,true);
 const arrowTex=canvasTex(128,64,c=>{c.fillStyle='#ffd23f';c.fillRect(0,0,128,64);c.strokeStyle='#14161c';c.lineWidth=12;for(const x of[22,58,94]){c.beginPath();c.moveTo(x+16,10);c.lineTo(x,32);c.lineTo(x+16,54);c.stroke()}});
 instanced(box(3.4,1.5,.12),new THREE.MeshBasicMaterial({map:arrowTex,color:0xcccccc,side:THREE.DoubleSide}),arrows);
 instanced(box(.14,1.4,.14,0,-1.3,0),mat(0x59606c),arrows)})();

/* curbs, paved sidewalks and guard rails along the main loop */
(function(){const slab=tiled(canvasTex(128,128,(c,w,h)=>{c.fillStyle='#c9c9c6';c.fillRect(0,0,w,h);speckle(c,w,h,1400,110,230,.5);c.fillStyle='rgba(0,0,0,.35)';for(const y of[0,64])c.fillRect(0,y,w,2);c.fillRect(0,0,2,h);c.fillRect(64,0,2,h)}));slab.anisotropy=4;
 const at=(p,o,y)=>[p.x-p.tz*o,y,p.z+p.tx*o];
 /* leave gaps wherever another road meets the loop */
 const open=(x,z,m)=>!(sgrid.get(cellKey(x,z))||[]).some(([a,b,h])=>segDist(x,z,a,b)<h+m)&&(TOWN||!CROSS.some(([a,b])=>segDist(x,z,a,b)<6.5+m));
 const make=()=>({v:[],uv:[]}),quad=(g,A,B,C,D,t)=>{g.v.push(...A,...B,...C,...B,...D,...C);g.uv.push(0,t,1,t,0,t+1,1,t,1,t+1,0,t+1)};
 const add=(g,m)=>{const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(g.v,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(g.uv,2));b.computeVertexNormals();
  const o=new THREE.Mesh(b,m);o.receiveShadow=true;o.matrixAutoUpdate=false;scene.add(o)};
 const walk=make(),top=make(),face=make(),rail=make(),post=make();
 for(let i=0;i<N;i++){const a=path[i],b=path[(i+1)%N],turn=bend(i);
  for(const s of[-1,1]){const m=at(a,s*(HW+3),0),n=at(b,s*(HW+3),0);if(!open(m[0],m[2],2.5)||!open(n[0],n[2],2.5))continue;
   const q=(g,o1,y1,o2,y2)=>quad(g,at(a,s*o1,y1),at(a,s*o2,y2),at(b,s*o1,y1),at(b,s*o2,y2),i);
   q(face,HW+1.6,.03,HW+1.6,.2);q(top,HW+1.6,.2,HW+1.95,.2);q(walk,HW+1.95,.14,HW+4.2,.14);
   /* rail on the outside of sharp bends; it is solid */
   if(Math.abs(turn)>.3&&s===Math.sign(turn)){const o=HW+2.6;q(rail,o,.45,o,1.05);const A=at(a,s*o,0),B=at(b,s*o,0);
    for(let t=0;t<1;t+=.25)solid(A[0]+(B[0]-A[0])*t,A[2]+(B[2]-A[2])*t,.35);
    quad(post,[A[0]-.1,0,A[2]],[A[0]+.1,0,A[2]],[A[0]-.1,1.1,A[2]],[A[0]+.1,1.1,A[2]],0)}}}
 const side={side:THREE.DoubleSide};
 add(walk,mat(0x9a9a98,{map:slab,...side}));add(top,mat(0xc4c4be,side));add(face,mat(0x76767a,side));
 add(rail,new THREE.MeshPhongMaterial({color:0x9aa2ac,shininess:90,specular:0xffffff,...side}));add(post,mat(0x4a4f57,side))})();

/* tunnel (mountain) and bridge rails (coast) */
const WALLED=TOWN?[]:[[Math.round(N*.50),Math.round(N*.55),'tunnel'],[Math.round(N*.20),Math.round(N*.27),'bridge']];
(function(){const out={conc:[],steel:[],red:[],lamp:[]};
 WALLED.forEach(([a,b,type])=>{const tunnel=type==='tunnel';
  for(let i=a;i<b;i+=2){const p=path[i],put=(list,w,h,d,x,y)=>list.push([box(w,h,d,x,y,0).rotateY(p.h).translate(p.x,0,p.z)]),wall=tunnel?out.conc:out.steel;
   for(const s of[-1,1]){put(wall,.6,tunnel?7:1,STEP*2.05,s*(HW+1),tunnel?3.5:.9);if(!tunnel&&i%8<2)put(out.red,1.2,16,1.2,s*(HW+1.6),8);if(tunnel){put(out.lamp,.08,.22,STEP*2.05,s*(HW+.66),1.1);put(out.steel,.1,.5,STEP*2.05,s*(HW+.66),2.2)}}
   if(tunnel){put(out.conc,HW*2+2.6,.6,STEP*2.05,0,7.2);if(i%6<2)put(out.lamp,3,.15,1,0,6.8);if(i<a+2||i>=b-2)put(out.red,HW*2+3,1.4,.9,0,8)}else if(i%8<2)put(out.red,HW*2+4,.6,.8,0,13)}});
 for(const [k,m] of[['conc',mat(0x6d6a66,{map:grainTex})],['steel',mat(0xdfe3ea)],['red',mat(0xc0392b)],['lamp',new THREE.MeshBasicMaterial({color:0xffe6a0})]])scene.add(new THREE.Mesh(merge(out[k]),m))})();

/* ramps and start gate */
const ramps=[];
const rampTex=tiled(canvasTex(64,64,c=>{c.fillStyle='#ffc400';c.fillRect(0,0,64,64);c.strokeStyle='#1a1c22';c.lineWidth=11;for(const y of[8,40]){c.beginPath();c.moveTo(-2,y+22);c.lineTo(32,y);c.lineTo(66,y+22);c.stroke()}}),1,3);
const rampMat=mat(0xffffff,{map:rampTex,side:THREE.DoubleSide}),rampSide=mat(0x8a6a10,{side:THREE.DoubleSide});
[[.04,3],[.17,-3],[.33,3],[.44,-3],[.63,3],[.71,-3],[.87,3],[.95,-3]].forEach(([f,off])=>{const p=at(path.len*f,off),r={x:p.x,z:p.z,h:p.h,L:12,W:5,H:2.4};ramps.push(r);
 const w=r.W/2,L=r.L/2,H=r.H,A=[-w,.1,-L],B=[w,.1,-L],C=[-w,H,L],D=[w,H,L],E=[-w,0,L],F=[w,0,L];
 const shape=(pts,uv,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.position.set(r.x,0,r.z);o.rotation.y=r.h;scene.add(o)};
 shape([A,C,B,B,C,D],[1,0,1,1,0,0,0,0,1,1,0,1],rampMat);shape([C,E,D,D,E,F,A,E,C,B,D,F],null,rampSide)});
/* player only: parapets on the deck, and a wall closing the space under each ramp */
function flyRail(o){const dx=o.x-FLY.x,dz=o.z-FLY.z,h=flyH(o.x);if(!TOWN||h<=0||Math.abs(dz)>=FLY.w)return;
 if(h-o.y<1){if(o.y>2)o.z=FLY.z+clamp(dz,1.2-FLY.w,FLY.w-1.2)}
 else if(Math.abs(dx)>12){o.x=FLY.x+Math.sign(dx)*12;o.v*=.3}}
if(TOWN){const {x,z,w,flat,L}=FLY,end=flat+L,v=[],uv=[],idx=[];
 for(let d=-end,i=0;d<=end;d+=2,i++){const y=flyH(x+d)+.14;v.push(x+d,y,z-w,x+d,y,z+w);uv.push(0,d/19,1,d/19);if(d<end)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 scene.add(new THREE.Mesh(g,mat(0x6a6d74,{map:roadTex,side:THREE.DoubleSide})));
 const parts=[],add=(sx,sy,sz,px,py,pz)=>parts.push([box(sx,sy,sz,px,py,pz)]);
 for(let d=-end+2;d<end;d+=4)for(const s of[-1,1]){const h=flyH(x+d);add(4.1,.9,.4,x+d,h+.45,z+s*w);if(h>1)add(4.1,.7,.6,x+d,h-.25,z+s*w)}
 for(const s of[-1,1]){add(.8,4.6,w*2,x+s*13,2.3,z);for(let d=13;d<end;d+=1.6)solid(x+s*d,z+w*s+.9*s,.6),solid(x+s*d,z-w*s-.9*s,.6)}
 scene.add(new THREE.Mesh(merge(parts),mat(0x8b8578,{map:grainTex})))}
/* highway tunnel along the southern ring (r2 to r3), x -300..180 */
if(TOWN){const r=roads.find(r=>r.a==='r2'&&r.b==='r3'),pts=r.pts.filter(p=>p.x>-300&&p.x<180),off=r.w/2+1.2,conc=[],lamp=[],trim=[];
 pts.forEach((p,i)=>{const h=Math.atan2(p.tx,p.tz),put=(list,sx,sy,sz,o,y)=>list.push([box(sx,sy,sz,o,y,0).rotateY(h).translate(p.x,0,p.z)]);
  for(const s of[-1,1]){put(conc,.8,7.5,5.3,s*(off-.4),3.75);put(lamp,.1,.25,5.3,s*(off-.85),1.4);
   for(const f of[0,.5]){const q=pts[i+1]||p;solid(p.x+(q.x-p.x)*f-p.tz*s*off,p.z+(q.z-p.z)*f+p.tx*s*off,1)}}
  put(conc,off*2+.8,.6,5.3,0,7.8);if(i%3===0)put(lamp,4,.12,1.2,0,7.4);
  if(i===0||i===pts.length-1){put(trim,off*2+3,2,1.2,0,8.8);for(const s of[-1,1])put(trim,2,9.8,1.2,s*(off+.5),4.9)}});
 for(const [list,m] of[[conc,mat(0x77726a,{map:grainTex})],[trim,mat(0x9a4a32)],[lamp,new THREE.MeshBasicMaterial({color:0xffd98a})]])scene.add(new THREE.Mesh(merge(list),m))}
/* hill surface: earth banks, then the road on top */
if(TOWN){const {pts,c,skirt}=HILL;
 const strip=(cols,m)=>{const v=[],uv=[],idx=[],n=cols.length;pts.forEach((p,i)=>{for(const [o,k,lift] of cols){v.push(p.x-p.tz*o,p.h*k+lift,p.z+p.tx*o);uv.push(o/13+.5,p.s/13)}
   if(i<pts.length-1)for(let j=0;j<n-1;j++){const q=i*n+j;idx.push(q,q+1,q+n,q+1,q+n+1,q+n)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();scene.add(new THREE.Mesh(g,m))};
 strip([[-c-skirt,0,.02],[-c,1,.02],[c,1,.02],[c+skirt,0,.02]],mat(0x69703a,{map:grainTex,side:THREE.DoubleSide}));
 strip([[-6.5,1,.18],[6.5,1,.18]],mat(0x6a6d74,{map:roadTex,side:THREE.DoubleSide}));
 strip([[-.15,1,.22],[.15,1,.22]],mat(0xffd23a,{side:THREE.DoubleSide}))}
/* harbour bridge: the eastern highway (r4 to r5) crosses a walled water channel */
if(TOWN){const r=roads.find(r=>r.a==='r4'&&r.b==='r5'),Z0=-940,Z1=-700,X0=1190,X1=1358,e=r.w/2+1.2,
  pts=r.pts.filter(p=>p.z>=Z0&&p.z<=Z1),stone=[],red=[];
 const water=(side)=>{const v=[],idx=[];pts.forEach((p,i)=>{v.push(side<0?X0:p.x+e,.02,p.z,side<0?p.x-e:X1,.02,p.z);if(i<pts.length-1)idx.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,new THREE.MeshPhongMaterial({color:0x31525a,specular:0x998866,shininess:40,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})))};
 water(-1);water(1);
 const beam=(list,a,b,t)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||1,g=box(t,l,t);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/l,dy/l,dz/l))));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);list.push([g])};
 const V=(x,y,z)=>({x,y,z}),near=z=>pts.reduce((m,p)=>Math.abs(p.z-z)<Math.abs(m.z-z)?p:m);
 for(const s of[-1,1]){pts.forEach((p,i)=>{const q=pts[i+1];if(!q)return;const x=p.x+s*e,X=q.x+s*e;
    beam(stone,V(x,1.1,p.z),V(X,1.1,q.z),.35);beam(stone,V(x,0,p.z),V(x,1.1,p.z),.5);for(const f of[0,.5])solid(x+(X-x)*f,p.z+(q.z-p.z)*f,1)});
  for(const tz of[-870,-770]){const p=near(tz),x=p.x+s*(e+.6);beam(red,V(x,0,p.z),V(x,26,p.z),1.6);
   for(const d of[-1,1])for(let k=1;k<=4;k++){const q=near(tz+d*k*12);beam(red,V(x,25-k,p.z),V(q.x+s*e,1.1,q.z),.22)}}}
 for(const tz of[-870,-770]){const p=near(tz);for(const y of[13,25])beam(red,V(p.x-e-.6,y,p.z),V(p.x+e+.6,y,p.z),1.2)}
 /* quay walls close the shore on the three land sides */
 const quay=(ax,az,bx,bz)=>{beam(stone,V(ax,.5,az),V(bx,.5,bz),1.2);const n=Math.ceil(Math.hypot(bx-ax,bz-az)/2.5);for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;if(roadDist(x,z)>HW+1.5)solid(x,z,1)}};
 quay(X0,Z0,X0,Z1);for(const z of[Z0,Z1]){const p=near(z);quay(X0,z,p.x-e,z);quay(p.x+e,z,X1,z)}
 scene.add(new THREE.Mesh(merge(stone),mat(0x8d877a,{map:grainTex})),new THREE.Mesh(merge(red),mat(0xa8452c)))}
/* hill and flyover are road, not jumps: a grounded car follows them down at any speed */
const onSlope=(x,z)=>TOWN&&(hillH(x,z)>0||Math.abs(z-FLY.z)<FLY.w&&flyH(x)>0);
/* height of a car above the surface under it (not above sea level) */
const above=o=>o.y-groundH(o.x,o.z,o.y);
function groundH(x,z,y){if(TOWN){const h=hillH(x,z);if(h>0&&h-y<1)return h}if(TOWN&&Math.abs(z-FLY.z)<FLY.w){const h=flyH(x);if(h>0&&h-y<1)return h}for(const r of ramps){const dx=x-r.x,dz=z-r.z;if(dx*dx+dz*dz>64)continue;const u=dx*Math.sin(r.h)+dz*Math.cos(r.h)+r.L/2,v=dx*Math.cos(r.h)-dz*Math.sin(r.h);if(u>=0&&u<=r.L&&Math.abs(v)<r.W/2){const h=r.H*u/r.L;if(h-y<1)return h}}return 0}

/* Velocity City: downtown in the south and centre, docks in the east, open highway north, wooded hills west */
function city(builds,roofs,boxes,trunks,leaves,rocks,free,pick){
 const tree=(x,z)=>{const h=2+rnd()*2,k=.8+rnd()*.6;trunks.push({x,z,y:h/2,sx:1,sy:h,sz:1});leaves.push({x,z,y:h*.7,sx:2.2*k,sy:6*k,sz:2.2*k,r:rnd()*6,c:pick([0x2e7d46,0x3c8f4a,0x256b3f])});solid(x,z,.7)};
 for(let x=-640;x<=600;x+=34)for(let z=-630;z<=620;z+=34){
  const docks=x>260&&z<330,hills=x<-250&&z>-120,highway=z>330;
  if(docks){if(rnd()<.45&&free(x,z,13)){if(rnd()<.25){const h=9+rnd()*5;builds.push({x,z,y:h/2,sx:22,sy:h,sz:22,c:0x8d8a84});solid(x,z,11,true)}
     else{const n=1+(rnd()*3|0),c=pick([0xb03a2e,0x1f618d,0x1e8449,0xd68910,0x707b7c]);for(let k=0;k<n;k++)boxes.push({x,z,y:1.4+k*2.8,sx:12,sy:2.7,sz:5,c});solid(x-3,z,2.6,true);solid(x+3,z,2.6,true)}}}
  else if(hills){if(rnd()<.55&&free(x,z,3))tree(x+rnd()*8-4,z+rnd()*8-4);else if(rnd()<.08&&free(x,z,6)){const s=1.5+rnd()*2;rocks.push({x,z,y:s*.4,sx:s,sy:s*.7,sz:s,r:rnd()*3,c:0x8a7f70});solid(x,z,s)}}
  else if(highway){if(rnd()<.12&&free(x,z,3))tree(x,z)}
  else{const w=15+rnd()*10,tall=z<-200&&Math.abs(x)<300;if(rnd()<(tall?.85:.55)&&free(x,z,w*.8)){const h=tall?25+rnd()*65:9+rnd()*22;builds.push({x,z,y:h/2,sx:w,sy:h,sz:w,c:pick([0x8b95a8,0x5d6b85,0xc4b9a8,0x7f93a6,0xa87f6c])});solid(x,z,w/2,true);
     roofs.push({x,z,y:h,sx:w*.5,sy:2+rnd()*4,sz:w*.45,c:pick([0x4a5060,0x3a3f4a])})}}}}

/* Elmridge: homes along the narrow streets, college, hospital, ballpark, forest in the west */
/* zebra crossings on every arm of a 3+ way junction, signals on the wider streets */
function junctions(boxes){const arms={};
 for(const r of roads)for(const [n,pts] of[[r.a,r.pts],[r.b,r.pts.slice().reverse()]])(arms[n]=arms[n]||[]).push({w:r.w,pts});
 for(const list of Object.values(arms)){if(list.length<3)continue;const back=Math.max(...list.map(a=>a.w))/2+4;
  for(const {w,pts} of list){if(w>=22)continue;const o=pts[0],p=pts.find(q=>Math.hypot(q.x-o.x,q.z-o.z)>=back);if(!p||(Math.abs(p.z-FLY.z)<11&&Math.abs(p.x-FLY.x)<80))continue;
   const l=Math.hypot(p.tx,p.tz),tx=p.tx/l,tz=p.tz/l,r=Math.atan2(tx,tz),put=(off,y,sx,sy,sz,c)=>boxes.push({x:p.x-tz*off,z:p.z+tx*off,y,sx,sy,sz,r,c});
   for(let off=-w/2+1.5;off<=w/2-1.5;off+=2)put(off,.13,.9,.02,3,0xe8e8e0);
   if(w<15)continue;const off=w/2+1.5,x=p.x-tz*off,z=p.z+tx*off;if(roadDist(x,z)<HW+.8)continue;
   put(off,2.5,.3,5,.3,0x3a3f4a);put(off,5.6,.6,1.4,.6,0x22252b);put(off,6,.65,.3,.65,0xff3b30);solid(x,z,.3)}}}
/* street frontage for three districts: fills only gaps that are clear of roads and of everything already built */
function dressDistricts(builds,boxes,pick){
 const clear=(x,z,r)=>{if(roadDist(x,z)<=HW+r+1.5||hillH(x,z)>0||(x>1170&&z>-960&&z<-680))return false;for(const l of solids.values())for(const o of l)if(Math.hypot(o.x-x,o.z-z)<r+o.r+.5)return false;return true};
 let n=0;for(const road of roads){if(road.w>=22)continue;let s=0,next=14;
  for(let i=1;i<road.pts.length;i++){const p=road.pts[i],q=road.pts[i-1];s+=Math.hypot(p.x-q.x,p.z-q.z);if(s<next)continue;next=s+17;n++;
   const d=district(p.x,p.z);if(d==='IRONQUAY')continue;const l=Math.hypot(p.tx,p.tz),tx=p.tx/l,tz=p.tz/l,r=Math.atan2(tx,tz);
   for(const side of[-1,1]){const put=(out,along,y,sx,sy,sz,c)=>boxes.push({x:p.x-tz*side*out+tx*along,z:p.z+tx*side*out+tz*along,y,sx,sy,sz,r,c}),at=out=>[p.x-tz*side*out,p.z+tx*side*out];
    /* street lamp on alternating sides */
    const pole=road.w/2+2,[lx,lz]=at(pole);if(n%2===(side>0?0:1)&&clear(lx,lz,.4)){put(pole,0,3,.25,6,.25,0x3a3f4a);put(pole-.8,0,6,1.8,.2,.4,0x3a3f4a);put(pole-1.6,0,5.85,.6,.2,.5,0xffe2a0);solid(lx,lz,.3)}
    const out=road.w/2+11,[x,z]=at(out);if(!clear(x,z,6.5))continue;const front=out-4.6;
    if(d==='ELMRIDGE'){const wall=pick([0xd8c7a8,0xb9765a,0x9fb0b8,0xc9b27a]),roof=pick([0x7a3528,0x4a4a52,0x5e4632]);
     put(out,0,2.2,8,4.4,10,wall);put(out,0,4.8,9,.9,11,roof);put(out,0,5.6,6,.8,11,roof);put(out,0,6.3,3,.7,11,roof);put(out+2,3,6.4,1,2.4,1,0x8a4b32);
     put(out-4.1,-2,1.2,.2,2.4,1.6,0x5a3b28);put(out-4.1,2.4,2.4,.2,1.4,2.6,0x2b3e4c);
     for(const a of[-4.5,4.5])put(road.w/2+3.5,a,.5,.25,1,6,0xe8e4da)}
    else{const h=d==='HARBOUR CENTRAL'?9+Math.random()*8:5+Math.random()*3,wall=pick(d==='HARBOUR CENTRAL'?[0x8d8578,0x9c6a50,0x6f7d8a]:[0xd9c9a0,0x8fb0a8,0xc98a6a]),awn=pick([0xb23a2e,0x2f6a8a,0xc9962a,0x3f7a4a]);
     put(out,0,h/2,9,h,13,wall);put(out,0,h+.25,9.6,.5,13.6,0x3b342e);
     put(front,0,1.6,.3,2.8,11,0x22343f);put(front-.8,0,3.3,1.8,.25,12,awn);put(front-.1,0,4.4,.3,1.4,9,0xe8dcc0);put(front-.3,0,4.4,.15,.5,6,awn);
     for(let y=6.5;y<h-1;y+=3.2)put(front,0,y,.25,1.5,10,0x2b3e4c)}
    for(const a of[-3,3])solid(x+tx*a,z+tz*a,4.5,true)}}}}
function town(builds,boxes,trunks,leaves,free,pick){
 const block=(x,z,w,h,d,c,o)=>{boxes.push(Object.assign({x,z,y:h/2,sx:w,sy:h,sz:d,c},o));solid(x,z,Math.max(w,d)/2,true)};
 const tree=(x,z)=>{const h=2+rnd()*2,k=.8+rnd()*.6;trunks.push({x,z,y:h/2,sx:1,sy:h,sz:1});leaves.push({x,z,y:h*.7,sx:2.2*k,sy:6*k,sz:2.2*k,r:rnd()*6,c:pick([0xb5561f,0xc98a24,0x8f3b1c,0x8a7a2a,0x5c6b2e])});solid(x,z,.7);const g=hillH(x,z);trunks[trunks.length-1].y+=g;leaves[leaves.length-1].y+=g};
 const zone=(x,z)=>Math.hypot(x-220,z+180)<105||(x>140&&x<330&&z>60&&z<200)||Math.hypot(x+110,z-250)<120,placed=[];
 for(const r of roads)if(r.w<=16&&district(r.pts[r.pts.length>>1].x,r.pts[r.pts.length>>1].z)==='ELMRIDGE')for(let i=3;i<r.pts.length-3;i+=5)for(const s of[-1,1]){const p=r.pts[i],o=s*(r.w/2+10),x=p.x-p.tz*o,z=p.z+p.tx*o;
  if(zone(x,z)||!free(x,z,6.5)||placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<14))continue;placed.push([x,z]);
  block(x,z,9,3.5+rnd()*3,8,pick([0xe8d8b8,0xc9dbe8,0xd9b8a0,0xcfd8c0,0xeeeeee]),{roof:pick([0x8c3b2e,0x4a5468,0x6b4a2b])})}
 junctions(boxes);
 /* forest road tree lines */
 for(const r of roads)if(r.a[0]==='f'||r.b[0]==='f')for(let i=2;i<r.pts.length-2;i+=2)for(const s of[-1,1]){const p=r.pts[i],o=s*(r.w/2+7+rnd()*9),x=p.x-p.tz*o,z=p.z+p.tx*o;if(free(x,z,-3))tree(x,z)}
 /* college: halls inside the ring road */
 for(const [x,z,w,d] of[[220,-225,50,16],[220,-135,50,16],[180,-180,16,40],[262,-180,16,40]])if(free(x,z,w>d?w/2:d/2))builds.push({x,z,y:7,sx:w,sy:14,sz:d,c:0xb5654a}),solid(x-w/4,z,Math.min(w,d)/2,true),solid(x+w/4,z,Math.min(w,d)/2,true);
 /* hospital with a red cross */
 builds.push({x:235,z:130,y:11,sx:56,sy:22,sz:34,c:0xf2f2f2});for(const x of[218,252])solid(x,130,17,true);
 for(const [w,h] of[[12,3],[3,12]])boxes.push({x:235,z:147.3,y:14,sx:w,sy:h,sz:.5,c:0xd02020});
 /* ballpark: a ring of stands and four light towers */
 for(let i=0;i<20;i++){const a=i*TAU/20;boxes.push({x:-110+Math.cos(a)*62,z:250+Math.sin(a)*62,y:6,sx:8,sy:12,sz:20,r:-a,c:i%2?0x2d4f8a:0xd7d7d7});solid(-110+Math.cos(a)*62,250+Math.sin(a)*62,7)}
 boxes.push({x:-110,z:250,y:.1,sx:64,sy:.2,sz:64,c:0x3f8f45});
 for(const [x,z] of[[-55,195],[-165,195],[-55,305],[-165,305]])if(free(x,z,2)){block(x,z,1,26,1,0x8a9099);boxes.push({x,z,y:27,sx:5,sy:2,sz:2,c:0xfff4c0})}
 for(let i=0;i<1600;i++){const x=rnd()*1220-690,z=rnd()*1220-610;if(district(x,z)==='ELMRIDGE'&&(x<-260||rnd()<.25)&&!zone(x,z)&&free(x,z,3)&&!placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<9))tree(x,z)}
 /* Ironquay works streets: factory walls, containers, pipe bridges, chimneys */
 const fits=(x,z,r)=>roadDist(x,z)>HW+r+1;
 for(const row of[-660,-870,-1080]){
  for(let x=566;x<1150;x+=30)for(const s of[-1,1]){const z=row+s*19;
   if(fits(x-7,z,7)&&fits(x+7,z,7)){const h=7+rnd()*5,face=z-s*6.6,box=(px,pz,y,sx,sy,sz,c)=>boxes.push({x:px,z:pz,y,sx,sy,sz,c});
    box(x,z,h/2,28,h,13,pick([0x8a4b32,0x74584a,0x8d8578,0x6e6a58]));
    box(x,z,h+.3,29,.6,14,0x3b342e);                      /* roof edge */
    for(const dx of[-9,0,9])box(x+dx,z,h+1.5,5,1.8,13,0x57504a); /* roof monitors */
    box(x,face,h*.72,25,1.1,.4,0x2b3438);                  /* high window band */
    box(x-7,face,2,5,4,.4,0x3f4a52);box(x+7,face,2,5,4,.4,0x9a6a1f); /* loading doors */
    for(const dx of[-13.6,0,13.6])box(x+dx,face,h/2,.8,h,.8,0x4a3f36); /* pilasters */
    solid(x-7,z,7,true);solid(x+7,z,7,true)}
   const cz=row+s*34;if(fits(x,cz,7))for(let k=0;k<2+(x/30&1);k++)boxes.push({x,z:cz,y:1.4+k*2.8,sx:12,sy:2.7,sz:5,c:pick([0x9c3b2a,0x2a5a7a,0x8a6d1f])});
   const sz=row+s*48;if(x%90<30&&fits(x,sz,3)){for(let k=0;k<6;k++)boxes.push({x,z:sz,y:3.5+k*7,sx:4,sy:7,sz:4,c:k>3&&k%2?0xd8d0c0:0x7a3528});solid(x,sz,2.5,true)}}
  for(const x of[650,850,1050]){for(const s of[-1,1]){boxes.push({x,z:row+s*12,y:4.5,sx:1,sy:9,sz:1,c:0x4a443c});solid(x,row+s*12,.5)}
   boxes.push({x,z:row,y:9.6,sx:4,sy:1.6,sz:28,c:0x6b5a45},{x,z:row,y:11,sx:1,sy:1,sz:28,c:0x8f8a7a})}}
 /* Harbour Central towers, Ironquay containers and warehouses, Saltmarsh shops and waterfront homes */
 for(let x=-660;x<=1370;x+=36)for(let z=-1300;z<=420;z+=36){const d=district(x,z);if(d==='ELMRIDGE'||(x>1170&&z>-960&&z<-680)||(x>530&&x<1170&&[-660,-870,-1080].some(r=>Math.abs(z-r)<62)))continue;
  if(d==='HARBOUR CENTRAL'){const w=17+rnd()*9;if(x>-540&&rnd()<.8&&free(x,z,w*.75)){const h=22+rnd()*rnd()*85;builds.push({x,z,y:h/2,sx:w,sy:h,sz:w,c:pick([0x8b95a8,0x5d6b85,0xc4b9a8,0x7f93a6,0x9aa9b8])});solid(x,z,w/2,true);boxes.push({x,z,y:h+1.5,sx:w*.5,sy:3,sz:w*.4,c:0x3a3f4a})}}
  else if(d==='IRONQUAY'){if(rnd()<.5&&free(x,z,13)){if(rnd()<.2)block(x,z,22,9+rnd()*5,22,0x8d8a84);else{const n=1+(rnd()*3|0),c=pick([0xb03a2e,0x1f618d,0x1e8449,0xd68910,0x707b7c]);for(let k=0;k<n;k++)boxes.push({x,z,y:1.4+k*2.8,sx:12,sy:2.7,sz:5,c});solid(x-3,z,2.6,true);solid(x+3,z,2.6,true)}}}
  else if(rnd()<.45&&free(x,z,8)){if(x<1000&&rnd()<.55){const w=14+rnd()*8;block(x,z,w,6+rnd()*9,w,pick([0xe8d8b8,0xc9dbe8,0xd9b8a0,0xeeeeee]),{roof:pick([0x8c3b2e,0x4a5468])})}else tree(x,z)}}
 /* landmarks: lighthouse and two dock cranes */
 if(free(1345,-1310,6)){block(1345,-1310,9,34,9,0xf4f4f4);for(const [y,c] of[[10,0xc0392b],[22,0xc0392b],[36,0xfff0a0]])boxes.push({x:1345,z:-1310,y,sx:9.4,sy:4,sz:9.4,c})}
 for(const z of[-780,-1000])if(free(1335,z,5)){block(1335,z,4,38,4,0xd68910);boxes.push({x:1335,z,y:38,sx:44,sy:3,sz:3,c:0xd68910})}
 /* highway lamp posts */
 for(const r of roads)if(r.w>=22)for(let i=6;i<r.pts.length-6;i+=10){const p=r.pts[i],o=r.w/2+2.5,x=p.x-p.tz*o,z=p.z+p.tx*o;if(free(x,z,-3)){boxes.push({x,z,y:4,sx:.3,sy:8,sz:.3,c:0x59606c},{x,z,y:8.2,sx:1.2,sy:.5,sz:1.2,c:0xfff0c0});solid(x,z,.3)}}}

/* gates: checkpoint + speed radar */
function gate(color){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.7});
 for(const [w,h,x,y] of[[.6,8,-HW-.5,4],[.6,8,HW+.5,4],[HW*2+1.6,.9,0,8]]){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,.6),m);o.position.set(x,y,0);g.add(o)}
 g.visible=false;scene.add(g);return g}
const cpGate=gate(0x19e3ff), traps=[gate(0xff3b9d),gate(0xff3b9d),gate(0xff3b9d)];
function placeGate(g,s){const p=at(s,0);g.position.set(p.x,0,p.z);g.rotation.y=p.h;g.visible=true}

/* ---------- race presentation ---------- */
const DIFF=[{n:'Easy',pace:.92,corner:.55,pay:.8,cop:.86},{n:'Normal',pace:1,corner:.45,pay:1,cop:.93},{n:'Hard',pace:1.06,corner:.36,pay:1.3,cop:.98}];
const finishG=new THREE.Group(),gridG=new THREE.Group();scene.add(finishG,gridG);finishG.visible=gridG.visible=false;
(function(){const t=canvasTex(256,32,c=>{for(let x=0;x<16;x++)for(let y=0;y<2;y++){c.fillStyle=(x+y)%2?'#111':'#fff';c.fillRect(x*16,y*16,16,16)}}),m=new THREE.MeshBasicMaterial({map:t});
 const banner=new THREE.Mesh(new THREE.BoxGeometry(HW*2+2,1.4,.2),m);banner.position.y=8;finishG.add(banner);
 for(const x of[-HW-1,HW+1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.4,8.6,.4),mat(0x2a2f3a));p.position.set(x,4.3,0);finishG.add(p)}
 const line=new THREE.Mesh(new THREE.PlaneGeometry(HW*2,2.2).rotateX(-Math.PI/2),m);line.position.y=.13;finishG.add(line)})();
function setupGrid(s0,slots){const prev=gridG.children[0];if(prev){prev.geometry.dispose();prev.material.dispose()}gridG.clear();const g=new THREE.PlaneGeometry(2.8,.25).rotateX(-Math.PI/2),m=new THREE.MeshBasicMaterial({color:0xffffff});
 for(const [ds,off] of slots){const p=at(s0+ds+3,off),o=new THREE.Mesh(g,m);o.position.set(p.x,.14,p.z);o.rotation.y=p.h;gridG.add(o)}gridG.visible=true}
document.head.insertAdjacentHTML('beforeend','<style>#lamps{position:absolute;left:50%;top:14%;transform:translateX(-50%);display:flex;gap:12px;pointer-events:none}#lamps i{width:26px;height:26px;border-radius:50%;background:#222a;border:2px solid #000}#lamps i.r{background:#ff3b30;box-shadow:0 0 18px #ff3b30}#lamps i.g{background:#2ee66b;box-shadow:0 0 18px #2ee66b}.res{margin:6px auto;border-collapse:collapse}.res td{padding:3px 12px;text-align:left}.res .me{color:#19e3ff;font-weight:700}.conf{position:fixed;top:-12px;width:8px;height:14px;pointer-events:none;animation:fall 2.6s linear forwards}@keyframes fall{to{transform:translateY(110vh) rotate(720deg)}}</style>');
$('hud').insertAdjacentHTML('beforeend','<div id="lamps"><i></i><i></i><i></i></div>');
let lampState='';
function lamps(){const c=R.count,k=mode==='free'?'off':c>0?'r'+Math.min(3,4-Math.ceil(c)):R.t<.8?'g':'off';if(k===lampState)return;lampState=k;
 $('lamps').style.display=k==='off'?'none':'flex';[...$('lamps').children].forEach((l,i)=>l.className=k==='g'?'g':i<+k[1]?'r':'')}
function confetti(el){for(let i=0;i<60;i++){const c=document.createElement('i');c.className='conf';c.style.cssText=`left:${Math.random()*100}%;background:hsl(${i*47%360},90%,60%);animation-delay:${Math.random()*.9}s`;el.appendChild(c)}}

const wrap=d=>{const L=path.len;return((d%L)+L*1.5)%L-L/2};
/* rivals: racing line, overtaking, traffic avoidance, and defending on Hard */
function steerRival(a,dt){const D=DIFF[S.diff],p=at(a.s+12,0),q=at(a.s+45,0),turn=Math.atan2(Math.sin(q.h-p.h),Math.cos(q.h-p.h));
 let line=Math.abs(turn)>.12?clamp(-turn*10,-5.5,5.5):a.lane,cap=999;
 const me=R.s0+P1.prog,pp=path[P1.idx],myOff=-(P1.x-pp.x)*pp.tz+(P1.z-pp.z)*pp.tx;
 const others=[{s:me,off:myOff,v:Math.abs(P1.v||0)},...rivals.filter(o=>o!==a),...traffic];
 for(const o of others){const gap=wrap(o.s-a.s),reach=o.dir<0?70:12+a.v*.4;
  if(gap<-4||gap>reach||Math.abs(o.off-line)>3.2)continue;
  const left=o.off-4,right=o.off+4,side=left<-HW+1.5?right:right>HW-1.5?left:Math.abs(left-a.off)<Math.abs(right-a.off)?left:right;
  line=side;if(gap>2&&gap<14&&Math.abs(o.off-a.off)<2.4)cap=Math.min(cap,o.dir<0?a.v*.6:o.v+2)}
 a.def=Math.max(0,a.def-dt);const behind=wrap(a.s-me);
 if(S.diff===2&&cap===999&&!a.def&&behind>6&&behind<18&&Math.abs(P1.v||0)>a.v+2){a.block=clamp(myOff,-5,5);a.def=5}
 if(a.def>3.8)line=a.block;
 a.off+=clamp(clamp(line,-HW+1.5,HW-1.5)-a.off,-6*dt,6*dt);
 const bendNow=Math.abs(turn);return{turn:bendNow,cap}}

/* checkpoint feedback: lap time and gap to the best rival */
function cpNote(){let t=mode==='circuit'&&R.laps>1&&R.cp===8*(R.laps-1)?'FINAL LAP · '+fmt(R.t):'CHECKPOINT '+R.cp;
 if(rivals.length){const times=rivals.map(a=>a.split[R.cp-1]).filter(x=>x!==undefined);t+=times.length?' · +'+(R.t-Math.min(...times)).toFixed(1)+'s':' · LEADING'}flash(t,1.4)}
function standings(){const end=R.cps[R.cps.length-1],rows=rivals.map((a,i)=>({n:['Blaze','Viper','Nova'][i],t:a.fin||R.t+Math.max(0,end-a.s)/Math.max(20,a.v),est:!a.fin}));
 rows.push({n:'You',t:R.t,me:true});rows.sort((a,b)=>a.t-b.t);
 return'<table class="res">'+rows.map((r,i)=>`<tr class="${r.me?'me':''}"><td>${i+1}</td><td>${r.n}</td><td>${fmt(r.t)}${r.est?' (est.)':''}</td></tr>`).join('')+'</table>'}

/* sky: gradient dome, sun or moon, stars and clouds, all carried with the camera */
const sky=new THREE.Group();scene.add(sky);
const domeGeo=new THREE.SphereGeometry(1450,20,10);domeGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(domeGeo.attributes.position.count*3),3));
const dome=new THREE.Mesh(domeGeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));dome.renderOrder=2;sky.add(dome);
function paintDome(top,hor){const p=domeGeo.attributes.position,c=domeGeo.attributes.color,a=new THREE.Color(),t=new THREE.Color(top),h=new THREE.Color(hor);
 for(let i=0;i<p.count;i++){a.copy(h).lerp(t,Math.pow(clamp(p.getY(i)/1450*1.6,0,1),.7));c.setXYZ(i,a.r,a.g,a.b)}c.needsUpdate=true}
const orb=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.22,'#fff');g.addColorStop(.3,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}),fog:false,transparent:true,depthWrite:false}));orb.renderOrder=-9;sky.add(orb);
const starPos=[];for(let i=0;i<350;i++){const a=rnd()*TAU,e=.08+rnd()*1.4;starPos.push(Math.cos(a)*Math.cos(e)*850,Math.sin(e)*850,Math.sin(a)*Math.cos(e)*850)}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xdde8ff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,depthWrite:false}));stars.renderOrder=-9;sky.add(stars);
const cloudMat=(()=>{const W=512,H=256,h=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
 /* layered noise that wraps around horizontally, so the cloud deck has no seam */
 const noise=(x,y,p)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),a=i%p,b=(i+1)%p;
  return (h(a,j)*(1-u)+h(b,j)*u)*(1-v)+(h(a,j+1)*(1-u)+h(b,j+1)*u)*v};
 const t=canvasTex(W,H,c=>{const im=c.createImageData(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let n=0,amp=.5,p=8;
   for(let o=0;o<5;o++){n+=amp*noise(x/W*p,y/H*p*1.8,p);amp*=.5;p*=2}
   const v=y/H,edge=clamp((1-v)*5,0,1)*clamp(v*3,0,1),k=(y*W+x)*4,shade=255-clamp((n-.5)*260,0,70);
   im.data.set([shade,shade,shade,clamp((n-.42)*3.2,0,1)*edge*235],k)}c.putImageData(im,0,0)});
 const m=new THREE.MeshBasicMaterial({map:t,fog:false,transparent:true,depthWrite:false,side:THREE.BackSide});
 const deck=new THREE.Mesh(new THREE.SphereGeometry(1300,32,12,0,TAU,0,Math.PI/2),m);deck.renderOrder=-8;sky.add(deck);return m})();

/* reflections: tiny generated cube map, repainted to match the sky */
const envFaces=[0,1,2,3,4,5].map(()=>{const c=document.createElement('canvas');c.width=c.height=64;return c});
const envMap=new THREE.CubeTexture(envFaces);
const css=h=>'#'+h.toString(16).padStart(6,'0');
function paintEnv(top,hor,night){envFaces.forEach((cv,i)=>{const x=cv.getContext('2d');
  if(i===2){x.fillStyle=css(top);x.fillRect(0,0,64,64)}else if(i===3){x.fillStyle='#24262b';x.fillRect(0,0,64,64)}
  else{const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,css(top));g.addColorStop(.48,css(hor));g.addColorStop(.52,'#3a3d44');g.addColorStop(1,'#16181c');x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle=night?'rgba(150,180,255,.18)':'rgba(255,255,255,.45)';x.fillRect(0,25,64,3);
   for(let k=0;k<(night?9:3);k++){x.fillStyle=night?(k%2?'#ffd98a':'#7fd0ff'):'rgba(255,255,255,.8)';x.fillRect((k*23+i*11)%58,night?22+(k*7)%10:12+k*6,night?3:14,night?5:3)}}});envMap.needsUpdate=true}

/* scenery never moves, so skip rebuilding its transforms every frame */
scene.children.forEach(o=>{if(o.isMesh){o.updateMatrix();o.matrixAutoUpdate=false}});
