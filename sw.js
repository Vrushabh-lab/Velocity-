const CACHE='pv-v41';
const FILES=['./','./index.html','./core.js','./roadnet.js','./world.js','./cars.js','./effects.js','./input-audio.js','./physics.js','./camera-hud.js','./menus.js','./crash.js','./career.js','./events.js','./pursuit.js','./wager.js','./smooth.js','./mapview.js','./main.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('pv-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
// Network first so updates arrive; cache when offline.
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
