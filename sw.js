/* Study site: offline cache for the subject picker and its pages.
   Repeat visits are served from the cache. Updates reach the device by
   bumping VERSION here, which installs a new cache and drops the old one. */
var VERSION="r53-home-assistant";
var CACHE="drama-"+VERSION;
var DOC_MAX_AGE=6*60*60*1000; /* 6 hours: revalidate HTML/JS/text at most this often */
var FILES=["./","index.html","study-assistant.js","criticism/","criticism/index.html","drama/","drama/index.html","drama/reader/reader.js","drama/reader/port-init.js","drama/study-tools.js","drama/index-data.json","phonetics/","phonetics/index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","vendor/pdf.min.js","vendor/pdf.worker.min.js","books/criticism.pdf","books/drama.pdf"];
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
  var isImage=/^books\/pages\/[a-z]+\/[0-9]{3}\.webp$/.test(key);
  var isDoc=/^(index\.html|criticism\/index\.html|drama\/index\.html|phonetics\/index\.html|study-assistant\.js|manifest\.webmanifest|drama\/reader\/[a-z0-9.-]+\.js|drama\/study-tools\.js|drama\/index-data\.json|books\/pages\/[a-z]+\/text\.json)$/.test(key);
  var isStatic=/^(icon-[a-z0-9-]+\.png|vendor\/[a-z0-9.-]+\.js|books\/[a-z0-9.-]+\.pdf)$/.test(key);
  if(!(isImage||isDoc||isStatic))return;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(key,{ignoreSearch:true}).then(function(hit){
      var usable=false;
      if(hit){
        if(isImage||isStatic)usable=true;
        else{
          var d=Date.parse(hit.headers.get("date")||"");
          usable=!isNaN(d)&&(Date.now()-d)<DOC_MAX_AGE;
        }
      }
      if(usable)return hit;
      return fetch(new Request(key,{cache:"no-cache"})).then(function(resp){
        if(resp&&resp.ok)c.put(key,resp.clone());
        return resp;
      }).catch(function(){return hit||new Response("offline",{status:503});});
    });
  }));
});
