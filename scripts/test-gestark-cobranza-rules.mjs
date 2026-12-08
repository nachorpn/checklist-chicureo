import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,deleteDoc,writeBatch,serverTimestamp} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
const env=await initializeTestEnvironment({projectId:'demo-gestark-noah',firestore:{rules:readFileSync('rules/test-v39-cobranza.rules','utf8')}});
const ag=env.authenticatedContext('c-ag').firestore(),human=env.authenticatedContext('c-hu').firestore(),admin=env.authenticatedContext('c-ad').firestore(),outsider=env.unauthenticatedContext().firestore();
const ledger=(d,m)=>doc(d,'gestark_cobranza_meses_v1',m),audit=(d,id)=>doc(d,'gestark_cobranza_revision_v1',id);
const mark=(d,id)=>doc(d,'gestark_cobranza_marcas_v1',id),event=(d,id)=>doc(d,'gestark_cobranza_solicitudes_v1',id);
const m='2026-12',prev='2026-11',payload='{"records":[],"issues":[],"lastRow":20}',nextPayload='{"records":[],"issues":[],"lastRow":21}';
const snapshot=(month,revision,uid,username,p=payload)=>({month,revision,payload:p,updatedAt:serverTimestamp(),uid,username,auditId:month+'_'+revision});
function append(b,d,n,changed=true){b.set(ledger(d,n.month),n);b.set(audit(d,n.auditId),{month:n.month,revision:n.revision,payload:changed?n.payload:'',changed,updatedAt:serverTimestamp(),uid:n.uid,username:n.username,...(n.resolution?{resolution:n.resolution}:{})});}
function review(d,n,changed=true){const b=writeBatch(d);append(b,d,n,changed);return b.commit();}
const key='a'.repeat(64),sig='b'.repeat(64),ev1='A'.repeat(20),ev2='B'.repeat(20);
const marked=(eventId,uid='c-hu',username='OTHER')=>({signature:sig,at:serverTimestamp(),uid,username,amount:3230,mode:'direct',eventId});
function request(d,n){const b=writeBatch(d);b.set(mark(d,key),n);b.set(event(d,n.eventId),{...n,clientKey:key});return b.commit();}
let passed=0,count=0;
async function test(n,f){count++;try{await f();passed++;console.log('OK '+n)}catch(e){console.error('FAIL '+n+' '+e.message)}}
try{
await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();for(const [uid,username,role] of [['c-ag','AGCH','user'],['c-hu','OTHER','user'],['c-ad','CIBC','admin']])await setDoc(doc(d,'authorized_users',uid),{active:true,username,role});});
await test('AGCH guarda ambos meses atomicamente',()=>{const b=writeBatch(ag);append(b,ag,snapshot(m,1,'c-ag','AGCH'));append(b,ag,snapshot(prev,1,'c-ag','AGCH'));return assertSucceeds(b.commit());});
await test('No se permite importar sin auditoría',()=>assertFails(setDoc(ledger(ag,m),snapshot(m,2,'c-ag','AGCH',nextPayload))));
await test('Usuario normal no concilia',()=>assertFails(review(human,snapshot(m,2,'c-hu','OTHER',nextPayload))));
await test('Identidad no se puede falsificar',()=>assertFails(review(ag,snapshot(m,2,'c-ag','CIBC',nextPayload))));
await test('Administrador concilia',()=>assertSucceeds(review(admin,snapshot(m,2,'c-ad','CIBC',nextPayload))));
await test('Revision sin cambios no duplica contenido de auditoría',()=>assertSucceeds(review(ag,snapshot(m,3,'c-ag','AGCH',nextPayload),false)));
await test('AGCH no puede registrar resolución administrativa',()=>assertFails(review(ag,{...snapshot(m,4,'c-ag','AGCH'),resolution:'Identidad comprobada en Excel'})));
await test('Administrador registra resolución auditada',()=>assertSucceeds(review(admin,{...snapshot(m,4,'c-ad','CIBC'),resolution:'Identidad comprobada en Excel'})));
await test('No se puede modificar auditoría',()=>assertFails(setDoc(audit(ag,m+'_1'),{payload:'alterado'})));
await test('No se puede borrar ledger',()=>assertFails(deleteDoc(ledger(admin,m))));
await test('Usuario autorizado consulta',()=>assertSucceeds(getDoc(ledger(human,m))));
await test('No autenticado no consulta',()=>assertFails(getDoc(ledger(outsider,m))));
await test('Marca sin evento rechazada',()=>assertFails(setDoc(mark(human,key),marked(ev1))));
await test('Marca y evento atómicos',()=>assertSucceeds(request(human,marked(ev1))));
await test('Reenvío genera un evento nuevo',()=>assertSucceeds(request(human,marked(ev2))));
await test('No se reutiliza evento anterior',()=>assertFails(request(human,marked(ev1))));
await test('No borrar historial de cobro',()=>assertFails(deleteDoc(event(admin,ev1))));
await test('No autenticado no marca',()=>assertFails(request(outsider,marked('C'.repeat(20)))));
}finally{await env.cleanup();}
console.log('RESULTADO COBRANZA: '+passed+'/'+count);process.exitCode=passed===count?0:1;
