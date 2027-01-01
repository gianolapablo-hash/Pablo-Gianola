// Keeps the app on the device, so it opens without internet.
const V="compiti-ea1640b87f",FILES=["./","app.js","../shared/account.js","fonts.css","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","nunito-latin-600-normal.woff2","nunito-latin-800-normal.woff2","nunito-latin-900-normal.woff2","nunito-latin-ext-600-normal.woff2","nunito-latin-ext-800-normal.woff2","nunito-latin-ext-900-normal.woff2"];
const mine=x=>caches.open(V).then(c=>c.match(x));
addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("compiti-")&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  if(e.request.mode==="navigate"){if(u.pathname.endsWith("widget.html"))return;return e.respondWith(fetch(e.request).catch(()=>mine("./")))}
  e.respondWith(mine(e.request).then(r=>r||fetch(e.request)))});
