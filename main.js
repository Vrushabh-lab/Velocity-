/* ---------- loop ---------- */
let last=performance.now(),nextT=0,acc=0,spin=0;
function loop(now){requestAnimationFrame(loop);
 const P=PRE[S.preset],gap=1000/(state==='drive'?P.fps:30);
 if(now<nextT-3||document.hidden)return;nextT+=gap;if(nextT<now)nextT=now+gap;const dt=Math.min(.1,(now-last)/1000);last=now;
 frames++;fpsT+=dt;if(fpsT>=1){$('fps').textContent=S.fps?Math.round(frames/fpsT)+' FPS'+(dyn<.99?' · RES '+Math.round(dyn*100)+'%':''):'';frames=0;fpsT=0}
 audioTick(dt);
 if(portraitBlocked()&&(state==='drive'||state==='paused'))return;
 if(state==='drive'){readInput();acc+=dt;const h=1/90;while(acc>=h){acc-=h;snapshot();physics(h);traffics(h);rules(h);if(state!=='drive')break}
  if(state==='drive'){blendFrame(acc/h);syncPlayer(dt);camUpdate(dt);hud(dt);effects(dt);dynTick(dt)}}
 else if(state==='menu'&&menuCar){spin+=dt*.3;const p=menuCar.root.position,wide=innerWidth>innerHeight;const ox=Math.sin(spin),oz=Math.cos(spin),shift=wide?5.6:0;
  cam.position.set(p.x+ox*9,3,p.z+oz*9);cam.lookAt(p.x-oz*shift,wide?.7:-.6,p.z+ox*shift);cam.fov=55;cam.updateProjectionMatrix();ambience(dt)}
 if((lodT-=dt)<=0){lodT=.3;lod()}
 renderer.render(scene,cam);unblend()}

addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();persist();if(AC)AC.suspend()}else{last=performance.now();if(AC)AC.resume()}});
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});
MODES.trial.medal=MODES.trial.medal.map(t=>Math.round(t*TIMEK));applySettings();showMain();$('load').classList.add('hide');requestAnimationFrame(loop);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
