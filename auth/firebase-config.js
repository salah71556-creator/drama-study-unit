/* Firebase project settings for the study site.
 *
 * This is the `firebaseConfig` block from the Firebase console (project
 * myvault-4e3b9). These values are public by design: the database is
 * protected by firestore.rules, not by this file.
 *
 * While this object is empty the account card renders nothing and the site
 * behaves exactly as it does today: no SDK download, no network, no new
 * storage keys.
 */
window.STUDY_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDjkW408wWLRlbxVKJqidiBTtWf9AsCUnI",
  authDomain: "myvault-4e3b9.firebaseapp.com",
  projectId: "myvault-4e3b9",
  storageBucket: "myvault-4e3b9.firebasestorage.app",
  messagingSenderId: "188136943952",
  appId: "1:188136943952:web:1ac51831fa16e180defc55",
  measurementId: "G-SEHDYF31QM"
};

/* Optional overrides. Leave as-is unless you know why you are changing them. */
window.STUDY_SYNC_OPTIONS = {
  prefixes: [],
  deny: ["salah-fab-y", "salah-swipe-lock"],
  denyPrefixes: ["dsheet:"],
  maxKeyBytes: 96 * 1024,
  minPushIntervalMs: 30 * 1000,
  staleAfterMs: 12 * 60 * 60 * 1000,
  sdkVersion: "12.9.0"
};
