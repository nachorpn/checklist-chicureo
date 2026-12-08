import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,deleteDoc,serverTimestamp} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
if(!process.env.FIRESTORE_EMULATOR_HOST?.match(/^(127\.0\.0\.1|localhost):\d+$/))throw Error('Solo emulador local');
await import('../gestark-operations-v38-noah.js');const G=globalThis.GestarkOperations;
const env=await initializeTestEnvironment({projectId:'demo-gestark-noah',firestore:{rules:readFileSync('rules/test-v40-ventas-retro.rules','utf8')}});
const u={uid:'retro-u',username:'RETRO'},a={uid:'retro-a',username:'CIBC'},x={uid:'retro-x',username:'X'};
const user=env.authenticatedContext(u.uid).firestore(),admin=env.authenticatedContext(a.uid).firestore(),inactive=env.authenticatedContext(x.uid).firestore(),anon=env.unauthenticatedContext().firestore();
const date=n=>new Date(Date.parse(G.chileDay()+'T12:00:00Z')+n*86400000).toISOString().slice(0,10),today=date(0),prior=date(-1),future=date(2),prev=new Date(Date.UTC(Number(today.slice(0,4)),Number(today.slice(5,7))-1,0)).toISOString().slice(0,10);
const ref=(db,d)=>doc(db,G.SALES,d),payload=(day,who=u,old=null,v=500)=>G.saleChange(old,v,2,who,serverTimestamp(),day,old?.revision||0);
try{
 await env.withSecurityRulesDisabled(async c=>{for(const [who,role,active] of [[u,'user',true],[a,'admin',true],[x,'user',false]])await setDoc(doc(c.firestore(),'authorized_users',who.uid),{username:who.username,role,active});});
 await assertFails(setDoc(ref(anon,today),payload(today)));await assertFails(setDoc(ref(inactive,today),payload(today,x)));await assertFails(setDoc(ref(user,future),payload(future)));await assertFails(setDoc(ref(admin,prev),payload(prev,a)));
 await assertSucceeds(setDoc(ref(user,today),payload(today)));
 if(prior.slice(0,7)===today.slice(0,7)&&new Date().getUTCHours()!==3){
   await assertSucceeds(setDoc(ref(user,prior),payload(prior)));
   await assertFails(setDoc(ref(admin,prior),payload(prior,a)));
   const old=(await getDoc(ref(user,prior))).data();
   await assertSucceeds(setDoc(ref(admin,prior),payload(prior,a,old,700)));
   const saved=(await getDoc(ref(user,prior))).data();assert.equal(saved.sale,700);assert.equal(saved.history[0].sale,500);assert.equal(saved.revision,2);
   await assertFails(deleteDoc(ref(admin,prior)));
 }else{console.log('Caso de alta anterior no disponible en esta franja; repetir fuera del cambio de día/mes.');}
 const invalid=today.slice(0,7)+'-00';await assertFails(setDoc(ref(user,invalid),payload(invalid)));
 console.log('OK reglas V40: alta, correcciones, duplicados, permisos, fechas y auditoría.');
}finally{await env.cleanup()}
