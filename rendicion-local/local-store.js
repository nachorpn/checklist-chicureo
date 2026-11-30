/* Prueba local. IndexedDB; sin importaciones ni conexiones a Firebase. */
(function(root){
'use strict';
const DB='gestark-rendicion-prueba-local-v1';
const dayNow=(now=new Date())=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');};
function validDay(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const n=new Date(d+'T12:00:00Z');return Number.isFinite(+n)&&n.toISOString().slice(0,10)===d&&d<=dayNow();}
const validMonth=m=>typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m);
const validNumbers=(sale,orders)=>Number.isSafeInteger(sale)&&sale>=0&&sale<=1000000000&&Number.isSafeInteger(orders)&&orders>=0&&orders<=100000;
function change(old,input,expected,now=new Date().toISOString()){
 const {day,sale,orders}=input;if(!validDay(day)||!validNumbers(sale,orders))throw Error('Revisa la fecha, monto y OF.');
 if((old?.revision||0)!==expected)throw Error('El registro cambió. Vuelve a abrirlo.');
 if(old&&old.sale===sale&&old.orders===orders)return {record:old,changed:false};
 const history=old?[...old.history,{sale:old.sale,orders:old.orders,updatedAt:old.updatedAt}]:[];
 return {record:{day,sale,orders,revision:expected+1,createdAt:old?.createdAt||now,updatedAt:now,history},changed:true};
}
function summary(sales,goals,month){const rows=sales.filter(r=>r.day.slice(0,7)===month),sale=rows.reduce((n,r)=>n+r.sale,0),orders=rows.reduce((n,r)=>n+r.orders,0),target=goals.find(g=>g.month===month)?.target||null;return {sale,orders,target,percent:target?sale/target*100:null,rows};}
function open(idb=root.indexedDB){return new Promise((resolve,reject)=>{if(!idb){reject(Error('Este navegador no admite almacenamiento local.'));return;}const q=idb.open(DB,1);q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains('sales'))d.createObjectStore('sales',{keyPath:'day'});if(!d.objectStoreNames.contains('goals'))d.createObjectStore('goals',{keyPath:'month'});};q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Cierra las otras ventanas del escáner.'));q.onsuccess=()=>resolve(q.result);});}
function all(db){return new Promise((resolve,reject)=>{const tx=db.transaction(['sales','goals'],'readonly'),s=tx.objectStore('sales').getAll(),g=tx.objectStore('goals').getAll();tx.oncomplete=()=>resolve({sales:s.result,goals:g.result});tx.onabort=tx.onerror=()=>reject(tx.error||Error('No se pudo leer el historial.'));});}
function save(db,input,expected){return new Promise((resolve,reject)=>{const tx=db.transaction('sales','readwrite'),os=tx.objectStore('sales'),q=os.get(input.day);let answer,error;q.onsuccess=()=>{try{answer=change(q.result,input,expected);if(answer.changed)os.put(answer.record);}catch(e){error=e;tx.abort();}};tx.oncomplete=()=>resolve(answer);tx.onabort=tx.onerror=()=>reject(error||tx.error||Error('No se pudo guardar.'));});}
function setGoal(db,month,target){return new Promise((resolve,reject)=>{if(!validMonth(month)||!Number.isSafeInteger(target)||target<=0||target>100000000000){reject(Error('Meta inválida.'));return;}const tx=db.transaction('goals','readwrite');tx.objectStore('goals').put({month,target,updatedAt:new Date().toISOString()});tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error||Error('No se pudo guardar la meta.'));});}
root.GestarkLocalStore={dayNow,validDay,validMonth,validNumbers,change,summary,open,all,save,setGoal};
})(typeof window!=='undefined'?window:globalThis);
