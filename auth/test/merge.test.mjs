import test from 'node:test';
import assert from 'node:assert/strict';
import core from '../study-sync-core.js';

const DEV = 'device-a';
const NOW = 1765000000000;
const j = (v) => JSON.stringify(v);

function plan(opts) {
  return core.planSync(Object.assign({ now: NOW, device: DEV }, opts));
}

test('fresh device with local data pushes everything', () => {
  const p = plan({ local: { drama_full_progress: j({ c1: true }) }, base: {}, remote: {} });
  assert.equal(p.pushes.length, 1);
  assert.deepEqual(p.pushes[0].doc, { v: { c1: true }, t: NOW, d: DEV, enc: 'json' });
  assert.deepEqual(p.writes, {});
  assert.equal(p.shadow.drama_full_progress, j({ c1: true }));
});

test('new device pulls the account copy', () => {
  const p = plan({
    local: {},
    base: {},
    remote: { drama_full_progress: { v: { c1: true }, t: NOW - 5000, d: 'device-b' } }
  });
  assert.deepEqual(p.writes, { drama_full_progress: j({ c1: true }) });
  assert.equal(p.pushes.length, 0);
  assert.equal(p.needsBackup, false, 'nothing local was overwritten');
});

test('local edit only pushes, remote untouched', () => {
  const base = { k: j({ c1: true }) };
  const p = plan({
    local: { k: j({ c1: true, c2: true }) },
    base,
    remote: { k: { v: { c1: true }, t: NOW - 9000, d: 'device-b' } }
  });
  assert.equal(p.pushes.length, 1);
  assert.deepEqual(p.writes, {});
});

test('remote edit only pulls and asks for a backup', () => {
  const p = plan({
    local: { k: j({ c1: true }) },
    base: { k: j({ c1: true }) },
    remote: { k: { v: { c1: true, c2: true }, t: NOW - 1000, d: 'device-b' } }
  });
  assert.deepEqual(p.writes, { k: j({ c1: true, c2: true }) });
  assert.equal(p.pushes.length, 0);
  assert.equal(p.needsBackup, true, 'an existing local value is being replaced');
});

test('both changed: progress merges forward, nothing is lost', () => {
  const base = { drama_full_progress: j({ c1: true, c2: false, c3: true }) };
  const local = { drama_full_progress: j({ c1: true, c2: true, c3: true, c4: true }) };
  const remote = { drama_full_progress: { v: { c1: true, c2: false, c3: true, c5: true }, t: NOW - 2000, d: 'b' } };
  const p = plan({ local, base, remote });
  const merged = JSON.parse(p.writes.drama_full_progress);
  assert.deepEqual(merged, { c1: true, c2: true, c3: true, c4: true, c5: true });
  assert.equal(p.conflicts.length, 1);
  assert.equal(p.pushes.length, 1);
  assert.equal(p.needsBackup, true);
});

test('both changed: numbers take the higher value, never backwards', () => {
  const p = plan({
    local: { k: j({ page: 12, ratio: 0.4 }) },
    base: { k: j({ page: 9, ratio: 0.3 }) },
    remote: { k: { v: { page: 20, ratio: 0.35 }, t: NOW - 100, d: 'b' } }
  });
  assert.deepEqual(JSON.parse(p.writes.k), { page: 20, ratio: 0.4 });
});

test('both changed: highlight lists take the union, no duplicates', () => {
  const p = plan({
    local: { h: j(['p1:2-5', 'p3:1-4']) },
    base: { h: j(['p1:2-5']) },
    remote: { h: { v: ['p1:2-5', 'p7:9-11'], t: NOW - 10, d: 'b' } }
  });
  assert.deepEqual(JSON.parse(p.writes.h), ['p1:2-5', 'p3:1-4', 'p7:9-11']);
});

test('both changed: settings keep each side edit', () => {
  const p = plan({
    local: { s: j({ theme: 'dark', font: 18 }) },
    base: { s: j({ theme: 'light', font: 16 }) },
    remote: { s: { v: { theme: 'light', font: 22 }, t: NOW - 10, d: 'b' } }
  });
  assert.deepEqual(JSON.parse(p.writes.s), { theme: 'dark', font: 22 });
});

test('a deletion on this device propagates when the other side did not change', () => {
  const p = plan({
    local: {},
    base: { h: j(['a']) },
    remote: { h: { v: ['a'], t: NOW - 5000, d: 'b' } }
  });
  assert.equal(p.deletes.length, 0);
  assert.equal(p.pushes.length, 1);
  assert.deepEqual(p.pushes[0].doc, { del: true, t: NOW, d: DEV });
  assert.equal('h' in p.shadow, false);
});

test('a deletion from the other device removes the key here', () => {
  const p = plan({
    local: { h: j(['a']) },
    base: { h: j(['a']) },
    remote: { h: { del: true, t: NOW - 5000, d: 'b' } }
  });
  assert.deepEqual(p.deletes, ['h']);
  assert.equal(p.pushes.length, 0);
  assert.equal(p.needsBackup, true);
});

test('re-added here beats a delete from there', () => {
  const p = plan({
    local: { h: j(['a', 'b']) },
    base: { h: j(['a']) },
    remote: { h: { del: true, t: NOW - 5000, d: 'b' } }
  });
  assert.equal(p.pushes.length, 1);
  assert.deepEqual(p.pushes[0].doc.v, ['a', 'b']);
});

test('a plain string value round-trips without being re-quoted', () => {
  const p = plan({ local: { shelf_last: 'drama' }, base: {}, remote: {} });
  assert.deepEqual(p.pushes[0].doc, { v: 'drama', t: NOW, d: DEV, enc: 'raw' });
  const back = plan({
    local: {},
    base: {},
    remote: { shelf_last: { v: 'criticism', t: NOW - 1, d: 'b', enc: 'raw' } }
  });
  assert.equal(back.writes.shelf_last, 'criticism');
});

test('oversized keys are skipped, never pushed', () => {
  const big = 'x'.repeat(200 * 1024);
  const p = plan({ local: { huge: j(big) }, base: {}, remote: {}, maxKeyBytes: 96 * 1024 });
  assert.deepEqual(p.skipped, ['huge']);
  assert.equal(p.pushes.length, 0);
});

test('a sub-key dropped remotely is dropped here when untouched', () => {
  const p = plan({
    local: { s: j({ theme: 'dark', font: 18 }) },
    base: { s: j({ theme: 'dark', font: 18 }) },
    remote: { s: { v: { theme: 'dark' }, t: NOW - 10, d: 'b' } }
  });
  assert.deepEqual(JSON.parse(p.writes.s), { theme: 'dark' });
});

test('no change anywhere is a no-op', () => {
  const base = { k: j({ a: 1 }) };
  const p = plan({
    local: { k: j({ a: 1 }) },
    base,
    remote: { k: { v: { a: 1 }, t: NOW - 100, d: 'b' } }
  });
  assert.equal(p.pushes.length, 0);
  assert.deepEqual(p.writes, {});
  assert.equal(p.stats.unchanged, 1);
});

test('syncing twice in a row does nothing the second time', () => {
  const first = plan({ local: { k: j({ a: 1 }) }, base: {}, remote: {} });
  const second = plan({
    local: { k: first.shadow.k },
    base: first.shadow,
    remote: { k: first.pushes[0].doc }
  });
  assert.equal(second.pushes.length, 0);
  assert.deepEqual(second.writes, {});
});

test('own bookkeeping keys never sync', () => {
  assert.equal(core.isSyncedKey('study_sync_shadow_v1'), false);
  assert.equal(core.isSyncedKey('study_sync_session_v1'), false);
  assert.equal(core.isSyncedKey('drama_full_progress'), true);
  assert.equal(core.isSyncedKey('drama_full_progress', { deny: ['drama_full_progress'] }), false);
  assert.equal(core.isSyncedKey('other_key', { prefixes: ['drama_'] }), false);
  assert.equal(core.isSyncedKey('drama_x', { prefixes: ['drama_'] }), true);
});

/* --- the 100% incident: an empty or partial account copy must not erase progress --- */

test('an empty pagesRead from the account never replaces a fuller one', () => {
  const local = { drama_full_progress: j({ page: 88, pagesRead: [0, 4, 20], cards: {} }) };
  const p = plan({
    local,
    base: { drama_full_progress: j({ page: 88, pagesRead: [0, 4, 20], cards: {} }) },
    remote: { drama_full_progress: { v: { page: 88, pagesRead: [], cards: {} }, t: NOW - 10, d: 'b' } }
  });
  assert.deepEqual(p.writes, {}, 'nothing local was overwritten');
  assert.equal(p.pushes.length, 1, 'the device pushed its own record back');
  assert.deepEqual(p.pushes[0].doc.v, { page: 88, pagesRead: [0, 4, 20], cards: {} });
});

test('a shorter pagesRead from the account does not drop entries', () => {
  const p = plan({
    local: { k: j({ page: 3, pagesRead: [0, 1, 2], cards: {} }) },
    base: { k: j({ page: 3, pagesRead: [0, 1, 2], cards: {} }) },
    remote: { k: { v: { page: 3, pagesRead: [0], cards: {} }, t: NOW - 10, d: 'b' } }
  });
  assert.deepEqual(p.writes, {});
  assert.equal(p.pushes.length, 1);
});

test('a real reset still propagates', () => {
  const p = plan({
    local: { k: j({ page: 5, pagesRead: [0, 1, 2], cards: { c1: 'easy' } }) },
    base: { k: j({ page: 5, pagesRead: [0, 1, 2], cards: { c1: 'easy' } }) },
    remote: { k: { v: { page: 0, pagesRead: [], cards: {} }, t: NOW - 10, d: 'b' } }
  });
  assert.deepEqual(p.writes, { k: j({ page: 0, pagesRead: [], cards: {} }) });
  assert.equal(p.pushes.length, 0);
});

test('an empty cards map from the account does not wipe graded cards', () => {
  const p = plan({
    local: { k: j({ page: 5, pagesRead: [0], cards: { c1: 'easy', c2: 'hard' } }) },
    base: { k: j({ page: 5, pagesRead: [0], cards: { c1: 'easy', c2: 'hard' } }) },
    remote: { k: { v: { page: 5, pagesRead: [0], cards: {} }, t: NOW - 10, d: 'b' } }
  });
  assert.deepEqual(p.writes, {});
  assert.equal(p.pushes.length, 1);
});
