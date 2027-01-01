'use strict';
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {run,Invalid}=require('./service');
initializeApp();
exports.gestarkImportDraft=onCall({region:'southamerica-west1',maxInstances:2},async req=>{
 if(!req.auth||process.env.IMPORT_ENABLED!=='true')throw new HttpsError('permission-denied','Importación deshabilitada');
 try{return await run(getFirestore(),req.auth.uid,req.data,{AGCH:process.env.NOAH_UID,CIBC:process.env.OWNER_UID},FieldValue.serverTimestamp())}
 catch(e){if(e.message==='access')throw new HttpsError('permission-denied','Sin acceso');
 throw new HttpsError('failed-precondition',!(e instanceof Invalid)?'Revisa la revisión y la conexión.':e.message)}
});
