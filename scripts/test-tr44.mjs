// Run against a local Firestore emulator. Never use the production project.
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import * as fs from 'firebase/firestore';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=p=>readFileSync(p,'utf8'),port=Number(process.env.TEST_PORT||8787);
const env=await initializeTestEnvironment({projectId:'demo-gestark',firestore:{host:'127.0.0.1',port,rules:read('rules/gestark-v45.txt')}});
try{
await env.clearFirestore();
const profile={username:'Demo',active:true,role:'user'};
await env.withSecurityRulesDisabled(async c=>{
 const db=c.firestore();
 for(const [id,extra] of [['a',{}],['b',{deniedPermissions:['pagos']}],['c',{deniedPermissions:['pagosEliminar']}],['bot',{username:'AGCH'}]]){
  await fs.setDoc(fs.doc(db,'authorized_users',id),{...profile,...extra});
 }
});
const db=env.authenticatedContext('a').firestore(),uid='a',storage=new Map(),fields={amount:{value:'100+100'}};
let prompts=0;
const ctx={fs,Intl,crypto,TextEncoder,document:{getElementById:k=>fields[k]},window:{GestarkAuth:{getUser:()=>({uid})}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
const s=read('notas-transferencias.js');
Function('ctx','with(ctx){'+s.slice(s.indexOf('const SDK='),s.indexOf('function initEvents()'))+';ctx.state=state;ctx.api={addManual,addAmount,partsOf,formula,checkFormula,updateRecord,commitReviewed,deleteRecord,saveMovement,bankGroups,today,copyExcelText};ctx.ask=fn=>askDuplicate=fn; }')(ctx);
Object.assign(ctx.state,{db,fs,user:{uid},auth:{currentUser:{uid}},profile,connected:true,online:true});
const api=ctx.api,ledger='gestark_pagos_log_v1',col='gestark_transfers_v1',readRow=async id=>({id,...(await fs.getDoc(fs.doc(db,col,id))).data()});
// Older clients reuse a client-derived document ID on different days.
const legacyRef=fs.doc(db,col,'manual_'+'b'.repeat(40));
const legacyPayment=(date,amount)=>({
 client:'Prueba',amount,date,source:'manual',sourceKey:'',of:'',status:'no',schemaVersion:1,
 createdBy:uid,createdByUsername:profile.username,createdAt:fs.serverTimestamp(),updatedBy:uid,updatedAt:fs.serverTimestamp()
});
await fs.setDoc(legacyRef,legacyPayment('2026-12-29',1250));
const first=await readRow(legacyRef.id);
const oldReceipt=fs.doc(db,ledger,'OUT-'+first.id);
const oldBatch=fs.writeBatch(db);
const {id:legacyId,...firstSnapshot}=first;
oldBatch.set(oldReceipt,{ref:legacyId,snapshot:firstSnapshot,kind:'baja',proof:'',override:false,actor:uid,at:fs.serverTimestamp(),lookup:first.date+'|prueba'});
oldBatch.delete(legacyRef);
await oldBatch.commit();
const previousReceipt=(await fs.getDoc(oldReceipt)).data();
await fs.setDoc(legacyRef,legacyPayment('2026-12-30',2500));
const second=await readRow(legacyId);
await api.deleteRecord(second);
assert.equal((await fs.getDoc(legacyRef)).exists(),false);
const legacyOut=row=>'OUTL-'+row.id+'-'+Math.floor(row.createdAt.toMillis())+'-'+row.createdAt.nanoseconds;
const secondReceipt=fs.doc(db,ledger,legacyOut(second));
assert.equal((await fs.getDoc(secondReceipt)).data().snapshot.amount,2500);
assert.deepEqual((await fs.getDoc(oldReceipt)).data(),previousReceipt);
await assertFails(fs.updateDoc(secondReceipt,{proof:'overwrite'}));
// Even on the same day, a new creation must have an independent receipt.
await fs.setDoc(legacyRef,legacyPayment('2026-12-30',2500));
const third=await readRow(legacyId);
await assert.rejects(api.deleteRecord(second),/cambió/);
const {id:ignored,...thirdSnapshot}=third;
async function attempt(client,key,actor,snapshot){
 const batch=fs.writeBatch(client);
 batch.set(fs.doc(client,ledger,key),{ref:legacyId,snapshot,kind:'baja',proof:'',override:false,actor,at:fs.serverTimestamp(),lookup:third.date+'|prueba'});
 batch.delete(fs.doc(client,col,legacyId));
 await assertFails(batch.commit());
 assert.ok((await fs.getDoc(legacyRef)).exists());
}
await attempt(db,legacyOut(third)+'0',uid,thirdSnapshot);
await attempt(db,legacyOut(third),uid,{...thirdSnapshot,amount:1});
await attempt(env.authenticatedContext('c').firestore(),legacyOut(third),'c',thirdSnapshot);
await api.deleteRecord(third);
assert.notEqual(legacyOut(second),legacyOut(third));
assert.deepEqual((await fs.getDoc(fs.doc(db,ledger,legacyOut(third)))).data().snapshot,thirdSnapshot);
assert.deepEqual((await fs.getDoc(oldReceipt)).data(),previousReceipt);
console.log('OK bajas sucesivas sin código, historial previo intacto, permisos y fechas validados');
const id=await api.addManual('José',200),ref=fs.doc(db,col,id);
let r=await readRow(id);
assert.equal(api.partsOf(r).length,2);
ctx.state.items=[r];
ctx.ask(async()=>{prompts++;return false});
fields.amount.value='100';
await assert.rejects(api.addManual('JOSE',100),/No se guardó/);
assert.equal(prompts,1);
ctx.ask(async()=>true);
await api.addAmount(r,'100+400');
const old=r;
r=await readRow(id);
assert.equal(r.amount,700);
assert.equal(api.partsOf(r).length,4);
assert.deepEqual(api.partsOf(r).slice(0,2),api.partsOf(old));
await assert.rejects(api.commitReviewed([old]),/cambió/);
ctx.state.items=[r];
await api.updateRecord(r,{amount:800},'100+100+100+500');
r=await readRow(id);
assert.equal(r.amount,800);
ctx.state.items=[r];
const f=api.formula(api.partsOf(r));
assert.ok(api.checkFormula(f,r));assert.ok(!api.checkFormula(f+'+'+f.slice(1),r));assert.ok(!api.checkFormula(f.replace('500','400'),r));
assert.equal(api.copyExcelText(),'José\t800\tno');
assert.ok(api.copyExcelText(true).includes(f));
const ev=fs.doc(db,ledger,r.op);
await assertFails(fs.updateDoc(ev,{actor:'b'}));await assertFails(fs.deleteDoc(ev));
await assertFails(fs.getDoc(fs.doc(env.authenticatedContext('b').firestore(),ledger,r.op)));
await assertFails(fs.updateDoc(ref,{amount:5,updatedBy:uid,updatedAt:fs.serverTimestamp()}));
await assertFails(fs.deleteDoc(ref));
await api.commitReviewed([r],null,'J100 '+f);
assert.ok(!(await fs.getDoc(ref)).exists());
ctx.state.items=[];
ctx.ask(async()=>false);
await assert.rejects(api.addManual('Jose',100),/No se guardó/);
const of='123456789',cont={id:'cont_'+of,of,date:api.today(),raw:990,client:'Test'};
await api.saveMovement(cont);
const local=await readRow(cont.id);
await api.deleteRecord(local);
const reserved=(await fs.getDoc(fs.doc(db,ledger,'OUT-'+local.op))).data();
assert.equal(reserved.kind,'baja');
assert.equal(reserved.proof,'');
assert.equal(reserved.snapshot.parts,local.parts);
assert.ok((await api.saveMovement(cont)).replayed);
assert.ok(!(await fs.getDoc(fs.doc(db,col,cont.id))).exists());
ctx.state.items=[r,{...r,date:'2021-03-21'},{...r,status:'si'}];
assert.equal(api.bankGroups().length,3);
assert.equal(api.copyExcelText().split('\n').length,3);
assert.throws(()=>api.copyExcelText(true),/varias fechas/);
console.log('OK pagos, permisos, IDs, fórmula, edición, baja, conflicto, duplicado tras retiro y reintento de OF');
const sync=read('gestark-gestiones/sync-v16-noah.js'),ops=read('gestark-operations-v38-noah.js');
const funcs=ops.split('\n').filter(l=>/^(const ofOk=|function (cancelRecord|queueNeeded)\()/.test(l)).join('\n');
const cases='gestark_gestiones_v1',queue='gestark_anulaciones_v1',archive='gestark_anulaciones_archivo_v1';
const {cleanCase,persistChange}=Function('db','F','COL','cancel',funcs+"\nconst GestarkOperations={queueNeeded,cancelRecord,CANCEL:cancel};"+sync.slice(sync.indexOf('const fields='),sync.indexOf('function setStatus('))+sync.slice(sync.indexOf('async function persistChange'),sync.indexOf('async function flushPass'))+";return {cleanCase,persistChange}")(db,fs,cases,queue);
const c=cleanCase({id:45,of:'111222333',replacement:'333222111',name:'Demo',type:'Reemplazo de orden',state:2,createdAt:1,verified:true,managed:true,mail:true,notified:true});
const previous={of:c.of,replacement:'555666777',caseId:'41',status:'anulada',cancelledBy:'a'};
const base={data:c,revision:3,createdBy:'a',updatedBy:'a',updatedAt:new Date()};
await env.withSecurityRulesDisabled(async u=>{
 const d=u.firestore();await fs.setDoc(fs.doc(d,cases,'45'),base);await fs.setDoc(fs.doc(d,queue,c.of),previous);
});
const actor={uid,username:'Demo'},closed={...c,state:3};
const run=data=>persistChange({base,data},actor,()=>true);
await assert.rejects(run(closed),/otro reemplazo/);
const audit={actor:'Demo',from:c.type,to:c.type,at:22,actions:'DLS reponer 41 555666777'};
const decided=cleanCase({...closed,history:[audit]});
assert.equal(await run(decided),4);
assert.equal(await run(decided),4);
assert.deepEqual((await fs.getDoc(fs.doc(db,archive,'41'))).data(),previous);
assert.equal((await fs.getDoc(fs.doc(db,queue,c.of))).data().status,'pendiente');
await assertFails(fs.deleteDoc(fs.doc(db,archive,'41')));
console.log('OK segundo reemplazo con confirmación, archivo inmutable y reintento');
}finally{await env.cleanup()}
