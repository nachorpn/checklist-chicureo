import {onDocumentWritten} from 'firebase-functions/v2/firestore';
import {adminMode,markEvent,dispatchAdmin} from './admin-trips.mjs';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {defineString,defineSecret} from 'firebase-functions/params';
import {logger} from 'firebase-functions';
import {initializeApp,getApps} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import webPush from 'web-push';
import {createHash} from 'node:crypto';
import {CRON,LIMIT,slotFor,modeFor,dispatch} from './logic.mjs';
const targetProject=defineString('GESTARK_PUSH_PROJECT');
const serviceAccount=defineString('GESTARK_PUSH_SERVICE_ACCOUNT');
const region=defineString('GESTARK_PUSH_REGION',{default:'southamerica-west1'});
const publicKey=defineString('GESTARK_VAPID_PUBLIC');
const privateKey=defineSecret('GESTARK_VAPID_PRIVATE');
const allowed=new Set(['gestark-lab','gestark-213f7']);
const controlPath='gestark_notification_control_v1/settings';
const ledger='gestark_notification_ledger_v1';
const hash=s=>createHash('sha256').update(s).digest('hex');
function makeStore(db){
 async function claim(id,kind){
  try{await db.collection(ledger).doc(id).create({kind,claimedAt:FieldValue.serverTimestamp()});return true;}
  catch(e){if(e.code===6||e.code==='already-exists'||e.code==='ALREADY_EXISTS')return false;throw e;}
 }
 return {
  claimRun:key=>claim('run_'+hash(key),'run'),
  claimMessage:(id,kind)=>claim('msg_'+id,kind),
  async subscriptions(slot){
   let q=db.collection(slot.family==='trips'?'gestark_viajes_push_v1':'gestark_push_subscriptions_v1');
   if(slot.family==='gestark')q=q.where(slot.slot==='checklist_1230'?'checklistEnabled':'ordersEnabled','==',true);
   const snap=await q.select('uid','username','endpoint','p256dh','auth','checklistEnabled','ordersEnabled').limit(LIMIT.subscriptions+1).get();
   return snap.docs.map(d=>d.data());
  },
  async members(ids){
   if(!ids.length)return new Map();
   const rows=await db.getAll(...ids.map(id=>db.collection('authorized_users').doc(id)),{fieldMask:['active','role','username']});
   return new Map(rows.filter(d=>d.exists).map(d=>[d.id,d.data()]));
  },
  async rosters(){
   const rows=await db.collection('gestark_client_deliveries_v1').select('deleted','orders','closures').limit(LIMIT.rosters+1).get();
   return rows.docs.map(d=>d.data());
  },
  async months(ids){
   if(!ids.length)return new Map();
   const rows=await db.getAll(...ids.map(id=>db.collection('gestark_viajes_meses_v1').doc(id)),{fieldMask:['marks','closed']});
   return new Map(rows.filter(d=>d.exists).map(d=>[d.id,d.data()]));
  }
 };
}
async function run(event){
 const slot=slotFor(event.scheduleTime);
 if(!slot)return;
 const project=targetProject.value();
 const runtime=process.env.GCLOUD_PROJECT||process.env.GOOGLE_CLOUD_PROJECT||JSON.parse(process.env.FIREBASE_CONFIG||'{}').projectId;
 if(!allowed.has(project)||project!==runtime)throw Error('Proyecto de ejecución no coincide.');
 const app=getApps()[0]||initializeApp({projectId:project});
 if(app.options.projectId!==project)throw Error('Proyecto Admin SDK incorrecto.');
 const db=getFirestore(app);
 const mode=modeFor((await db.doc(controlPath).get()).data(),slot.family);
 if(mode==='off'){logger.info('Notificador desactivado',{family:slot.family});return;}
 if(mode==='live')webPush.setVapidDetails('https://'+project+'.web.app/',publicKey.value(),privateKey.value());
 const result=await dispatch({mode,slot,store:makeStore(db),send:(s,payload)=>webPush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth}},JSON.stringify(payload),{TTL:3600,urgency:'normal',timeout:5000})});
 logger.info('Resultado notificador',{slot:slot.slot,...result});
}
const opts={region,serviceAccount,memory:'256MiB',cpu:1,minInstances:0,maxInstances:1,concurrency:1,timeoutSeconds:60,retryCount:0,timeZone:'America/Santiago',secrets:[privateKey]};
export const gestarkAvisosHora=onSchedule({...opts,schedule:CRON.hour},run);
export const gestarkAvisosMediaHora=onSchedule({...opts,schedule:CRON.half},run);

export const gestarkAvisoMarcajeAdmin=onDocumentWritten({document:'gestark_viajes_meses_v1/{month}',region,serviceAccount,memory:'256MiB',cpu:1,minInstances:0,maxInstances:1,concurrency:1,timeoutSeconds:60,retry:false,secrets:[privateKey]},async event=>{
 const project=targetProject.value();
 const runtime=process.env.GCLOUD_PROJECT||process.env.GOOGLE_CLOUD_PROJECT||JSON.parse(process.env.FIREBASE_CONFIG||'{}').projectId;
 if(!allowed.has(project)||project!==runtime||event.project!==project||event.database!=='(default)')throw Error('Proyecto o base de datos no coincide.');
 const change=markEvent({month:event.params.month,before:event.data?.before?.data(),after:event.data?.after?.data(),time:event.time});
 if(!change)return;
 const app=getApps()[0]||initializeApp({projectId:project});
 if(app.options.projectId!==project)throw Error('Proyecto Admin SDK incorrecto.');
 const db=getFirestore(app),mode=adminMode((await db.doc(controlPath).get()).data());
 if(mode==='off')return;
 const members=new Map();
 const store={
  async member(uid){if(!members.has(uid)){const snap=await db.collection('authorized_users').doc(uid).get();members.set(uid,snap.data());}return members.get(uid);},
  async subscriptions(limit){const snap=await db.collection('gestark_viajes_push_v1').where('username','==','CIBC').select('uid','username','endpoint','p256dh','auth').limit(limit).get();return snap.docs.map(d=>d.data());},
  async claim(id,kind){try{await db.collection(ledger).doc('admin_'+id).create({kind,claimedAt:FieldValue.serverTimestamp()});return true;}catch(e){if(e.code===6||e.code==='already-exists'||e.code==='ALREADY_EXISTS')return false;throw e;}}
 };
 if(mode==='live')webPush.setVapidDetails('https://'+project+'.web.app/',publicKey.value(),privateKey.value());
 const result=await dispatchAdmin({mode,event:change,store,send:(s,payload)=>webPush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth}},JSON.stringify(payload),{TTL:900,urgency:'normal',timeout:5000})});
 logger.info('Resultado aviso marcaje admin',result);
});
