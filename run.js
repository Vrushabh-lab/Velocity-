/* Logic tests. Run: node tests/run.js   (needs Playwright with Chromium) */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
let fails=0;const check=(name,ok,info='')=>{if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+name+(info?'  ['+info+']':''))};
(async()=>{const browser=await chromium.launch(),ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:720}});
 const serve=ctx=>ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('three.min.js'))return r.fulfill({path:path.join(__dirname,'three-stub.js')});
  const f=path.join(root,u.pathname==='/'?'index.html':u.pathname.slice(1));return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404,body:''})});
 await serve(ctx);
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' ')));
 const boot=async()=>{await page.goto('http://game.test/');await page.waitForTimeout(400)};
 await boot();check('game boots',await page.evaluate(()=>state==='menu')&&!errors.length,errors[0]);
 await page.evaluate(()=>{window.sim=sec=>{for(let i=0;i<sec*90&&state==='drive';i++){snapshot();physics(1/90);traffics(1/90);rules(1/90)}};
  window.click=t=>[...document.querySelectorAll('#menu button')].find(b=>b.firstChild.textContent===t).click()});
 const t=async(name,fn)=>{try{const r=await page.evaluate(fn);check(name,r[0],r[1])}catch(e){check(name,false,e.message.split('\n').slice(0,3).join(' '))}};
 await t('all 8 modes and 4 events run 8 s',()=>{const bad=[];for(const [m,c] of[...Object.keys(MODES).map(m=>[m]),...['drag','toll','knock','highway'].map(k=>[EMODE[k],'x:'+k])]){try{start(m,c);sim(8);syncPlayer(1/60);hud(1)}catch(e){bad.push(m+c+': '+e.message)}}showMain();return[!bad.length,bad.join('; ')]});
 const arm=()=>page.evaluate(()=>{showMain();Object.assign(save,{owned:[0,1],car:1,beaten:0,ev:[true,true,true],credits:5000,lost:[]});start('circuit','w0:3');sim(5);pause()});
 await arm();await t('Keep racing keeps the car',()=>{click('Main menu');click('Keep racing');return[state==='drive'&&save.owned.length===2]});
 await arm();await t('quitting a Showdown forfeits the car',()=>{click('Main menu');const b=[...document.querySelectorAll('#menu button')].find(b=>b.textContent==='Forfeit');if(b)b.click();return[save.owned.join()==='0'&&JSON.parse(localStorage.pv_save_v2).owned.join()==='0','owned '+save.owned]});
 await arm();await t('restarting a Showdown forfeits the car',()=>{click('Restart');const b=[...document.querySelectorAll('#menu button')].find(b=>b.textContent==='Forfeit');if(b)b.click();return[save.owned.join()==='0','owned '+save.owned]});
 await t('rain slows rivals',()=>{const run=rain=>{showMain();save.car=0;S.rain=rain;start('circuit');P1.x+=500;const s=rivals[0].s;for(let i=0;i<90*24;i++){R.count=0;R.t+=1/90;driveRival(rivals[0],1/90)}return Math.round(rivals[0].s-s)},d=run(false),w=run(true);S.rain=false;showMain();return[w<d*.97,'dry '+d+' m, wet '+w+' m']});
 await t('NEW BEST shows',()=>new Promise(res=>{save.best.trial=200;start('trial');R.count=0;R.t=90;finish();setTimeout(()=>{const ok=$('menu').textContent.includes('NEW BEST');showMain();res([ok])},1700)}));
 await t('FINAL LAP only on the last lap',()=>{start('circuit','x:knock');R.cp=8;cpNote();const a=R.msg;R.cp=16;cpNote();const b=R.msg;start('circuit');R.cp=8;cpNote();const c=R.msg;return[!a.startsWith('FINAL')&&b.startsWith('FINAL')&&c.startsWith('FINAL'),a+' / '+b]});
 await t('police lights flash',async()=>{start('police');R.count=0;const seen=new Set;for(let i=0;i<6;i++){drivePolice(1/90);seen.add(cops[0].m.lights[0].visible);await new Promise(r=>setTimeout(r,90))}return[seen.size===2]});
 await t('spike and damage penalties stack and recover',()=>{start('police');const st=P1.st,top=st.top,mu=st.mu;P1.spiked={t:7,mu,top};st.mu*=.62;st.top*=.65;playerDamage(30,P1.x+2,P1.z);const during=st.top;R.count=0;P1.spiked.t=0;policeRules(.01);return[during<top*.66&&st.top<top&&st.mu===mu,[top,during,st.top].map(v=>v.toFixed(1)).join(' / ')]});
 await t('three unit types arrive',()=>{start('police');R.count=0;PU.heat=3;for(let i=0;i<3;i++){PU.wait=0;drivePolice(1/90)}const k=[...new Set(cops.map(c=>c.type))].sort().join();return[k==='0,1,2','types '+k]});
 await t('PIT hits if ignored and can be dodged',()=>{const go=dodge=>{showMain();start('police');R.count=0;PU.heat=2;P1.h=0;P1.yr=0;P1.vx=0;P1.vz=30;const c=cops[0];c.x=P1.x+2.5;c.z=P1.z-2;pit(.01);if(dodge)P1.z+=30;pit(1);return P1.yr},a=go(false),b=go(true);return[a>2&&b===0,a.toFixed(1)+' / '+b]});
 await t('police corner and brake worse in rain',()=>{const run=rain=>{showMain();S.rain=rain;start('police');R.count=0;const c=cops[0];c.vx=Math.sin(c.h)*40;c.vz=Math.cos(c.h)*40;PU.on=false;const x=c.x,z=c.z;for(let i=0;i<90;i++)drivePolice(1/90);return Math.hypot(c.x-x,c.z-z)},d=run(false),w=run(true);S.rain=false;return[w>d+1,'braking run dry '+d.toFixed(0)+' m, wet '+w.toFixed(0)+' m']});
 await t('chase summary and records',()=>new Promise(res=>{showMain();save.prec=[0,0];start('police');R.count=0;PU.t=75;PU.kills=2;endPursuit(true);setTimeout(()=>{const s=$('menu').textContent;res([s.includes('Units wrecked 2')&&save.prec.join()==='75,2','records '+save.prec])},1700)}));
 await t('night chase with helicopter runs',()=>{showMain();S.time=2;S.rain=true;start('police');R.count=0;PU.heat=5;sim(10);const ok=!!PU&&(!PU.on||!!PU.spot);S.time=0;S.rain=false;showMain();return[ok]});
 await t('rivals, police and traffic climb ramps',()=>{const r=ramps[0],put=a=>{a.x=r.x-Math.sin(r.h)*2.5;a.z=r.z-Math.cos(r.h)*2.5;a.y=0;a.vy=0};showMain();start('police');R.count=0;const c=cops[0];put(c);c.v=c.vx=c.vz=0;c.s=nearestAny(c.x,c.z)*STEP;drivePolice(1/90);const cy=c.m.root.position.y;start('circuit');R.count=0;const a=rivals[0];put(a);a.h=r.h;a.yr=0;a.stun=0;a.vx=a.vz=a.v=0;a.s=nearestAny(a.x,a.z)*STEP;driveRival(a,1/90);const ay=a.m.root.position.y;start('street');const b=traffic[0];put(b);b.v=0;npcRamp(b,1/90);return[cy>.4&&ay>.4&&b.m.root.position.y>.4,[cy,ay,b.m.root.position.y].map(v=>v.toFixed(1)).join(' / ')]});
 await t('other cars cannot pass through obstacles',()=>{showMain();start('circuit');R.count=0;const o=[...solids.values()][0][0],a=rivals[0];Object.assign(a,{x:o.x-o.r-1.9,z:o.z,h:Math.PI/2,vx:20,vz:0,y:0,yr:0,stun:0});npcSolids(a);const d=Math.hypot(a.x-o.x,a.z-o.z);return[d>1&&a.vx<20,'moved '+d.toFixed(1)+' m out']});
 await t('side damage pulls the steering, light damage does not',()=>{const run=lv=>{showMain();start('free');R.count=0;P1.h=0;P1.vx=0;P1.vz=30;P1.dm={pts:0,lv,n:0,side:1,col:P1.m.paint.color};for(let i=0;i<90;i++){snapshot();physics(1/90)}return P1.h},a=run(1),b=run(4);return[Math.abs(a)<.01&&b>.05,a.toFixed(3)+' / '+b.toFixed(3)]});
 await t('speed, rain and gear sounds run',()=>{initAudio();showMain();S.rain=true;S.sound=true;start('free');R.count=0;P1.v=80;for(let g=0;g<4;g++){P1.g=g;audioTick(1/60);camUpdate(1/60)}S.rain=false;const ok=!!snd&&!!snd.wind&&snd.gear===3;showMain();return[ok]});
 await t('every time of day and weather applies',()=>{showMain();for(let n=0;n<5;n++)for(const [r,f] of[[0,0],[1,0],[0,1]]){S.time=n;S.rain=!!r;S.fog=!!f;applySettings()}const far=scene.fog.far;S.fog=false;applySettings();const ok=far<scene.fog.far;S.time=0;S.rain=false;applySettings();return[ok,'fog view '+Math.round(far)+' vs '+Math.round(scene.fog.far)]});
 await t('changing sky moves through the day without touching the saved setting',()=>{S.time=0;S.cycle=true;applySettings();start('free');const seen=new Set;for(let i=0;i<1300;i++){skyTick(.25);seen.add(tod)}S.cycle=false;const t0=S.time;showMain();applySettings();return[seen.size===5&&t0===0,[...seen].join()]});
 await t('losing window focus releases keys',()=>{start('free');keys.gas=1;dispatchEvent(new Event('blur'));return[!keys.gas]});
 await t('pause freezes the race',()=>new Promise(res=>{start('circuit');R.count=0;pause();const a=R.t;setTimeout(()=>{const ok=R.t===a;resume();setTimeout(()=>res([ok&&R.t>a]),500)},500)}));
 await page.evaluate(()=>showMain());await page.keyboard.press('Enter');
 await page.evaluate(()=>{start('free');R.count=0});await page.keyboard.down('KeyW');await page.waitForTimeout(1500);await page.keyboard.up('KeyW');
 await t('real game loop: holding W accelerates',()=>[P1.v>3,P1.v.toFixed(1)+' m/s']);
 for(const [name,data,want] of[['corrupted save uses backup',{pv_save_v2:'{bad',pv_save_v2_bak:'{"v":2,"credits":777}'},777],['old v1 save is read',{pv_save_v1:'{"credits":4321}'},4321],['garbage save still boots',{pv_save_v2:'[1,2',pv_save_v2_bak:'null'},1500]]){
  const c=await browser.newContext({serviceWorkers:'block'});await serve(c);await c.addInitScript(d=>Object.assign(localStorage,d),data);
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('http://game.test/');await p.waitForTimeout(400);
  const got=await p.evaluate(()=>save.credits);check(name,got===want,'credits '+got);await c.close()}
 {const c=await browser.newContext({serviceWorkers:'block'});await serve(c);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('http://game.test/');await p.waitForTimeout(400);
  const base=await p.evaluate(()=>path.len);
  await p.evaluate(()=>[...document.querySelectorAll('#menu button')].find(b=>b.firstChild.textContent==='Map').click());await p.waitForTimeout(900);
  const r=await p.evaluate(()=>{const bad=[];for(const m of Object.keys(MODES)){try{start(m);for(let i=0;i<720&&state==='drive';i++){snapshot();physics(1/90);traffics(1/90);rules(1/90)}}catch(e){bad.push(m+' '+e.message)}}
   let close=0;for(let i=0;i<N;i++)for(let j=i+40;j<N;j++)if(j-i<N-40&&Math.hypot(path[i].x-path[j].x,path[i].z-path[j].z)<2*HW+6)close++;
   let blocked=0;for(const l of solids.values())for(const o of l)if(nearest(o.x,o.z).d<HW-.5+o.r*(o.box?1:0))blocked++;
   start('circuit');R.count=0;P1.x+=2000;const a=rivals[0],s=a.s;for(let i=0;i<90*150;i++){R.t+=1/90;driveRival(a,1/90)}return{medal:MODES.trial.medal,target:goalText('trial',5),map:S.map,len:path.len,bad,close,blocked,lap:(a.s-s)/path.len}});
  check('city map: selector and all modes',r.map===1&&!r.bad.length,r.bad.join('; '));check('city road does not cross itself',!r.close,r.close+' close pairs');check('city road has no obstacles on it',!r.blocked,r.blocked+' blocked');check('a rival can lap the city',r.lap>1,r.lap.toFixed(1)+' laps in 150 s');
  check('city lap targets scale with length',r.medal[0]>116&&r.medal[0]<145,r.medal.join('/')+', '+r.target);await c.close()}
 {const c=await browser.newContext({serviceWorkers:'block'});await serve(c);await c.addInitScript(()=>{if(!localStorage.pv_save_v2)localStorage.pv_save_v2=JSON.stringify({v:2,set:{map:2}})});const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('http://game.test/');await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{const seen=new Set(Object.keys(NODES).filter(n=>NODES[n][2]));for(let k=0;k<40;k++)for(const [a,b] of EDGES){if(seen.has(a))seen.add(b);if(seen.has(b))seen.add(a)}
   let off=0,blocked=[];for(const rd of roads)for(const q of rd.pts)if(roadDist(q.x,q.z)>HW+.5)off++;
   for(const l of solids.values())for(const o of l)if(roadDist(o.x,o.z)<HW-.3+(o.box?o.r*.9:o.r*.5))blocked.push(Math.round(o.x)+','+Math.round(o.z));
   let close=0;for(let i=0;i<N;i++)for(let j=i+40;j<N;j++)if(j-i<N-40&&Math.hypot(path[i].x-path[j].x,path[i].z-path[j].z)<2*HW+6)close++;
   start('free');R.count=0;for(let i=0;i<450;i++){snapshot();keys.gas=1;readInput();physics(1/90);traffics(1/90);rules(1/90)}keys.gas=0;const v=P1.v;
   start('free');const d=[];for(const [x,z] of[[0,-810],[750,-870],[900,-200],[0,0]]){P1.x=x;P1.z=z;P1.y=0;physics(1/90);d.push(district(P1.x,P1.z)+(Math.abs(P1.x-x)<3&&Math.abs(P1.z-z)<3?'':' clamped'))}
   return{d,map:S.map,lost:Object.keys(NODES).filter(n=>!seen.has(n)),off,blocked,close,v,roads:roads.length}});
  check('Elmridge loads and drives',r.map===2&&r.v>5,r.roads+' side roads, map '+r.map+', speed '+r.v);check('every junction connects to the main road',!r.lost.length,r.lost.join());check('no gaps along side roads',!r.off,r.off+'');check('nothing solid stands on a road',!r.blocked.length,r.blocked.slice(0,6).join(' | '));check('Elmridge main loop does not cross itself',!r.close,r.close+'');check('all four districts are reachable ground',new Set(r.d).size===4&&!r.d.join().includes('clamped'),r.d.join());await c.close()}
 check('no uncaught errors',!errors.length,errors.slice(0,3).join('; '));
 await browser.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
