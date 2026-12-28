const prefix='low-one-game86-',version=prefix+'1';
const files=['./','./index.html','./style.css','./pixel.css','./marquee.svg','./icon.svg','./manifest.webmanifest','./app.js','./engine.js','./gameLogic.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(req).catch(async()=>{const c=await caches.open(version);return await c.match(req,{ignoreSearch:true})||Response.error()}));
});
