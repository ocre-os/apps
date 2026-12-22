const NAME='ocre-laser-v0.4-1';
const SHELL=['./','./index.html','./operator.css','./operator-model.js','./feeder-model.js','./operator.js','./technical.html','./model.js','./recipes.js','./references.js','./reference-ui.js','./ui.js','./style.css','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(SHELL))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ocre-laser-')&&k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const entry=SHELL.find(p=>new URL(p,scope).pathname===u.pathname);if(!entry)return;
 const canonical=new URL(entry,scope).href;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(NAME).then(c=>c.put(canonical,copy)));}return r;}).catch(()=>caches.open(NAME).then(c=>c.match(canonical)).then(r=>r||Response.error())));
});