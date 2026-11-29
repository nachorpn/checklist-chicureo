// Helpers preserved from the validated Web Push scripts.
import {createHash} from 'node:crypto';
const ZONE='America/Santiago';
function localTime(date=new Date()){
 const part=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(date).map(p=>[p.type,p.value]));
 return {iso:`${part.year}-${part.month}-${part.day}`,hour:Number(part.hour),minute:Number(part.minute),weekday:part.weekday};
}
function pendingOF(rosters){
 let count=0;
 for(const item of rosters){
  if(item.deleted===true||!Array.isArray(item.orders))continue;
  const closures=item.closures&&typeof item.closures==='object'?item.closures:{};
  for(const order of item.orders){if(/^\d{9}$/.test(String(order?.of||'')) && closures[order.of]!==true)count++;}
 }
 return count;
}
function validEndpoint(endpoint){
 try{const u=new URL(endpoint);if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443')return false;
  const h=u.hostname.toLowerCase();return h==='fcm.googleapis.com'||h==='fcm-xm.googleapis.com'||h==='android.googleapis.com'||h==='updates.push.services.mozilla.com'||h.endsWith('.push.apple.com')||h==='web.push.apple.com'||h==='wns.notify.windows.com'||h.endsWith('.notify.windows.com');
 }catch{return false;}
}

// Pure notification decisions; no database, network, or secrets.
function planTrips({cal,months,today,slot}){
 if(!['morning','evening'].includes(slot))return [];
 const current=today.slice(0,7),day=String(Number(today.slice(-2)));
 if(!Object.hasOwn(cal,current))return [];
 const events=[];
 let missingBefore=0;
 for(const [month,days] of Object.entries(cal)){
  if(month>current)continue;
  const doc=months.get(month);
  if(doc?.closed===true){
   events.push({kind:'trips_closed',key:'closed:'+month,roles:['SCMN','CIBC'],title:'Mis viajes · Informe disponible',body:'Mes '+month+' cerrado. Consulta el informe y total definitivo en la aplicación.'});
  }else for(const d of days){
   const date=month+'-'+String(d).padStart(2,'0');
   if(date<today&&!Object.hasOwn(doc?.marks||{},d))missingBefore++;
  }
 }
 if(cal[current].includes(day)){
  const doc=months.get(current);
  if(slot==='evening'&&!doc?.closed&&!Object.hasOwn(doc?.marks||{},day))
   events.push({kind:'trips_reminder',key:'reminder:'+today,roles:['SCMN'],title:'Mis viajes · Marcaje pendiente',body:'Registra cómo viajaste hoy, incluso si no viajaste.'});
  if(slot==='morning'&&missingBefore)
   events.push({kind:'trips_missing',key:'missing:'+today,roles:['SCMN'],title:'Mis viajes · Regularización',body:'Tienes días anteriores sin marcar. Revísalos en Mis viajes.'});
 }
 return events;
}
function eligibleRecipients(event,subs){
 return subs.filter(s=>s&&event.roles.includes(s.username)&&typeof s.uid==='string'&&s.uid&&typeof s.endpoint==='string'&&typeof s.p256dh==='string'&&typeof s.auth==='string');
}
function slotFromTime(hour,minute){
 if(hour>=9&&hour<12)return 'morning';
 if((hour===18&&minute>=30)||hour>=19&&hour<23)return 'evening';
 return null;
}

export {localTime,pendingOF,validEndpoint};
export const CRON={hour:'0 9,10,17 * * *',half:'30 12,13,18 * * *'};
export const LIMIT={rosters:2000,subscriptions:100,sends:60,parallel:10};
export const CAL={"2026-12":["1","2","3","4","5","7","9","10","11","12","14","15","16","17","18","19","21","22","23","24","26","28","29","30","31"],"2027-01":["2","4","5","6","7","8","9","11","12","13","14","15","16","18","19","20","21","22","23","25","26","27","28","29","30"],"2027-02":["1","2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","26","27"],"2027-03":["1","2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","29","30","31"],"2027-04":["1","2","3","5","6","7","8","9","10","12","13","14","15","16","17","19","20","21","22","23","24","26","27","28","29","30"],"2027-05":["3","4","5","6","7","8","10","11","12","13","14","15","17","18","19","20","22","24","25","26","27","28","29","31"],"2027-06":["1","2","3","4","5","7","8","9","10","11","12","14","15","16","17","18","19","22","23","24","25","26","29","30"],"2027-07":["1","2","3","5","6","7","8","9","10","12","13","14","15","17","19","20","21","22","23","24","26","27","28","29","30","31"],"2027-08":["2","3","4","5","6","7","9","10","11","12","13","14","16","17","18","19","20","21","23","24","25","26","27","28","30","31"],"2027-09":["1","2","3","4","6","7","8","9","10","11","13","14","15","16","20","21","22","23","24","25","27","28","29","30"],"2027-10":["1","2","4","5","6","7","8","9","12","13","14","15","16","18","19","20","21","22","23","25","26","27","28","29","30"],"2027-11":["2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","26","27","29","30"],"2027-12":["1","2","3","4","6","7","9","10","11","13","14","15","16","17","18","20","21","22","23","24","27","28","29","30","31"]};
export const START="2026-12-01";
const SLOTS={'09:00':'trips_morning','10:00':'orders_1000','12:30':'checklist_1230','13:30':'orders_1330','17:00':'orders_1700','18:30':'trips_evening'};
export function slotFor(scheduleTime,now=new Date()){
 if(typeof scheduleTime!=='string'||!scheduleTime)return null;
 const scheduled=new Date(scheduleTime);
 const delay=now.getTime()-scheduled.getTime();
 if(!Number.isFinite(delay)||delay<0||delay>25*60000)return null;
 const when=localTime(scheduled);
 const slot=SLOTS[String(when.hour).padStart(2,'0')+':'+String(when.minute).padStart(2,'0')];
 if(!slot)return null;
 const family=slot.startsWith('trips_')?'trips':'gestark';
 if(family==='gestark'&&!['Mon','Tue','Wed','Thu','Fri'].includes(when.weekday))return null;
 if(family==='trips'&&(when.iso<START||!Object.hasOwn(CAL,when.iso.slice(0,7))))return null;
 return {slot,family,day:when.iso,key:when.iso+':'+slot};
}
export function modeFor(control,family){
 return ['dry-run','live'].includes(control?.[family])?control[family]:'off';
}
export function validSubscription(s){
 return !!s&&typeof s.uid==='string'&&s.uid.length>0&&s.uid.length<=128&&!s.uid.includes('/')&&typeof s.endpoint==='string'&&s.endpoint.length<=2048&&validEndpoint(s.endpoint)&&typeof s.p256dh==='string'&&s.p256dh.length>=20&&s.p256dh.length<=256&&typeof s.auth==='string'&&s.auth.length>=12&&s.auth.length<=256;
}
export function activeMember(s,member,family){
 if(!validSubscription(s)||member?.active!==true||!['admin','user'].includes(member.role))return false;
 if(family==='gestark')return true;
 return member.username===s.username&&(member.username==='SCMN'||(member.username==='CIBC'&&member.role==='admin'));
}
export function generalEvent(slot,rosters){
 const checklist=slot.slot==='checklist_1230';
 const count=checklist?0:pendingOF(rosters);
 if(!checklist&&!count)return null;
 return {kind:slot.slot,key:slot.key,title:checklist?'Gestark · Checklist diario':'Gestark · O.F. por cerrar',body:checklist?'Recuerda enviar el Checklist diario antes de las 13:00.':count+' O.F. '+(count===1?'pendiente':'pendientes')+' de cierre. Ingresa a Nómina operativa.',target:checklist?'checklist':'clients'};
}
export function eventsFor(slot,rosters,months){
 if(slot.family==='gestark'){const e=generalEvent(slot,rosters);return e?[e]:[];}
 return planTrips({cal:CAL,months,today:slot.day,slot:slot.slot==='trips_morning'?'morning':'evening'});
}
export function recipientsFor(slot,events,subs,members){
 const out=[],seen=new Set();
 for(const e of events)for(const s of subs){
  if(!activeMember(s,members.get(s.uid),slot.family))continue;
  if(slot.family==='gestark'&&(e.kind==='checklist_1230'?s.checklistEnabled!==true:s.ordersEnabled!==true))continue;
  if(slot.family==='trips'&&!e.roles.includes(s.username))continue;
  const id=createHash('sha256').update(slot.family+'|'+e.key+'|'+s.uid+'|'+s.endpoint).digest('hex');
  if(seen.has(id))continue;seen.add(id);
  out.push({id,sub:s,payload:{kind:e.kind,title:e.title,body:e.body,target:e.target||'index.html',tag:'gestark-'+e.key}});
 }
 if(out.length>LIMIT.sends)throw Error('Límite de envíos por ejecución excedido; revisar suscripciones.');
 return out;
}
export async function dispatch({mode,slot,store,send}){
 if(mode==='off'||!slot)return {state:'off'};
 // Atomic create: no second live run for the same scheduled slot.
 if(mode==='live'&&!await store.claimRun(slot.key))return {state:'duplicate'};
 const subs=await store.subscriptions(slot);
 if(subs.length>LIMIT.subscriptions)throw Error('Límite de suscripciones excedido.');
 const valid=subs.filter(validSubscription);
 if(!valid.length)return {state:'empty',sent:0};
 const members=await store.members([...new Set(valid.map(s=>s.uid))]);
 const eligible=valid.filter(s=>activeMember(s,members.get(s.uid),slot.family));
 if(!eligible.length)return {state:'empty',sent:0};
 const rosters=slot.family==='gestark'&&slot.slot.startsWith('orders_')?await store.rosters():[];
 if(rosters.length>LIMIT.rosters)throw Error('Límite de nóminas excedido; no se enviarán recuentos parciales.');
 const months=slot.family==='trips'?await store.months(Object.keys(CAL).filter(m=>m<=slot.day.slice(0,7))):new Map();
 const pending=recipientsFor(slot,eventsFor(slot,rosters,months),eligible,members);
 if(mode==='dry-run')return {state:'dry-run',eligible:pending.length,sent:0};
 let sent=0,skipped=0,failed=0;
 for(let i=0;i<pending.length;i+=LIMIT.parallel){
  await Promise.all(pending.slice(i,i+LIMIT.parallel).map(async x=>{
   // Claim BEFORE external side effect: at-most-one attempt, not exactly-once delivery.
   if(!await store.claimMessage(x.id,x.payload.kind)){skipped++;return;}
   try{await send(x.sub,x.payload);sent++;}
   catch(e){failed++;}
  }));
 }
 return {state:'live',sent,skipped,failed};
}
