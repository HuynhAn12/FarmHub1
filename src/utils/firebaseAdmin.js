// utils/firebaseAdmin.js
import fs from 'fs';
import path from 'path';
import admin from 'firebase-admin';

export function initFirebaseAdmin() {
  if (admin.apps && admin.apps.length) return admin;

  let credObj = null;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    credObj = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    const abs = path.isAbsolute(process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
      ? process.env.FIREBASE_SERVICE_ACCOUNT_PATH
      : path.join(process.cwd(), process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
    credObj = JSON.parse(fs.readFileSync(abs, 'utf8'));
  } else {
    const tryPath = path.join(process.cwd(), 'serviceAccountKey.json');
    if (fs.existsSync(tryPath)) credObj = JSON.parse(fs.readFileSync(tryPath, 'utf8'));
  }

  if (!credObj) throw new Error('Firebase service account not provided');

  admin.initializeApp({ credential: admin.credential.cert(credObj) });
  return admin;
}

export async function verifyFirebaseIdToken(idToken) {
  const adminSdk = initFirebaseAdmin();
  return adminSdk.auth().verifyIdToken(idToken);
}