/* الترجمة: offline shell for this subject. Data and page images under
   books/pages/translation/ are cached by the root service worker. */

var VERSION="r172";
var CACHE="translate-"+VERSION;   /* مش "sub-": الكاش المشترك كان بيتمسح مع كاش المادة التانية كل مرة */
var FILES=["index.html"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(FILES.map(function(f){return c.add(new Request(f,{cache:"reload"})).catch(function(){});}));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){
      /* كاش النسخة القديمة "sub-…" كان بيتشارك بين المواد: بنشيل بتاعنا بس */
      return (k.indexOf("translate-")===0&&k!==CACHE)||(k.indexOf("sub-")===0&&k.indexOf("translation")>=0);
    }).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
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
  /* الصفحة نفسها من الشبكة الأول: الكاش-أول كان بيخلي المتصفح يعرض نسخة
     الصفحة القديمة للأبد مهما اتصلح فيها، وده اللي كان بيرجّع الشريط الأسود */
  /* لو الشبكة اتعلّقت (موبايل ضعيف) منستناش أكتر من 4 ثواني: بنعرض النسخة
     المخزنة، والطلب بيكمل في الخلفية وبيحدّث الكاش لما يوصل. */
  e.respondWith(caches.open(CACHE).then(function(c){
    var net=fetch(new Request(r.url,{cache:"no-cache"})).then(function(resp){
      if(resp&&resp.status===200)c.put(key,resp.clone()).catch(function(){});
      return resp;
    }).catch(function(){return null;});
    return c.match(key).then(function(hit){
      if(!hit)return net.then(function(r){
        return r||new Response("offline",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
      });
      return Promise.race([net,new Promise(function(res){setTimeout(function(){res(hit);},4000);})])
        .then(function(r){return r||hit;});
    });
  }));
});
