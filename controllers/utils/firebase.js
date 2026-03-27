// controllers/utils/firebase.js
import fs from 'fs';
import path from 'path';
import admin from 'firebase-admin';

export function initFirebaseAdmin() {
  if (admin.apps && admin.apps.length) return admin;
  // try credentials from env JSON or from file path
  try {
    let credObj = null;
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      credObj = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const p = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
      const abs = path.isAbsolute(p) ? p : path.join(process.cwd(), p);
      const raw = fs.readFileSync(abs, 'utf8');
      credObj = JSON.parse(raw);
    } else {
      // try default file in project root
      const tryPath = path.join(process.cwd(), 'serviceAccountKey.json');
      if (fs.existsSync(tryPath)) {
        credObj = JSON.parse(fs.readFileSync(tryPath, 'utf8'));
      }
    }
    if (!credObj) throw new Error('Firebase service account not provided. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_PATH');
    admin.initializeApp({ credential: admin.credential.cert(credObj) });
    return admin;
  } catch (err) {
    console.error('initFirebaseAdmin error', err && err.message ? err.message : err);
    throw err;
  }
}
