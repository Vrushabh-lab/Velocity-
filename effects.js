/* ---------- particles ---------- */
const puffTex=canvasTex(32,32,c=>{const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,32)});
const pool=[];for(let i=0;i<80;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);pool.push({s,life:0,max:.8,size:1,op:1})}
let pi=0;function puff(x,y,z,col,size,life,op){const p=pool[pi=(pi+1)%PRE[S.preset].parts];p.life=p.max=life||.8;p.size=size||1;p.op=op||.8;p.s.material.color.set(col||0xe6e6eb);p.s.material.opacity=p.op;p.s.scale.setScalar(p.size*.8);p.s.material.rotation=Math.random()*6.28;p.s.visible=true;p.s.position.set(x+(Math.random()-.5)*.4,y,z+(Math.random()-.5)*.4)}
const sparks=[],sparkGeo=new THREE.BoxGeometry(.09,.09,.45),sparkMat=new THREE.MeshBasicMaterial(additive({color:0xffb23a}));
for(let i=0;i<96;i++){const m=new THREE.Mesh(sparkGeo,sparkMat);m.visible=false;scene.add(m);sparks.push({m,life:0,vx:0,vy:0,vz:0})}
let ki=0;function spark(x,y,z){for(let n=0;n<4;n++){const k=sparks[ki=(ki+1)%sparks.length];k.life=.35;k.m.visible=true;k.m.position.set(x,y,z);k.vx=(Math.random()-.5)*14;k.vy=2+Math.random()*6;k.vz=(Math.random()-.5)*14;k.m.rotation.y=Math.atan2(k.vx,k.vz);k.m.scale.z=.7+Math.random()*1.6}}
/* orange pop from the exhaust on an upshift */
const popGlow=new THREE.Sprite(new THREE.SpriteMaterial(additive({map:glowTex,color:0xff8a2a})));popGlow.visible=false;popGlow.scale.setScalar(1.3);scene.add(popGlow);
const flashSprite=new THREE.Sprite(new THREE.SpriteMaterial(additive({map:glowTex,color:0xffcf7a})));flashSprite.visible=false;scene.add(flashSprite);let flashT=0;
function crashFlash(x,y,z,v){flashT=.16;flashSprite.position.set(x,y,z);flashSprite.scale.setScalar(clamp(v*.18,1,5));flashSprite.visible=true}

/* tyre marks: a fixed ring of quads that is reused, so memory never grows */
const SKIDS=700,skidPos=new Float32Array(SKIDS*18),skidGeo=new THREE.BufferGeometry();
skidGeo.setAttribute('position',new THREE.BufferAttribute(skidPos,3).setUsage(THREE.DynamicDrawUsage));
const skids=new THREE.Mesh(skidGeo,new THREE.MeshBasicMaterial({color:0x050506,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4}));skids.frustumCulled=false;scene.add(skids);
let skidI=0;const skidLast=[null,null];
function skid(w,x,z,h){const p=skidLast[w],half=.17,cx=Math.cos(h)*half,cz=-Math.sin(h)*half,cur={ax:x-cx,az:z-cz,bx:x+cx,bz:z+cz,x,z};
 if(!p){skidLast[w]=cur;return}const d=Math.hypot(x-p.x,z-p.z);if(d<.6)return;
 if(d<5){const y=.115;skidPos.set([p.ax,y,p.az,p.bx,y,p.bz,cur.ax,y,cur.az,p.bx,y,p.bz,cur.bx,y,cur.bz,cur.ax,y,cur.az],skidI*18);skidI=(skidI+1)%SKIDS;skidGeo.attributes.position.needsUpdate=true}
 skidLast[w]=cur}
function clearSkids(){skidPos.fill(0);skidI=0;skidLast[0]=skidLast[1]=null;skidGeo.attributes.position.needsUpdate=true}

/* ---------- rain ---------- */
const DROPS=900,rainGeo=new THREE.BufferGeometry(),rainPos=new Float32Array(DROPS*6);
for(let i=0;i<DROPS;i++){const x=rnd()*60-30,y=rnd()*25,z=rnd()*60-30;rainPos.set([x,y,z,x+.08,y+.9,z],i*6)}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3).setUsage(THREE.DynamicDrawUsage));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xbcd4ff,transparent:true,opacity:.45,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);

/* ---------- settings ---------- */
/* adaptive resolution: watch the frame rate in 2 s windows, drop quickly and recover slowly */
let dyn=1,dynMax=1,dynT=0,dynN=0,dynGood=0,dynWait=1,dynRose=false,dynTold=false;
function dynReset(){dyn=dynMax=1;dynT=dynN=dynGood=0;dynWait=1;dynRose=false}
function dynTick(dt){if(!S.autoRes||dt>=.1&&!dynN)return;dynT+=dt;dynN++;if(dynT<2)return;
 const fps=dynN/dynT,target=PRE[S.preset].fps;dynT=dynN=0;if(dynWait){dynWait--;return}
 if(fps<target*.85){dynGood=0;if(dyn>.61){if(dynRose)dynMax=dyn-.1;dyn=Math.max(.6,dyn-(fps<target*.6?.2:.1));resize()}
   else if(!dynTold&&S.preset>0&&fps<target*.7){dynTold=true;flash('TIP: TRY BATTERY SAVER GRAPHICS',2.5)}}
 else if(fps>target*.93&&++dynGood>=4&&dyn<dynMax-.01){dynGood=0;dyn=Math.min(dynMax,dyn+.1);dynRose=true;resize();return}
 dynRose=false}
function resize(){const P=PRE[S.preset],w=innerWidth,h=innerHeight;
 let pr=Math.min(devicePixelRatio||1,P.pr)*S.scale/100;pr=Math.min(pr,Math.sqrt(2.1e6/(w*h)));pr=Math.max(.4,pr*dyn);
 renderer.setPixelRatio(pr);renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();checkRotate()}
/* wet asphalt mirrors the sky at glancing angles, more strongly in the puddles */
roadWet.specularMap=tiled(canvasTex(256,256,(c,w,h)=>{c.fillStyle='#555';c.fillRect(0,0,w,h);for(let i=0;i<26;i++){const x=rnd()*w,y=rnd()*h,r=10+rnd()*34,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.6,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}}));
Object.assign(roadWet,{envMap,reflectivity:.42,combine:THREE.MixOperation});roadWet.shininess=110;lacquer(roadWet);
/* drops bursting on the road around the car */
const splashGeo=new THREE.BufferGeometry(),splashPos=new Float32Array(220*3);splashGeo.setAttribute('position',new THREE.BufferAttribute(splashPos,3).setUsage(THREE.DynamicDrawUsage));
const splash=new THREE.Points(splashGeo,new THREE.PointsMaterial({color:0xcfe0ff,size:.11,transparent:true,opacity:.7,depthWrite:false}));splash.frustumCulled=false;scene.add(splash);
/* 0 day, 1 sunset, 2 night, 3 sunrise, 4 dusk: top and horizon colours for clear and rain, light strengths, sun or moon */
const SKY=[{top:0x5b7492,hor:0xbcc0bc,rt:0x4d5763,rh:0x858e96,h:.66,s:.96,w:.08,orb:0xfff0cc,at:[-260,330,520],os:150,cl:0xd5d8da,sc:0xffdfb0,hc:0xb8c8dc},
 {top:0x3a3f86,hor:0xffa564,rt:0x39384f,rh:0x93706a,h:.62,s:.72,w:.5,orb:0xffb45a,at:[-620,95,260],os:240,cl:0xffc7a8,sc:0xffb070,hc:0xffd6c0},
 {top:0x040714,hor:0x1d2850,rt:0x0b0f1c,rh:0x222a3e,h:.56,s:.28,w:1,orb:0xcfdcff,at:[300,390,480],os:90,cl:0x2b3454,sc:0x9fb8ff,hc:0x8ea4e0},
 {top:0x5a78c0,hor:0xffc9a0,rt:0x4a5068,rh:0x8f8890,h:.68,s:.6,w:.35,orb:0xffd9a0,at:[620,110,200],os:210,cl:0xffe0d0,sc:0xffc890,hc:0xe8dcf0},
 {top:0x1b2250,hor:0x8a5a86,rt:0x1d2033,rh:0x54485e,h:.58,s:.45,w:.8,orb:0xff9a70,at:[-660,45,200],os:200,cl:0x8a6a90,sc:0xd08ab0,hc:0xb0a0d8}];
const CYCLE=[0,1,4,2,3],HOLD=40,FADE=20;
let tod=0,skyClock=0,skyStep=0;
/* paint the sky part-way (k) from one time of day to another */
function paintSky(A,B,k,env){const P=PRE[S.preset],fog=S.fog&&!S.rain,T=k<.5?A:B,night=T===SKY[2],wet=S.rain;
 const mix=(a,b)=>new THREE.Color(a).lerp(new THREE.Color(b),k).getHex(),num=(a,b)=>a+(b-a)*k;
 let top=mix(wet?A.rt:A.top,wet?B.rt:B.top),hor=mix(wet?A.rh:A.hor,wet?B.rh:B.hor);
 if(fog){const grey=night?0x2a3040:0xb7bec6;hor=new THREE.Color(hor).lerp(new THREE.Color(grey),.75).getHex();top=new THREE.Color(top).lerp(new THREE.Color(grey),.55).getHex()}
 /* Open City daytime haze: olive above, dusty gold at the horizon */
 const haze=TOWN&&!night,tint=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t).getHex();
 if(haze){const t=wet||fog?.25:.6;top=tint(top,0x6f7a5e,t);hor=tint(hor,0xcbbd85,t)}
 paintDome(top,hor);if(env)paintEnv(top,hor,night);
 scene.background=new THREE.Color(hor);scene.fog.color.set(hor);scene.fog.near=P.far*(fog?.04:wet?.08:.16);scene.fog.far=P.far*(fog?.4:wet?.75:1);
 const s=num(A.s,B.s),w=num(A.w,B.w);
 hemi.intensity=num(A.h,B.h);hemi.color.set(mix(A.hc,B.hc));sun.intensity=wet||fog?s*.5:s;sun.color.set(mix(A.sc,B.sc));
 if(haze){sun.color.lerp(new THREE.Color(0xffd58a),.45);hemi.color.lerp(new THREE.Color(0xd8d2a0),.4);scene.fog.near*=.6;scene.fog.far*=.9}
 bMat.emissiveIntensity=wet||fog?Math.max(.35,w):w;
 orb.material.color.set(T.orb);orb.position.set(...T.at);orb.scale.setScalar(T.os*.7);orb.visible=!wet&&!fog;stars.visible=night&&!wet&&!fog;
 cloudMat.color.set(wet?(night?0x252b3a:0x6d7683):T.cl);cloudMat.opacity=night&&!wet?.35:1;
 /* lamps and headlights */
 const t=SKY.indexOf(T),dim=night||wet||fog,on=t>0||wet||fog;lampMat.color.set(on?0xfff0c8:0x8a929e);haloMat.visible=on;haloMat.opacity=night?.6:.25;
 poolMat.visible=t>0;poolMat.opacity=night?.3:.12;coneMat.visible=night;streakMat.visible=on&&(wet||night);streakMat.opacity=wet?(night?.75:.3):.12;beamMat.visible=dim;beamMat.opacity=night?.55:.25}
/* "changing sky": each time of day holds, then fades into the next while you drive */
function skyTick(dt){if(!S.cycle||state!=='drive')return;skyClock+=dt;if((skyStep-=dt)>0)return;skyStep=.25;
 const span=HOLD+FADE,i=(CYCLE.indexOf(S.time)+Math.floor(skyClock/span))%5,k=clamp((skyClock%span-HOLD)/FADE,0,1),a=CYCLE[i],b=CYCLE[(i+1)%5],now=k<.5?a:b;
 const changed=now!==tod;tod=now;paintSky(SKY[a],SKY[b],k,changed)}
function applySettings(){const P=PRE[S.preset],sh=P.shadow>0;dynReset();applyControls();
 renderer.shadowMap.enabled=sh;sun.castShadow=sh;if(sh)sun.shadow.mapSize.set(P.shadow,P.shadow);
 scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
 cam.far=Math.max(P.far+600,1500);
 tod=S.time;skyClock=0;paintSky(SKY[tod],SKY[tod],0,true);
 roadMeshes.forEach(m=>m.material=S.rain?roadWet:roadDry);roadWet.reflectivity=SKY[tod]===SKY[2]?.24:.3;if(S.rain)roadWet.color.set(SKY[tod]===SKY[2]?0x262b36:0x343a46);
 rain.visible=splash.visible=S.rain;rainGeo.setDrawRange(0,P.rain*2);
 /* battery saver keeps a flat sky and untextured ground */
 const rich=S.preset>0;
 /* cinematic grade; skipped on Low to save frame time */
 $('gl').style.filter=rich?'saturate(.76) contrast(1.13) sepia(.1) brightness(.98)':'';$('grade').hidden=!rich;
dome.visible=rich;groundMesh.material.map=rich?grainTex:null;
 chunks.forEach(c=>c.m.count=c.detail?Math.ceil(c.full*P.dens):c.full);
 pool.forEach(p=>p.s.visible=false);resize()}
