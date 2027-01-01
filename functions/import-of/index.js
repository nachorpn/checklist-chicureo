'use strict';
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {run,Invalid}=require('./service');
initializeApp();
const denied=()=>new HttpsError('permission-denied','Sin acceso');
exports.gestarkImportDraft=onCall({region:'southamerica-west1',maxInstances:1,concurrency:4,timeoutSeconds:30},async req=>{
 const ids={AGCH:process.env.NOAH_UID,CIBC:process.env.OWNER_UID};
 if(!req.auth||process.env.IMPORT_ENABLED!=='true'||!Object.values(ids).includes(req.auth.uid))throw denied();
 const account=await getAuth().getUser(req.auth.uid).catch(()=>null);
 if(!account||account.disabled||!(Number(req.auth.token.auth_time)*1000>=Date.parse(account.tokensValidAfterTime)))throw denied();
 try{return await run(getFirestore(),req.auth.uid,req.data,ids,FieldValue.serverTimestamp())}
 catch(e){if(e.message==='access')throw denied();
 throw new HttpsError('failed-precondition',!(e instanceof Invalid)?'Revisa la revisión y la conexión.':e.message)}
});
