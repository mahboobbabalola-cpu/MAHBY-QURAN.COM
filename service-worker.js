const CACHE="mahby-quran-v43";
const FILES=["./","./index.html","./styles.css","./app.js","./views.js","./views.css","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./public/audio/beautiful_adhan.ogg","./public/audio/99-names.mp3"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(response=>{if(response.ok&&new URL(e.request.url).origin===location.origin){const copy=response.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return response;})));});
