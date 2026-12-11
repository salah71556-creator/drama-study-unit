# `auth/` — Google sign-in and progress sync

Drop-in module for the study site. Offline first: the device copy stays the
source of truth, the account is a backup and a sync, and nothing about reading
depends on it.

Everything here is plain classic scripts. No build step, no bundler, no
`package.json` needed at runtime.

---

## 1. What the page needs

Three lines and one empty div, on the home page only:

```html
<link rel="stylesheet" href="auth/study-account.css">

<div data-study-account></div>

<script src="auth/firebase-config.js"></script>
<script src="auth/study-account.js"></script>
```

Nothing else changes. No reader file is touched, `index.html` keeps its own
markup, `sw.js` keeps its rules apart from the five new files listed in §6.

If the div is not there, nothing renders. If `firebase-config.js` has no
project in it yet, nothing renders either: no card, no SDK, no network, no
storage writes.

## 2. What is guaranteed when he is signed out

Measured in headless Chrome on the harness (`test/harness.html?state=signedout`):

| | signed out | signed in |
|---|---|---|
| requests to gstatic / googleapis | **0** | 3 (the SDK), only when a sync is actually needed |
| new `localStorage` keys | **0** | `study_sync_session_v1`, `study_sync_shadow_v1` |
| changes to reader keys | none | none: same key names, same value shapes |
| reading, navigation, flashcards | identical to today | identical to today |

The Firebase SDK is pulled in with a dynamic `import()` inside `signIn()` and
inside `syncNow()`. It is never imported at page load, so a signed-out phone
never downloads it. A signed-in phone skips it too unless something changed
locally or the last sync is more than 12 hours old.

## 3. Files

| file | role |
|---|---|
| `firebase-config.js` | paste target for his `firebaseConfig` + tunables. Empty by default. |
| `study-account.js` | the card. Renders nothing unless the project is configured and a slot exists. Loads the engine on demand. |
| `study-sync.js` | the engine: session, lazy SDK, pull, merge, push, retry, status. |
| `study-sync-core.js` | pure three-way merge. No DOM, no network. Unit tested in node. |
| `study-account.css` | scoped to `.acct`, light and dark. |
| `firestore.rules` | paste in the console. Per-user lock, shape validation. |
| `test/merge.test.mjs`, `test/two-devices.test.mjs` | 24 tests, `node --test test/merge.test.mjs test/two-devices.test.mjs`. |
| `test/harness.html` | fake subject page with four states to look at. |
| `GUIDE-AR.md` | his steps, in his dialect. |

## 4. Data model in Firestore

```
users/{uid}/keys/{encodeURIComponent(localStorageKey)}
  v    the value (JSON value, or a plain string when enc == "raw")
  t    client ms timestamp of the edit that produced it
  d    short device id
  enc  "json" | "raw"
  del  true for a tombstone
```

No name, no email, no uid beyond the path. The email lives only on the phone
(`study_sync_session_v1`). A sync reads the whole `keys` collection once
(one document read per key, ~15–30 in practice) and writes only the keys that
changed, in one batch.

## 5. What happens when two devices disagree

Three-way merge against `study_sync_shadow_v1`, the copy of what the last
successful sync agreed on.

| situation | result |
|---|---|
| changed on one device only | that device's copy wins, silently |
| both changed a number (page, streak, ratio) | the **higher** value wins, so progress never goes backwards |
| both changed a true/false flag (card known) | `true` wins |
| both changed a list (highlights, bookmarks) | the **union**, no duplicates |
| both changed different keys of an object | both edits kept |
| both changed the same free-text field | the device in hand wins |
| one device deleted a key, the other did not touch it | the deletion wins, the key goes away there too |
| one device deleted a key, the other edited it | the edit wins, the key comes back |
| a device that has been offline for a week reconnects | its untouched keys fast-forward to the account, its edited keys merge |

Before any sync that overwrites or deletes a local value, the whole local
state is copied to `study_sync_backup_v1` (one slot, replaced each time).
`StudySync.restoreBackup()` puts it back.

Nothing is ever deleted from the account without the user doing it: a reset in
the reader ("إعادة ضبط التقدم") syncs as a tombstone, which is the point.

## 6. What happens when the service is down

Every failure lands in the same place: **local data is untouched, the card
says so, and the retry loop keeps trying.**

| failure | card | retry |
|---|---|---|
| phone offline | "المزامنة واقفة دلوقتي. كل حاجة محفوظة على جهازك، وهنحاول تاني لوحدنا." | on `online`, then 1m / 5m / 15m / 60m |
| Firestore unreachable but the phone thinks it is online | same line. A sync attempt is cut off after 25s instead of hanging on Firestore's own silent retries. | backoff |
| quota exhausted (Spark daily limits) | same line | backoff, succeeds after the daily reset |
| rules wrong / database missing | same line, with the error code in `data-code` on the status element for debugging | backoff |
| Google session expired | "محتاج تدخل بجوجل تاني عشان المزامنة ترجع." | on next tap |
| gstatic blocked or offline | same as offline: the `import()` fails and is caught | backoff |

Reading never waits for any of it. The card never opens a dialog.

## 7. Deployment checklist

1. He sends the `firebaseConfig` block from the console. Paste it into
   `firebase-config.js`. Nothing else in that file needs touching.
2. Add the slot and the three tags to the home page (§1).
3. Add to `sw.js` `FILES` so the card also shows offline, then bump `VERSION`:

   ```
   "auth/firebase-config.js","auth/study-account.js","auth/study-account.css",
   "auth/study-sync.js","auth/study-sync-core.js"
   ```

4. Deploy. Open the site on his phone: the card appears, tap, pick his Google
   account, and the console should show `users/<uid>/keys/...` documents
   appearing.
5. Second phone, same account: progress and highlights appear.
6. Disagree on purpose: mark a card on each phone, then open both. Both end up
   with both cards.
7. Airplane mode: reading still works, the card says the sync is paused,
   turning the network back on clears it.

## 8. Limits worth knowing

- No realtime listeners on purpose (they burn reads and connections). A device
  sees the other's changes on page open, on returning to the tab, after 45s
  with local edits pending, or on "زامن دلوقتي".
- One key over 96 KB is skipped rather than pushed (protects the 1 MiB doc
  limit). His keys are a few KB.
- Free-text fields are last-edit-wins; there is no character-level merge.
- Sign-in itself needs a connection. Everything else does not.
- The card is Arabic RTL only, matching the site.
