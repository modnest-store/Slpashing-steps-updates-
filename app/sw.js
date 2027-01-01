// Opens without internet; always prefers the newest version when online.
const V='ss-de13d1cb7bb8',F=["./", "firebase-app-compat.js", "firebase-auth-compat.js", "firebase-firestore-compat.js", "icon-192.png", "icon-512.png", "manifest.webmanifest", "web.js"];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ss-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request.mode==='navigate'?'./':e.request,c))}return r}).catch(()=>caches.match(e.request.mode==='navigate'?'./':e.request)))});
