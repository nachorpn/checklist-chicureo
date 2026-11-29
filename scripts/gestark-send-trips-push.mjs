// Mis viajes: read-only Firestore; separate ledger in GitHub Actions cache.
// No push or Firebase access unless explicitly enabled.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {authToken,listDocs,BASE,decodeDoc,localTime,validEndpoint} from './gestark-send-push.mjs';
import {planTrips,eligibleRecipients,slotFromTime} from './mis-viajes-push-plan.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const ledger=path.resolve(process.env.GESTARK_TRIPS_LEDGER||'.gestark-trips-state/sent.json');
const mode=process.env.GESTARK_TRIPS_MODE||'auto';
async function persist(state){
 await fs.mkdir(path.dirname(ledger),{recursive:true});
 await fs.writeFile(ledger+'.tmp',JSON.stringify(state),'utf8');
 await fs.rename(ledger+'.tmp',ledger);
}
async function getMonth(id,token){
 const url=new URL(BASE+'/gestark_viajes_meses_v1/'+id);
 for(const field of ['marks','closed'])url.searchParams.append('mask.fieldPaths',field);
 const response=await fetch(url,{headers:{Authorization:'Bearer '+token}});
 if(response.status===404)return null;
 if(!response.ok)throw Error('Consulta mensual no autorizada o no disponible: '+response.status);
 return decodeDoc(await response.json());
}
async function main(){
 throw Error('Envío real bloqueado en Gestark Test.');
 if(process.env.GESTARK_TRIPS_PUSH_ENABLED!=='true'){console.log('Mis viajes desactivado. Sin consultas ni envíos.');return;}
 let state;
 try{state=JSON.parse(await fs.readFile(ledger,'utf8'));}
 catch(e){
  if(e.code!=='ENOENT'||mode!=='initialize')throw Error('Falta el registro de envíos. No se enviarán avisos. Recupera el registro antes de reiniciar.');
  state={version:1,sent:{}};await persist(state);console.log('Registro inicial creado. Sin consultas ni envíos.');return;
 }
 if(state?.version!==1||!state.sent||typeof state.sent!=='object'||Array.isArray(state.sent)||Object.entries(state.sent).some(([k,v])=>!/^[a-f0-9]{64}$/.test(k)||v!==true))throw Error('Registro de envíos inválido.');
 if(mode==='initialize'){console.log('Registro existente conservado. Sin consultas ni envíos.');return;}
 if(!['auto','dry-run'].includes(mode))throw Error('Modo no autorizado.');
 const now=localTime(),slot=slotFromTime(now.hour,now.minute);
 if(!slot){console.log('Fuera del intervalo de notificaciones.');return;}
 const source=await fs.readFile(path.join(root,'mis-viajes/core.js'),'utf8');
 const {CAL,START}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const month=now.iso.slice(0,7);
 if(now.iso<START||!Object.hasOwn(CAL,month)){console.log('Fuera del calendario aprobado.');return;}
 const token=await authToken(process.env.GESTARK_NOTIFIER_EMAIL,process.env.GESTARK_NOTIFIER_PASSWORD);
 const subs=await listDocs('gestark_viajes_push_v1',token,['uid','username','endpoint','p256dh','auth']);
 if(!subs.length){console.log('Sin suscripciones Mis viajes.');return;}
 const months=new Map();
 // V33 permite get individual, no list. Máximo 13 meses por ejecución.
 for(const id of Object.keys(CAL).filter(x=>x<=month))months.set(id,await getMonth(id,token));
 const events=planTrips({cal:CAL,months,today:now.iso,slot});
 const pending=[];
 for(const event of events)for(const sub of eligibleRecipients(event,subs)){
  if(!validEndpoint(sub.endpoint)||!sub.p256dh||!sub.auth)continue;
  const id=createHash('sha256').update(event.key+'|'+sub.uid+'|'+sub.endpoint).digest('hex');
  if(!state.sent[id]&&!pending.some(x=>x.id===id))pending.push({event,sub,id});
 }
 if(mode==='dry-run'){console.log('Simulación: '+pending.length+' notificaciones elegibles. Sin envío ni modificación del registro.');return;}
 if(!pending.length){console.log('Sin avisos nuevos.');return;}
 const config=JSON.parse(await fs.readFile(path.join(root,'gestark-push-config.json'),'utf8'));
 if(!config.vapidPublicKey||!process.env.GESTARK_VAPID_PRIVATE)throw Error('Falta configuración VAPID.');
 const {default:webPush}=await import('web-push');
 webPush.setVapidDetails('https://nachorpn.github.io/checklist-chicureo/',config.vapidPublicKey,process.env.GESTARK_VAPID_PRIVATE);
 let failed=0,ok=0;
 for(const {event,sub,id} of pending){
  try{
   await webPush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},JSON.stringify({kind:event.kind,title:event.title,body:event.body,tag:'mis-viajes-'+event.key}),{TTL:3600,urgency:'normal'});
  }catch(e){if(![404,410].includes(Number(e?.statusCode)))failed++;continue;}
  state.sent[id]=true;await persist(state);ok++;
 }
 console.log('Mis viajes: enviados='+ok+', fallos='+failed+'.');
 if(failed)process.exitCode=1;
}
main().catch(e=>{console.error('Mis viajes:',e.message);process.exitCode=1;});
