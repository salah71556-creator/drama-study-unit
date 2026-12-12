/* DRAFT — not deployed. Kept for when the subscription lock is picked up again.
 *
 * This is the study-books Worker as it would look with the material behind an
 * account: every book, page image, video, slide and audio file is read from the
 * private repo salah71556-creator/drama-study-content with the Worker's own
 * read token, and a request for a file needs either a Firebase ID token or the
 * short signed session token POST /session hands out (which <img>, <video> and
 * <audio> URLs can carry as ?t= or as /f/t/<token>/<path>).
 *
 * The live Worker is still the GitHub-Pages one in worker/study-books.js,
 * including its 404 retry fix. Nothing here is published; the staging copy
 * lives at study-books-next.salah-study.workers.dev.
 *
 * Its companion pieces, also not deployed:
 *   worker/study-ai.js          (in this repo) the assistant, now per account
 *   auth/content-gate.js        (in this repo) the browser side of the gate
 *   private repo drama-study-content holds the 1,359 content files
 */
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

/* Content lives in a private repo; only this Worker can read it. */
const CONTENT_REPO = "salah71556-creator/drama-study-content";
const CONTENT_BRANCH = "main";
const RAW = "https://raw.githubusercontent.com/" + CONTENT_REPO + "/" + CONTENT_BRANCH + "/";
const CONTENT_PREFIXES = ["books/pages/", "books/live/", "books/files/", "books/audio/", "videos/files/", "slides/files/", "audio/files/"];
const FIREBASE_PROJECT = "myvault-4e3b9";
const SESSION_TTL = 1200;                 /* a signed asset token lives 20 minutes, renewed silently */
const FILE_TYPES = {
  webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif",
  pdf: "application/pdf", mp4: "video/mp4", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav",
  ogg: "audio/ogg", html: "text/html; charset=utf-8", js: "application/javascript; charset=utf-8",
  json: "application/json; charset=utf-8", css: "text/css; charset=utf-8",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
function fileType(path) {
  const m = /\.([a-z0-9]{2,5})$/i.exec(String(path || ""));
  return (m && FILE_TYPES[m[1].toLowerCase()]) || "application/octet-stream";
}

const MAX_BYTES = 24 * 1024 * 1024;      /* the site refuses anything larger */
const GIT_MAX = 16 * 1024 * 1024;        /* larger than this, KV keeps the only copy */
const STAGE_TTL = 3600;                  /* how long a fresh upload waits in KV for Pages */
const MAX_COVER = 400 * 1024;
const MAX_BOOKS = 60;
const MAX_VIDEO = 20 * 1024 * 1024;
const MAX_VIDEOS = 200;
const MAX_SLIDE = 20 * 1024 * 1024;
const MAX_SLIDES = 200;
const MAX_AUDIO = 20 * 1024 * 1024;
const MAX_AUDIOS = 200;
const AUDIO_TYPES = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  ogg: "audio/ogg",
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
const UPLOADS_PER_DAY = 25;
const ANON_MAX = 24 * 1024 * 1024;       /* the site's own + tile sends no key, so it keeps the same size limit */
const ANON_PER_DAY = 10;                 /* and only ten of those an address gets in a day */

function corsHeaders(origin) {
  const h = {
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Range,Authorization",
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

async function readIndex(env, key) {
  const v = await env.BOOKS.get(key || "index", "json");
  return Array.isArray(v) ? v : [];
}

async function writeIndex(env, list, key) {
  await env.BOOKS.put(key || "index", JSON.stringify(list));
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
  const tok = env.CONTENT_TOKEN || env.GH_TOKEN;
  if (!tok || !bytes || !bytes.byteLength) return false;
  const body = JSON.stringify({
    message: "shelf: " + (note || path),
    content: toBase64(bytes),
    branch: CONTENT_BRANCH,
  });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch("https://api.github.com/repos/" + CONTENT_REPO + "/contents/" + path, {
        method: "PUT",
        headers: {
          Authorization: "Bearer " + tok,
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

async function removeFile(env, path, note) {
  const tok = env.CONTENT_TOKEN || env.GH_TOKEN;
  if (!tok) return false;
  const base = "https://api.github.com/repos/" + CONTENT_REPO + "/contents/" + path;
  const headers = {
    Authorization: "Bearer " + tok,
    Accept: "application/vnd.github+json",
    "User-Agent": "study-books-worker",
  };
  try {
    const got = await fetch(base + "?ref=" + CONTENT_BRANCH, { headers });
    if (!got.ok) return false;
    const meta = await got.json();
    const r = await fetch(base, {
      method: "DELETE",
      headers: Object.assign({ "Content-Type": "application/json" }, headers),
      body: JSON.stringify({ message: "shelf: remove " + (note || path), sha: meta.sha, branch: CONTENT_BRANCH }),
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}

/* ── accounts ───────────────────────────────────────────────────────────────
   A request for a book, a page image or a clip has to prove it comes from a
   signed-in account. Two kinds of proof are accepted:

     Authorization: Bearer <firebase id token>   what the site gets from Google
                                                 sign-in, checked here against
                                                 Google's own published keys
     Authorization: Bearer <session token>       or ?t=<session token>, a short
                                                 signed token for <img>, <video>
                                                 and <audio> URLs, which cannot
                                                 carry a header

   A session token comes from POST /session once the ID token checks out, and
   lives two hours. It is an HMAC of {uid, expiry} under SESSION_KEY, so this
   Worker can check it without keeping any state.
*/

/* الاشتراك: مقفول دلوقتي (أي حساب بجوجل بيدخل). لما يتشغّل، الحساب لازم يكون
   عنده مفتاح paid:<uid> في الـKV — "1" يعني دايم، أو تاريخ انتهاء ISO. */
const PAID_REQUIRED = false;

async function entitled(env, uid) {
  if (!PAID_REQUIRED) return true;
  let v = null;
  try {
    v = await env.BOOKS.get("paid:" + uid);
  } catch (e) {
    return false;
  }
  if (!v) return false;
  if (v === "1" || v === "true") return true;
  const t = Date.parse(v);
  return isFinite(t) ? t > Date.now() : false;
}

let JWKS = { at: 0, keys: {} };

async function googleKeys() {
  if (JWKS.keys && JWKS.at && Date.now() - JWKS.at < 1800e3) return JWKS.keys;
  const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com", { cf: { cacheTtl: 1800 } });
  if (!r.ok) return JWKS.keys || {};
  const j = await r.json();
  const map = {};
  for (const k of (j && j.keys) || []) if (k && k.kid) map[k.kid] = k;
  JWKS = { at: Date.now(), keys: map };
  return map;
}

function b64uToBytes(s) {
  const t = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = t.length % 4 ? "=".repeat(4 - (t.length % 4)) : "";
  const bin = atob(t + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64u(bytes) {
  const a = new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < a.length; i++) bin += String.fromCharCode(a[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/* Google's ID token: RS256, aud = the project, iss = securetoken.google.com/<project>.
   The signature is checked against Google's published keys; if that ever fails
   for a token that is otherwise well formed, Google's own identity API gets the
   final say, so a key rotation cannot lock the whole site out. */
async function verifyIdToken(env, token) {
  const byKeys = await verifyWithGoogleKeys(token);
  if (byKeys) return byKeys;
  return await lookupIdToken(env, token);
}

async function lookupIdToken(env, token) {
  const key = String(env.FIREBASE_KEY || "");
  if (!key || !token || String(token).length > 4096) return null;
  let r;
  try {
    r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + key, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: String(token) }),
    });
  } catch (e) {
    return null;
  }
  if (!r.ok) return null;
  let j = null;
  try { j = await r.json(); } catch (e) { return null; }
  const u = j && j.users && j.users[0];
  if (!u || !u.localId) return null;
  return { uid: String(u.localId), email: String(u.email || ""), name: String(u.displayName || "") };
}

async function verifyWithGoogleKeys(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[1])));
  } catch (e) {
    return null;
  }
  if (!header || header.alg !== "RS256" || !header.kid) return null;
  const keys = await googleKeys();
  const jwk = keys[header.kid];
  if (!jwk) return null;
  let ok = false;
  try {
    const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64uToBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  } catch (e) {
    return null;
  }
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000);
  if (!payload || typeof payload.exp !== "number" || payload.exp <= now) return null;
  if (payload.aud !== FIREBASE_PROJECT) return null;
  if (payload.iss !== "https://securetoken.google.com/" + FIREBASE_PROJECT) return null;
  if (!payload.sub || String(payload.sub).length > 128) return null;
  if (typeof payload.iat === "number" && payload.iat > now + 120) return null;
  return { uid: String(payload.sub), email: String(payload.email || ""), name: String(payload.name || "") };
}

async function sessionKey(env) {
  const raw = String(env.SESSION_KEY || "");
  if (!raw) return null;
  return await crypto.subtle.importKey("raw", new TextEncoder().encode(raw), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function signSession(env, uid) {
  const key = await sessionKey(env);
  if (!key) return null;
  const body = bytesToB64u(new TextEncoder().encode(JSON.stringify({ u: uid, e: Math.floor(Date.now() / 1000) + SESSION_TTL })));
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return body + "." + bytesToB64u(sig);
}

async function readSession(env, token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const key = await sessionKey(env);
  if (!key) return null;
  let ok = false;
  try {
    ok = await crypto.subtle.verify("HMAC", key, b64uToBytes(parts[1]), new TextEncoder().encode(parts[0]));
  } catch (e) {
    return null;
  }
  if (!ok) return null;
  let body;
  try {
    body = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[0])));
  } catch (e) {
    return null;
  }
  if (!body || !body.u || typeof body.e !== "number" || body.e <= Math.floor(Date.now() / 1000)) return null;
  return { uid: String(body.u), email: "", name: "" };
}

async function callerOf(request, env, url, pathToken) {
  const h = request.headers.get("Authorization") || "";
  const m = /^Bearer\s+(\S+)$/i.exec(h);
  if (m) {
    const s = await readSession(env, m[1]);
    if (s) return s;
    return await verifyIdToken(env, m[1]);
  }
  const q = url.searchParams.get("t");
  if (q) return await readSession(env, q);
  if (pathToken) return await readSession(env, pathToken);
  return null;
}

/* ── the bytes ──────────────────────────────────────────────────────────────
   Every file is read from the private content repo with the Worker's own read
   token, so the browser never sees a URL it can reuse without an account.
   KV stays as a fallback for a fresh upload the repo does not have yet, and
   for anything uploaded before the move. */

function contentAllowed(path) {
  if (!path || path.indexOf("..") >= 0 || path.charAt(0) === "/") return false;
  for (const p of CONTENT_PREFIXES) if (path.indexOf(p) === 0) return true;
  return false;
}

async function serveContent(env, request, origin, path) {
  const type = fileType(path);
  const range = request.headers.get("Range");
  const headers = { "User-Agent": "study-books-worker" };
  if (env.CONTENT_TOKEN) headers.Authorization = "Bearer " + env.CONTENT_TOKEN;
  if (range) headers.Range = range;

  let up = null;
  try {
    up = await fetch(RAW + path, { headers });
  } catch (e) {
    up = null;
  }

  if (up && (up.status === 200 || up.status === 206)) {
    const h = new Headers(corsHeaders(origin));
    h.set("Content-Type", type);
    h.set("Accept-Ranges", "bytes");
    h.set("Cache-Control", "private, max-age=1800");
    ["Content-Length", "Content-Range", "ETag", "Last-Modified"].forEach((k) => {
      const v = up.headers.get(k);
      if (v) h.set(k, v);
    });
    if (type === "application/pdf" && !range) h.set("Content-Disposition", 'inline; filename="book.pdf"');
    return new Response(up.body, { status: up.status, headers: h });
  }
  return null;
}

/* the KV key an older upload used for the same path, when one exists */
function kvForPath(path) {
  const b = /^books\/files\/([a-f0-9]{8,40})\.(pdf|jpg)$/.exec(path);
  if (b) return (b[2] === "jpg" ? "c:" : "b:") + b[1];
  const v = /^videos\/files\/([a-f0-9]{8,40})\.mp4$/.exec(path);
  if (v) return "v:" + v[1];
  const s = /^slides\/files\/([a-f0-9]{8,40})\./.exec(path);
  if (s) return "s:" + s[1];
  const a = /^audio\/files\/([a-f0-9]{8,40})\./.exec(path);
  if (a) return "a:" + a[1];
  return null;
}

async function serveFile(env, request, origin, path) {
  const fromRepo = await serveContent(env, request, origin, path);
  if (fromRepo) return fromRepo;
  const kvKey = kvForPath(path);
  if (!kvKey) return json({ ok: false, error: "not_found" }, 404, origin);
  const got = await env.BOOKS.getWithMetadata(kvKey, "arrayBuffer");
  if (!got || !got.value) return json({ ok: false, error: "not_found" }, 404, origin);
  const type = fileType(path);
  if (type === "video/mp4" || type.indexOf("audio/") === 0) return mediaResponse(got.value, request, origin, type);
  return new Response(got.value, {
    status: 200,
    headers: Object.assign({ "Content-Type": type, "Cache-Control": "private, max-age=3600", "Accept-Ranges": "none" }, corsHeaders(origin)),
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
        return json({ ok: true, service: "study-books", storage: "private-repo", auth: "firebase" }, 200, origin);
      }

      /* the site trades its Firebase ID token for the short token it can put on
         an <img>, <video> or <audio> URL */
      if (path === "/session" && request.method === "POST") {
        let body = {};
        try {
          body = await request.json();
        } catch (e) {
          body = {};
        }
        const who = await verifyIdToken(env, body && body.idToken);
        if (!who) return json({ ok: false, error: "unauthorized" }, 401, origin);
        if (!(await entitled(env, who.uid))) return json({ ok: false, error: "payment_required" }, 402, origin);
        const token = await signSession(env, who.uid);
        if (!token) return json({ ok: false, error: "no_session_key" }, 500, origin);
        return json({ ok: true, token, uid: who.uid, exp: Math.floor(Date.now() / 1000) + SESSION_TTL }, 200, origin);
      }

      /* إدارة الاشتراك: بتتحاد بالـX-Upload-Key. until=0 يعني دايم. */
      if (path === "/admin/paid" && request.method === "POST") {
        if (!env.UPLOAD_KEY || request.headers.get("X-Upload-Key") !== env.UPLOAD_KEY) {
          return json({ ok: false, error: "unauthorized" }, 401, origin);
        }
        const b = await request.json().catch(() => ({}));
        const uid = String((b && b.uid) || "").slice(0, 128);
        if (!uid) return json({ ok: false, error: "uid" }, 400, origin);
        const val = String(b.until === 0 || b.until === "0" || b.until === "" ? "1" : b.until);
        try {
          await env.BOOKS.put("paid:" + uid, val);
        } catch (e) {
          return json({ ok: false, error: "kv" }, 500, origin);
        }
        return json({ ok: true, uid, until: val }, 200, origin);
      }

      /* lists carry titles only; the bytes below are what is gated */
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
         path is posted here in parts, collected once, then deleted. The key or
         the site's own origin is required, exactly like an upload. */
      const tm = path.match(/^\/tmp\/([a-zA-Z0-9]{6,40})$/);
      if (tm) {
        const fromSite = (request.headers.get("Origin") || "") === "https://" + SITE;
        if (!keyOk(request, env) && !fromSite) return json({ ok: false, error: "forbidden" }, 403, origin);
        const n = Math.max(0, Math.min(999, parseInt(url.searchParams.get("n") || "0", 10) || 0));
        if (request.method === "POST") {
          const buf = await request.arrayBuffer();
          if (!buf.byteLength || buf.byteLength > 8 * 1024 * 1024) return json({ ok: false, error: "part" }, 413, origin);
          await env.BOOKS.put("t:" + tm[1] + ":" + String(n).padStart(3, "0"), buf, { expirationTtl: 3600 });
          return json({ ok: true, n, size: buf.byteLength }, 200, origin);
        }
        if (request.method === "GET") {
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
        if (request.method === "DELETE") {
          const count = Math.max(0, Math.min(999, parseInt(url.searchParams.get("parts") || "0", 10) || 0));
          for (let i = 0; i < count; i++) await env.BOOKS.delete("t:" + tm[1] + ":" + String(i).padStart(3, "0"));
          return json({ ok: true }, 200, origin);
        }
      }

      /* deletes stay key-only: they are the owner's, not a reader's */
      const vm = path.match(/^\/videos\/([a-f0-9]{8,40})$/);
      if (vm && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const id = vm[1];
        await env.BOOKS.delete("v:" + id);
        const list = await readIndex(env, "vindex");
        const left = list.filter((v) => v.id !== id);
        await writeIndex(env, left, "vindex");
        await removeFile(env, "videos/files/" + id + ".mp4", id);
        return json({ ok: true, removed: list.length - left.length }, 200, origin);
      }

      const sm = path.match(/^\/slides\/([a-f0-9]{8,40})$/);
      if (sm && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const list = await readIndex(env, "sindex");
        const rec = list.find((s) => s.id === sm[1]);
        const left = list.filter((s) => s.id !== sm[1]);
        await env.BOOKS.delete("s:" + sm[1]);
        await writeIndex(env, left, "sindex");
        await removeFile(env, "slides/files/" + sm[1] + "." + ((rec && rec.ext) || "pdf"), sm[1]);
        return json({ ok: true, removed: list.length - left.length }, 200, origin);
      }

      const am = path.match(/^\/audio\/([a-f0-9]{8,40})$/);
      if (am && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const list = await readIndex(env, "aindex");
        const rec = list.find((a) => a.id === am[1]);
        const left = list.filter((a) => a.id !== am[1]);
        await env.BOOKS.delete("a:" + am[1]);
        await writeIndex(env, left, "aindex");
        await removeFile(env, "audio/files/" + am[1] + "." + ((rec && rec.ext) || "mp3"), am[1]);
        return json({ ok: true, removed: list.length - left.length }, 200, origin);
      }

      const bm = path.match(/^\/books\/([a-f0-9]{8,40})(\/cover)?$/);
      if (bm && request.method === "DELETE") {
        if (!keyOk(request, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const id = bm[1];
        await env.BOOKS.delete("b:" + id);
        await env.BOOKS.delete("c:" + id);
        const list = await readIndex(env);
        const left = list.filter((b) => b.id !== id);
        await writeIndex(env, left);
        await removeFile(env, "books/files/" + id + ".pdf", id);
        await removeFile(env, "books/files/" + id + ".jpg", id);
        return json({ ok: true, removed: list.length - left.length }, 200, origin);
      }

      /* ── everything below hands out bytes, so it needs an account ────────── */
      /* /f/t/<token>/<path> keeps the token in the path, so the relative URLs
         inside a book page still carry it when they resolve */
      let fp = path.indexOf("/f/") === 0 ? decodeURIComponent(path.slice(3)) : "";
      let pathToken = "";
      if (fp.indexOf("t/") === 0) {
        const cut = fp.indexOf("/", 2);
        if (cut > 2) { pathToken = fp.slice(2, cut); fp = fp.slice(cut + 1); }
      }
      const who = await callerOf(request, env, url, pathToken);
      if (!who) return json({ ok: false, error: "unauthorized", need: "signin" }, 401, origin);

      if (fp) {
        if (!contentAllowed(fp)) return json({ ok: false, error: "not_found" }, 404, origin);
        return await serveFile(env, request, origin, fp);
      }

      if (vm && request.method === "GET") {
        return await serveFile(env, request, origin, "videos/files/" + vm[1] + ".mp4");
      }

      if (sm && request.method === "GET") {
        const rec = (await readIndex(env, "sindex")).find((s) => s.id === sm[1]);
        return await serveFile(env, request, origin, "slides/files/" + sm[1] + "." + ((rec && rec.ext) || "pdf"));
      }

      if (am && request.method === "GET") {
        const rec = (await readIndex(env, "aindex")).find((a) => a.id === am[1]);
        return await serveFile(env, request, origin, "audio/files/" + am[1] + "." + ((rec && rec.ext) || "mp3"));
      }

      if (bm && request.method === "GET") {
        return await serveFile(env, request, origin, "books/files/" + bm[1] + (bm[2] ? ".jpg" : ".pdf"));
      }

      return json({ ok: false, error: "not_found" }, 404, origin);
    } catch (e) {
      const msg = String(e && e.message || e);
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

  list.unshift({ id, title, pages, size: buf.byteLength, added, hasCover: !!coverBytes, subject });
  await writeIndex(env, list);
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

  const buf = await file.arrayBuffer();
  const id = newId();
  const rec = {
    id,
    subject: clean(form.get("subject"), 40),
    title: clean(form.get("title"), 140) || "فيديو",
    section: clean(form.get("section"), 140),
    duration: Math.max(0, Math.min(36000, parseInt(form.get("duration") || "0", 10) || 0)),
    size: buf.byteLength,
    added: Date.now(),
  };

  const inRepo = buf.byteLength <= GIT_MAX
    ? await commitFile(env, "videos/files/" + id + ".mp4", buf, rec.title)
    : false;

  await env.BOOKS.put("v:" + id, buf, Object.assign({
    metadata: { title: rec.title, subject: rec.subject, size: rec.size },
  }, inRepo ? { expirationTtl: STAGE_TTL } : {}));
  list.unshift(rec);
  await writeIndex(env, list, "vindex");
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

  const buf = await file.arrayBuffer();
  const id = newId();
  const ext = slideExt(file.name, file.type);
  const rec = {
    id,
    ext,
    subject: clean(form.get("subject"), 40),
    title: clean(form.get("title"), 140) || "سلايدات",
    section: clean(form.get("section"), 140),
    size: buf.byteLength,
    added: Date.now(),
  };

  const inRepo = buf.byteLength <= GIT_MAX
    ? await commitFile(env, "slides/files/" + id + "." + ext, buf, rec.title)
    : false;

  await env.BOOKS.put("s:" + id, buf, Object.assign({
    metadata: { title: rec.title, subject: rec.subject, size: rec.size, ext: ext },
  }, inRepo ? { expirationTtl: STAGE_TTL } : {}));
  list.unshift(rec);
  await writeIndex(env, list, "sindex");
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

  const buf = await file.arrayBuffer();
  const id = newId();
  const ext = audioExt(file.name, file.type);
  const rec = {
    id,
    ext,
    subject: clean(form.get("subject"), 40),
    title: clean(form.get("title"), 140) || "ملخص صوتي",
    section: clean(form.get("section"), 140),
    size: buf.byteLength,
    added: Date.now(),
  };

  const inRepo = buf.byteLength <= GIT_MAX
    ? await commitFile(env, "audio/files/" + id + "." + ext, buf, rec.title)
    : false;

  await env.BOOKS.put("a:" + id, buf, Object.assign({
    metadata: { title: rec.title, subject: rec.subject, size: rec.size, ext: ext },
  }, inRepo ? { expirationTtl: STAGE_TTL } : {}));
  list.unshift(rec);
  await writeIndex(env, list, "aindex");
  await env.BOOKS.put(rlKey, String(used + 1), { expirationTtl: 90000 });
  return json(Object.assign({ ok: true, inRepo }, rec), 200, origin);
}
