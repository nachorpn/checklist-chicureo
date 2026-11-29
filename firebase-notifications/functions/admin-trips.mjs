import {createHash} from 'node:crypto';
import {CAL,localTime,activeMember,modeFor,validSubscription} from './logic.mjs';
const MAX=10;
const uidOK=v=>typeof v==='string'&&v.length>0&&v.length<=128&&!v.includes('/');
export function adminMode(control){
 const a=modeFor(control,'tripsAdmin'),b=modeFor(control,'trips');
 return a==='off'||b==='off'?'off':a==='dry-run'||b==='dry-run'?'dry-run':'live';
}
export function markEvent({month,before,after,time,now=new Date()}){
 const stamp=new Date(time),age=now.getTime()-stamp.getTime();
 if(!Number.isFinite(age)||age<0||age>15*60000||!after||before?.closed||!Object.hasOwn(CAL,month))return null;
 if(!Number.isSafeInteger(after.revision)||after.revision!==(before?.revision||0)+1||after.revision<1||!uidOK(after.updatedBy))return null;
 const day=String(after.day);
 if(!CAL[month].includes(day)||month+'-'+day.padStart(2,'0')>localTime(stamp).iso)return null;
 const old=before?.marks||{},marks=after.marks||{},entry=marks[day],previous=old[day];
 const keys=new Set([...Object.keys(old),...Object.keys(marks)]);
 if([...keys].some(k=>k!==day&&old[k]?.trip!==marks[k]?.trip))return null;
 if(!entry||![0,1,2,3].includes(entry.trip)||entry.by!==after.updatedBy||previous?.trip===entry.trip)return null;
 const kind=previous?'trips_mark_corrected':'trips_mark_created';
 const key=month+':'+after.revision;
 return {key,actor:after.updatedBy,payload:{kind,title:previous?'Mis viajes · Marcaje corregido':'Mis viajes · Nuevo marcaje',body:previous?'Stephanie ha corregido un marcaje. Consulta el historial.':'Stephanie ha registrado un viaje. Consulta el historial.',target:'index.html',tag:'gestark-admin-'+key}};
}
export async function dispatchAdmin({mode,event,store,send}){
 if(!event||!['live','dry-run'].includes(mode))return {state:'off',sent:0};
 const actor=await store.member(event.actor);
 if(actor?.active!==true||actor.username!=='SCMN'||!['user','admin'].includes(actor.role))return {state:'ignored',sent:0};
 const subs=await store.subscriptions(MAX+1);
 if(subs.length>MAX)throw Error('Limite suscripciones administrativas excedido');
 const seen=new Set(),targets=[];
 for(const sub of subs){
  if(sub.username!=='CIBC'||!validSubscription(sub)||seen.has(sub.endpoint))continue;
  const member=await store.member(sub.uid);
  if(!activeMember(sub,member,'trips')||member.role!=='admin'||member.username!=='CIBC')continue;
  seen.add(sub.endpoint);targets.push(sub);
 }
 if(mode==='dry-run')return {state:'dry-run',eligible:targets.length,sent:0};
 let sent=0,failed=0,skipped=0;
 for(const sub of targets){
  const key=createHash('sha256').update('trips-admin|'+event.key+'|'+sub.endpoint).digest('hex');
  if(!await store.claim(key,event.payload.kind)){skipped++;continue;}
  try{await send(sub,event.payload);sent++;}catch{failed++;}
 }
 return {state:'live',sent,failed,skipped};
}
