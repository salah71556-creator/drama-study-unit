/* Drama study: offline cache. Version changes with every deploy. */
var VERSION="db0e63d7b8";
var CACHE="drama-"+VERSION;
var FILES=["./","index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","vendor/pdf.min.js","vendor/pdf.worker.min.js","books/drama.pdf"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES.map(function(f){return new Request(f,{cache:"reload"});}));}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("drama-")===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
function isOurs(url){
  var u=new URL(url);
  if(u.origin!==self.location.origin)return false;
  var base=new URL("./",self.location).pathname;
  var p=u.pathname;
  if(p.indexOf(base+"vendor/")===0||p.indexOf(base+"books/")===0)return true;
  return p===base||p===base+"index.html"||p===base+"manifest.webmanifest"||/\/icon-[a-z0-9-]+\.png$/.test(p)&&p.indexOf(base)===0;
}
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET"||!isOurs(r.url))return;
  var key=(r.mode==="navigate")?"index.html":r;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(key,{ignoreSearch:true}).then(function(hit){
      var net=fetch(r.mode==="navigate"?new Request("index.html",{cache:"no-cache"}):r).then(function(resp){
        if(resp&&resp.ok){c.put(key,resp.clone());}
        return resp;
      }).catch(function(){return null;});
      if(hit){e.waitUntil(net);return hit;}
      return net.then(function(resp){return resp||new Response("offline",{status:503});});
    });
  }));
});
