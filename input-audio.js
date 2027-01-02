/* ---------- audio ---------- */
let AC=null,snd=null,noiseBuf,musicT=0,step=0;
function initAudio(){if(AC){if(AC.state!=='running')AC.resume();return}
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C();
 noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const gain=()=>{const g=AC.createGain();g.gain.value=0;g.connect(AC.destination);return g};
 const eg=gain(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;lp.connect(eg);
 const osc=['sawtooth','square'].map(t=>{const o=AC.createOscillator();o.type=t;o.connect(lp);o.start();return o});
 const noise=(type,f)=>{const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=6;const g=gain();s.connect(fl);fl.connect(g);s.start();return g};
 snd={eg,lp,osc,nitro:noise('lowpass',1400),screech:noise('bandpass',2300),wind:noise('lowpass',700),rain:noise('highpass',3500),gear:0,siren:(()=>{const o=AC.createOscillator(),g=gain();o.connect(g);o.start();return{o,g}})()}}
function tone(f,dur,vol,type){const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur)}
const beep=f=>{if(AC&&S.sound)tone(f,.18,.12,'square')};
function thud(v){if(!AC||!S.sound)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=noiseBuf;f.type='lowpass';f.frequency.value=500;g.gain.setValueAtTime(clamp(v/30,.08,.5),t);g.gain.exponentialRampToValueAtTime(.001,t+.3);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+.3)}
function audioTick(dt){if(!AC||!snd)return;const t=AC.currentTime,set=(p,v)=>p.setTargetAtTime(v,t,.05),on=S.sound&&state==='drive'&&!!P1&&!portraitBlocked();
 const f=on?45+P1.rpm*130:50;snd.osc[0].frequency.setTargetAtTime(f,t,.05);snd.osc[1].frequency.setTargetAtTime(f*.503,t,.05);
 set(snd.lp.frequency,500+(on?P1.rpm*1400:0));set(snd.eg.gain,on?.05+(input.gas?.04:0):0);
 set(snd.wind.gain,on?clamp((Math.abs(P1.v||0)-30)/60,0,1)*.09:0);set(snd.rain.gain,on&&S.rain?.03:0);
 if(on&&P1.g!==snd.gear){if(R.count<=0)tone(P1.g>snd.gear?85:120,.08,.03,'square');snd.gear=P1.g}
 set(snd.nitro.gain,on&&P1.boost?.22:0);set(snd.screech.gain,on&&(P1.drift||P1.slip>9)&&P1.slip>5&&above(P1)<.1?Math.min(.12,P1.slip*.007):0);
 const siren=on&&!!PU&&PU.on;const near=siren?Math.min(150,...cops.filter(c=>!c.out).map(c=>Math.hypot(c.x-P1.x,c.z-P1.z))):150;set(snd.siren.g.gain,siren?.008+.035*(1-near/150):0);set(snd.siren.o.frequency,(t*1.6|0)%2?660:880);
 if(S.music&&!document.hidden&&(musicT-=dt)<=0){musicT=Math.max(-.05,musicT)+.214;const root=[55,55,43.65,49][(step>>4)%4];
  if(step%2===0)tone(root,.2,.08,'triangle');tone(root*4*[1,1.5,2,1.189][step%4],.12,.018,'square');step++}}

/* ---------- input ---------- */
const input={left:0,right:0,gas:0,brake:0,nitro:0,hand:0},keys={},touches=new Map();
let tiltBase=null,tilt=0;
const KMAP={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'hand',ShiftLeft:'nitro',ShiftRight:'nitro'};
addEventListener('keydown',e=>{initAudio();if(KMAP[e.code]){keys[KMAP[e.code]]=1;e.preventDefault()}if(e.repeat)return;if(e.code==='Escape')state==='drive'?pause():state==='paused'?resume():doneEditor();if(state==='drive'){if(e.code==='KeyC')action('cam');if(e.code==='KeyR')action('reset')}});
addEventListener('keyup',e=>{if(KMAP[e.code])keys[KMAP[e.code]]=0});
const btnAt=(x,y)=>{const el=document.elementFromPoint(x,y);return el&&el.closest?el.closest('.t'):null};
function syncTouch(){const held=new Set([...touches.values()].map(t=>t.k));document.querySelectorAll('.t[data-k]').forEach(b=>b.classList.toggle('on',held.has(b.dataset.k)))}
/* the button under a finger, with a little forgiveness around the edge */
function hitBtn(x,y){let best=null,bd=1.15;for(const id of CTL){const el=$(id),r=el.getBoundingClientRect();if(!r.width)continue;const d=Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)/(r.width/2);if(d<bd){bd=d;best=el}}return best}
let wheelId=null,wheelVal=0,drag=null;
function turnWheel(x){const r=$('tw').getBoundingClientRect(),d=clamp((x-r.left-r.width/2)/(r.width*.4),-1,1);wheelVal=Math.abs(d)<.06?0:-d;$('tw').style.transform='rotate('+(d*100|0)+'deg)'}
function dropWheel(){wheelId=null;wheelVal=0;$('tw').style.transform=''}
$('touch').addEventListener('pointerdown',e=>{e.preventDefault();initAudio();const b=hitBtn(e.clientX,e.clientY);if(!b)return;
 if(state==='edit'){const r=b.getBoundingClientRect();drag={id:e.pointerId,el:b.id,dx:e.clientX-r.left-r.width/2,dy:e.clientY-r.top-r.height/2};return}
 if(b.dataset.a){action(b.dataset.a);return}
 if(b.id==='tw'){wheelId=e.pointerId;turnWheel(e.clientX);return}
 touches.set(e.pointerId,{k:b.dataset.k,el:b});syncTouch()});
addEventListener('pointermove',e=>{
 if(drag&&e.pointerId===drag.id){S.layout[drag.el]=[clamp((e.clientX-drag.dx)/innerWidth,0,1),clamp((e.clientY-drag.dy)/innerHeight,0,1)];applyControls();return}
 if(e.pointerId===wheelId){turnWheel(e.clientX);return}
 const t=touches.get(e.pointerId);if(!t)return;const b=hitBtn(e.clientX,e.clientY);
 /* sliding onto another button switches to it; sliding well away lets go */
 if(b&&b.dataset.k){t.k=b.dataset.k;t.el=b}else{const r=t.el.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);t.k=d<r.width*.9?t.el.dataset.k:''}syncTouch()});
for(const ev of['pointerup','pointercancel'])addEventListener(ev,e=>{if(drag&&e.pointerId===drag.id){drag=null;persist()}if(e.pointerId===wheelId)dropWheel();if(touches.delete(e.pointerId))syncTouch()});
/* a key released while another window has focus never sends keyup */
addEventListener('blur',()=>clearInput());
function clearInput(){touches.clear();dropWheel();for(const k in keys)keys[k]=0;syncTouch()}
function readInput(){const held=new Set([...touches.values()].map(t=>t.k));for(const k in input)input[k]=keys[k]||held.has(k)?1:0}
function applyControls(){const T=$('touch');T.style.setProperty('--k',S.btnSize/100);T.style.setProperty('--op',S.btnAlpha/100);T.classList.toggle('wheelmode',S.steerMode===1);
 for(const id of CTL){const st=$(id).style,p=S.layout[id];
  if(p){st.left=`clamp(0px, calc(${p[0]*100}% - var(--s) / 2), calc(100% - var(--s)))`;st.top=`clamp(0px, calc(${p[1]*100}% - var(--s) / 2), calc(100% - var(--s)))`;st.right=st.bottom='auto'}
  else st.left=st.top=st.right=st.bottom=''}}
function buzz(ms){if(S.vibrate&&navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))navigator.vibrate(ms|0)}

/* drag-to-arrange screen for the touch controls */
let editBack=null,editFrom='menu';
function openEditor(back){if(portraitBlocked()){overlay('<h2>Turn your phone sideways</h2><p class="sub">Controls are arranged in landscape.</p>',[['Back',back,'go']]);return}
 editBack=back;editFrom=state;state='edit';clearInput();$('menu').classList.add('hide');$('cockpit').classList.add('hide');$('hud').classList.remove('hide');$('touch').classList.remove('hide');$('touch').classList.add('edit');$('editbar').classList.remove('hide')}
function closeEditor(){drag=null;$('touch').classList.remove('edit');$('touch').classList.add('hide');$('editbar').classList.add('hide')}
function doneEditor(){if(state!=='edit')return;closeEditor();state=editFrom;persist();editBack()}
$('edone').onclick=doneEditor;$('ereset').onclick=()=>{S.layout={};applyControls();persist()};
document.addEventListener('touchmove',e=>{if(!e.target.closest('#menu')||e.touches.length>1)e.preventDefault()},{passive:false});
for(const ev of['gesturestart','dblclick','contextmenu'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
addEventListener('pointerdown',initAudio);addEventListener('click',initAudio);
addEventListener('deviceorientation',e=>{if(!S.tilt||e.beta===null)return;const a=(screen.orientation&&screen.orientation.angle)||window.orientation||0;
 const v=a===90?e.beta:a===270||a===-90?-e.beta:e.gamma;if(tiltBase===null)tiltBase=v;const d=v-tiltBase;tilt=Math.abs(d)<2?0:clamp(-d/22,-1,1)*(S.invert?-1:1)});
