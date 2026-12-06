'use strict';
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {getStorage}=require('firebase-admin/storage');
const {authorizeDiagnostic}=require('./authorize.cjs');
const PROJECT='gestark-lab';
const projectId=process.env.GCLOUD_PROJECT||process.env.GOOGLE_CLOUD_PROJECT;
const APP_ID='1:872760926246:web:9f524ef69712da1d59c6e7';
const ORIGIN='https://gestark-lab--ai-appcheck-v09-8z7a3dms.web.app';
let app;
function getLabApp(){
 if(projectId!==PROJECT)throw new Error('Wrong project');
 return app||(app=initializeApp({projectId:PROJECT}));
}
async function readProfile(uid){
 const snap=await getFirestore(getLabApp()).collection('authorized_users').doc(uid).get();
 return snap.exists?snap.data():null;
}
exports.gestarkAiDiagnosticoV11=onCall({
 region:'southamerica-west1',enforceAppCheck:true,cors:[ORIGIN],
 serviceAccount:'gestark-ai-diagnostico@gestark-lab.iam.gserviceaccount.com',
 minInstances:0,maxInstances:1,concurrency:1,memory:'256MiB',timeoutSeconds:20
},async request=>{
 const result=await authorizeDiagnostic(request,{projectId,appId:APP_ID,readProfile,fail:(code,message)=>new HttpsError(code,message)});
 try {
  const file=getStorage(getLabApp()).bucket('gestark-lab-ai-knowledge-872760926246').file('diagnostico/prueba.json');
  const stream=file.createReadStream();
  let length=0;const chunks=[];
  for await(const chunk of stream){
   length+=chunk.length;
   if(length>1024){stream.destroy();throw new Error('Unexpected size');}
   chunks.push(chunk);
  }
  const content=Buffer.concat(chunks).toString('utf8');
  if(content!=='{"version":"V11","synthetic":true,"status":"OK"}\n')throw new Error('Unexpected test content');
  return {...result,version:'V11',storageRead:true};
 } catch {
  throw new HttpsError('unavailable','No se pudo verificar el archivo ficticio de Storage.');
 }
});
