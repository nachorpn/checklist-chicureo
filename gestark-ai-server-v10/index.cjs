'use strict';
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { authorizeDiagnostic } = require('./authorize.cjs');

const APP_ID = '1:872760926246:web:9f524ef69712da1d59c6e7';
const PROJECT = 'gestark-lab';
const ORIGIN = 'https://gestark-lab--ai-appcheck-v09-8z7a3dms.web.app';
const projectId = process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
let db;
async function readProfile(uid) {
  if (projectId !== PROJECT) throw new Error('Wrong project');
  if (!db) db = getFirestore(initializeApp({ projectId: PROJECT }));
  const snap = await db.collection('authorized_users').doc(uid).get();
  return snap.exists ? snap.data() : null;
}

exports.gestarkAiDiagnosticoV10 = onCall({
  region: 'southamerica-west1',
  enforceAppCheck: true,
  cors: [ORIGIN],
  serviceAccount: 'gestark-ai-diagnostico@gestark-lab.iam.gserviceaccount.com',
  minInstances: 0,
  maxInstances: 1,
  concurrency: 1,
  memory: '256MiB',
  timeoutSeconds: 15
}, (request) => authorizeDiagnostic(request, {
  projectId, appId: APP_ID, readProfile,
  fail: (code, message) => new HttpsError(code, message)
}));
