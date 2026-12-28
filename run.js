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
 const t=async(name,fn)=>{try{const r=await page.evaluate(fn);check(name,r[0],r[1])}catch(e){check(name,false,e.message.split('\n')[0])}};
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
 await t('losing window focus releases keys',()=>{start('free');keys.gas=1;dispatchEvent(new Event('blur'));return[!keys.gas]});
 await t('pause freezes the race',()=>new Promise(res=>{start('circuit');R.count=0;pause();const a=R.t;setTimeout(()=>{const ok=R.t===a;resume();setTimeout(()=>res([ok&&R.t>a]),500)},500)}));
 await page.evaluate(()=>showMain());await page.keyboard.press('Enter');
 await page.evaluate(()=>{start('free');R.count=0});await page.keyboard.down('KeyW');await page.waitForTimeout(1500);await page.keyboard.up('KeyW');
 await t('real game loop: holding W accelerates',()=>[P1.v>3,P1.v.toFixed(1)+' m/s']);
 for(const [name,data,want] of[['corrupted save uses backup',{pv_save_v2:'{bad',pv_save_v2_bak:'{"v":2,"credits":777}'},777],['old v1 save is read',{pv_save_v1:'{"credits":4321}'},4321],['garbage save still boots',{pv_save_v2:'[1,2',pv_save_v2_bak:'null'},1500]]){
  const c=await browser.newContext({serviceWorkers:'block'});await serve(c);await c.addInitScript(d=>Object.assign(localStorage,d),data);
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('http://game.test/');await p.waitForTimeout(400);
  const got=await p.evaluate(()=>save.credits);check(name,got===want,'credits '+got);await c.close()}
 check('no uncaught errors',!errors.length,errors.slice(0,3).join('; '));
 await browser.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
