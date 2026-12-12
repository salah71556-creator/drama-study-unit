/* Study site: offline cache for the subject picker and its pages.
   Repeat visits are served from the cache. Updates reach the device by
   bumping VERSION here, which installs a new cache and drops the old one. */
var VERSION="r226-gatebar";
var CACHE="drama-"+VERSION;
var DOC_MAX_AGE=5*60*1000; /* 5 minutes for anything still cached by age: a stale shelf is worse than a slow one */
var FILES=["index.html","subjects.json","read/index.html","essay/index.html","books/live/drama.html","books/live/criticism.html","books/live/essay.html","books/live/listening.html","books/live/skills.html","books/live/translation.html","books/live/phonetics.html","ai-sheet.js","ai-sheet.css","study-audio.js","study-tap.js","drama/study-tools.js","drama/index-data.json","criticism/study-tools.js","criticism/index-data.json","phonetics/original-index.json","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","auth/firebase-config.js","auth/study-account.css","auth/study-account.js","auth/study-sync.js","auth/study-sync-core.js","auth/install.js","auth/install.css","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png"]; /* shell + account only: a subject page and its tables are cached when the student opens that subject, not on install (the three subject pages were ~697 KB of a first visit) */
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
/* ── الوسائط: الفيديو والصوت والسلايدات بتتخزن أول ما تتحمّل، وأي فتحة تانية
   صفر نت. الكاش ده عمره ما بيتمسح مع تحديث النسخة: الملفات الكبيرة مش هتنزل
   تاني لمجرد إني غيّرت حاجة في الكود. ── */
var MEDIA_CACHE="drama-media-v1";
function isMedia(url){
  try{
    var u=new URL(url);
    if(u.host==="study-books.salah-study.workers.dev"&&/^\/(videos|audio|slides)\//.test(u.pathname))return true;
    if(u.origin===self.location.origin&&/\/books\/audio\//.test(u.pathname))return true;
    if(u.origin===self.location.origin&&/\/books\/(videos|slides)\//.test(u.pathname))return true;
  }catch(err){}
  return false;
}
/* ── الوسائط: الهيدرز بتفضل زي ما هي، والـ206 مايتخزنش ─────────────────
   الكاش API بيرفض يخزن رد 206 (Partial Content) وبيرمي استثناء، والنتيجة
   إن الفيديو بينزل من الأول كل مرة. وكمان لما بنرد من نسخة مخزنة، لازم
   نحافظ على Content-Type وإلا المتصفح يسمّي الملف .bin ويبقى مش معروف.
   ولو فيه نسخة كاملة مخزنة، طلب الـRange بيتقطع منها هنا بدل ما نروح للشبكة
   (سفاري بيفشل لو رجّعنا 200 لطلب Range). */
function mediaHeaders(resp,fallbackType){
  var h={};
  if(resp&&resp.headers){
    ["content-type","content-disposition","content-length","accept-ranges","etag","last-modified","cache-control"].forEach(function(k){
      var v=resp.headers.get(k);
      if(v)h[k]=v;
    });
  }
  if(!h["content-type"]&&fallbackType)h["content-type"]=fallbackType;
  if(!h["accept-ranges"])h["accept-ranges"]="bytes";
  return h;
}
function guessType(url){
  /* مسارات الوركر من غير امتداد: /videos/<id> و /audio/<id> و /slides/<id> */
  if(/\/videos\//.test(url))return "video/mp4";
  if(/\/audio\//.test(url))return "audio/mp4";
  if(/\/slides\//.test(url))return "application/pdf";
  if(/\.pdf(\?|$)/i.test(url))return "application/pdf";
  if(/\.(mp3|m4a|aac|wav)(\?|$)/i.test(url))return "audio/mp4";
  if(/\.(mp4|m4v)(\?|$)/i.test(url))return "video/mp4";
  if(/\.webp(\?|$)/i.test(url))return "image/webp";
  return "application/octet-stream";
}
function sliceFrom(full,rangeHeader){
  return full.blob().then(function(blob){
    var size=blob.size;
    var m=/bytes=(\d*)-(\d*)/.exec(rangeHeader||"");
    var start=m&&m[1]?parseInt(m[1],10):0;
    var end=m&&m[2]?parseInt(m[2],10):size-1;
    if(!m||isNaN(start)||start<0)start=0;
    if(isNaN(end)||end>=size)end=size-1;
    if(end<start)end=start;
    var part=blob.slice(start,end+1,blob.type||guessType(full.url||""));
    var h=mediaHeaders(full,guessType(full.url||""));
    h["content-range"]="bytes "+start+"-"+end+"/"+size;
    h["content-length"]=String(end-start+1);
    return new Response(part,{status:206,statusText:"Partial Content",headers:h});
  });
}
function mediaFetch(r){
  var range=r.headers.get("range");
  return caches.open(MEDIA_CACHE).then(function(c){
    return c.match(r.url,{ignoreSearch:false}).then(function(hit){
      if(hit){
        /* نسخة كاملة على الجهاز: بنرد منها، وبنقطع الـRange هنا */
        if(range&&hit.status===200)return sliceFrom(hit,range).catch(function(){return hit;});
        /* المحتوى بيرجع زي ما هو: النوع محفوظ، والمتصفح بياخد الامتداد منه */
        return hit;
      }
      return fetch(r).then(function(resp){
        /* 206 مايتخزنش أبدًا؛ والكامل بس هو اللي بيتخزن، بهيدرزه */
        if(resp&&resp.status===200&&resp.type!=="opaque"){
          var copy=resp.clone();
          try{c.put(r.url,copy);}catch(err){}
        }
        return resp;
      }).catch(function(){return Response.error();});
    });
  }).catch(function(){return Response.error();});
}

self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET")return;
  /* stream=1 معناه المستخدم قال «شغّلها من غير ما تخزنها» (بيانات موبايل) */
  if(isMedia(r.url) && r.url.indexOf("stream=1")<0){
    e.respondWith(mediaFetch(r));
    return;
  }
  var key=relKey(r.url);
  if(!key)return;
  /* أي لينك فيه ?query بيتجاب من الشبكة على طول ومش بيتخزن: كده ?ui= وأي
     معاينة بتوصل جديدة مهما كان الكاش اللي على الجهاز */
  if (r.url.indexOf("?") >= 0) {
    e.respondWith(fetch(new Request(r.url, { cache: "no-store" })).catch(function () {
      return Response.error();
    }));
    return;
  }
  var isImage=/^books\/pages\/[a-z]+\/[0-9]{3}\.webp$/.test(key);
  var isDoc=/^(index\.html|subjects\.json|read\/index\.html|criticism\/index\.html|drama\/index\.html|phonetics\/index\.html|essay\/index\.html|books\/live\/[a-z-]+\.html|study-audio\.js|study-tap\.js|manifest\.webmanifest|drama\/reader\/[a-z0-9.-]+\.js|drama\/study-tools\.js|drama\/index-data\.json|auth\/[a-z0-9.-]+\.(js|css)|books\/pages\/[a-z]+\/(text|summary|study|pairs|q-train|q-book|definitions|cards|lessons|words)\.json|books\/live\/data\/[a-z-]+\.json)$/.test(key);
  var isStatic=/^(icon-[a-z0-9-]+\.png|vendor\/[a-z0-9.-]+\.js|books\/[a-z0-9.-]+\.pdf)$/.test(key);
  if(!(isImage||isDoc||isStatic))return;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(key,{ignoreSearch:true}).then(function(hit){
      var usable=false;
      if(hit){
        if(isImage||isStatic)usable=true;
        else if(/\.(html|js|json)$/.test(key)){
          /* pages, scripts and their JSON always come from the network first: a stale shelf, a
             stale subject list, or a new page running yesterday's JS is what makes a phone show
             something we already removed. Offline still falls back to the cached copy below. */
          usable=false;
        }
        else{
          var d=Date.parse(hit.headers.get("date")||"");
          usable=!isNaN(d)&&(Date.now()-d)<DOC_MAX_AGE;
        }
      }
      if(usable)return hit;
      return fetch(new Request(r.url,{cache:"no-cache"})).then(function(resp){
        if(resp&&resp.ok)c.put(key,resp.clone());
        return resp;
      }).catch(function(){return hit||new Response("offline",{status:503});});
    });
  }));
});
