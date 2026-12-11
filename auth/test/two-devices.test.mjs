import test from 'node:test';
import assert from 'node:assert/strict';
import core from '../study-sync-core.js';

/* Two phones and one account. Each device keeps localStorage and a shadow
   copy; the shared `remote` object stands in for Firestore. */
function makeDevice(name, remote, clock) {
  const d = { name, local: {}, base: {}, remote, clock };
  d.sync = () => {
    const p = core.planSync({
      local: d.local,
      base: d.base,
      remote: d.remote,
      now: clock.t++,
      device: name
    });
    for (const k in p.writes) d.local[k] = p.writes[k];
    for (const k of p.deletes) delete d.local[k];
    for (const push of p.pushes) d.remote[push.key] = push.doc;
    d.base = p.shadow;
    return p;
  };
  return d;
}

function pair() {
  const remote = {};
  const clock = { t: 1765000000000 };
  return { remote, clock, a: makeDevice('phone-a', remote, clock), b: makeDevice('phone-b', remote, clock) };
}

test('a new phone picks up the account copy on first sync', () => {
  const { a, b } = pair();
  a.local.drama_full_progress = JSON.stringify({ c1: true });
  a.sync();
  b.sync();
  assert.equal(b.local.drama_full_progress, JSON.stringify({ c1: true }));
});

test('edits made on both phones end up on both phones', () => {
  const { a, b } = pair();
  a.local.drama_full_progress = JSON.stringify({ c1: true });
  a.sync();
  b.sync();

  a.local.drama_full_progress = JSON.stringify({ c1: true, c2: true });
  b.local.drama_full_progress = JSON.stringify({ c1: true, c3: true });

  a.sync();
  b.sync();
  a.sync();
  b.sync();

  const expected = { c1: true, c2: true, c3: true };
  assert.deepEqual(JSON.parse(a.local.drama_full_progress), expected);
  assert.deepEqual(JSON.parse(b.local.drama_full_progress), expected);
  assert.deepEqual(a.remote.drama_full_progress.v, expected);
});

test('highlights from two phones add up instead of overwriting', () => {
  const { a, b } = pair();
  a.local.drama_full_highlights = JSON.stringify(['p1:2-5']);
  a.sync();
  b.sync();

  a.local.drama_full_highlights = JSON.stringify(['p1:2-5', 'p4:1-3']);
  b.local.drama_full_highlights = JSON.stringify(['p1:2-5', 'p9:7-9']);

  a.sync();
  b.sync();
  a.sync();
  b.sync();

  const merged = JSON.parse(a.local.drama_full_highlights);
  assert.deepEqual(merged.sort(), ['p1:2-5', 'p4:1-3', 'p9:7-9']);
  assert.deepEqual(JSON.parse(b.local.drama_full_highlights).sort(), merged.sort());
});

test('a phone that never changed does not undo the other phone', () => {
  const { a, b } = pair();
  a.local.settings = JSON.stringify({ theme: 'light', font: 16 });
  a.sync();
  b.sync();

  b.local.settings = JSON.stringify({ theme: 'dark', font: 16 });
  b.sync();
  a.sync();   // a never touched it, so it must take b's copy

  assert.deepEqual(JSON.parse(a.local.settings), { theme: 'dark', font: 16 });
});

test('a reset on one phone reaches the phone that did not change', () => {
  const { a, b } = pair();
  a.local.progress = JSON.stringify({ c1: true, c2: true });
  a.sync();
  b.sync();

  delete a.local.progress;      // "إعادة ضبط التقدم"
  a.sync();
  b.sync();

  assert.equal(b.local.progress, undefined);
  assert.equal(a.remote.progress.del, true);
});

test('a third device joining later does not resurrect a deleted key', () => {
  const { a, b, remote, clock } = pair();
  a.local.h = JSON.stringify(['x']);
  a.sync();
  delete a.local.h;
  a.sync();
  b.sync();
  const c = makeDevice('phone-c', remote, clock);
  c.sync();
  assert.equal(c.local.h, undefined);
});

test('sync is a no-op once both phones agree', () => {
  const { a, b } = pair();
  a.local.k = JSON.stringify({ n: 1 });
  a.sync();
  b.sync();
  const p = b.sync();
  assert.equal(p.pushes.length, 0);
  assert.deepEqual(p.writes, {});
});
