// IX DoorView – service worker (praca offline). Zmień wersję przy każdej aktualizacji.
const CACHE='ixdoorview-v3.1-i18n';
const FILES=['./','./index.html','./manifest.json','./ix-lang.js','./ix-dict.js','./icon-192.png','./icon-512.png','./logo.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(/\.(mp4|webm|mov)(\?|$)/i.test(e.request.url))return; // wideo: bez cache (zakresy bajtów)
  // sieć najpierw (świeża wersja), offline -> cache
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
