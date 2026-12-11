/* المهارات: offline shell for this subject. Data and page images under
   books/pages/skills/ are cached by the root service worker. */
<<<<<<< HEAD
var VERSION="skills-v2";
=======
var VERSION="r129-ai-sheet";
>>>>>>> 02a49c1 (the study assistant sheet replaces the sparkle's panel: his markup, his CSS, his JS, grounded in the page)
var CACHE="sub-"+VERSION;
var FILES=["index.html","study-assistant.js","study-audio.js","study-tap.js"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES.map(function(f){return new Request(f,{cache:"reload"});}));}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("sub-")===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET")return;
  var u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  var base=new URL("./",self.location).pathname;
  if(u.pathname.indexOf(base)!==0)return;
  var key=u.pathname.slice(base.length)||"index.html";
  if(FILES.indexOf(key)<0)return;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(key).then(function(hit){
      return hit||fetch(r).then(function(resp){if(resp&&resp.ok)c.put(key,resp.clone());return resp;}).catch(function(){return hit||new Response("offline",{status:503});});
    });
  }));
});
