/* Study sync core: pure merge logic. No DOM, no network, no Firebase.
   Loaded as a classic script (window.StudySyncCore) and also requireable in
   node so the merge rules can be tested without a browser.

   Model, per localStorage key:
     local[key]  = raw string as stored on this device
     base[key]   = raw string as of the last successful sync (the shadow copy)
     remote[key] = {v: value, t: ms, d: deviceId, enc?: 'raw', del?: true}

   Everything here is a three-way merge against `base`. A key changed on one
   side only takes that side. Changed on both sides, values are merged by
   shape: numbers keep the higher value, true/false keeps true, lists take the
   union, objects merge key by key, free text takes the device in hand.
   A deletion propagates when the other side did not change that key.
*/
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StudySyncCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var OWN_PREFIX = 'study_sync_';        // our own bookkeeping, never synced
  var MAX_KEY_BYTES = 96 * 1024;         // per-key ceiling, protects the 1 MiB doc limit

  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  function stable(v) {
    if (v === undefined) return 'u';
    if (v === null) return 'n';
    if (typeof v !== 'object') return typeof v + ':' + String(v);
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    var ks = Object.keys(v).sort(), out = [];
    for (var i = 0; i < ks.length; i++) out.push(JSON.stringify(ks[i]) + ':' + stable(v[ks[i]]));
    return '{' + out.join(',') + '}';
  }

  function parse(raw) {
    if (raw === undefined || raw === null) return { exists: false, ok: true, value: undefined };
    if (typeof raw !== 'string') return { exists: true, ok: true, value: raw };
    try { return { exists: true, ok: true, value: JSON.parse(raw) }; }
    catch (e) { return { exists: true, ok: false, value: raw }; }
  }

  function encode(value, ok) {
    return ok ? JSON.stringify(value) : String(value);
  }

  function isSyncedKey(key, opts) {
    if (!key || typeof key !== 'string') return false;
    if (key.indexOf(OWN_PREFIX) === 0) return false;
    opts = opts || {};
    if (opts.deny && opts.deny.indexOf(key) !== -1) return false;
    if (opts.denyPrefixes) {
      for (var d = 0; d < opts.denyPrefixes.length; d++) {
        if (opts.denyPrefixes[d] && key.indexOf(opts.denyPrefixes[d]) === 0) return false;
      }
    }
    if (opts.prefixes && opts.prefixes.length) {
      for (var i = 0; i < opts.prefixes.length; i++) {
        if (opts.prefixes[i] && key.indexOf(opts.prefixes[i]) === 0) return true;
      }
      return false;
    }
    return true;
  }

  function unionArrays(a, b) {
    var out = a.slice(), seen = {};
    var i;
    for (i = 0; i < out.length; i++) seen[stable(out[i])] = true;
    for (i = 0; i < b.length; i++) {
      var k = stable(b[i]);
      if (!seen[k]) { seen[k] = true; out.push(b[i]); }
    }
    return out;
  }

  function mergeObjects(base, local, remote) {
    var out = {}, keys = {}, k;
    [base, local, remote].forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      for (var kk in o) if (has(o, kk)) keys[kk] = true;
    });
    for (k in keys) {
      var hl = has(local, k), hr = has(remote, k), hb = has(base, k);
      if (!hl && !hr) continue;
      if (!hl) { out[k] = remote[k]; continue; }
      if (!hr) {
        // Remote dropped it. If this device never touched it, accept the drop.
        if (hb && stable(local[k]) === stable(base[k])) continue;
        out[k] = local[k];
        continue;
      }
      out[k] = mergeValue(hb ? base[k] : undefined, local[k], remote[k]);
    }
    return out;
  }

  function mergeValue(base, local, remote) {
    if (remote === undefined) return local;
    if (local === undefined) return remote;
    if (stable(local) === stable(remote)) return local;

    var tl = typeof local, tr = typeof remote;
    if (tl !== tr) return local;                    // shape changed on the device in hand
    if (tl === 'number') {
      if (!isFinite(local) || !isFinite(remote)) return local;
      return Math.max(local, remote);
    }
    if (tl === 'boolean') return local || remote;
    if (tl === 'string') return local;
    if (Array.isArray(local) && Array.isArray(remote)) return unionArrays(local, remote);
    if (tl === 'object' && !Array.isArray(local) && !Array.isArray(remote)) {
      return mergeObjects(base, local, remote);
    }
    return local;
  }

  /* True when taking `remote` would throw away something this device recorded:
     a list that loses entries, or an object that loses a non-empty list/object.
     Used to stop a partial or default remote value from erasing real progress. */
  function losesData(local, remote) {
    if (local === undefined || local === null) return false;
    if (Array.isArray(local)) {
      if (!Array.isArray(remote)) return false;
      if (!local.length) return false;
      if (!remote.length) return true;
      var set = {};
      for (var i = 0; i < remote.length; i++) set[stable(remote[i])] = 1;
      for (var j = 0; j < local.length; j++) if (!set[stable(local[j])]) return true;
      return false;
    }
    if (typeof local === 'object' && remote && typeof remote === 'object' && !Array.isArray(remote)) {
      if (!Object.keys(remote).length && Object.keys(local).length) return true;
      for (var k in local) {
        if (!has(remote, k)) {
          var lv = local[k];
          var size = Array.isArray(lv) ? lv.length : (lv && typeof lv === 'object' ? Object.keys(lv).length : 0);
          if (size) return true;
          continue;
        }
        if (losesData(local[k], remote[k])) return true;
      }
    }
    return false;
  }

  /* A real reset looks like {page: 0, pagesRead: [], cards: {}}. That one is
     allowed to propagate; a value that is empty but still parked deep in the
     book is not a reset, it is the shape that made the shelf read 100%. */
  function isCoherentReset(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
    if (typeof v.page === 'number' && v.page !== 0) return false;
    if (typeof v.current === 'number' && v.current !== 0) return false;
    return true;
  }

  /* One key. Returns {action, value?, raw?, reason}. */
  function decideKey(o) {
    var localParsed = parse(o.localRaw);
    var baseParsed = parse(o.baseRaw);
    var localExists = localParsed.exists;
    var baseExists = baseParsed.exists;

    var localChanged = baseExists
      ? (localExists ? o.localRaw !== o.baseRaw : true)
      : localExists;

    var remote = o.remote || null;
    var remoteExists = !!remote && remote.del !== true;
    var remoteDeleted = !!remote && remote.del === true;

    var remoteChanged = false;
    if (remote) {
      if (remoteDeleted) remoteChanged = baseExists;
      else if (remoteExists) remoteChanged = baseExists ? stable(remote.v) !== stable(baseParsed.value) : true;
    }

    if (!localChanged && !remoteChanged) return { action: 'none' };
    if (localChanged && !remoteChanged) {
      return localExists ? { action: 'push', raw: o.localRaw, value: localParsed.value, ok: localParsed.ok }
                         : { action: 'delete-remote' };
    }
    if (!localChanged && remoteChanged) {
      if (!remoteExists) return { action: 'delete-local' };
      if (localExists && losesData(localParsed.value, remote.v) && !isCoherentReset(remote.v)) {
        // The account copy would erase progress this device recorded, and it is
        // not a deliberate reset. Keep the device's copy and push it back.
        return { action: 'push', raw: o.localRaw, value: localParsed.value, ok: localParsed.ok, guarded: true };
      }
      return { action: 'pull', value: remote.v, ok: remote.enc !== 'raw' };
    }
    // both sides changed
    if (localExists && remoteExists) {
      // A deliberate reset on this device is the truth: it must never be
      // unioned back together with the account copy that it just cleared.
      if (baseExists && isCoherentReset(localParsed.value) && losesData(baseParsed.value, localParsed.value)) {
        return { action: 'push', raw: o.localRaw, value: localParsed.value, ok: localParsed.ok, reset: true };
      }
      return { action: 'merge', value: mergeValue(baseParsed.value, localParsed.value, remote.v), ok: true };
    }
    if (localExists && remoteDeleted) {
      return { action: 'push', raw: o.localRaw, value: localParsed.value, ok: localParsed.ok };
    }
    if (!localExists && remoteExists) return { action: 'delete-remote' };
    return { action: 'none' };
  }

  /* Whole store. Pure: takes plain objects, returns the plan. */
  function planSync(input) {
    input = input || {};
    var local = input.local || {};
    var base = input.base || {};
    var remote = input.remote || {};
    var now = input.now || Date.now();
    var device = input.device || 'device';
    var resets = input.resets || {};        // key -> ms of the user's own reset
    var maxBytes = input.maxKeyBytes || MAX_KEY_BYTES;

    var out = {
      writes: {},        // key -> raw string to store locally
      deletes: [],       // keys to remove locally
      pushes: [],        // [{key, doc}]
      shadow: {},        // key -> raw string after this sync
      conflicts: [],     // keys that had to be merged
      resets: {},        // key -> ms, the resets this device has claimed
      skipped: [],       // keys too big to sync
      stats: { pushed: 0, pulled: 0, merged: 0, deleted: 0, unchanged: 0 },
      needsBackup: false
    };

    var keys = {}, k;
    [local, base, remote].forEach(function (o) {
      for (var kk in o) if (has(o, kk)) keys[kk] = true;
    });

    for (k in keys) {
      var localRaw = has(local, k) ? local[k] : undefined;
      var baseRaw = has(base, k) ? base[k] : undefined;
      var rDoc = has(remote, k) ? remote[k] : undefined;

      if (typeof localRaw === 'string' && localRaw.length > maxBytes) {
        out.skipped.push(k);
        if (baseRaw !== undefined) out.shadow[k] = baseRaw;
        continue;
      }

      var d = decideKey({ localRaw: localRaw, baseRaw: baseRaw, remote: rDoc });

      // A reset this device already claimed stays the truth until the account
      // carries it: it wins over a pull, a merge, and a stale copy pushed by
      // another device, unless that other copy carries a newer reset.
      if (resets[k] && localRaw !== undefined) {
        var lp = parse(localRaw);
        var remoteNewerReset = !!(rDoc && rDoc.v && typeof rDoc.v.__rst === 'number' && rDoc.v.__rst >= resets[k]);
        if (isCoherentReset(lp.value) && !remoteNewerReset) {
          d = { action: 'push', raw: localRaw, value: lp.value, ok: lp.ok, reset: true };
          out.resets[k] = resets[k];
        }
      }
      if (d.reset && !out.resets[k]) out.resets[k] = now;

      if (d.action === 'none') {
        if (localRaw !== undefined) out.shadow[k] = localRaw;
        out.stats.unchanged++;
      } else if (d.action === 'push') {
        var pv = d.value;
        if (d.reset && pv && typeof pv === 'object' && !Array.isArray(pv)) {
          pv = Object.assign({}, pv, { __rst: out.resets[k] || now });
        }
        out.pushes.push({ key: k, doc: { v: pv, t: now, d: device, enc: d.ok ? 'json' : 'raw' } });
        out.shadow[k] = localRaw;
        out.stats.pushed++;
      } else if (d.action === 'pull') {
        var raw = encode(d.value, d.ok);
        if (localRaw !== undefined && localRaw !== raw) out.needsBackup = true;
        out.writes[k] = raw;
        out.shadow[k] = raw;
        out.stats.pulled++;
      } else if (d.action === 'merge') {
        var mraw = encode(d.value, true);
        out.writes[k] = mraw;
        out.shadow[k] = mraw;
        out.pushes.push({ key: k, doc: { v: d.value, t: now, d: device, enc: 'json' } });
        out.conflicts.push(k);
        out.needsBackup = true;
        out.stats.merged++;
      } else if (d.action === 'delete-local') {
        out.deletes.push(k);
        out.needsBackup = true;
        out.stats.deleted++;
      } else if (d.action === 'delete-remote') {
        out.pushes.push({ key: k, doc: { del: true, t: now, d: device } });
        out.stats.deleted++;
      }
    }

    return out;
  }

  return {
    version: 1,
    OWN_PREFIX: OWN_PREFIX,
    MAX_KEY_BYTES: MAX_KEY_BYTES,
    isSyncedKey: isSyncedKey,
    parse: parse,
    stable: stable,
    mergeValue: mergeValue,
    losesData: losesData,
    isCoherentReset: isCoherentReset,
    decideKey: decideKey,
    planSync: planSync
  };
});
