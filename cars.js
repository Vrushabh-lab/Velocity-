/* ---------- car models ---------- */
/* one side profile per car: [lower body, glasshouse] as [length, height] points */
const PROFILES=[
 [[[2.22,.36],[2.3,.55],[2.05,.72],[1.0,.88],[-1.1,.96],[-2.05,.98],[-2.28,.86],[-2.24,.36]],[[1.0,.86],[.2,1.34],[-.75,1.34],[-1.65,.94]]],
 [[[2.36,.34],[2.4,.76],[2.2,.88],[.8,.96],[-1.5,1.04],[-2.25,1.02],[-2.34,.88],[-2.3,.34]],[[.62,.94],[.08,1.38],[-1.0,1.37],[-1.85,1.0]]],
 [[[2.3,.3],[2.38,.46],[1.9,.66],[.95,.8],[-.9,.9],[-2.1,.94],[-2.26,.8],[-2.22,.32]],[[1.12,.78],[.18,1.24],[-.55,1.23],[-1.5,.9]]],
 [[[2.38,.28],[2.45,.42],[2.0,.6],[1.2,.74],[-.6,.92],[-2.15,1.02],[-2.34,.9],[-2.28,.32]],[[1.35,.72],[.3,1.17],[-.45,1.16],[-1.75,.94]]],
 [[[2.45,.26],[2.52,.36],[2.05,.54],[1.35,.72],[.4,.74],[-.7,.88],[-1.6,1.02],[-2.3,.96],[-2.34,.32]],[[1.3,.7],[.35,1.15],[-.35,1.15],[-2.0,.98]]]];
const shared=o=>{o.userData.shared=true;return o};
/* wheel: rounded tyre, dished rim, five twin spokes and a brake disc in one mesh */
const wheelGeo=shared((()=>{const tyre=new THREE.LatheGeometry([[.27,-.18],[.37,-.19],[.42,-.13],[.43,0],[.42,.13],[.37,.19],[.27,.18]].map(p=>new THREE.Vector2(p[0],p[1])),28).rotateZ(Math.PI/2);
 const parts=[[tyre,0x141416]];
 for(const s of[-1,1]){const face=s*.185;parts.push([new THREE.TorusGeometry(.275,.032,8,28).rotateY(Math.PI/2).translate(face,0,0),0xdfe4ec]);
  parts.push([new THREE.CircleGeometry(.27,18).rotateY(s*Math.PI/2).translate(s*.05,0,0),0x2a2d33]);parts.push([new THREE.CircleGeometry(.2,14).rotateY(s*Math.PI/2).translate(s*.07,0,0),0x767b83]);
  parts.push([box(.03,.1,.17,s*.09,.02,-.17),0xb3201a]);
  for(let i=0;i<5;i++)for(const d of[-.035,.035])parts.push([box(.04,.25,.038,face-s*.015,.14,d).rotateX(i*TAU/5),0xc9cfd8]);
  parts.push([new THREE.CylinderGeometry(.075,.075,.05,10).rotateZ(Math.PI/2).translate(face,0,0),0xdfe4ec])}
 return merge(parts)})());
const wheelMat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x333333});
const glassMat=new THREE.MeshPhongMaterial({color:0x0b1522,shininess:140,specular:0xaaaaaa,envMap,reflectivity:.55,combine:THREE.MixOperation});lacquer(glassMat);
const darkMat=new THREE.MeshPhongMaterial({color:0x101216,shininess:25,specular:0x222222}),chromeMat=new THREE.MeshPhongMaterial({color:0xaab2bd,shininess:120,specular:0xffffff,envMap,reflectivity:.6,combine:THREE.MixOperation});
const headMat=new THREE.MeshBasicMaterial({color:0xfff6d0}),whiteMat=mat(0xf4f5f7);
const flameMat=new THREE.MeshBasicMaterial(additive({color:0x2f8cff,opacity:.75})),coreMat=new THREE.MeshBasicMaterial(additive({color:0xdff4ff,opacity:.95}));
const flameGeo=shared(new THREE.ConeGeometry(.17,1.5,8,1,true).rotateX(-Math.PI/2).translate(0,0,-.75)),coreGeo=shared(new THREE.ConeGeometry(.08,.8,8,1,true).rotateX(-Math.PI/2).translate(0,0,-.4));
const shadowTex=canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.65)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});
const blobMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
/* headlight pattern on the road, switched on for night and rain */
const beamTex=canvasTex(128,256,c=>{for(const x of[40,88]){const g=c.createRadialGradient(x,190,4,x,150,120);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');c.save();c.beginPath();c.moveTo(x-8,256);c.lineTo(x-42,0);c.lineTo(x+42,0);c.lineTo(x+8,256);c.clip();c.fillStyle=g;c.fillRect(0,0,128,256);c.restore()}});
const beamMat=new THREE.MeshBasicMaterial(additive({map:beamTex,color:0xfff0cc,polygonOffset:true,polygonOffsetFactor:-3}));
const beamGeo=shared(new THREE.PlaneGeometry(9,18).rotateX(-Math.PI/2).translate(0,0,11));

/* soften hard corners of a side profile, keeping its end points */
function round(p){return p.flatMap((a,i)=>i&&i<p.length-1?[p[i-1],p[i+1]].map(n=>[a[0]+(n[0]-a[0])*.18,a[1]+(n[1]-a[1])*.18]):[a])}
/* blend normals across shallow angles so curved panels shade smoothly, keeping real creases sharp */
function smooth(g){const p=g.attributes.position,n=g.attributes.normal,m=new Map(),v=i=>new THREE.Vector3().fromBufferAttribute(n,i),src=[];
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(a=>a.toFixed(3)).join();if(!m.has(k))m.set(k,[]);m.get(k).push(i);src.push(v(i))}
 for(const ids of m.values())for(const i of ids){const s=new THREE.Vector3();for(const j of ids)if(src[i].dot(src[j])>.72)s.add(src[j]);s.normalize();n.setXYZ(i,s.x,s.y,s.z)}return g}
/* reflections strengthen at glancing angles, like lacquer */
function lacquer(m){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <envmap_fragment>','specularStrength*=.55+2.4*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);\n#include <envmap_fragment>')};return m}
/* side view outline pushed out to the car width, with optional wheel arches */
function extrude(pts,w,arches){const sh=new THREE.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1]));
 if(arches)for(const z of[-1.45,1.45]){const y=pts[pts.length-1][1];sh.lineTo(z-.55,y);sh.lineTo(z-.55,.42);sh.absarc(z,.42,.55,Math.PI,0,true);sh.lineTo(z+.55,pts[0][1])}
 const g=new THREE.ExtrudeGeometry(sh,{depth:w-.16,bevelEnabled:true,bevelSize:.07,bevelThickness:.08,bevelSegments:4,curveSegments:14});g.translate(0,0,-(w-.16)/2);g.rotateY(-Math.PI/2);return g}
/* narrow the nose and tail, and lean the glass inwards */
function shape(g,belt,lean,nose){const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i);const y=p.getY(i),z=p.getZ(i);
  x*=1-nose*clamp((Math.abs(z)-1.75)/.75,0,1);if(y>belt)x*=1-(y-belt)*lean;p.setX(i,x)}g.computeVertexNormals();return smooth(g)}
const carGeos=new Map();
function carGeometry(c){const key=c.prof+':'+c.w;if(carGeos.has(key))return carGeos.get(key);
 const k=c.prof,w=c.w,[low,cab]=PROFILES[k],front=low[1][0],rear=low[low.length-2][0],roofY=cab[1][1];
 const paint=[[shape(extrude(round(low),w,true),.62,.2,.16)]],glass=[[shape(extrude(round(cab),w-.34),.9,.42,0)]],dark=[],head=[],tail=[],chrome=[];
 /* roof skin and pillars in body colour */
 const a=cab[1],b=cab[2];paint.push([shape(extrude([[a[0]+.04,a[1]-.05],[a[0]-.05,a[1]+.04],[b[0],b[1]+.04],[b[0]-.1,b[1]-.05]],w-.3),.9,.42,0)]);
 paint.push([shape(extrude([[-.3,.9],[-.38,roofY],[-.52,roofY],[-.56,.9]],w-.32),.9,.42,0)]);
 for(const s of[-1,1]){paint.push([box(.26,.13,.2,s*(w/2+.06),1.02,cab[0][0]-.28)]);dark.push([box(.14,.05,.08,s*(w/2-.06),.96,cab[0][0]-.28)]);
  dark.push([box(.14,.15,1.75,s*(w/2-.05),.34,0)]);
  for(const z of[-1.45,1.45])(k===1?dark:paint).push([new THREE.TorusGeometry(.56,.055,4,12,Math.PI).rotateY(Math.PI/2).translate(s*(w/2-.02),.42,z)]);
  head.push([box(k===4?.6:.42,k===1?.16:k===4?.06:.1,.12,s*w*.27,low[1][1]-.03,front-.01)]);
  tail.push([box(k===1?.3:w*.36,k===1?.18:.09,.1,s*w*.24,.76,rear-.06)]);
  dark.push([box((k===4?.6:.42)+.08,(k===1?.16:k===4?.06:.1)+.07,.1,s*w*.27,low[1][1]-.03,front-.04)]);
  dark.push([box((k===1?.3:w*.36)+.07,(k===1?.18:.09)+.07,.08,s*w*.24,.76,rear-.04)]);
  chrome.push([new THREE.CylinderGeometry(.1,.1,.22,10).rotateX(Math.PI/2).translate(s*(k===2?.18:.55),.45,-2.33)]);
  dark.push([new THREE.CircleGeometry(.07,10).rotateY(Math.PI).translate(s*(k===2?.18:.55),.45,-2.445)])}
 dark.push([box(w*.6,.2,.12,0,.42,low[0][0]+.04)],[box(w*.92,.07,.4,0,.27,low[0][0]-.14)],[box(w*.8,.2,.3,0,.36,-2.18)],[box(w-.5,.16,4.0,0,.36,0)]);
 for(const x of[-.45,-.15,.15,.45])dark.push([box(.05,.18,.3,x,.33,-2.27)]);
 chrome.push([box(.5,.14,.04,0,.6,rear-.07)],[box(w*.5,.03,.05,0,.46,low[0][0]+.1)]);
 if(k===1){dark.push([box(.7,.11,.9,0,.99,1.45)]);paint.push([box(w*.86,.08,.28,0,1.12,-2.15)]);tail.push([box(w*.2,.05,.1,0,.76,rear-.06)])}
 if(k===2){for(const s of[-.55,.55])dark.push([box(.07,.34,.16,s,1.04,-2.05)]);dark.push([box(w+.02,.07,.46,0,1.22,-2.08)]);for(const s of[-1,1])dark.push([box(.06,.22,.5,s*(w/2),1.18,-2.08)])}
 if(k===3){paint.push([box(w*.9,.07,.3,0,1.08,-2.14)]);for(const y of[1.0,1.06,1.11])dark.push([box(w*.45,.025,.22,0,y,-1.35-(y-1)*2.6)]);for(const s of[-1,1])dark.push([box(.08,.24,.62,s*(w/2+.01),.7,-.62)])}
 if(k===4){dark.push([box(.06,.34,1.2,0,1.12,-1.45)],[box(w+.04,.06,.42,0,1.24,-2.16)],[box(w*.5,.07,1.0,0,.66,1.55)]);for(const s of[-.6,.6])dark.push([box(.07,.3,.2,s,1.1,-2.12)]);for(const s of[-1,1])dark.push([box(.08,.3,.8,s*(w/2+.01),.66,-.65)])}
 const out={paint:shared(merge(paint)),glass:shared(merge(glass)),dark:shared(merge(dark)),head:shared(merge(head)),tail:shared(merge(tail)),chrome:shared(merge(chrome)),rear:rear-.12};
 carGeos.set(key,out);return out}
function buildCar(c,color,police){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const paint=lacquer(new THREE.MeshPhongMaterial({color,shininess:220,specular:0xbbbbbb,envMap,reflectivity:.34,combine:THREE.MixOperation}));
 const tail=new THREE.MeshBasicMaterial({color:0x9a1010});
 const add=(geo,m,x,y,z,p)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);(p||body).add(o);return o};
 const G=carGeometry(c);
 const parts=[[G.paint,paint,1],[G.glass,glassMat,1],[G.dark,darkMat,1],[G.head,headMat],[G.tail,tail],[G.chrome,chromeMat]].map(([g,m,shadow])=>{const o=add(g,m);o.castShadow=!!shadow;return o});
 const wheels=[],front=[];
 for(const [x,z] of[[-1,1.45],[1,1.45],[-1,-1.45],[1,-1.45]]){const pivot=new THREE.Group(),spin=new THREE.Group();pivot.position.set(x*(c.w/2-.06),.43,z);pivot.add(spin);add(wheelGeo,wheelMat,0,0,0,spin).castShadow=true;root.add(pivot);wheels.push(spin);if(z>0)front.push(pivot)}
 const ex=c.prof===2?.18:.55;
 const flames=[-ex,ex].map(x=>{const f=new THREE.Group();add(flameGeo,flameMat,0,0,0,f);add(coreGeo,coreMat,0,0,0,f);f.position.set(x,.45,-2.44);f.visible=false;body.add(f);return f});
 /* brake glow behind the tail lights */
 const glow=[-1,1].map(s=>{const o=new THREE.Sprite(new THREE.SpriteMaterial(additive({map:glowTex,color:0xff2a1a,opacity:.8})));o.position.set(s*c.w*.26,.76,G.rear);o.scale.set(.9,.55,1);o.visible=false;body.add(o);return o});
 let braking=false;const setBrake=on=>{if(on===braking)return;braking=on;tail.color.set(on?0xff3525:0x9a1010);glow.forEach(o=>o.visible=on)};
 let lights=null;if(police){for(const s of[-1,1])add(box(.04,.36,1.3,s*(c.w/2+.015),.68,-.1),whiteMat);add(box(1.1,.07,.34,0,c.prof===1?1.46:1.42,-.5),darkMat);
  lights=[add(box(.46,.17,.3),new THREE.MeshBasicMaterial({color:0xff0000}),-.3,1.54,-.5),add(box(.46,.17,.3),new THREE.MeshBasicMaterial({color:0x0044ff}),.3,1.54,-.5)]}
 const beam=add(beamGeo,beamMat,0,.14,0,root);
 const blob=new THREE.Mesh(new THREE.PlaneGeometry(c.w*1.55,5.8),blobMat);blob.rotation.x=-Math.PI/2;blob.position.y=.12;root.add(blob);
 scene.add(root);return{root,body,wheels,front,flames,lights,blob,paint,tail,glow,setBrake,beam,trim:[parts[2],parts[5]],lamps:[parts[3],parts[4]]}}
