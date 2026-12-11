/* Study site: offline cache for the subject picker and its pages. */
var VERSION="r27-contextual-assistant";
var CACHE="drama-"+VERSION;
var FILES=["./","index.html","study-assistant.js","criticism/","criticism/index.html","drama/","drama/index.html","drama/reader/reader.js","drama/reader/port-init.js","phonetics/","phonetics/index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","vendor/pdf.min.js","vendor/pdf.worker.min.js","books/criticism.pdf","books/drama.pdf"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES.map(function(f){return new Request(f,{cache:"reload"});}));}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("drama-")===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
function base(){return new URL("./",self.location).pathname;}
function relKey(url){
  var u=new URL(url),b=base(),p=u.pathname;
  if(u.origin!==self.location.origin||p.indexOf(b)!==0)return null;
  var r=p.slice(b.length);
  if(r==="")r="index.html";
  if(r.slice(-1)==="/")r+="index.html";
  return r;
}
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET")return;
  var key=relKey(r.url);
  if(!key)return;
  if(!/^(index\.html|criticism\/index\.html|drama\/index\.html|phonetics\/index\.html|study-assistant\.js|manifest\.webmanifest|icon-[a-z0-9-]+\.png|vendor\/[a-z0-9.-]+\.js|books\/[a-z0-9.-]+\.pdf|books\/pages\/[0-9]{3}\.webp|books\/pages\/[a-z]+\/text\.json|drama\/reader\/[a-z0-9.-]+\.js)$/.test(key))return;
  var fresh=/^(index\.html|study-assistant\.js|drama\/index\.html|drama\/reader\/[a-z0-9.-]+\.js)$/.test(key);
  e.respondWith(caches.open(CACHE).then(function(c){
    if(fresh)return fetch(new Request(key,{cache:"no-cache"})).then(function(resp){
      if(resp&&resp.ok)c.put(key,resp.clone());
      return resp;
    }).catch(function(){return c.match(key,{ignoreSearch:true}).then(function(hit){return hit||new Response("offline",{status:503});});});
    return c.match(key,{ignoreSearch:true}).then(function(hit){
      var net=fetch(new Request(key,{cache:"no-cache"})).then(function(resp){
        if(resp&&resp.ok)c.put(key,resp.clone());
        return resp;
      }).catch(function(){return null;});
      if(hit){e.waitUntil(net);return hit;}
      return net.then(function(resp){return resp||new Response("offline",{status:503});});
    });
  }));
});
