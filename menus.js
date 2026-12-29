/* ---------- menus ---------- */
function overlay(html,buttons,extra){const m=$('menu');$('cockpit').classList.add('hide');m.classList.remove('hide');$('touch').classList.add('hide');$('hud').classList.add('hide');
 m.innerHTML='<div class="col">'+html+'<div class="grid"></div></div>';const g=m.querySelector('.grid');
 buttons.forEach(item=>{if(typeof item==='string'){const h=document.createElement('h3');h.textContent=item;g.appendChild(h);return}const [label,fn,cls,sub,dis]=item;const b=document.createElement('button');b.className='b '+(cls||'');b.innerHTML=label+(sub?'<small>'+sub+'</small>':'');b.disabled=!!dis;b.onclick=()=>{initAudio();beep(520);fn()};g.appendChild(b)});
 if(extra)extra(m.firstChild);m.scrollTop=0}
const head=t=>`<h2>${t}</h2><p class="sub">Level ${level()} · ${save.xp} XP · ${save.credits} credits</p>`;
function clearMenuCar(){if(menuCar){freeCar(menuCar);menuCar=null;menuCarKey=''}}
function showMenuCar(i){const key=i+':'+paintOf(i);if(key!==menuCarKey){clearMenuCar();menuCar=buildCar(CARS[i],paintOf(i));menuCarKey=key}const p=at(30,0);menuCar.root.position.set(p.x,0,p.z)}
function toMenu(){if(R&&mode==='free'&&R.earn){save.credits+=R.earn;save.xp+=R.earn;R.earn=0;persist()}
 closeEditor();state='menu';finishG.visible=gridG.visible=false;[P1,...rivals,...traffic,...cops].forEach(removeCar);P1=null;rivals=[];traffic=[];cops=[];cpGate.visible=false;traps.forEach(g=>g.visible=false);clearInput();checkRotate();showMenuCar(save.car)}
function showMain(){toMenu();const next=CAREER[save.career];
 overlay(`<h1>PROJECT <b>VELOCITY</b></h1><p class="sub">Level ${level()} · ${save.credits} credits · ${CARS[save.car].n}</p>`,[
  ['Play',()=>next?start(next,save.career):start('circuit'),'go',next?'Career: '+MODES[next].n:'Circuit Race'],
  ['Wanted List',showWanted,'go',save.beaten>=15?'Most Wanted':'Target #'+(15-save.beaten)],['Free Roam',()=>start('free')],['Career',showCareer,'',save.career+'/'+CAREER.length+' events'],['Map',()=>{S.map=(S.map+1)%3;persist();location.reload()},'',MAPS[S.map]+' (tap to change)'],['Garage',()=>showGarage(save.car)],['Challenges',showChallenges],['Settings',()=>showSettings(showMain)]])}
function showCareer(){toMenu();overlay(head('Career'),CAREER.map((m,i)=>[(i+1)+'. '+MODES[m].n,()=>start(m,i),i===save.career?'go':'',i<save.career?'Completed ✓':i===save.career?'Earn 1★ to advance':'Locked',i>save.career]).concat([['Back',showMain]]))}
function showChallenges(){toMenu();overlay(head('Challenges'),Object.keys(MODES).filter(k=>k!=='free').map(k=>{const b=save.best[k+MAPKEY];return[MODES[k].n,()=>start(k),'',MODES[k].d+' '+'★'.repeat(save.stars[k]||0)+(b?' · Best '+(k==='trial'||k==='circuit'||k==='street'?fmt(b):b):'')]}).concat([['Back',showMain]]))}
function showGarage(i){toMenu();showMenuCar(i);const c=CARS[i],st=fullStats(i),own=save.owned.includes(i),u=Object.assign({e:0,t:0,s:0,g:0,b:0,n:0,a:0},save.up[i]);
 const bar=(n,v,max,txt)=>`<div class="sub" style="margin:0">${n}: ${txt}</div><div class="bar"><i style="width:${Math.min(100,v/max*100)}%"></i></div>`;
 const list=CARS.map((_,k)=>k).filter(k=>k<5||save.owned.includes(k)||k===i),at_=list.indexOf(i);
 const btns=[['◀ Prev',()=>showGarage(list[(at_+list.length-1)%list.length])],['Next ▶',()=>showGarage(list[(at_+1)%list.length])]];
 if(!own)btns.push(['Buy '+c.price,()=>{if(save.credits>=c.price){save.credits-=c.price;save.owned.push(i);save.car=i;persist()}showGarage(i)},'go',save.credits<c.price?'Need more credits':'',save.credits<c.price]);
 else{btns.push([save.car===i?'Selected ✓':'Select',()=>{save.car=i;persist();showGarage(i)},save.car===i?'sel':'go']);
  [['e','Engine'],['t','Transmission'],['s','Suspension'],['g','Tyres'],['b','Brakes'],['n','Nitro'],['a','Aerodynamics']].forEach(([k,n])=>{const cost=[1000,2500,6000,0][u[k]];btns.push([n+' '+u[k]+'/3',()=>{if(u[k]<3&&save.credits>=cost){save.credits-=cost;u[k]++;save.up[i]=u;persist()}showGarage(i)},'',u[k]<3?'Upgrade: '+cost+' cr':'Maxed',u[k]>=3||save.credits<cost])});
  btns.push(['Paint',()=>{const cols=[c.col,0xff3b30,0x111317,0x2ecc71,0xff2d95,0xf2f4f8,0x1b4dff],k=cols.indexOf(paintOf(i));save.paint[i]=cols[(k+1)%cols.length];persist();showGarage(i)},'','Change colour'])}
 btns.push(['Back',showMain]);
 overlay(head('Garage')+`<h2>${c.n}${own?'':' 🔒'}</h2><p class="sub">${c.kind}</p>`+bar('Top speed',st.top,110,Math.round(st.top*3.6)+' km/h')+bar('Acceleration',7-st.t100,5,'0-100 in '+st.t100.toFixed(1)+' s')+bar('Grip',st.grip,13,st.grip.toFixed(1))+bar('Handling',st.turn,2.8,st.turn.toFixed(2))+bar('Braking',st.brake,50,st.brake)+bar('Weight',st.mass,1.6,Math.round(st.mass*1200)+' kg'),btns)}
function showSettings(back,keep){const y=keep?$('menu').scrollTop:0,again=()=>showSettings(back,true);
 const opt=(label,sub,fn)=>[label,()=>{fn();persist();applySettings();again()},'',sub];
 /* control settings must not touch graphics, so they skip the full re-apply */
 const ctl=(label,sub,fn)=>[label,()=>{fn();persist();applyControls();again()},'',sub];
 const touch=isTouch?[
  ctl('Steering',S.steerMode?'Steering wheel':'Arrow buttons',()=>S.steerMode=1-S.steerMode),
  ctl('Button size',S.btnSize+'%',()=>S.btnSize=S.btnSize>=130?70:S.btnSize+15),
  ctl('Button opacity',S.btnAlpha+'%',()=>S.btnAlpha=S.btnAlpha>=100?40:S.btnAlpha+20),
  ['Arrange controls',()=>openEditor(again),'','Drag buttons where you like'],
  navigator.vibrate?ctl('Vibration',S.vibrate?'On':'Off',()=>{S.vibrate=!S.vibrate;buzz(40)}):['Vibration',()=>{},'','Not supported on this device',true]]:[];
 overlay('<h2>Settings</h2>',['Controls',...touch,
  ['Tilt steering',()=>{const set=v=>{S.tilt=v;persist();again()};S.tilt?set(false):askTilt(set)},'',S.tilt?'On (buttons still work)':'Off'],
  ctl('Tilt direction',S.invert?'Inverted':'Normal',()=>S.invert=!S.invert),
  ctl('Steering sensitivity',S.sens+'%',()=>S.sens=S.sens>=140?60:S.sens+20),
  'Race',
  ctl('Rival difficulty',DIFF[S.diff].n+' (applies next race)',()=>S.diff=(S.diff+1)%3),
  'Camera',
  ctl('Camera distance',S.camDist+'%',()=>S.camDist=S.camDist>=140?80:S.camDist+20),
  ctl('Camera sensitivity',S.camSpeed+'%',()=>S.camSpeed=S.camSpeed>=160?60:S.camSpeed+20),
  ctl('Impact shake',S.shake?'On':'Off',()=>S.shake=!S.shake),
  'Graphics',
  opt('Graphics',PRE[S.preset].n,()=>S.preset=(S.preset+1)%3),
  opt('Resolution',S.scale+'%',()=>S.scale=S.scale>=100?55:S.scale+15),
  opt('Auto resolution',S.autoRes?'On: lowers detail to stay smooth':'Off',()=>S.autoRes=!S.autoRes),
  opt('Time of day',['Day','Sunset','Night','Sunrise','Dusk'][S.time],()=>S.time=(S.time+1)%5),
  opt('Changing sky',S.cycle?'On':'Off',()=>S.cycle=!S.cycle),
  opt('Weather',S.rain?'Rain':S.fog?'Fog':'Clear',()=>{if(S.rain){S.rain=false;S.fog=true}else if(S.fog)S.fog=false;else S.rain=true}),
  opt('FPS counter',S.fps?'On':'Off',()=>S.fps=!S.fps),
  'Audio',
  opt('Sound effects',S.sound?'On':'Off',()=>S.sound=!S.sound),
  opt('Music',S.music?'On':'Off',()=>S.music=!S.music),
  ['Back',back,'go']]);$('menu').scrollTop=y}
function pause(){if(state!=='drive'||R.done)return;state='paused';clearInput();const m=mode,ci=careerIdx;
 const sure=fn=>()=>wagerLive()?overlay(`<h2>Forfeit the Showdown?</h2><p class="sub">You will lose your ${CARS[save.car].n}. The entry fee is not returned.</p>`,[['Keep racing',resume,'go'],['Forfeit',fn]]):fn();
 const show=()=>overlay('<h2>Paused</h2>',[['Resume',resume,'go'],['Restart',sure(()=>start(m,ci))],['Settings',()=>showSettings(show)],['Main menu',sure(showMain)]]);show()}
function resume(){if(state!=='paused')return;state='drive';$('menu').classList.add('hide');$('hud').classList.remove('hide');if(isTouch)$('touch').classList.remove('hide');tiltBase=null;goFull();checkRotate()}
/* the rotate screen covers the menu, so a live wager is confirmed by a second tap */
$('rotq').onclick=()=>{const b=$('rotq');if(wagerLive()&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to forfeit your car';return}delete b.dataset.sure;b.textContent='Quit to menu';showMain()};
