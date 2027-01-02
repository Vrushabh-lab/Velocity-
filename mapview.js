/* ---------- full city map: tap the minimap (or press M). Street names are original ---------- */
var PIN=null;
if(TOWN)(()=>{
 const WORDS='Alder Beacon Cedar Copper Anchor Birch Falcon Granite Harrow Ivory Juniper Kestrel Lantern Maple Nickel Orchard Pewter Quarry Raven Sable Tanner Umber Violet Willow Foundry Gantry Cobalt Ember Flint Hollow Larch Mercer Osprey Poplar Rowan Slate Thistle Amber Bramble Cinder Drover Elder Fennel Garnet Heron Iron Jasper Kingfisher Linden Marlin Nettle Onyx Plover Quill Russet Sorrel Teal Vesper Walnut Yarrow Aspen Briar Clover Dune Egret Fern Gull Hazel Indigo Jackdaw Kelp Lark Moss Newt Otter Pine Reed Swift Thorn Wren'.split(' ');
 /* join road pieces that run straight on into one street */
 const dir=(r,n)=>{const p=r.a===n?r.pts:r.pts.slice().reverse(),a=p[0],b=p[Math.min(3,p.length-1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;return[(b.x-a.x)/l,(b.z-a.z)/l]};
 const link=new Map(),at={};for(const r of roads)for(const n of[r.a,r.b])(at[n]=at[n]||[]).push(r);
 for(const [n,l] of Object.entries(at)){const used=new Set(),pairs=[];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=dir(l[i],n),b=dir(l[j],n),d=a[0]*b[0]+a[1]*b[1];if(d<-.8&&(l[i].w>=22)===(l[j].w>=22))pairs.push([d,l[i],l[j]])}
  pairs.sort((a,b)=>a[0]-b[0]);for(const [,a,b] of pairs)if(!used.has(a)&&!used.has(b)){used.add(a).add(b);for(const [x,y] of[[a,b],[b,a]]){if(!link.has(x))link.set(x,[]);link.get(x).push(y)}}}
 const streets=[],seen=new Set();let w=0,hw=0;
 for(const r of roads){if(seen.has(r))continue;const group=[],todo=[r];seen.add(r);while(todo.length){const q=todo.pop();group.push(q);for(const o of link.get(q)||[])if(!seen.has(o)){seen.add(o);todo.push(o)}}
  const wide=Math.max(...group.map(q=>q.w)),name=wide>=22?['Harbourline','Northgate','Eastshore','Westfield','Summit','Bayview'][hw++]||WORDS[w++]:WORDS[w++%WORDS.length];
  streets.push({name:name+(wide>=22?(group.reduce((n,q)=>n+q.pts.length,0)>120?' Expressway':' Boulevard'):wide>=18?' Avenue':wide>=14?' Street':' Lane'),w:wide,lines:group.map(q=>q.pts)})}
 streets.push({name:'Elmridge Circuit',w:24,lines:[path.concat(path[0])]});
 streets.sort((a,b)=>b.w-a.w);
 const hm=HILL.pts[HILL.pts.length>>1],marks=[['Flyover',FLY.x,FLY.z],['Tunnel',-60,-1229],['Forest Hill',hm.x,hm.z],['Harbour Bridge',1290,-820]];
 const areas=[...new Map(Object.values(NODES).map(n=>[district(n[0],n[1]),0])).keys()].map(d=>{const l=Object.values(NODES).filter(n=>district(n[0],n[1])===d);return[d,l.reduce((s,n)=>s+n[0],0)/l.length,l.reduce((s,n)=>s+n[1],0)/l.length]});
 const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:60;background:#10141c;display:none;touch-action:none';
 box.innerHTML='<canvas style="width:100%;height:100%"></canvas><div style="position:absolute;right:max(10px,env(safe-area-inset-right));top:10px;display:flex;gap:8px"></div><div style="position:absolute;left:0;right:0;bottom:10px;text-align:center;color:#fff;font:600 15px system-ui;pointer-events:none"></div>';
 document.body.appendChild(box);const[cv,bar,info]=box.children,c=cv.getContext('2d');
 let cx=0,cz=0,k=.3,W=0,H=0;const sx=x=>W/2-(x-cx)*k,sy=z=>H/2-(z-cz)*k;
 function draw(){const dpr=Math.min(2,devicePixelRatio||1);W=box.clientWidth;H=box.clientHeight;cv.width=W*dpr;cv.height=H*dpr;c.setTransform(dpr,0,0,dpr,0,0);c.lineCap=c.lineJoin='round';
  for(const s of streets.slice().reverse()){c.strokeStyle=s.w>=22?'#d9a441':s.w>=18?'#aab2c0':'#6d7688';c.lineWidth=Math.max(1.5,s.w*k*.8);for(const l of s.lines){c.beginPath();l.forEach((p,i)=>i?c.lineTo(sx(p.x),sy(p.z)):c.moveTo(sx(p.x),sy(p.z)));c.stroke()}}
  /* labels claim space as circles; a label that cannot fit anywhere is left out */
  const taken=[],free=l=>l.every(([x,y,r])=>x>r&&x<W-r&&y>r&&y<H-r-30&&!(x>W-170&&y<60)&&taken.every(([a,b,q])=>Math.hypot(x-a,y-b)>r+q));
  const label=(text,x,y,ang,size,col)=>{c.font='700 '+size+'px system-ui';const tw=c.measureText(text).width,r=size*.62,n=Math.ceil(tw/r),circ=[];for(let i=0;i<=n;i++){const d=(i/n-.5)*tw;circ.push([x+Math.cos(ang)*d,y+Math.sin(ang)*d,r])}
   if(!free(circ))return false;taken.push(...circ);c.save();c.translate(x,y);c.rotate(ang);c.textAlign='center';c.textBaseline='middle';c.lineWidth=4;c.strokeStyle='#10141c';c.strokeText(text,0,0);c.fillStyle=col;c.fillText(text,0,0);c.restore();return true};
  const dot=(x,y,col,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
  taken.push([sx(P1.x),sy(P1.z),14]);
  for(const [n,x,z] of marks){const X=sx(x),Y=sy(z);dot(X,Y,'#19e3ff',6);taken.push([X,Y,7]);[[0,-16],[0,16],[55,0],[-55,0]].some(([a,b])=>label(n,X+a,Y+b,0,12,'#19e3ff'))}
  for(const [n,x,z] of areas)label(n,sx(x),sy(z),0,15,'#fff');
  for(const s of streets){const spots=[];for(const l of s.lines)for(let i=1;i<l.length-1;i+=2){const p=l[i],X=sx(p.x),Y=sy(p.z);if(X>0&&X<W&&Y>0&&Y<H)spots.push([Math.hypot(X-W/2,Y-H/2),X,Y,l[i-1],l[i+1]])}
   spots.sort((a,b)=>a[0]-b[0]);spots.some(([,X,Y,a,b])=>{let g=Math.atan2(sy(b.z)-sy(a.z),sx(b.x)-sx(a.x));if(g>Math.PI/2)g-=Math.PI;if(g<-Math.PI/2)g+=Math.PI;return label(s.name,X,Y,g,11,'#e8ecf4')})}
  if(PIN)dot(sx(PIN.x),sy(PIN.z),'#ffd23a',8);
  c.save();c.translate(sx(P1.x),sy(P1.z));c.rotate(-P1.h);c.fillStyle='#ff4d4d';c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(-8,9);c.fill();c.restore()}
 const zoom=f=>{k=clamp(k*f,.18,3);draw()};
 function open(){if(state!=='drive')return;state='map';clearInput();box.style.display='block';cx=P1.x;cz=P1.z;k=Math.min(innerWidth,innerHeight)/1100;info.textContent='Tap a road to see its name and drop a pin';draw()}
 function close(){if(state!=='map')return;box.style.display='none';clearInput();state='drive'}
 for(const [t,f] of[['+',()=>zoom(1.5)],['−',()=>zoom(1/1.5)],['✕',close]]){const b=document.createElement('button');b.textContent=t;b.style.cssText='width:44px;height:44px;border-radius:10px;border:0;background:#2a3142;color:#fff;font:700 20px system-ui';b.onclick=f;bar.appendChild(b)}
 function tap(X,Y){let best=22,hit=null,pt;for(const s of streets)for(const l of s.lines)for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],ax=sx(a.x),ay=sy(a.z),dx=sx(b.x)-ax,dy=sy(b.z)-ay,t=clamp(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy||1),0,1),d=Math.hypot(X-ax-dx*t,Y-ay-dy*t);if(d<best){best=d;hit=s;pt={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}}
  if(hit){PIN=pt;info.textContent=hit.name+' · '+district(pt.x,pt.z)}else{PIN=null;info.textContent=''}draw()}
 const fingers=new Map();let moved=0;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!fingers.size)moved=0;fingers.set(e.pointerId,[e.clientX,e.clientY])};
 cv.onpointermove=e=>{const p=fingers.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1],o=[...fingers].find(f=>f[0]!==e.pointerId);moved+=Math.abs(dx)+Math.abs(dy);
  if(o){const q=o[1],a=Math.hypot(p[0]-q[0],p[1]-q[1]),b=Math.hypot(e.clientX-q[0],e.clientY-q[1]);moved+=20;if(a>10)k=clamp(k*b/a,.18,3)}else{cx+=dx/k;cz+=dy/k}fingers.set(e.pointerId,[e.clientX,e.clientY]);draw()};
 cv.onpointerup=cv.onpointercancel=e=>{fingers.delete(e.pointerId);if(!fingers.size&&moved<10&&e.type==='pointerup')tap(e.clientX,e.clientY)};
 cv.onwheel=e=>zoom(e.deltaY<0?1.2:1/1.2);
 addEventListener('keydown',e=>{if(e.code==='KeyM')state==='map'?close():open();else if(e.code==='Escape')close()});
 addEventListener('resize',()=>{if(state==='map')draw()});
 const mini=$('map');mini.style.pointerEvents='auto';mini.addEventListener('pointerdown',e=>{e.stopPropagation();open()});
 window.cityMap={open,zoom,streets};
})();
