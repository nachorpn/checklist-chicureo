/* Service worker aislado por alcance; no borra cachés de Gestark. */
const PREFIX='gestark-rendicion-local-',CACHE=PREFIX+'3',OCR=PREFIX+'ocr-1',BASE=new URL(self.registration.scope);
const FILES=['./','index.html','style.css?v=3','ocr.js?v=3','local-store.js?v=3','app.js?v=3','manifest.webmanifest','icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(x=>new URL(x,BASE).href))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE&&k!==OCR)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname)){e.respondWith((async()=>{const c=await caches.open(CACHE);try{const p=await fetch(r);if(p.ok)await c.put(r,p.clone());return p;}catch{const v=await c.match(r,{ignoreSearch:true});if(v)return v;if(r.mode==='navigate')return await c.match(new URL('index.html',BASE).href)||Response.error();return Response.error();}})());return;}
 const allowed=u.origin==='https://cdn.jsdelivr.net'&&(/^\/npm\/tesseract\.js@6\.0\.1\//.test(u.pathname)||/^\/npm\/tesseract\.js-core@6\.0\.0\//.test(u.pathname))||u.origin==='https://tessdata.projectnaptha.com'&&u.pathname==='/4.0.0_fast/eng.traineddata.gz';
 if(allowed)e.respondWith((async()=>{const c=await caches.open(OCR),hit=await c.match(r);if(hit)return hit;const p=await fetch(r);if(p.ok||p.type==='opaque')await c.put(r,p.clone());return p;})());
});
