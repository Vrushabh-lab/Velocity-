'use strict';
const $=id=>document.getElementById(id);
if(!window.THREE){bootFail('Could not load the 3D library. Check your internet connection.');throw new Error('no three')}
const clamp=(v,a,b)=>v<a?a:v>b?b:v, TAU=Math.PI*2;
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;

/* ---------- data ---------- */
/* mass: heavier cars turn in later and shove harder. slide: drift looseness. spring: suspension stiffness */
const CARS=[
 {n:'Vanta S1',kind:'Sports: light and friendly',price:0,col:0x12c8ff,top:66,acc:17,grip:7.5,turn:2.15,brake:36,mass:1.1,slide:1.7,spring:110,w:1.95,prof:0},
 {n:'Kestrel GT',kind:'Muscle: heavy, loves to slide',price:4000,col:0xff3b30,top:73,acc:20,grip:6,turn:1.95,brake:33,mass:1.55,slide:1.15,spring:70,w:2,prof:1},
 {n:'Mirage RX',kind:'Lightweight: razor sharp',price:9000,col:0xffc400,top:76,acc:23,grip:9.2,turn:2.55,brake:43,mass:.9,slide:2,spring:150,w:1.9,prof:2},
 {n:'Tempest V12',kind:'Supercar: heavy and fast',price:18000,col:0x8a2be2,top:89,acc:24,grip:7.8,turn:2,brake:40,mass:1.45,slide:1.5,spring:120,w:2.08,prof:3},
 {n:'Apex Zero',kind:'Hypercar: huge grip and power',price:35000,col:0xf2f4f8,top:97,acc:30,grip:10,turn:2.35,brake:48,mass:1.2,slide:1.9,spring:170,w:2.12,prof:4}];
/* cars 5-19 are the Wanted List cars, rank 15 first. They can only be won. [name, level, body shape, colour, mass] */
[['Nissan 370Z',2,0,0xff8c1a,1.15],['Subaru WRX STI',2,0,0x1b4dff,1.2],['Ford Mustang',3,1,0xc1121f,1.45],['Mitsubishi Lancer Evolution',3,0,0xd9dde3,1.18],['Mazda RX-7',4,2,0x7fdcff,.98],
 ['Dodge Challenger',4,1,0x2b2d31,1.6],['BMW M3',5,0,0x0f8b8d,1.25],['Toyota Supra',5,3,0xf2f4f8,1.2],['Honda NSX',6,3,0xff3b30,1.15],['Mercedes-AMG GT',6,3,0x6b7078,1.3],
 ['Chevrolet Corvette',7,3,0xffc400,1.25],['Porsche 911 Turbo',8,2,0x2ecc71,1.3],['Lamborghini Huracan',8,4,0x8a2be2,1.18],['McLaren 720S',9,4,0xff6a00,1.1],['Bugatti Chiron',10,4,0x0a1f5c,1.6]]
 .forEach(([n,d,prof,col,mass])=>CARS.push({n,kind:'Won from the Wanted List',price:0,rival:true,col,prof,mass,top:64+d*4,acc:17+d*1.3,t100:5.2-d*.27,grip:7+d*.32,turn:2.1+d*.03,brake:36+d*1.2,slide:mass>1.4?1.2:1.8,spring:80+d*9,w:1.95+prof*.04}));
const PARTS=['e','t','s','g','b','n','a'];
const PRE=[
 {n:'Battery Saver (Low)',pr:.75,far:450,fps:30,shadow:0,traffic:4,parts:24,dens:.4,rain:250},
 {n:'Balanced (Medium)',pr:1,far:700,fps:60,shadow:0,traffic:7,parts:50,dens:.7,rain:500},
 {n:'Performance (High)',pr:1.5,far:1000,fps:60,shadow:1024,traffic:10,parts:80,dens:1,rain:900}];
const MODES={
 free:{n:'Free Roam',d:'Explore. Drift and jump for credits.'},
 circuit:{n:'Circuit Race',d:'2 laps against 3 rivals.'},
 street:{n:'Street Race',d:'City to mountain sprint through traffic.'},
 trial:{n:'Time Trial',d:'One lap against the clock.',medal:[116,95,81]},
 drift:{n:'Drift Challenge',d:'60 seconds of drifting.',medal:[1500,4000,8000]},
 speed:{n:'Speed Trap',d:'Hit 3 radar gates flat out.',medal:[125,160,190]},
 stunt:{n:'Stunt Challenge',d:'Jump the yellow ramps in 75s.',medal:[400,1200,2500]},
 police:{n:'Police Chase',d:'Stay free for 60 seconds.'}};
const CAREER=['trial','circuit','drift','speed','street','stunt','police','circuit'];

/* ---------- save ---------- */
/* v2 keeps a backup copy. The v1 save is read once and never overwritten. */
const KEY='pv_save_v2',BAK='pv_save_v2_bak',OLD='pv_save_v1',VER=2;
let saveLocked=false;
const DEF={v:2,lost:[],pur:[0,0,0,0],prec:[0,0],beaten:0,bounty:0,ev:[false,false,false],credits:1500,xp:0,car:0,owned:[0],up:{},paint:{},stars:{},best:{},career:0,done:0,
 set:{map:0,preset:isTouch?1:2,scale:100,fps:true,sound:true,music:true,tilt:false,invert:false,time:0,rain:false,fog:false,cycle:false,sens:100,camDist:100,camSpeed:100,shake:true,diff:1,steerMode:0,btnSize:100,btnAlpha:100,vibrate:true,autoRes:true,layout:{}}};
const CTL=['tw','tl','tr','tg','tb','tn','th','tp','tc','tz'];
let save=JSON.parse(JSON.stringify(DEF));
const num=(v,d,a,b)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
/* every field is checked, so damaged data can never crash the game */
function cleanSave(raw){const s=obj(raw),d=JSON.parse(JSON.stringify(DEF)),t=obj(s.set);
 for(const k of['credits','xp','career','done','bounty','beaten'])d[k]=Math.floor(num(s[k],d[k],0,1e9));
 d.beaten=Math.min(15,d.beaten);if(Array.isArray(s.ev))d.ev=[0,1,2].map(i=>s.ev[i]===true);
 if(Array.isArray(s.pur))d.pur=[0,1,2,3].map(i=>Math.max(0,+s.pur[i]||0));
 if(Array.isArray(s.prec))d.prec=[0,1].map(i=>Math.floor(num(s.prec[i],0,0,1e9)));
 if(Array.isArray(s.owned))d.owned=[...new Set(s.owned.filter(i=>Number.isInteger(i)&&i>=0&&i<CARS.length))];
 if(!d.owned?.length)d.owned=[0];
 d.car=d.owned.includes(s.car)?s.car:d.owned[0];
 if(Array.isArray(s.lost))d.lost=s.lost.filter(i=>Number.isInteger(i)&&i>=0&&i<CARS.length);
 for(const [k,u] of Object.entries(obj(s.up))){const o=obj(u);d.up[k]=Object.fromEntries(PARTS.map(p=>[p,Math.floor(num(o[p],0,0,3))]))}
 for(const f of['paint','stars','best'])for(const [k,v] of Object.entries(obj(s[f])))if(typeof v==='number'&&isFinite(v))d[f][k]=f==='stars'?num(v,0,0,3):v;
 for(const k in d.set)if(typeof t[k]===typeof d.set[k])d.set[k]=t[k];
 const q=d.set;q.map=Math.round(num(q.map,0,0,2));q.preset=Math.round(num(q.preset,1,0,2));q.scale=num(q.scale,100,55,100);q.time=Math.round(num(q.time,0,0,4));
 q.diff=Math.round(num(q.diff,1,0,2));q.sens=num(q.sens,100,60,140);q.camDist=num(q.camDist,100,80,140);q.camSpeed=num(q.camSpeed,100,60,160);
 q.steerMode=Math.round(num(q.steerMode,0,0,1));q.btnSize=num(q.btnSize,100,70,130);q.btnAlpha=num(q.btnAlpha,100,40,100);
 q.layout={};for(const id of CTL){const p=obj(t.layout)[id];if(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))q.layout[id]=[num(p[0],.5,0,1),num(p[1],.5,0,1)]}
 return d}
function readSave(k){try{const s=JSON.parse(localStorage.getItem(k));return s&&typeof s==='object'&&!Array.isArray(s)?s:null}catch(e){return null}}
{const s=readSave(KEY)||readSave(BAK)||readSave(OLD);if(s){saveLocked=s.v>VER;save=cleanSave(s)}}
/* a save from a newer version of the game is left alone, so an old cached page cannot damage it */
function persist(){if(saveLocked)return;try{const t=JSON.stringify(save);localStorage.setItem(KEY,t);localStorage.setItem(BAK,t)}catch(e){}}
const S=save.set, level=()=>1+Math.floor(save.xp/1000);
