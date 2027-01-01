// Real callable handler over loopback. Only Firebase Auth + Firestore emulators.
Object.assign(process.env,{FIRESTORE_EMULATOR_HOST:'127.0.0.1:8189',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9198',GCLOUD_PROJECT:'demo-gestark',NO_PROXY:'localhost,127.0.0.1',NOAH_UID:'lab-noah',OWNER_UID:'lab-owner',IMPORT_ENABLED:'true'});
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
const express=require('express'),app=express();
app.use(express.json());
app.post('/demo-gestark/southamerica-west1/gestarkImportDraft',require('./import-of').gestarkImportDraft);
app.listen(5018,'127.0.0.1');
