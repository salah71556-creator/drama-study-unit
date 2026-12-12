/* study-books: the shelf list, and the book and video files themselves.

   The files used to live in Workers KV. KV allows 1,000 writes a day for the
   whole Cloudflare account, and this account shares that budget with the
   assistant's rate counter, so a busy upload day could stop the shelf from
   taking anything new. Every file is now a plain file in the site's own repo:

     books/files/<id>.pdf     the book
     books/files/<id>.jpg     its cover
     videos/files/<id>.mp4    a video

   Reading them costs no KV operation and has no daily cap. KV keeps only the
   small shelf list, plus a copy of each file for the first hour after it is
   uploaded, because Pages needs about a minute to publish a new commit.

   Uploads and deletes carry the X-Upload-Key header. The site's own "+" tile
   cannot hold a key, so a browser upload from the site's origin is still
   allowed, at the same 24 MB, ten a day per address.

   GET    /                    health
   GET    /books               shelf list, ?subject=<name> filters it
   POST   /books               multipart: file, title, pages, cover, subject
   GET    /books/<id>          the PDF
   GET    /books/<id>/cover    the cover jpeg
   DELETE /books/<id>
   GET    /videos              video list, ?subject=<name> filters it
   POST   /videos              multipart: file, subject, title, section, duration
   GET    /videos/<id>         the mp4, byte ranges passed through
   DELETE /videos/<id>
   GET    /slides              slide list, ?subject=<name> filters it
   POST   /slides              multipart: file, subject, title, section
   GET    /slides/<id>         the deck (pdf, png, jpg or pptx)
   DELETE /slides/<id>
   GET    /audio               audio list, ?subject=<name> filters it
   POST   /audio               multipart: file, subject, title, section
   GET    /audio/<id>          the recording, byte ranges passed through
   DELETE /audio/<id>
   POST   /tmp/<key>?n=<i>     a scratch part, for a file too big for one request
   GET    /tmp/<key>?parts=<n> the scratch parts joined
   DELETE /tmp/<key>?parts=<n>
*/

const SITE = "salah71556-creator.github.io";
const PAGES = "https://salah71556-creator.github.io/drama-study-unit";
const GH_REPO = "salah71556-creator/drama-study-unit";
const GH_BRANCH = "main";

const MAX_BYTES = 24 * 1024 * 1024;      /* the site refuses anything larger */
const GIT_MAX = 16 * 1024 * 1024;        /* larger than this, KV keeps the only copy */
const STAGE_TTL = 3600;                  /* how long a fresh upload waits in KV for Pages */
const MAX_COVER = 400 * 1024;
const MAX_BOOKS = 60;
const MAX_VIDEO = 40 * 1024 * 1024;
const MAX_VIDEOS = 200;
const MAX_SLIDE = 40 * 1024 * 1024;
const MAX_SLIDES = 200;
const MAX_AUDIO = 40 * 1024 * 1024;
const MAX_AUDIOS = 200;
const AUDIO_TYPES = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  ogg: "audio/ogg",
};
/* the files that sit beside an audio overview: its transcript and its cover */
const SIDE_TYPES = {
  vtt: "text/vtt",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function audioExt(name, mime) {
  const m = String(mime || "").toLowerCase();
  if (m.indexOf("mpeg") >= 0 || m.indexOf("mp3") >= 0) return "mp3";
  if (m.indexOf("mp4") >= 0 || m.indexOf("m4a") >= 0 || m.indexOf("aac") >= 0) return "m4a";
  if (m.indexOf("wav") >= 0) return "wav";
  if (m.indexOf("ogg") >= 0 || m.indexOf("opus") >= 0) return "ogg";
  const hit = /\.([a-z0-9]{2,5})$/.exec(String(name || "").toLowerCase());
  if (hit && AUDIO_TYPES[hit[1]]) return hit[1];
  return "mp3";
}
const SLIDE_TYPES = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  bin: "application/octet-stream",
};

/* a deck arrives as a PDF, an image or a PowerPoint file; the extension keeps
   the Pages path and the content type right, and the record carries it so a
   later GET or DELETE can find the file again */
function slideExt(name, mime) {
  const m = String(mime || "").toLowerCase();
  if (m.indexOf("pdf") >= 0) return "pdf";
  if (m.indexOf("png") >= 0) return "png";
  if (m.indexOf("jpeg") >= 0 || m.indexOf("jpg") >= 0) return "jpg";
  if (m.indexOf("presentation") >= 0) return "pptx";
  const hit = /\.([a-z0-9]{2,5})$/.exec(String(name || "").toLowerCase());
  if (hit && SLIDE_TYPES[hit[1]]) return hit[1] === "jpeg" ? "jpg" : hit[1];
  return "pdf";
}
const UPLOADS_PER_DAY = 500;             /* with the key: per type, per address, per day */
const ANON_MAX = 24 * 1024 * 1024;       /* the site's own + tile sends no key, so it keeps the same size limit */
const ANON_PER_DAY = 10;                 /* and only ten of those an address gets in a day */

function corsHeaders(origin) {
  const h = {
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Range",
    "Access-Control-Expose-Headers": "Content-Length,Content-Range,Accept-Ranges",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origin && (origin === "https://" + SITE || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin))) {
    h["Access-Control-Allow-Origin"] = origin;
  }
  return h;
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    }, corsHeaders(origin)),
  });
}

function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max || 120);
}

/* Uploads and deletes carry a shared key. The site's own "+" tile cannot hold
   one without publishing it in the page, so a browser upload from the site's
   origin still goes through: capped at 10 MB and five a day per address. */
function keyOk(request, env) {
  const sent = request.headers.get("X-Upload-Key") || "";
  return !!(env.UPLOAD_KEY && sent && sent === env.UPLOAD_KEY);
}

function newId() {
  const a = new Uint8Array(10);
  crypto.getRandomValues(a);
  return Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* ── the shelf list: one Durable Object ────────────────────────────────────
   The list used to be read from KV, changed, and written back. Two agents
   uploading at the same moment each read the same list and the second write
   dropped the first upload: the file was on the server and missing from the
   shelf. Every change now goes through this one object, which handles one
   request at a time and keeps the list in its own strongly consistent storage,
   so nothing can be lost. KV still holds the file bytes. */
export class ShelfIndex {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async seed(key) {
    const fromKv = await this.env.BOOKS.get(key, "json");
    const list = Array.isArray(fromKv) ? fromKv : [];
    await this.state.storage.put(key, list);
    return list;
  }

  async fetch(req) {
    const u = new URL(req.url);
    const key = u.searchParams.get("key") || "index";
    let list = await this.state.storage.get(key);
    if (!Array.isArray(list)) list = await this.seed(key);
    const out = (o) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } });

    if (u.pathname === "/get") return out(list);

    if (u.pathname === "/add") {
      const item = await req.json();
      if (item && item.id && !list.some((x) => x.id === item.id)) {
        list.unshift(item);
        await this.state.storage.put(key, list);
      }
      return out({ ok: true, n: list.length });
    }

    if (u.pathname === "/remove") {
      const id = u.searchParams.get("id") || "";
      const left = list.filter((x) => x.id !== id);
      if (left.length !== list.length) await this.state.storage.put(key, left);
      return out({ ok: true, removed: list.length - left.length });
    }

    if (u.pathname === "/put") {
      const next = await req.json();
      if (Array.isArray(next)) {
        await this.state.storage.put(key, next);
        return out({ ok: true, n: next.length });
      }
      return out({ ok: false, error: "list" });
    }

    return new Response(JSON.stringify({ error: "route" }), { status: 404 });
  }
}

function shelfStub(env) {
  return env.SHELF ? env.SHELF.get(env.SHELF.idFromName("shelf")) : null;
}

async function readIndex(env, key) {
  const k = key || "index";
  const stub = shelfStub(env);
  if (!stub) {
    const v = await env.BOOKS.get(k, "json");
    return Array.isArray(v) ? v : [];
  }
  const r = await stub.fetch("https://shelf/get?key=" + k);
  const j = await r.json();
  return Array.isArray(j) ? j : [];
}

/* every change goes through the object, so two uploads at the same moment
   both land instead of one overwriting the other */
async function addToIndex(env, key, item) {
  const k = key || "index";
  const stub = shelfStub(env);
  if (!stub) {
    const list = await readIndex(env, k);
    if (!list.some((x) => x.id === item.id)) list.unshift(item);
    await env.BOOKS.put(k, JSON.stringify(list));
    return;
  }
  await stub.fetch("https://shelf/add?key=" + k, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
}

async function removeFromIndex(env, key, id) {
  const k = key || "index";
  const stub = shelfStub(env);
  if (!stub) {
    const list = await readIndex(env, k);
    const left = list.filter((x) => x.id !== id);
    await env.BOOKS.put(k, JSON.stringify(left));
    return list.length - left.length;
  }
  const r = await stub.fetch("https://shelf/remove?key=" + k + "&id=" + encodeURIComponent(id));
  const j = await r.json();
  return (j && j.removed) || 0;
}

/* base64 in chunks: a 16 MB file would overflow the stack in one fromCharCode */
function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  }
  return btoa(bin);
}

/* Put one file in the repo. Books get a random id, so a name never collides and
   the contents API creates the commit without asking for an existing sha. */
async function commitFile(env, path, bytes, note) {
  if (!env.GH_TOKEN || !bytes || !bytes.byteLength) return false;
  const body = JSON.stringify({
    message: "shelf: " + (note || path),
    content: toBase64(bytes),
    branch: GH_BRANCH,
  });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch("https://api.github.com/repos/" + GH_REPO + "/contents/" + path, {
        method: "PUT",
        headers: {
          Authorization: "Bearer " + env.GH_TOKEN,
          Accept: "application/vnd.github+json",
          "User-Agent": "study-books-worker",
          "Content-Type": "application/json",
        },
        body,
      });
      if (r.ok) return true;
      if (r.status === 409) continue;          /* another commit landed first: try again */
      return false;
    } catch (e) {
      return false;
    }
  }
  return false;
}

/* ── the bytes of a big upload ──────────────────────────────────────────────
   A 26 MB file base64'd in one go does not fit in a Worker's memory, so a file
   over GIT_MAX goes to the repo straight off the upload stream: the request
   body is turned into base64 piece by piece and the JSON body of the GitHub
   call is built as a stream too, so nothing holds the whole file twice. */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function b64Stream(readable) {
  let carry = new Uint8Array(0);
  return readable.pipeThrough(new TransformStream({
    transform(chunk, ctrl) {
      let buf = chunk;
      if (carry.length) {
        buf = new Uint8Array(carry.length + chunk.length);
        buf.set(carry, 0);
        buf.set(chunk, carry.length);
      }
      const n = buf.length - (buf.length % 3);
      if (n) {
        let out = "";
        for (let i = 0; i < n; i += 3) {
          const a = buf[i], b = buf[i + 1], c = buf[i + 2];
          out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + B64[((b & 15) << 2) | (c >> 6)] + B64[c & 63];
        }
        ctrl.enqueue(new TextEncoder().encode(out));
      }
      carry = buf.slice(n);
    },
    flush(ctrl) {
      if (!carry.length) return;
      let out;
      if (carry.length === 1) {
        const a = carry[0];
        out = B64[a >> 2] + B64[(a & 3) << 4] + "==";
      } else {
        const a = carry[0], b = carry[1];
        out = B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + B64[(b & 15) << 2] + "=";
      }
      ctrl.enqueue(new TextEncoder().encode(out));
    },
  }));
}

async function commitStream(env, path, stream, note) {
  if (!env.GH_TOKEN || !stream) return false;
  const meta = JSON.stringify({ message: "shelf: " + (note || path), branch: GH_BRANCH });
  const head = new TextEncoder().encode(meta.slice(0, -1) + ',"content":"');
  const tail = new TextEncoder().encode('"}');
  const body = new ReadableStream({
    async start(ctrl) {
      ctrl.enqueue(head);
      const reader = b64Stream(stream).getReader();
      for (;;) {
        const step = await reader.read();
        if (step.done) break;
        ctrl.enqueue(step.value);
      }
      ctrl.enqueue(tail);
      ctrl.close();
    },
  });
  try {
    const r = await fetch("https://api.github.com/repos/" + GH_REPO + "/contents/" + path, {
      method: "PUT",
      headers: {
        Authorization: "Bearer " + env.GH_TOKEN,
        Accept: "application/vnd.github+json",
        "User-Agent": "study-books-worker",
        "Content-Type": "application/json",
      },
      body,
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}

/* the repo first: that copy is the one every reader gets. A file small enough
   to hold in memory also gets an hour in KV, so it opens before Pages
   publishes the commit. */
async function storeFile(env, path, file, kvKey, meta) {
  if (file.size > GIT_MAX) {
    return await commitStream(env, path, file.stream(), meta.title);
  }
  const buf = await file.arrayBuffer();
  const inRepo = await commitFile(env, path, buf, meta.title);
  await env.BOOKS.put(kvKey, buf, Object.assign({ metadata: meta }, inRepo ? { expirationTtl: STAGE_TTL } : {}));
  return inRepo;
}

async function removeFile(env, path, note) {
  if (!env.GH_TOKEN) return false;
  const base = "https://api.github.com/repos/" + GH_REPO + "/contents/" + path;
  const headers = {
    Authorization: "Bearer " + env.GH_TOKEN,
    Accept: "application/vnd.github+json",
    "User-Agent": "study-books-worker",
  };
  try {
    const got = await fetch(base + "?ref=" + GH_BRANCH, { headers });
    if (!got.ok) return false;
    const meta = await got.json();
    const r = await fetch(base, {
      method: "DELETE",
      headers: Object.assign({ "Content-Type": "application/json" }, headers),
      body: JSON.stringify({ message: "shelf: remove " + (note || path), sha: meta.sha, branch: GH_BRANCH }),
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}

/* The repo is the source of the bytes; KV is only the first-hour copy of a
   fresh upload. If Pages does not have the file, fall back to KV. */
async function serveFile(env, request, origin, kind, id, ext) {
  const se = ext || "pdf";
  const spec = kind === "c"
    ? { path: "/books/files/" + id + ".jpg", type: "image/jpeg", kv: "c:" + id }
    : kind === "v"
      ? { path: "/videos/files/" + id + ".mp4", type: "video/mp4", kv: "v:" + id }
      : kind === "s"
        ? { path: "/slides/files/" + id + "." + se, type: SLIDE_TYPES[se] || "application/pdf", kv: "s:" + id, dl: se === "pptx" }
        : kind === "a"
          ? { path: "/audio/files/" + id + "." + se, type: AUDIO_TYPES[se] || "audio/mpeg", kv: "a:" + id }
          : kind === "t"
            ? { path: "/audio/files/" + id + "." + se, type: SIDE_TYPES[se] || "text/vtt", kv: null }
            : { path: "/books/files/" + id + ".pdf", type: "application/pdf", kv: "b:" + id };

  const range = request.headers.get("Range");
  let up = null;
  try {
    up = await fetch(PAGES + spec.path, { headers: range ? { Range: range } : {} });
  } catch (e) {
    up = null;
  }

  if (!up || (up.status !== 200 && up.status !== 206)) {
    /* Pages needs about a minute to publish a new commit, and a "not found"
       served in that window must not stick: ask again, past any cached copy. */
    try {
      const again = await fetch(PAGES + spec.path + "?b=" + Date.now(), { headers: range ? { Range: range } : {} });
      if (again && (again.status === 200 || again.status === 206)) up = again;
    } catch (e) {}
  }

  if (up && (up.status === 200 || up.status === 206)) {
    const h = new Headers(corsHeaders(origin));
    h.set("Content-Type", spec.type);
    h.set("Accept-Ranges", "bytes");
    h.set("Cache-Control", "private, max-age=1800");
    ["Content-Length", "Content-Range", "ETag", "Last-Modified"].forEach((k) => {
      const v = up.headers.get(k);
      if (v) h.set(k, v);
    });
    if (kind === "b" && !range) h.set("Content-Disposition", 'inline; filename="book.pdf"');
    if (spec.dl) h.set("Content-Disposition", 'attachment; filename="slides.' + se + '"');
    return new Response(up.body, { status: up.status, headers: h });
  }

  const got = spec.kv ? await env.BOOKS.getWithMetadata(spec.kv, "arrayBuffer") : null;
  if (!got || !got.value) return json({ ok: false, error: "not_found" }, 404, origin);
  if (kind === "v" || kind === "a") return mediaResponse(got.value, request, origin, spec.type);
  return new Response(got.value, {
    status: 200,
    headers: Object.assign({
      "Content-Type": spec.type,
      "Cache-Control": "private, max-age=3600",
      "Accept-Ranges": "none",
    }, corsHeaders(origin)),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    try {
      if (path === "/" && request.method === "GET") {
        return json({ ok: true, service: "study-books", storage: "github-pages" }, 200, origin);
      }

      if (path === "/books" && request.method === "GET") {
        const list = await readIndex(env);
        const subject = (url.searchParams.get("subject") || "").slice(0, 40);
        return json({ ok: true, books: subject ? list.filter((b) => b.subject === subject) : list }, 200, origin);
      }

      if (path === "/books" && request.method === "POST") {
        return await upload(request, env, origin);
      }

      if (path === "/videos" && request.method === "GET") {
        const subject = (url.searchParams.get("subject") || "").slice(0, 40);
        const list = await readIndex(env, "vindex");
        return json({ ok: true, videos: subject ? list.filter((v) => v.subject === subject) : list }, 200, origin);
      }

      if (path === "/videos" && request.method === "POST") {
        return await uploadVideo(request, env, origin);
      }

      if (path === "/slides" && request.method === "GET") {
        const subject = (url.searchParams.get("subject") || "").slice(0, 40);
        const list = await readIndex(env, "sindex");
        return json({ ok: true, slides: subject ? list.filter((s) => s.subject === subject) : list }, 200, origin);
      }

      if (path === "/slides" && request.method === "POST") {
        return await uploadSlide(request, env, origin);
      }

      if (path === "/audio" && request.method === "GET") {
        const subject = (url.searchParams.get("subject") || "").slice(0, 40);
        const list = await readIndex(env, "aindex");
        return json({ ok: true, audio: subject ? list.filter((a) => a.subject === subject) : list }, 200, origin);
      }

      if (path === "/audio" && request.method === "POST") {
        return await uploadAudio(request, env, origin);
      }

      /* a scratch shelf: a big file that cannot come down through the normal
         path is posted here in parts, collected once, then deleted */
      const tm = path.match(/^\/tmp\/([a-zA-Z0-9]{6,40})$/);
      if (tm && request.method === "POST") {
        const n = Math.max(0, Math.min(999, parseInt(url.searchParams.get("n") || "0", 10) || 0));
        const buf = await request.arrayBuffer();
        if (!buf.byteLength || buf.byteLength > 8 * 1024 * 1024) return json({ ok: false, error: "part" }, 413, origin);
        await env.BOOKS.put("t:" + tm[1] + ":" + String(n).padStart(3, "0"), buf, { expirationTtl: 3600 });
        return json({ ok: true, n, size: buf.byteLength }, 200, origin);
      }
      if (tm && request.method === "GET") {
        const count = Math.max(0, Math.min(999, parseInt(url.searchParams.get("parts") || "0", 10) || 0));
        const parts = [];
        for (let i = 0; i < count; i++) {
          const v = await env.BOOKS.get("t:" + tm[1] + ":" + String(i).padStart(3, "0"), "arrayBuffer");
          if (v) parts.push(new Uint8Array(v));
        }
        if (!parts.length) return json({ ok: false, error: "empty" }, 404, origin);
        const total = parts.reduce((s, a) => s + a.byteLength, 0);
        const out = new Uint8Array(total);
        let off = 0;
        for (const a of parts) { out.set(a, off); off += a.byteLength; }
        return new Response(out, { status: 200, headers: Object.assign({ "Content-Type": "application/pdf", "Content-Length": String(total) }, corsHeaders(origin)) });
      }
      if (tm && request.method === "DELETE") {
        const count = Math.max(0, Math.min(999, parseInt(url.searchParams.get("parts") || "0", 10) || 0));
        for (let i = 0; i < count; i++) await env.BOOKS.delete("t:" + tm[1] + ":" + String(i).padStart(3, "0"));
        return json({ ok: true }, 200, origin);
      }

      const vm = path.match(/^\/videos\/([a-f0-9]{8,40})$/);
      if (vm && request.method === "GET") {
        /* the shelf list is the authority: a deleted file must not keep coming
           back from a CDN copy of the repo */
        const rec = (await readIndex(env, "vindex")).find((v) => v.id === vm[1]);
        if (!rec) return json({ ok: false, error: "not_found" }, 404, origin);
        return await serveFile(env, request, origin, "v", vm[1]);
      }

      if (vm && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const id = vm[1];
        await env.BOOKS.delete("v:" + id);
        const removed = await removeFromIndex(env, "vindex", id);
        await removeFile(env, "videos/files/" + id + ".mp4", id);
        return json({ ok: true, removed }, 200, origin);
      }

      const sm = path.match(/^\/slides\/([a-f0-9]{8,40})$/);
      if (sm && request.method === "GET") {
        const rec = (await readIndex(env, "sindex")).find((s) => s.id === sm[1]);
        return await serveFile(env, request, origin, "s", sm[1], rec && rec.ext);
      }

      if (sm && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const list = await readIndex(env, "sindex");
        const rec = list.find((s) => s.id === sm[1]);
        await env.BOOKS.delete("s:" + sm[1]);
        const removed = await removeFromIndex(env, "sindex", sm[1]);
        await removeFile(env, "slides/files/" + sm[1] + "." + ((rec && rec.ext) || "pdf"), sm[1]);
        return json({ ok: true, removed }, 200, origin);
      }

      const am = path.match(/^\/audio\/([a-f0-9]{8,40})$/);
      if (am && request.method === "GET") {
        const rec = (await readIndex(env, "aindex")).find((a) => a.id === am[1]);
        return await serveFile(env, request, origin, "a", am[1], rec && rec.ext);
      }

      /* the files that sit beside the player: transcript (.vtt) and cover (.jpg) */
      const at = path.match(/^\/audio\/([a-f0-9]{8,40})\.(vtt|jpg|png|webp)$/);
      if (at && request.method === "GET") {
        return await serveFile(env, request, origin, "t", at[1], at[2]);
      }

      if (at && request.method === "POST") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const buf = await request.arrayBuffer();
        if (!buf.byteLength) return json({ ok: false, error: "empty" }, 400, origin);
        if (buf.byteLength > 5 * 1024 * 1024) return json({ ok: false, error: "big", max: 5 * 1024 * 1024 }, 413, origin);
        const inRepo = await commitFile(env, "audio/files/" + at[1] + "." + at[2], buf, at[2] + " " + at[1]);
        if (!inRepo) return json({ ok: false, error: "repo" }, 502, origin);
        return json({ ok: true, id: at[1], ext: at[2], size: buf.byteLength, inRepo: true }, 200, origin);
      }

      if (am && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const list = await readIndex(env, "aindex");
        const rec = list.find((a) => a.id === am[1]);
        await env.BOOKS.delete("a:" + am[1]);
        const removed = await removeFromIndex(env, "aindex", am[1]);
        await removeFile(env, "audio/files/" + am[1] + "." + ((rec && rec.ext) || "mp3"), am[1]);
        for (const sx of ["vtt", "jpg", "png", "webp"]) await removeFile(env, "audio/files/" + am[1] + "." + sx, am[1]);
        return json({ ok: true, removed }, 200, origin);
      }

      const m = path.match(/^\/books\/([a-f0-9]{8,40})(\/cover)?$/);
      if (m && request.method === "GET") {
        const rec = (await readIndex(env)).find((b) => b.id === m[1]);
        if (!rec) return json({ ok: false, error: "not_found" }, 404, origin);
        return await serveFile(env, request, origin, m[2] ? "c" : "b", m[1]);
      }

      if (m && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const id = m[1];
        await env.BOOKS.delete("b:" + id);
        await env.BOOKS.delete("c:" + id);
        const removed = await removeFromIndex(env, "index", id);
        await removeFile(env, "books/files/" + id + ".pdf", id);
        await removeFile(env, "books/files/" + id + ".jpg", id);
        return json({ ok: true, removed }, 200, origin);
      }

      return json({ ok: false, error: "not_found" }, 404, origin);
    } catch (e) {
      const msg = String(e && e.message || e);
      /* the free plan's 1,000 KV writes a day are shared with the assistant's rate counter */
      if (/limit exceeded/i.test(msg)) return json({ ok: false, error: "quota_day" }, 429, origin);
      return json({ ok: false, error: "server", detail: msg.slice(0, 200) }, 500, origin);
    }
  },
};

async function upload(request, env, origin) {
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  const rlKey = "rl:" + ip + ":" + day;
  const used = parseInt((await env.BOOKS.get(rlKey)) || "0", 10) || 0;
  if (used >= UPLOADS_PER_DAY) {
    return json({ ok: false, error: "limit_day" }, 429, origin);
  }

  let form;
  try {
    form = await request.formData();
  } catch (e) {
    return json({ ok: false, error: "form" }, 400, origin);
  }

  const file = form.get("file");
  if (!file || typeof file === "string") return json({ ok: false, error: "file" }, 400, origin);
  if (file.size > MAX_BYTES) return json({ ok: false, error: "big", max: MAX_BYTES }, 413, origin);
  if (file.size < 1000) return json({ ok: false, error: "small" }, 400, origin);

  if (!keyOk(request, env)) {
    if ((request.headers.get("Origin") || "") !== "https://" + SITE) return json({ ok: false, error: "forbidden" }, 403, origin);
    if (file.size > ANON_MAX) return json({ ok: false, error: "big", max: ANON_MAX }, 413, origin);
    if (used >= ANON_PER_DAY) return json({ ok: false, error: "limit_day" }, 429, origin);
  }

  const list = await readIndex(env);
  if (list.length >= MAX_BOOKS) return json({ ok: false, error: "shelf_full" }, 507, origin);

  const buf = await file.arrayBuffer();
  const id = newId();
  const title = clean(form.get("title"), 120) || "كتاب";
  const pages = Math.max(0, Math.min(5000, parseInt(form.get("pages") || "0", 10) || 0));
  const added = Date.now();
  const subject = clean(form.get("subject"), 40);

  let coverBytes = null;
  const cover = form.get("cover");
  if (cover && typeof cover !== "string") {
    const cv = await cover.arrayBuffer();
    if (cv.byteLength && cv.byteLength <= MAX_COVER) coverBytes = cv;
  }

  /* the repo first: that copy is the one every reader gets */
  const inRepo = buf.byteLength <= GIT_MAX
    ? await commitFile(env, "books/files/" + id + ".pdf", buf, title)
    : false;
  const coverInRepo = inRepo && coverBytes
    ? await commitFile(env, "books/files/" + id + ".jpg", coverBytes, title)
    : false;

  /* KV keeps the file only while Pages catches up (an hour); if the repo copy
     did not go through, KV keeps it for good, exactly as before */
  const opts = inRepo ? { expirationTtl: STAGE_TTL } : {};
  await env.BOOKS.put("b:" + id, buf, Object.assign({
    metadata: { title, pages, size: buf.byteLength, added },
  }, opts));
  if (coverBytes) {
    await env.BOOKS.put("c:" + id, coverBytes, inRepo && coverInRepo ? { expirationTtl: STAGE_TTL } : {});
  }

  await addToIndex(env, "index", { id, title, pages, size: buf.byteLength, added, hasCover: !!coverBytes, subject });
  await env.BOOKS.put(rlKey, String(used + 1), { expirationTtl: 90000 });

  return json({ ok: true, id, title, pages, size: buf.byteLength, hasCover: !!coverBytes, subject, inRepo }, 200, origin);
}

/* ── videos: one MP4 per section of a subject, 1–2 MB each. Seeking needs byte
      ranges; Pages serves them, and the KV fallback slices the buffer itself. ── */
function mediaResponse(buf, request, origin, type) {
  const total = buf.byteLength;
  const range = request.headers.get("Range");
  const base = {
    "Content-Type": type || "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
  };
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (m) {
      let start = m[1] === "" ? null : parseInt(m[1], 10);
      let end = m[2] === "" ? null : parseInt(m[2], 10);
      if (start === null && end !== null) { start = Math.max(0, total - end); end = total - 1; }
      if (start === null) start = 0;
      if (end === null || end >= total) end = total - 1;
      if (start > end || start >= total) {
        return new Response(null, { status: 416, headers: Object.assign({ "Content-Range": "bytes */" + total }, corsHeaders(origin)) });
      }
      const slice = buf.slice(start, end + 1);
      return new Response(slice, {
        status: 206,
        headers: Object.assign({
          "Content-Range": "bytes " + start + "-" + end + "/" + total,
          "Content-Length": String(slice.byteLength),
        }, base, corsHeaders(origin)),
      });
    }
  }
  return new Response(buf, { status: 200, headers: Object.assign({ "Content-Length": String(total) }, base, corsHeaders(origin)) });
}

async function uploadVideo(request, env, origin) {
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  const rlKey = "vrl:" + ip + ":" + day;
  const used = parseInt((await env.BOOKS.get(rlKey)) || "0", 10) || 0;
  if (used >= UPLOADS_PER_DAY) return json({ ok: false, error: "limit_day" }, 429, origin);

  let form;
  try { form = await request.formData(); } catch (e) { return json({ ok: false, error: "form" }, 400, origin); }

  const file = form.get("file");
  if (!file || typeof file === "string") return json({ ok: false, error: "file" }, 400, origin);
  if (file.size > MAX_VIDEO) return json({ ok: false, error: "big", max: MAX_VIDEO }, 413, origin);

  if (!keyOk(request, env)) {
    if ((request.headers.get("Origin") || "") !== "https://" + SITE) return json({ ok: false, error: "forbidden" }, 403, origin);
    if (file.size > ANON_MAX) return json({ ok: false, error: "big", max: ANON_MAX }, 413, origin);
    if (used >= ANON_PER_DAY) return json({ ok: false, error: "limit_day" }, 429, origin);
  }

  const list = await readIndex(env, "vindex");
  if (list.length >= MAX_VIDEOS) return json({ ok: false, error: "shelf_full" }, 507, origin);

  const id = newId();
  const rec = {
    id,
    subject: clean(form.get("subject"), 40),
    title: clean(form.get("title"), 140) || "فيديو",
    section: clean(form.get("section"), 140),
    duration: Math.max(0, Math.min(36000, parseInt(form.get("duration") || "0", 10) || 0)),
    size: file.size,
    added: Date.now(),
  };

  const inRepo = await storeFile(env, "videos/files/" + id + ".mp4", file, "v:" + id, {
    title: rec.title, subject: rec.subject, size: rec.size,
  });
  await addToIndex(env, "vindex", rec);
  await env.BOOKS.put(rlKey, String(used + 1), { expirationTtl: 90000 });
  return json(Object.assign({ ok: true, inRepo }, rec), 200, origin);
}

/* ── slides: the deck that goes with a video, one file per section ── */
async function uploadSlide(request, env, origin) {
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  const rlKey = "srl:" + ip + ":" + day;
  const used = parseInt((await env.BOOKS.get(rlKey)) || "0", 10) || 0;
  if (used >= UPLOADS_PER_DAY) return json({ ok: false, error: "limit_day" }, 429, origin);

  let form;
  try { form = await request.formData(); } catch (e) { return json({ ok: false, error: "form" }, 400, origin); }

  const file = form.get("file");
  if (!file || typeof file === "string") return json({ ok: false, error: "file" }, 400, origin);
  if (file.size > MAX_SLIDE) return json({ ok: false, error: "big", max: MAX_SLIDE }, 413, origin);

  if (!keyOk(request, env)) {
    if ((request.headers.get("Origin") || "") !== "https://" + SITE) return json({ ok: false, error: "forbidden" }, 403, origin);
    if (file.size > ANON_MAX) return json({ ok: false, error: "big", max: ANON_MAX }, 413, origin);
    if (used >= ANON_PER_DAY) return json({ ok: false, error: "limit_day" }, 429, origin);
  }

  const list = await readIndex(env, "sindex");
  if (list.length >= MAX_SLIDES) return json({ ok: false, error: "shelf_full" }, 507, origin);

  const id = newId();
  const ext = slideExt(file.name, file.type);
  const rec = {
    id,
    ext,
    subject: clean(form.get("subject"), 40),
    title: clean(form.get("title"), 140) || "سلايدات",
    section: clean(form.get("section"), 140),
    size: file.size,
    added: Date.now(),
  };

  const inRepo = await storeFile(env, "slides/files/" + id + "." + ext, file, "s:" + id, {
    title: rec.title, subject: rec.subject, size: rec.size, ext: ext,
  });
  await addToIndex(env, "sindex", rec);
  await env.BOOKS.put(rlKey, String(used + 1), { expirationTtl: 90000 });
  return json(Object.assign({ ok: true, inRepo }, rec), 200, origin);
}

/* ── audio: the Audio Overview that goes with a section ── */
async function uploadAudio(request, env, origin) {
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  const rlKey = "arl:" + ip + ":" + day;
  const used = parseInt((await env.BOOKS.get(rlKey)) || "0", 10) || 0;
  if (used >= UPLOADS_PER_DAY) return json({ ok: false, error: "limit_day" }, 429, origin);

  let form;
  try { form = await request.formData(); } catch (e) { return json({ ok: false, error: "form" }, 400, origin); }

  const file = form.get("file");
  if (!file || typeof file === "string") return json({ ok: false, error: "file" }, 400, origin);
  if (file.size > MAX_AUDIO) return json({ ok: false, error: "big", max: MAX_AUDIO }, 413, origin);

  if (!keyOk(request, env)) {
    if ((request.headers.get("Origin") || "") !== "https://" + SITE) return json({ ok: false, error: "forbidden" }, 403, origin);
    if (file.size > ANON_MAX) return json({ ok: false, error: "big", max: ANON_MAX }, 413, origin);
    if (used >= ANON_PER_DAY) return json({ ok: false, error: "limit_day" }, 429, origin);
  }

  const list = await readIndex(env, "aindex");
  if (list.length >= MAX_AUDIOS) return json({ ok: false, error: "shelf_full" }, 507, origin);

  const id = newId();
  const ext = audioExt(file.name, file.type);
  const rec = {
    id,
    ext,
    subject: clean(form.get("subject"), 40),
    title: clean(form.get("title"), 140) || "ملخص صوتي",
    section: clean(form.get("section"), 140),
    size: file.size,
    added: Date.now(),
  };

  const inRepo = await storeFile(env, "audio/files/" + id + "." + ext, file, "a:" + id, {
    title: rec.title, subject: rec.subject, size: rec.size, ext: ext,
  });
  await addToIndex(env, "aindex", rec);
  await env.BOOKS.put(rlKey, String(used + 1), { expirationTtl: 90000 });
  return json(Object.assign({ ok: true, inRepo }, rec), 200, origin);
}
