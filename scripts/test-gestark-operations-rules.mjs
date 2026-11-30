// Only a local Firestore emulator: no credentials, no production project.
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,serverTimestamp,writeBatch,runTransaction,Timestamp} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {patchRules} from './patch-firestore-v34.mjs';
import {patchV35} from './patch-firestore-v35.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
if(!process.env.FIRESTORE_EMULATOR_HOST?.match(/^(127\.0\.0\.1|localhost):\d+$/))throw Error('Solo emulador local');
await import('../gestark-operations-v38.js');const G=globalThis.GestarkOperations;
const rules=process.argv[2]?readFileSync(process.argv[2],'utf8'):patchV35(patchRules(read('rules/test-v33-gestiones.rules')));
const env=await initializeTestEnvironment({projectId:'demo-gestark-v34',firestore:{rules}});
const id={uid:'u1',username:'USER1'},id2={uid:'u2',username:'USER2'};
const user=env.authenticatedContext(id.uid).firestore(),other=env.authenticatedContext(id2.uid).firestore(),admin=env.authenticatedContext('a1').firestore(),anon=env.unauthenticatedContext().firestore(),inactive=env.authenticatedContext('inactive').firestore();
const old={id:12,of:'123456789',name:'Cliente ficticio',type:'Reemplazo de orden',source:'normal',note:'',phone:'',rut:'',ticket:'T1',replacement:'123456790',destination:'',destinationPhone:'',result:'Verificado',state:2,createdAt:1,dls:false,mail:true,managed:true,notified:true,verified:true,cancelled:false,contingency:false,ticketSaved:true,dataRequested:false,ticketClosed:false,newOfConfirmed:false,responseInitialized:false,initialSent:false,history:[]};
const c2={...old,id:13,source:'topdesk',of:'123456791',replacement:'123456792',ticketClosed:true,newOfConfirmed:true,notified:false};
const c3={...old,id:14,of:'123456793',replacement:'123456794',verified:false};
const c4={...old,id:15,of:'123456795',replacement:'123456796',cancelled:true};
const envl=(c,rev=1,uid=id.uid,stamp=Timestamp.now())=>({data:c,revision:rev,createdBy:id.uid,updatedBy:uid,updatedAt:stamp});
const closeCase=(db,c)=>{const d={...c,state:3};return setDoc(doc(db,'gestark_gestiones_v1',String(c.id)),envl(d,2,id.uid,serverTimestamp()));};
async function atomic(c){const batch=writeBatch(user),d={...c,state:3};batch.set(doc(user,'gestark_gestiones_v1',String(c.id)),envl(d,2,id.uid,serverTimestamp()));batch.set(doc(user,G.CANCEL,c.of),G.cancelRecord(d,id,serverTimestamp()));return batch.commit();}
try{
 await env.withSecurityRulesDisabled(async x=>{const d=x.firestore();for(const [uid,username,role,active] of [['u1','USER1','user',true],['u2','USER2','user',true],['a1','ADMIN','admin',true],['inactive','X','user',false]])await setDoc(doc(d,'authorized_users',uid),{username,role,active});for(const c of [old,c2,c3,c4])await setDoc(doc(d,'gestark_gestiones_v1',String(c.id)),envl(c));});
 await assertFails(closeCase(user,old));console.log('OK bloqueo cierre sin cola');
 await assertFails(setDoc(doc(user,G.CANCEL,old.of),G.cancelRecord({...old,state:3},id,serverTimestamp())));
 await assertSucceeds(atomic(old));await assertSucceeds(atomic(c2));console.log('OK atomicidad normal y Topdesk');
 await assertSucceeds(closeCase(user,c4));assert.equal((await getDoc(doc(user,G.CANCEL,c4.of))).exists(),false);
 await assertFails(closeCase(user,c3));console.log('OK legado confirmado y verificación obligatoria');
 const q=doc(user,G.CANCEL,old.of);await assertFails(updateDoc(q,{name:'Otro'}));await assertFails(deleteDoc(q));await assertFails(getDoc(doc(anon,G.CANCEL,old.of)));await assertFails(getDoc(doc(inactive,G.CANCEL,old.of)));
 await assertSucceeds(updateDoc(q,{status:'anulada',cancelledAt:serverTimestamp(),cancelledBy:id.uid,cancelledUsername:id.username}));
 await assertFails(updateDoc(doc(other,G.CANCEL,old.of),{status:'anulada',cancelledAt:serverTimestamp(),cancelledBy:id2.uid,cancelledUsername:id2.username}));console.log('OK anulación irreversible y permisos');
 const day=G.chileDay(),month=day.slice(0,7),sale=doc(user,G.SALES,day),sale2=doc(other,G.SALES,day);
 const payload=G.saleChange(null,20000,12,id,serverTimestamp(),day,0);
 await assertFails(setDoc(doc(user,G.SALES,'2099-01-01'),{...payload,day:'2099-01-01',month:'2099-01'}));
 await assertFails(setDoc(doc(inactive,G.SALES,day),payload));await assertFails(setDoc(sale,{...payload,sale:-1}));await assertSucceeds(setDoc(sale,payload));
 await assertFails(setDoc(sale2,G.saleChange(null,30000,20,id2,serverTimestamp(),day,0)));
 const prior=(await getDoc(sale)).data(),next=G.saleChange(prior,25000,13,id2,serverTimestamp(),day,1);
 await assertFails(setDoc(sale2,{...next,history:[]}));await assertSucceeds(setDoc(sale2,next));
 await assertFails(setDoc(sale2,next));await assertFails(deleteDoc(sale));assert.equal((await getDoc(sale)).data().sale,25000);assert.equal((await getDoc(sale)).data().history[0].sale,20000);
 console.log('OK ventas: día, acceso, duplicados, revisión, auditoría y no eliminación');
 const goal={month,target:50000000,updatedAt:serverTimestamp(),updatedBy:'a1'};
 await assertFails(setDoc(doc(user,G.GOALS,month),{...goal,updatedBy:id.uid}));await assertSucceeds(setDoc(doc(admin,G.GOALS,month),goal));await assertSucceeds(getDoc(doc(user,G.GOALS,month)));await assertFails(deleteDoc(doc(admin,G.GOALS,month)));console.log('OK meta exclusiva admin');
 if(rules.includes('match /gestark_bases_mensuales_v1/')){const base={month:'2026-11',through:'2026-11-28',sale:11000000,updatedAt:serverTimestamp(),updatedBy:'a1'},b=doc(admin,G.BASES,'2026-11');await assertFails(setDoc(doc(user,G.BASES,'2026-11'),{...base,updatedBy:id.uid}));await assertFails(setDoc(b,{...base,sale:-1}));await assertFails(setDoc(b,{...base,through:'2026-11-30'}));await assertFails(setDoc(doc(admin,G.BASES,'2026-12'),{...base,month:'2026-12'}));await assertSucceeds(setDoc(b,base));await assertSucceeds(getDoc(doc(user,G.BASES,'2026-11')));await assertFails(getDoc(doc(anon,G.BASES,'2026-11')));await assertFails(getDoc(doc(inactive,G.BASES,'2026-11')));await assertFails(deleteDoc(b));await assertSucceeds(setDoc(b,{...base,sale:12000000}));console.log('OK V35 acumulado: acceso, fecha fija, admin, edición y no eliminación');}
 // Same document: both clients start from the same revision; exactly one correction can commit.
 const observed=(await getDoc(sale)).data().revision;
 const edit=(d,who,amount)=>runTransaction(d,async tx=>{const ref=doc(d,G.SALES,day),s=await tx.get(ref);const n=G.saleChange(s.data(),amount,14,who,serverTimestamp(),day,observed);tx.set(ref,n);});
 const results=await Promise.allSettled([edit(user,id,26000),edit(other,id2,27000)]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal((await getDoc(sale)).data().revision,observed+1);console.log('OK conflicto simultáneo de edición');
}finally{await env.cleanup();}
