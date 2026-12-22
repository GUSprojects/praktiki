const prefix='praktiki-004:'+self.registration.scope+':';
const version=prefix+'4';
const assets=['./','../privacy.html','./index.html','./style.css','./app.js','./app.webmanifest','./Inter.woff2','./180.png','./192.png','./512.png','./mask.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||(!event.request.url.startsWith(self.registration.scope)&&new URL(event.request.url).href!==new URL('../privacy.html',self.registration.scope).href))return;
 event.respondWith(caches.open(version).then(async cache=>await cache.match(event.request,{ignoreSearch:true})||fetch(event.request)));
});
