importScripts('./instructions.js');
const CACHE='exercise-journal-shell-v2.3.1';
const ROOT=new URL('./',self.location.href);
const SHELL=['index.html','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png','analytics.js','analytics-ui.js','history.js','instructions.js','analytics.css'].map(x=>new URL(x,ROOT).href);
const GUIDES=new Set(ExerciseGuide.assets.map(x=>new URL(x,ROOT).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(SHELL);
 // Never block a journal update on an unavailable illustration.
 await Promise.allSettled([...GUIDES].map(url=>cache.add(url)));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('exercise-journal-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
// Never cache authentication requests, Firestore responses or personal records.
if(r.mode==='navigate'&&u.origin===ROOT.origin&&u.pathname.startsWith(ROOT.pathname)){e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(SHELL[0])||fetch(r)})());return}
if(SHELL.includes(u.href)){e.respondWith(caches.match(r).then(v=>v||fetch(r)));return}
// Only versioned Firebase modules and this release's exercise images.
if(GUIDES.has(u.href)||(u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/10.14.1/'))){e.respondWith((async()=>{const c=await caches.open(CACHE),cacheKey=u.origin==='https://www.gstatic.com'&&u.searchParams.has('retry')?u.origin+u.pathname:r,hit=await c.match(cacheKey);if(hit)return hit;const response=await fetch(r);if(response.ok||response.type==='opaque')await c.put(cacheKey,response.clone()).catch(()=>{});return response})())}
});
