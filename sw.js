/* Study site: offline cache for the subject picker and its pages.
   Repeat visits are served from the cache. Updates reach the device by
   bumping VERSION here, which installs a new cache and drops the old one. */
var VERSION="r238-all";
var CACHE="drama-"+VERSION;
var DOC_MAX_AGE=5*60*1000; /* 5 minutes for anything still cached by age: a stale shelf is worse than a slow one */
/* shell only: the page, the shelf data and the icons. Everything else (a subject
   page, its tables, the reader's scripts) is cached the first time the student opens
   it. Pre-caching the five book files alone was 5,191 KB raw (1,378 KB over the wire)
   of background download on a first visit over mobile data the student never asked
   for, and one missing file in addAll() made the whole install fail. */
var FILES=["index.html","subjects.json","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","auth/content-gate.js","auth/book-chrome.js","auth/course-drawer.js"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(FILES.map(function(f){
      return c.add(new Request(f,{cache:"reload"})).catch(function(){});
    }));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  /* كاشات الـSW القديمة بتاع المواد (skills-r172، listen-r172، translate-r172،
     essay-…) مبتتمسحش لوحدها: activate القديم كان بيمسح drama-* بس، والـSW
     بتاع المادة اتشال فمفيش حاجة هتمسحهم. بنمسحهم هنا. */
  var DEAD=/^(skills|listen|listening|translate|translation|essay|phonetics|criticism|sub)-/;
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){
    if(k===CACHE||k===MEDIA_CACHE||k==="drama-media-v1")return false;
    if(k.indexOf("drama-")===0)return true;
    return DEAD.test(k);
  }).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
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
/* ── المحتوى المقفول: /f/t/<توكن>/... ──────────────────────────────
   البوابة بتسلّم الصور والملفات من الوركر بمسار فيه توكن بيتغير كل 20 دقيقة،
   وممكن كمان ?t=<توكن> في الآخر. التوكن مش جزء من الملف: لو دخل في مفتاح
   الكاش، كل توكن جديد = مفتاح جديد = ميس كاش، والطالب اللي دفع مش هيقدر
   يقرا أوفلاين بعد أول تدوير. فبنشيله قبل ما نحسب المفتاح، والمفتاح بيبقى
   نفس مسار النسخة اللي من غير بوابة. */
function stripT(search){
  if(!search||search==="?")return "";
  var parts=search.slice(1).split("&").filter(function(p){return p&&p.split("=")[0]!=="t";});
  return parts.length?"?"+parts.join("&"):"";
}
function gatedKey(url){
  var u;
  try{u=new URL(url);}catch(err){return null;}
  var m=/^\/f\/t\/[^\/]+\/(.+)$/.exec(u.pathname);
  if(!m)return null;
  return m[1]+stripT(u.search);
}
function isMedia(url){
  try{
    var u=new URL(url);
    /* نفس المسار من غير توكن البوابة */
    var p=u.pathname.replace(/^\/f\/t\/[^\/]+\//,"/");
    if(u.host==="study-books.salah-study.workers.dev"&&/^\/(videos|audio|slides)\//.test(p))return true;
    if(/^\/(videos|audio|slides)\//.test(p)&&/^\/f\/t\//.test(u.pathname))return true;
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
  /* مفتاح الوسائط من غير توكن البوابة كمان: فيديو وراه توكن بيتغير كل
     20 دقيقة كان بينزل من الأول كل مرة */
  var mkey=gatedKey(r.url)||r.url;
  return caches.open(MEDIA_CACHE).then(function(c){
    return c.match(mkey,{ignoreSearch:false}).then(function(hit){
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
          try{c.put(mkey,copy);}catch(err){}
        }
        return resp;
      }).catch(function(){return Response.error();});
    });
  }).catch(function(){return Response.error();});
}

/* ── تجميع الطلبات المتزامنة ──────────────────────────────────────────
   الصفحة الأم والفريم بيطلبو نفس الملف في نفس اللحظة (الكتاب نفسه: 267 كيلو
   مضغوط مرتين). الطلب التاني بيستنى نفس الـpromise وياخد نسخة من نفس الرد
   بدل ما ينزل من الشبكة تاني. */
var inflight={};
function once(key,make){
  var p=inflight[key];
  if(p)return p.then(function(resp){return resp.clone();});
  p=make();
  inflight[key]=p;
  var clear=function(){if(inflight[key]===p)delete inflight[key];};
  p.then(clear,clear);
  return p.then(function(resp){clear();return resp;});
}
/* ── ?v=<نسخة> جزء من اسم الملف ────────────────────────────────────────
   study-audio.js?v=10 و?v=1 نسختين مختلفتين، فكل واحدة بتتخزن لوحدها وبتتقرا
   من الكاش على طول (النسخة نفسها في اللينك). أي ?query تاني (?ui=) بيفضل زي
   ما هو: من الشبكة على طول ومش بيتخزن. */
function versionKey(url){
  try{
    var m=/^\?v=([A-Za-z0-9_.-]+)$/.exec(new URL(url).search);
    return m?m[0]:null;
  }catch(err){return null;}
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
  var vkey=versionKey(r.url);
  /* ── المحتوى المقفول: مفتاحه من غير التوكن ────────────────────────
     cache-first للصور والملفات الثابتة (الصور مش بتتغير)، وnetwork-first
     للنصوص والـJSON (بتتغير مع المحتوى). والاتنين بيرجعوا للنسخة المخزنة
     لو الشبكة وقعت. */
  var gkey=gatedKey(r.url);
  if(gkey){
    e.respondWith(once(gkey,function(){
      return caches.open(CACHE).then(function(c){
        return c.match(gkey,{ignoreSearch:true}).then(function(hit){
          var fresh=!!hit&&!/[?]/.test(gkey)&&!/\.(json|html|js)$/.test(gkey);
          if(fresh)return hit;
          return fetch(r).then(function(resp){
            if(resp&&(resp.ok||resp.type==="opaque"))c.put(gkey,resp.clone()).catch(function(){});
            return resp;
          }).catch(function(){return hit||new Response("offline",{status:503});});
        });
      });
    }));
    return;
  }
  if(!key)return;
  /* أي لينك فيه ?query بيتجاب من الشبكة على طول ومش بيتخزن: كده ?ui= وأي
     معاينة بتوصل جديدة مهما كان الكاش اللي على الجهاز. ?v= استثناء. */
  if (r.url.indexOf("?") >= 0 && !vkey) {
    /* ?t=<توكن> لوحده مش سؤال: هو توكن البوابة، والملف هو نفسه */
    var onlyToken=false;
    try{ onlyToken=stripT(new URL(r.url).search)===""; }catch(err){}
    if(!onlyToken){
      e.respondWith(fetch(new Request(r.url, { cache: "no-store" })).catch(function () {
        return Response.error();
      }));
      return;
    }
  }
  var isImage=/^books\/pages\/[a-z]+\/[0-9]{3}\.webp$/.test(key);
  var isDoc=/^(index\.html|[a-z]+\/index\.html|essay\/book\.html|subjects\.json|read\/index\.html|criticism\/index\.html|drama\/index\.html|phonetics\/index\.html|essay\/index\.html|books\/live\/[a-z-]+\.html|([a-z]+\/)?study-audio\.js|([a-z]+\/)?study-tap\.js|[a-z]+\/study-assistant\.js|manifest\.webmanifest|drama\/reader\/[a-z0-9.-]+\.js|[a-z]+\/study-tools\.js|drama\/index-data\.json|drama\/pages\.json|books\/live\/[a-z-]+-extras\.js|books\/live\/[a-z]+-pages(-rest)?\.js|vendor\/standard_fonts\/[A-Za-z0-9_.-]+\.(ttf|otf)|vendor\/cmaps\/[A-Za-z0-9_.-]+\.bcmap|vendor\/[a-z0-9.-]+\.js|auth\/[a-z0-9.-]+\.(js|css)|books\/pages\/[a-z]+\/(text\/[a-z0-9-]+\.json|(text|summary|study|pairs|q-train|q-book|definitions|cards|lessons|words)\.json)|books\/live\/data\/[a-z-]+\.json)$/.test(key);
  var isStatic=/^(icon-[a-z0-9-]+\.png|vendor\/[a-z0-9.-]+\.js|books\/[a-z0-9.-]+\.pdf)$/.test(key);
  if(!(isImage||isDoc||isStatic))return;
  var ckey=vkey?key+vkey:key;
  e.respondWith(once(ckey,function(){
  return caches.open(CACHE).then(function(c){
    return c.match(ckey,{ignoreSearch:!vkey}).then(function(hit){
      var usable=false;
      if(hit){
        if(vkey)usable=true;
        /* البوابة بتتغير مع bump الـVERSION اللي بيتمسح معاه الكاش كله،
           فمفيش خطر نسخة عالقة، ومحتاجة تفتح مع أول طلب من غير شبكة */
        else if(key==="auth/content-gate.js")usable=true;
        else if(isImage||isStatic)usable=true;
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
      var net=fetch(new Request(r.url,{cache:"no-cache"})).then(function(resp){
        if(resp&&resp.ok)c.put(ckey,resp.clone());
        return resp;
      }).catch(function(){return null;});
      if(!hit)return net.then(function(resp){return resp||new Response("offline",{status:503});});
      /* شبكة معلّقة (موبايل ضعيف): منستناش أكتر من 4 ثواني — بنعرض المخزّن،
         والطلب بيكمل ويحدّث الكاش لما يوصل. نفس اللي كان في SW المادة. */
      return Promise.race([net,new Promise(function(res){setTimeout(function(){res(hit);},4000);})])
        .then(function(resp){return resp||hit;});
    });
  });
  }));
});
