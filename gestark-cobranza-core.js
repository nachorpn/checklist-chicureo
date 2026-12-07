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
 if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(s))return null;
 const n=Number(s.replace(/\./g,''));
 return Number.isSafeInteger(n)&&n>0&&n<=999999999?n:null;
}
function parse(month,input,lastRow){
 if(!validMonth(month)||!Number.isInteger(lastRow)||lastRow<1||lastRow>100000)throw Error('Mes o última fila inválidos.');
 const lines=String(input).replace(/^(?:\r?\n)+|(?:\r?\n)+$/g,'').split(/\r?\n/);
 if(lines[0]?.trim().toLowerCase()!=='fila\tfecha\tcliente\tmonto\tpagado')throw Error('Encabezado TSV obligatorio: fila, fecha, cliente, monto, pagado.');
 const rows=[],issues=[],seen=new Set();
 if(lines.length===2&&lines[1].trim()==='SIN REGISTROS')return {rows,issues,lastRow};
 if(lines.length===1)throw Error('No se aceptan extracciones vacías: escribe SIN REGISTROS solo tras comprobar la hoja completa.');
 for(const line of lines.slice(1)){
  if(!line.trim())continue;
  const cols=line.split('\t');if(cols.length!==5)throw Error('Cada línea debe tener exactamente cinco columnas.');
  const [r,d,n,a,s]=cols.map(clean),row=Number(r);
  if(!/^\d+$/.test(r)||!Number.isInteger(row)||row<1||row>lastRow||seen.has(row))throw Error('Fila inválida o repetida: '+r);
  seen.add(row);
  const client=clean(n),key=nameKey(client),date=dateKey(d,month),amount=parseAmount(a),status=nameKey(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(!client||client.length>100||!date||amount===null||!['si','no'].includes(status)){
   issues.push({row,client:client.slice(0,100),reason:'Fecha, cliente, monto o estado sin validar'});
   continue;
  }
  rows.push({row,client,key,date,amount,status,id:JSON.stringify([key,date,amount])});
 }
 if(rows.length+issues.length===0)throw Error('Extracción sin filas verificables.');
 return {rows,issues,lastRow};
}
function reconcile(month,prior,observation){
 if(!validMonth(month))throw Error('Mes inválido.');
 const records=Array.isArray(prior?.records)?prior.records:[];
 const old=new Map(records.map(r=>[r.id,r]));
 const groups=new Map();for(const r of observation.rows){const g=groups.get(r.id)||[];g.push(r);groups.set(r.id,g)}
 const issues=observation.issues.map(i=>({...i}));
 // Conservar incidencias de identidad sin resolver; una desaparición no aclara un duplicado.
 for(const i of (prior?.issues||[]))if(!issues.some(x=>x.row===i.row&&x.client===i.client&&x.reason===i.reason))issues.push({...i});
 const next=[];const ambiguousClients=new Set(issues.filter(i=>i.client).map(i=>nameKey(i.client)));
 const globalIssue=issues.some(i=>!i.client);
 const addIssue=(r,reason)=>{if(!issues.some(i=>i.row===r.row&&i.client===r.client&&i.reason===reason))issues.push({row:r.row,client:r.client,reason});ambiguousClients.add(r.key||nameKey(r.client));};
 const displaced=new Set();
 for(const r of records){
  const g=groups.get(r.id)||[];
  if(r.status==='no'&&(g.length!==1||g[0].row!==r.row))displaced.add(r.key);
 }
 for(const [id,g] of groups){
  const prev=old.get(id),r=g[0];
  if(g.length!==1){
   if(prev||g.some(x=>x.status==='no')){for(const x of g)addIssue(x,'Coincidencia idéntica en varias filas');if(prev)next.push({...prev,uncertain:true});}
   continue;
  }
  if(prev){
   if(prev.row!==r.row||prev.uncertain||ambiguousClients.has(r.key)){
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
 return {records:next,issues,lastRow:observation.lastRow};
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
 return ['¡Hola! Te contactamos desde Starken Chicureo.','', 'Te compartimos el detalle de tus transferencias pendientes:',...g.items.map(r=>'• '+r.date.replace(/^(\d{4})-(\d{2})-(\d{2})(?:\.\.(\d{2}))?$/,(s,y,m,d,b)=>`${d}${b?' y '+b:''}/${m}/${y}`)+': '+money(r.amount)),'','*Total a pagar: '+money(g.total)+'*','','Muchas gracias.'].join('\n');
}
return Object.freeze({months,parse,reconcile,summarize,phoneFor,message,money,nameKey,dateKey,parseAmount});
}
const core=makeCobranzaCore();if(typeof module==='object'&&module.exports)module.exports=core;else root.GestarkCobranzaCore=core;
})(typeof window!=='undefined'?window:globalThis);
