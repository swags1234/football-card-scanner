// Все файлы лежат на устройстве; при новой версии меняется V, и кэш обновляется.
const V='cards-86f8b7ef80',FILES=['./', 'core.wasm.js', 'eng.txt', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'match.js', 'onest-cyrillic-wght-normal.woff2', 'onest-latin-ext-wght-normal.woff2', 'onest-latin-wght-normal.woff2', 'sets.js', 'tesseract.min.js', 'worker.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('cards-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
