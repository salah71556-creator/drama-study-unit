/* Study sync engine. Classic script, no build step.
 *
 * Signed out: this file never touches localStorage and never requests the
 * Firebase SDK. It only reads a small local session record to know whether
 * the device was ever linked.
 *
 * Signed in: loads the SDK from gstatic on demand, pulls the account's keys,
 * runs the three-way merge in study-sync-core.js, writes the result locally,
 * then pushes only the keys that changed.
 */
(function () {
  'use strict';
  if (window.StudySync) return;

  var BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  var K_SESSION = 'study_sync_session_v1';
  var K_SHADOW = 'study_sync_shadow_v1';
  var K_BACKUP = 'study_sync_backup_v1';
  var K_RESETS = 'study_sync_resets_v1';   // key -> ms of the user's own reset
  var K_PENDING = 'study_sync_redirect_pending';
  var COLLECTION = 'keys';
  var ROOT = 'users';

  var DEFAULTS = {
    prefixes: [],
    // Things that are not study progress: the assistant's floating button
    // position and the swipe lock change constantly and would trigger a sync
    // on every page load. dsheet: is a cache of generated sheets.
    deny: ['salah-fab-y', 'salah-swipe-lock'],
    denyPrefixes: ['dsheet:'],
    maxKeyBytes: 96 * 1024,
    minPushIntervalMs: 30 * 1000,
    staleAfterMs: 12 * 60 * 60 * 1000,
    sdkVersion: '12.9.0'
  };

  var cfg = window.STUDY_FIREBASE_CONFIG || {};
  var opt = {};
  (function () {
    var given = window.STUDY_SYNC_OPTIONS || {};
    for (var k in DEFAULTS) opt[k] = DEFAULTS[k];
    for (var j in given) if (given[j] !== undefined && given[j] !== null) opt[j] = given[j];
  })();

  var C = null;            // core merge logic
  var conn = null;         // {app, auth, db, mods}
  var S = {
    status: 'init',
    code: '',
    session: null,
    syncing: false,
    again: false,
    fails: 0,
    retryTimer: null,
    tickTimer: null,
    lastPushAt: 0,
    subscribers: []
  };

  var RETRY_MS = [60 * 1000, 5 * 60 * 1000, 15 * 60 * 1000, 60 * 60 * 1000];

  /* ---------------------------------------------------------------- utils */

  function configured() {
    return !!(cfg && cfg.apiKey && cfg.projectId && cfg.authDomain);
  }

  function online() {
    return navigator.onLine !== false;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('script failed: ' + src)); };
      document.head.appendChild(s);
    });
  }

  function readJSON(key) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
    catch (e) { return null; }
  }

  function writeJSON(key, value) {
    try {
      if (value === null || value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* storage full or blocked: sync is a copy, never a requirement */ }
  }

  function setStatus(status, code) {
    S.status = status;
    S.code = code || '';
    var ev;
    try {
      ev = new CustomEvent('study-sync-status', { detail: statusInfo() });
      document.dispatchEvent(ev);
    } catch (e) { /* very old browser */ }
    for (var i = 0; i < S.subscribers.length; i++) {
      try { S.subscribers[i](statusInfo()); } catch (e2) {}
    }
  }

  function statusInfo() {
    return {
      status: S.status,
      code: S.code,
      email: S.session && S.session.email || '',
      name: S.session && S.session.name || '',
      lastSync: S.session && S.session.lastSync || 0,
      configured: configured()
    };
  }

  /* ------------------------------------------------------------ local store */

  function isSynced(key) {
    return C && C.isSyncedKey(key, opt);
  }

  function snapshot() {
    var out = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || !isSynced(k)) continue;
        var v = localStorage.getItem(k);
        if (v !== null) out[k] = v;
      }
    } catch (e) {}
    return out;
  }

  function applyPlan(plan) {
    var k;
    for (k in plan.writes) {
      try { localStorage.setItem(k, plan.writes[k]); } catch (e) {}
    }
    for (var i = 0; i < plan.deletes.length; i++) {
      try { localStorage.removeItem(plan.deletes[i]); } catch (e) {}
    }
  }

  function backupNow(snap) {
    // One slot only, so the backup can never fill the phone's storage.
    try {
      localStorage.removeItem(K_BACKUP);
      localStorage.setItem(K_BACKUP, JSON.stringify({ t: Date.now(), keys: snap }));
    } catch (e) {}
  }

  function backupInfo() {
    var b = readJSON(K_BACKUP);
    return b && b.t ? { t: b.t, count: Object.keys(b.keys || {}).length } : null;
  }

  function restoreBackup() {
    var b = readJSON(K_BACKUP);
    if (!b || !b.keys) return false;
    for (var k in b.keys) {
      try { localStorage.setItem(k, b.keys[k]); } catch (e) {}
    }
    return true;
  }

  /* ------------------------------------------------------------------ sdk */

  function loadSdk() {
    if (conn) return Promise.resolve(conn);
    var v = opt.sdkVersion;
    var cdn = 'https://www.gstatic.com/firebasejs/' + v + '/';
    return Promise.all([
      import(cdn + 'firebase-app.js'),
      import(cdn + 'firebase-auth.js'),
      import(cdn + 'firebase-firestore.js')
    ]).then(function (mods) {
      var appMod = mods[0], authMod = mods[1], fsMod = mods[2];
      var app = appMod.initializeApp(cfg);
      var auth = authMod.getAuth(app);
      var db = fsMod.getFirestore(app);
      auth.languageCode = 'ar';
      conn = { app: app, auth: auth, db: db, authMod: authMod, fsMod: fsMod };
      return conn;
    });
  }

  /* Firebase restores the stored session asynchronously. Reading currentUser
     too early returns null and used to look like "signed out". */
  function resolveUser(c) {
    var auth = c.auth;
    if (auth.currentUser) return Promise.resolve(auth.currentUser);
    if (typeof auth.authStateReady === 'function') {
      return auth.authStateReady().then(function () { return auth.currentUser; })
        .catch(function () { return auth.currentUser; });
    }
    return new Promise(function (resolve) {
      var settled = false;
      var unsub = c.authMod.onAuthStateChanged(auth, function (u) {
        if (settled) return;
        settled = true;
        try { unsub(); } catch (e) {}
        resolve(u);
      });
      setTimeout(function () {
        if (settled) return;
        settled = true;
        try { unsub(); } catch (e) {}
        resolve(auth.currentUser);
      }, 8000);
    });
  }

  function remoteRef(c, uid) {
    return c.fsMod.collection(c.db, ROOT, uid, COLLECTION);
  }

  function pullAll(c, uid) {
    return c.fsMod.getDocs(remoteRef(c, uid)).then(function (snap) {
      var out = {};
      snap.forEach(function (d) {
        var data = d.data() || {};
        out[decodeKey(d.id)] = data;
      });
      return out;
    });
  }

  function pushAll(c, uid, pushes) {
    if (!pushes || !pushes.length) return Promise.resolve(0);
    var batch = c.fsMod.writeBatch(c.db);
    for (var i = 0; i < pushes.length; i++) {
      var p = pushes[i];
      var ref = c.fsMod.doc(c.db, ROOT, uid, COLLECTION, encodeKey(p.key));
      batch.set(ref, p.doc);
    }
    return batch.commit().then(function () { return pushes.length; });
  }

  function encodeKey(key) {
    return encodeURIComponent(key).replace(/\./g, '%2E').slice(0, 1400);
  }

  function decodeKey(id) {
    try { return decodeURIComponent(id.replace(/%2E/g, '.')); }
    catch (e) { return id; }
  }

  /* ----------------------------------------------------------------- sync */

  function classify(err) {
    var code = (err && (err.code || err.name) || '') + '';
    // Console steps not finished yet: the Google provider is off, the site is
    // not an authorized domain, or the project key is wrong. Not the user's
    // fault and not something to retry in a loop.
    if (/operation-not-allowed|unauthorized-domain|invalid-api-key|api-key-not-valid|configuration-not-found/.test(code)) return 'pending';
    if (/auth\//.test(code)) return 'expired';
    if (/permission-denied/.test(code)) return 'rules';
    if (/resource-exhausted|quota/.test(code)) return 'quota';
    if (/failed-precondition/.test(code)) return 'setup';
    if (/unavailable|deadline-exceeded|network-request-failed|offline/.test(code)) return 'offline';
    if (err && err.message === 'script failed') return 'offline';
    return 'error';
  }

  function scheduleRetry() {
    if (S.retryTimer) clearTimeout(S.retryTimer);
    var wait = RETRY_MS[Math.min(S.fails, RETRY_MS.length - 1)];
    S.fails++;
    S.retryTimer = setTimeout(function () {
      S.retryTimer = null;
      if (S.session) syncNow('retry');
    }, wait);
  }

  /* Firestore retries a failed request quietly for a long time. The card must
     never sit on "بيزامن…" because of that, so every sync attempt is bounded
     and the retry loop takes over. */
  function withTimeout(promise, ms, label) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () {
        var e = new Error('timeout: ' + label);
        e.code = 'deadline-exceeded';
        reject(e);
      }, ms);
      promise.then(function (v) { clearTimeout(t); resolve(v); },
                   function (e) { clearTimeout(t); reject(e); });
    });
  }

  function ensureCore() {
    if (C) return Promise.resolve(C);
    return loadScript(BASE + 'study-sync-core.js').then(function () {
      C = window.StudySyncCore;
      return C;
    });
  }

  function syncFor(c, user) {
    return pullAll(c, user.uid).then(function (remote) {
      var local = snapshot();
      var base = readJSON(K_SHADOW) || {};
      var plan = C.planSync({
        local: local,
        base: base,
        remote: remote,
        resets: readJSON(K_RESETS) || {},
        now: Date.now(),
        device: S.session.device,
        maxKeyBytes: opt.maxKeyBytes
      });
      if (plan.needsBackup) backupNow(local);
      applyPlan(plan);
      return pushAll(c, user.uid, plan.pushes).then(function () {
        writeJSON(K_SHADOW, plan.shadow);
        if (plan.resets && Object.keys(plan.resets).length) writeJSON(K_RESETS, plan.resets);
        S.session.uid = user.uid;
        S.session.email = user.email || S.session.email || '';
        S.session.name = user.displayName || S.session.name || '';
        S.session.lastSync = Date.now();
        writeJSON(K_SESSION, S.session);
        S.fails = 0;
        setStatus('ok');
        return { plan: plan };
      });
    });
  }

  function syncNow(reason) {
    if (!S.session) { setStatus('signedout'); return Promise.resolve(null); }
    if (S.syncing) { S.again = true; return Promise.resolve(null); }
    if (!online()) { setStatus('paused', 'offline'); scheduleRetry(); return Promise.resolve(null); }

    S.syncing = true;
    setStatus('syncing');

    var work = ensureCore().then(function () {
      return loadSdk();
    }).then(function (c) {
      return c.authMod.getRedirectResult(c.auth).catch(function () { return null; }).then(function (redirect) {
        return resolveUser(c).then(function (restored) {
          var user = (redirect && redirect.user) || restored;
          if (!user) {
            // Keep the stored record: the chip keeps showing his account and
            // offers a fresh sign-in instead of dropping back to "سجّل بجوجل".
            setStatus('expired', 'no-user');
            return null;
          }
          return syncFor(c, user).then(function (result) {
            if (result) result.reason = reason;
            return result;
          });
        });
      });
    }).catch(function (err) {
      var kind = classify(err);
      if (kind === 'expired') setStatus('expired', err && err.code);
      else if (kind === 'pending') setStatus('pending', err && err.code);
      else if (kind === 'rules' || kind === 'setup') { setStatus('paused', kind); scheduleRetry(); }
      else if (kind === 'quota') { setStatus('paused', 'quota'); scheduleRetry(); }
      else { setStatus('paused', kind); scheduleRetry(); }
      return null;
    });

    return withTimeout(work, 25000, 'sync').catch(function (err) {
      setStatus('paused', classify(err));
      scheduleRetry();
      return null;
    }).then(function (result) {
      S.syncing = false;
      if (S.again) { S.again = false; setTimeout(function () { syncNow('again'); }, 1200); }
      return result;
    });
  }

  /* ------------------------------------------------------------- sign in */

  function isPopupProblem(err) {
    var code = (err && err.code) || '';
    return /popup-blocked|popup-closed-by-user|cancelled-popup-request|operation-not-supported-in-this-environment/.test(code);
  }

  function signIn() {
    if (!configured()) { setStatus('setup'); return Promise.resolve(false); }
    if (!online()) { setStatus('paused', 'offline'); return Promise.resolve(false); }
    setStatus('busy');
    return loadSdk().then(function (c) {
      var provider = new c.authMod.GoogleAuthProvider();
      c.authMod.setPersistence(c.auth, c.authMod.browserLocalPersistence).catch(function () {});
      provider.setCustomParameters({ prompt: 'select_account' });
      return c.authMod.signInWithPopup(c.auth, provider).catch(function (err) {
        if (isPopupProblem(err)) {
          try { sessionStorage.setItem(K_PENDING, '1'); } catch (e) {}
          return c.authMod.signInWithRedirect(c.auth, provider).then(function () { return null; });
        }
        throw err;
      }).then(function (result) {
        var user = (result && result.user) || c.auth.currentUser;
        if (!user) return false;
        S.session = {
          uid: user.uid,
          email: user.email || '',
          name: user.displayName || '',
          device: deviceId(),
          lastSync: 0
        };
        writeJSON(K_SESSION, S.session);
        try { sessionStorage.removeItem(K_PENDING); } catch (e) {}
        return syncNow('signin').then(function () { return true; });
      });
    }).catch(function (err) {
      var kind = classify(err);
      if (kind === 'pending') setStatus('pending', err && err.code);
      else setStatus(kind === 'expired' ? 'signedout' : 'paused', kind);
      return false;
    });
  }

  function signOut() {
    var done = function () {
      S.session = null;
      writeJSON(K_SESSION, null);
      setStatus('signedout');
    };
    if (!conn) { done(); return Promise.resolve(); }
    return conn.authMod.signOut(conn.auth).then(done).catch(done);
  }

  function wipeRemote() {
    if (!S.session) return Promise.resolve(false);
    return loadSdk().then(function (c) {
      return pullAll(c, S.session.uid).then(function (remote) {
        var keys = Object.keys(remote);
        if (!keys.length) return 0;
        var batch = c.fsMod.writeBatch(c.db);
        for (var i = 0; i < keys.length; i++) {
          batch.delete(c.fsMod.doc(c.db, ROOT, S.session.uid, COLLECTION, encodeKey(keys[i])));
        }
        return batch.commit().then(function () { return keys.length; });
      });
    }).then(function (n) {
      writeJSON(K_SHADOW, {});
      setStatus('ok');
      return n;
    }).catch(function (err) { setStatus('paused', classify(err)); return 0; });
  }

  /* -------------------------------------------------------------- helpers */

  function deviceId() {
    var s = readJSON(K_SESSION);
    if (s && s.device) return s.device;
    var id = 'd' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
    return id;
  }

  function hasLocalChanges() {
    var local = snapshot();
    var base = readJSON(K_SHADOW) || {};
    var k;
    for (k in local) if (!(k in base) || base[k] !== local[k]) return true;
    for (k in base) if (!(k in local)) return true;
    return false;
  }

  function shouldAutoSync() {
    if (!S.session) return false;
    if (hasLocalChanges()) return true;
    return (Date.now() - (S.session.lastSync || 0)) > opt.staleAfterMs;
  }

  function startTicking() {
    if (S.tickTimer) return;
    S.tickTimer = setInterval(function () {
      if (!S.session || S.syncing || !online()) return;
      if (!hasLocalChanges()) return;
      if (Date.now() - S.lastPushAt < opt.minPushIntervalMs) return;
      S.lastPushAt = Date.now();
      syncNow('edit');
    }, 45 * 1000);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      if (S.session && online() && hasLocalChanges()) syncNow('visible');
    });
    window.addEventListener('online', function () {
      if (S.session) syncNow('online');
    });
    window.addEventListener('storage', function (e) {
      if (!e || !e.key || !isSynced(e.key)) return;
      if (S.session && online()) {
        if (Date.now() - S.lastPushAt < opt.minPushIntervalMs) return;
        S.lastPushAt = Date.now();
        syncNow('other-tab');
      }
    });
  }

  /* --------------------------------------------------------------- public */

  /* The page navigated away for the Google redirect and came back. */
  function resumeRedirect() {
    var pending = false;
    try { pending = sessionStorage.getItem(K_PENDING) === '1'; } catch (e) {}
    if (!pending) return Promise.resolve(false);
    if (!online()) { setStatus('paused', 'offline'); scheduleRetry(); return Promise.resolve(false); }
    setStatus('busy');
    return ensureCore().then(loadSdk).then(function (c) {
      return c.authMod.getRedirectResult(c.auth).then(function (res) {
        try { sessionStorage.removeItem(K_PENDING); } catch (e) {}
        var user = (res && res.user) || c.auth.currentUser;
        if (!user) { setStatus('signedout'); return false; }
        S.session = {
          uid: user.uid,
          email: user.email || '',
          name: user.displayName || '',
          device: deviceId(),
          lastSync: 0
        };
        writeJSON(K_SESSION, S.session);
        startTicking();
        return syncNow('redirect').then(function () { return true; });
      });
    }).catch(function (err) {
      try { sessionStorage.removeItem(K_PENDING); } catch (e) {}
      setStatus('paused', classify(err));
      return false;
    });
  }

  function init() {
    S.session = readJSON(K_SESSION);
    if (!configured()) { setStatus('setup'); return Promise.resolve(false); }
    if (!S.session) return resumeRedirect().then(function (done) {
      if (!done) setStatus('signedout');
      return done;
    });
    startTicking();
    setStatus('ok');
    if (shouldAutoSync()) return syncNow('load').then(function () { return true; });
    return Promise.resolve(true);
  }

  window.StudySync = {
    init: init,
    signIn: signIn,
    signOut: signOut,
    syncNow: syncNow,
    wipeRemote: wipeRemote,
    restoreBackup: restoreBackup,
    backupInfo: backupInfo,
    status: statusInfo,
    subscribe: function (fn) { S.subscribers.push(fn); try { fn(statusInfo()); } catch (e) {} },
    _setStatus: function (s, c) { setStatus(s, c); },
    setCore: function (core) { C = core; },
    loadCore: function () { return C ? Promise.resolve(C) : loadScript(BASE + 'study-sync-core.js').then(function () { C = window.StudySyncCore; return C; }); },
    isConfigured: configured,
    hasLocalChanges: hasLocalChanges,
    /* the account's Firebase ID token, for the Worker that holds the books */
    idToken: function (force) {
      if (!conn || !conn.auth || !conn.auth.currentUser) return Promise.resolve(null);
      return conn.auth.currentUser.getIdToken(!!force).catch(function () { return null; });
    }
  };
})();
