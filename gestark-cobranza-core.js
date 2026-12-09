/* Gestark V59 - reconciliación determinista de Cobranza. */
(function(root){
function makeCobranzaCore(){
'use strict';
const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
const nameKey=v=>clean(v).normalize('NFC').toLocaleLowerCase('es-CL');
const validMonth=m=>/^\d{4}-(0[1-9]|1[0-2])$/.test(m);
function months(now=new Date()){
 const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit'}).formatToParts(now);
 const y=Number(p.find(x=>x.type==='year').value),m=Number(p.find(x=>x.type==='month').value);
 const fmt=(a,b)=>`${a}-${String(b).padStart(2,'0')}`;
 return [fmt(y,m),fmt(m===1?y-1:y,m===1?12:m-1)];
}
function dateKey(value,month){
 const m=/^(\d{1,2})(?:\s*(?:y|-)\s*(\d{1,2}))?\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/i.exec(clean(value));
 if(!m)return '';
 const year=m[4]?(m[4].length===2?2000+Number(m[4]):Number(m[4])):Number(month.slice(0,4));
 const mo=Number(m[3]),a=Number(m[1]),b=m[2]?Number(m[2]):a;
 if(year!==Number(month.slice(0,4))||mo!==Number(month.slice(5))||a<1||b<a||b>new Date(Date.UTC(year,mo,0)).getUTCDate())return '';
 const pad=n=>String(n).padStart(2,'0');
 return `${year}-${pad(mo)}-${pad(a)}`+(b!==a?`..${pad(b)}`:'');
}
function parseAmount(value){
 const s=clean(value).replace(/^\$\s*/,'');
 if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+)$/.test(s))return null;
 const n=Number(s.replace(/[.,]/g,''));
 return Number.isSafeInteger(n)&&n>0&&n<=999999999?n:null;
}
// Política operativa Chicureo: ajustes negativos de Jose Miguel marcados Sí
// son valores internos fuera de Cobranza. No se aplica a positivos, No ni datos inválidos.
const negativePattern=/^(?:-\s*\$?\s*|\$\s*-\s*)(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+)$/;
const negativeAmount=value=>negativePattern.test(clean(value))?parseAmount(clean(value).replace('-','').trim()):null;
// El ajuste cero necesita evidencia explícita de la fórmula de caja en J.
function zeroCashAdjustment(month,row,client,date,amount,status,formula){
 if(!Number.isInteger(row)||row<2||nameKey(client)!=='jose miguel'||!dateKey(date,month)||!['si','sí'].includes(nameKey(status)))return false;
 if(!/^(?:\$\s*-|\$?\s*0)$/.test(clean(amount)))return false;
 const m=/^=\+?\$?M\$?(\d+)$/i.exec(clean(formula));
 return !!m&&Number(m[1])===row-1;
}
function internalAdjustment(month,i){
 return i.reason==='Monto negativo: ajuste sin aplicación automática'&&nameKey(i.client)==='jose miguel'&&['sí','si'].includes(nameKey(i.evidence?.pagado))&&!!dateKey(i.evidence?.fecha,month)&&negativeAmount(i.evidence?.monto)!==null;
}
function localDay(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
// Solo para detectar plantillas: rango explícito entre el último día de un mes y
// otro día del mes siguiente. No atribuye un importe real a una fecha ambigua.
function templateStart(value,month){
 const simple=dateKey(value,month);if(simple)return simple.slice(0,10);
 const m=/^(\d{1,2})\/(\d{1,2})\s*y\s*(\d{1,2})\/(\d{1,2})$/i.exec(clean(value));
 if(!m)return '';
 const y=Number(month.slice(0,4)),mo=Number(month.slice(5)),a=Number(m[1]),b=Number(m[3]);
 if(Number(m[2])!==mo||Number(m[4])!==(mo===12?1:mo+1)||a!==new Date(Date.UTC(y,mo,0)).getUTCDate()||b<1||b>new Date(Date.UTC(y,mo+1,0)).getUTCDate())return '';
 return month+'-'+String(a).padStart(2,'0');
}
function parse(month,input,lastRow,now=new Date()){
 if(!validMonth(month)||!Number.isInteger(lastRow)||lastRow<1||lastRow>100000)throw Error('Mes o última fila inválidos.');
 const lines=String(input).replace(/^(?:\r?\n)+|(?:\r?\n)+$/g,'').split(/\r?\n/);
 const header=lines[0]?.trim().toLowerCase(),baseHeader='fila\tfecha\tcliente\tmonto\tpagado',withFormula=header===baseHeader+'\tformula';
 if(header!==baseHeader&&!withFormula)throw Error('Encabezado TSV obligatorio: fila, fecha, cliente, monto, pagado; formula opcional.');
 const rows=[],issues=[],seen=new Set(),evidence=[],templates=[],internalAdjustments=[],today=localDay(now);
 if(lines.length===2&&lines[1].trim()==='SIN REGISTROS')return {rows,issues,lastRow,evidence,templates,internalAdjustments};
 if(lines.length===1)throw Error('No se aceptan extracciones vacías: escribe SIN REGISTROS solo tras comprobar la hoja completa.');
 for(const line of lines.slice(1)){
  if(!line.trim())continue;
  const cols=line.split('\t');if(cols.length!==(withFormula?6:5))throw Error('Cada línea debe tener las columnas del encabezado.');
  const [r,d,n,a,s,formula='']=cols.map(clean),row=Number(r);
  if(!/^\d+$/.test(r)||!Number.isInteger(row)||row<1||row>lastRow||seen.has(row))throw Error('Fila inválida o repetida: '+r);
  seen.add(row);
  evidence.push({row,fecha:cols[1],cliente:cols[2],monto:cols[3],pagado:cols[4],...(formula?{formula:cols[5]}:{})});
  const client=clean(n),key=nameKey(client),date=dateKey(d,month),amount=parseAmount(a),status=nameKey(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(zeroCashAdjustment(month,row,client,d,a,s,formula)){
   internalAdjustments.push({row,client,reason:'Ajuste interno de caja sin importe',evidence:{fecha:d,monto:a,pagado:s,formula},policy:'chicureo-caja-cero-v2'});continue;
  }
  // El marcador contable literal $- sin importe no prueba pago. Solo se separa
  // si corresponde a una fecha estrictamente futura y no se declara pendiente.
  // Una fila vencida, en blanco o marcada No sigue siendo una incidencia.
  if(/^\$\s*-$/.test(a)&&client&&client.length<=100&&['si',''].includes(status)&&templateStart(d,month)>today){
   templates.push({row,client,reason:'Marcador contable sin importe en fecha futura'});continue;
  }
  if(client&&client.length<=100&&date&&negativeAmount(a)!==null){
   const item={row,client,reason:'Monto negativo: ajuste sin aplicación automática',evidence:{fecha:d,monto:a,pagado:s}};
   if(internalAdjustment(month,item))internalAdjustments.push({...item,reason:'Ajuste interno fuera de Cobranza',policy:'chicureo-internos-v1'});
   else issues.push(item);
   continue;
  }
  if(!client||client.length>100||!date||amount===null||!['si','no'].includes(status)){
   issues.push({row,client:client.slice(0,100),reason:'Fecha, cliente, monto o estado sin validar',evidence:{fecha:d,monto:a,pagado:s,...(formula?{formula}:{})}});
   continue;
  }
  rows.push({row,client,key,date,amount,status,id:JSON.stringify([key,date,amount])});
 }
 if(rows.length+issues.length+templates.length+internalAdjustments.length===0)throw Error('Extracción sin filas verificables.');
 return {rows,issues,lastRow,evidence,templates,internalAdjustments};
}
const adjustmentKey=i=>JSON.stringify([i.row,nameKey(i.client),i.evidence?.fecha||'',i.evidence?.monto||'',nameKey(i.evidence?.pagado||'')]);
const paidAdjustment=i=>i.reason==='Monto negativo: ajuste sin aplicación automática'&&!!i.client&&['sí','si'].includes(nameKey(i.evidence?.pagado))&&!!i.evidence?.monto;
function paidDuplicateGroups(rows){
 const groups=new Map();for(const r of rows){const g=groups.get(r.id)||[];g.push(r);groups.set(r.id,g);}
 return [...groups.entries()].filter(([,g])=>g.length>1&&g.every(r=>r.status==='si')).map(([id,g])=>({id,rows:g.map(r=>r.row),client:g[0].client}));
}
function reconcile(month,prior,observation){
 if(!validMonth(month))throw Error('Mes inválido.');
 const records=Array.isArray(prior?.records)?prior.records:[];
 const old=new Map(records.map(r=>[r.id,r]));
 const groups=new Map();for(const r of observation.rows){const g=groups.get(r.id)||[];g.push(r);groups.set(r.id,g)}
 const acknowledged=(prior?.acknowledgedAdjustments||[]).filter(a=>observation.issues.some(i=>paidAdjustment(i)&&adjustmentKey(i)===a.key));
 const approved=new Set(acknowledged.map(a=>a.key));
 const paidDuplicates=paidDuplicateGroups(observation.rows);
 // Mantener antecedentes aunque una de las coincidencias pagadas desaparezca.
 const duplicateHistory=new Set([...(prior?.duplicateHistory||[]),...(prior?.paidDuplicates||[]).map(g=>g.id),...paidDuplicates.map(g=>g.id)]);
 const issues=observation.issues.filter(i=>!paidAdjustment(i)||!approved.has(adjustmentKey(i))).map(i=>({...i}));
 // Conservar incidencias de identidad sin resolver; una desaparición no aclara un duplicado.
 for(const i of (prior?.issues||[]))if(!internalAdjustment(month,i)&&!(paidAdjustment(i)&&approved.has(adjustmentKey(i)))&&!issues.some(x=>x.row===i.row&&x.client===i.client&&x.reason===i.reason&&adjustmentKey(x)===adjustmentKey(i)))issues.push({...i});
 const next=[];const ambiguousClients=new Set(issues.filter(i=>i.client).map(i=>nameKey(i.client)));
 const globalIssue=issues.some(i=>!i.client);
 const addIssue=(r,reason)=>{if(!issues.some(i=>i.row===r.row&&i.client===r.client&&i.reason===reason))issues.push({row:r.row,client:r.client,reason,identity:r.id,evidence:{fecha:r.date,monto:String(r.amount),pagado:r.status}});ambiguousClients.add(r.key||nameKey(r.client));};
 // La fila es una ubicación, no la identidad de una transferencia. Para
 // aceptar un traslado se exige evidencia histórica única y consistente,
 // sin incertidumbre previa ni antecedente de duplicados.
 const historical=new Map();
 for(const e of prior?.evidence||[]){
  const date=dateKey(e.fecha,month),amount=parseAmount(e.monto),key=nameKey(e.cliente);
  if(!date||amount===null||!key)continue;
  const id=JSON.stringify([key,date,amount]),g=historical.get(id)||[];
  g.push({row:e.row,status:nameKey(e.pagado).normalize('NFD').replace(/[\u0300-\u036f]/g,'')});historical.set(id,g);
 }
 const oldCounts=new Map();
 for(const r of records)oldCounts.set(r.id,(oldCounts.get(r.id)||0)+1);
 const uniqueMove=(p,r)=>{
  if(p.row===r.row)return true;
  const h=historical.get(p.id)||[];
  // Un bloque de varios días no acredita una fecha individual.
  return oldCounts.get(p.id)===1&&h.length===1&&h[0].row===p.row&&h[0].status===p.status
   &&!duplicateHistory.has(p.id)&&!p.date.includes('..')&&!p.uncertain;
 };
 const displaced=new Set();
 for(const r of records){
  const g=groups.get(r.id)||[];
  if(r.status==='no'&&(g.length!==1||!uniqueMove(r,g[0])))displaced.add(r.key);
 }
 for(const [id,g] of groups){
  const prev=old.get(id),r=g[0];
  if(g.length!==1){
   if(prev||g.some(x=>x.status==='no')){for(const x of g)addIssue(x,'Coincidencia idéntica en varias filas');if(prev)next.push({...prev,uncertain:true});}
   continue;
  }
  if(!prev&&r.status==='no'&&duplicateHistory.has(id)){
   addIssue(r,'Cargo pendiente con antecedente de duplicado pagado');next.push({...r,cycle:0,uncertain:true});continue;
  }
  if(prev){
   if(!uniqueMove(prev,r)||prev.uncertain||ambiguousClients.has(r.key)||(r.status==='no'&&duplicateHistory.has(id))){
    addIssue(r,'Continuidad del cargo no verificable');next.push({...prev,uncertain:true});continue;
   }
   next.push({...r,cycle:(prev.cycle||0)+(prev.status==='si'&&r.status==='no'?1:0),uncertain:false});
  }else if(r.status==='no'){
   if(displaced.has(r.key)||ambiguousClients.has(r.key)||records.some(p=>p.row===r.row&&p.id!==id&&p.status==='no'&&!groups.has(p.id))){
    addIssue(r,'Posible corrección o reemplazo de un cargo previo');next.push({...r,cycle:0,uncertain:true});
   }else next.push({...r,cycle:0,uncertain:false});
  }
 }
 for(const r of records)if(!groups.has(r.id)){
  if(r.status==='no'){addIssue(r,'Cargo ausente: no equivale a pago');next.push({...r,uncertain:true});}
  else next.push({...r,uncertain:true});
 }
 for(const r of next)if(r.status==='no'&&(globalIssue||ambiguousClients.has(r.key)))r.uncertain=true;
 next.sort((a,b)=>a.id.localeCompare(b.id));
 issues.sort((a,b)=>a.row-b.row);
 return {records:next,issues,lastRow:observation.lastRow,evidence:observation.evidence||[],...(paidDuplicates.length?{paidDuplicates}:{}),...(duplicateHistory.size?{duplicateHistory:[...duplicateHistory].sort()}:{}),...(observation.templates?.length?{templates:observation.templates}:{}),...(observation.internalAdjustments?.length?{internalAdjustments:observation.internalAdjustments}:{}),...(acknowledged.length?{acknowledgedAdjustments:acknowledged}:{}),...(prior?.reviewNote?{reviewNote:prior.reviewNote}:{})};
}
// Revisión humana de una hoja completa y corregida. No permite declarar pagada una fila ausente,
// aceptar duplicados indistinguibles ni compensar importes negativos.
function resolve(month,prior,observation,note,confirmAdjustments=false){
 const reason=clean(note);
 if(!validMonth(month)||!prior||reason.length<12||reason.length>500)throw Error('Se requiere una revisión anterior y un motivo de 12 a 500 caracteres.');
 const adjustments=observation.issues.filter(i=>paidAdjustment(i)&&!!dateKey(i.evidence.fecha,month));
 if(observation.issues.length!==adjustments.length)throw Error('Hay registros inválidos o ajustes no pagados. No pueden resolverse automáticamente.');
 if(adjustments.length&&!confirmAdjustments)throw Error('Verifica expresamente los ajustes negativos marcados Sí. Nunca se compensan contra el saldo.');
 const approved=new Set(adjustments.map(adjustmentKey));
 const acknowledged=adjustments.map(i=>({key:adjustmentKey(i),reason}));
 const paidDuplicates=paidDuplicateGroups(observation.rows),duplicateHistory=new Set([...(prior?.duplicateHistory||[]),...(prior?.paidDuplicates||[]).map(g=>g.id),...paidDuplicates.map(g=>g.id)]);
 const byId=new Map();
 for(const r of observation.rows){const g=byId.get(r.id)||[];g.push(r);byId.set(r.id,g);}
 for(const [id,g] of byId)if(g.length!==1&&(g.some(r=>r.status==='no')||(prior.records||[]).some(r=>r.id===id)))throw Error('Hay movimientos idénticos; no se puede resolver su identidad con estos datos.');
 for(const r of observation.rows)if(r.status==='no'&&duplicateHistory.has(r.id))throw Error('Un pendiente tiene antecedente de duplicado pagado: requiere revisión técnica.');
 for(const r of prior.records||[])if(r.status==='no'&&!byId.has(r.id))throw Error('Falta un cargo pendiente anterior: '+r.client+' / '+r.date+'. No equivale a pago.');
 // Una incidencia histórica sin cargo rastreable no se puede descartar solo porque ya no figura.
 // Exigimos conservar la fila de origen o una coincidencia única por cliente, fecha y monto.
 for(const i of prior.issues||[]){
  if(internalAdjustment(month,i))continue;
  if(paidAdjustment(i)&&approved.has(adjustmentKey(i)))continue;
  if(['Coincidencia idéntica en varias filas','Cargo pendiente con antecedente de duplicado pagado'].includes(i.reason))throw Error('Duplicado histórico: requiere revisión técnica individual para conservar todos los movimientos.');
  const exact=(prior.evidence||[]).find(e=>e.row===i.row&&nameKey(e.cliente)===nameKey(i.client));
  const date=exact?dateKey(exact.fecha,month):'',amount=exact?parseAmount(exact.monto):null;
  const id=i.identity||(date&&amount!==null?JSON.stringify([nameKey(i.client),date,amount]):'');
  if(!i.client||!id||!byId.has(id))throw Error('Incidencia sin identidad verificable en fila '+i.row+'. Requiere revisión técnica, no se elimina automáticamente.');
 }
 const old=new Map((prior.records||[]).map(r=>[r.id,r])),next=[];
 for(const r of observation.rows){
  if(byId.get(r.id).length!==1)continue;
  const p=old.get(r.id);
  if(r.status==='no'||p)next.push({...r,cycle:(p?.cycle||0)+(p?.status==='si'&&r.status==='no'?1:0),uncertain:false});
 }
 for(const r of prior.records||[])if(r.status==='si'&&!byId.has(r.id))next.push({...r});
 next.sort((a,b)=>a.id.localeCompare(b.id));
 return {records:next,issues:[],lastRow:observation.lastRow,evidence:observation.evidence||[],...(paidDuplicates.length?{paidDuplicates}:{}),...(duplicateHistory.size?{duplicateHistory:[...duplicateHistory].sort()}:{}),...(observation.templates?.length?{templates:observation.templates}:{}),...(observation.internalAdjustments?.length?{internalAdjustments:observation.internalAdjustments}:{}),...(acknowledged.length?{acknowledgedAdjustments:acknowledged}:{}),reviewNote:reason};
}
function summarize(ledgers,activeMonths){
 const grouped=new Map(),issues=[],seen=new Map();
 let globalIssue=false;
 for(const [month,ledger] of Object.entries(ledgers)){
  if(!validMonth(month)||!Array.isArray(ledger.records)||!Array.isArray(ledger.issues))throw Error('Registro de Cobranza inválido.');
  for(const i of ledger.issues){issues.push({...i,month});if(!i.client)globalIssue=true;}
  for(const r of ledger.records){
   if(!r||typeof r.id!=='string'||typeof r.key!=='string'||typeof r.client!=='string'||r.key!==nameKey(r.client)||r.id!==JSON.stringify([r.key,r.date,r.amount])||!Number.isSafeInteger(r.amount)||r.amount<=0||r.amount>999999999||!['no','si'].includes(r.status)||typeof r.uncertain!=='boolean')throw Error('Cargo inválido; detener cobranza.');
   if(r.status!=='no')continue;
   const g=grouped.get(r.key)||{key:r.key,client:r.client,items:[],total:0,blocked:false};
   const ident=JSON.stringify([r.key,r.date,r.amount]);
   if(seen.has(ident)){g.blocked=true;issues.push({month,row:r.row,client:r.client,reason:'Coincidencia entre hojas'});}
   seen.set(ident,true);
   g.items.push({...r,month});g.total+=r.amount;
   if(r.uncertain||!activeMonths.includes(month))g.blocked=true;
   grouped.set(r.key,g);
  }
 }
 const conflictKeys=new Set(issues.filter(i=>i.client).map(i=>nameKey(i.client)));
 for(const g of grouped.values()){
  g.items.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)||a.month.localeCompare(b.month));
  g.signature=JSON.stringify(g.items.map(r=>[r.month,r.id,r.row,r.amount,r.cycle||0]));
  if(conflictKeys.has(g.key)||globalIssue)g.blocked=true;
  if(!Number.isSafeInteger(g.total))throw Error('Saldo fuera de rango.');
 }
 return {groups:[...grouped.values()].sort((a,b)=>a.client.localeCompare(b.client,'es')),issues};
}
function phoneFor(contacts,client){
 const key=nameKey(client),found=contacts.filter(c=>[c.nombre,c.nombreAlternativo].some(v=>v&&nameKey(v)===key));
 if(found.length!==1)return {phone:'',ambiguous:found.length>1};
 const phone=String(found[0].telefono||'').replace(/[ +]/g,'');
 return {phone:/^569\d{8}$/.test(phone)?phone:'',ambiguous:false};
}
const money=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n);
function message(g){
 return ['¡Hola! Te contactamos desde Starken Chicureo.','', 'Te compartimos el detalle de tus transferencias pendientes:',...g.items.map(r=>'• '+r.date.replace(/^(\d{4})-(\d{2})-(\d{2})(?:\.\.(\d{2}))?$/,(s,y,m,d,b)=>`${d}${b?' y '+b:''}/${m}/${y}`)+': '+money(r.amount)),'','*Total a pagar: '+money(g.total)+'*','','Muchas gracias.','','*Si ya realizó la transferencia, por favor no considere este mensaje.*'].join('\n');
}
return Object.freeze({months,parse,reconcile,resolve,summarize,phoneFor,message,money,nameKey,dateKey,parseAmount});
}
const core=makeCobranzaCore();if(typeof module==='object'&&module.exports)module.exports=core;else root.GestarkCobranzaCore=core;
})(typeof window!=='undefined'?window:globalThis);
