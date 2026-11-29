// Pure notification decisions; no database, network, or secrets.
export function planTrips({cal,months,today,slot}){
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
export function eligibleRecipients(event,subs){
 return subs.filter(s=>s&&event.roles.includes(s.username)&&typeof s.uid==='string'&&s.uid&&typeof s.endpoint==='string'&&typeof s.p256dh==='string'&&typeof s.auth==='string');
}
export function slotFromTime(hour,minute){
 if(hour>=9&&hour<12)return 'morning';
 if((hour===18&&minute>=30)||hour>=19&&hour<23)return 'evening';
 return null;
}
