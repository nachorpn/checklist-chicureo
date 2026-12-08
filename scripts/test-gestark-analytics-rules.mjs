import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,collection,getDoc,getDocs,setDoc,deleteDoc} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
if(!process.env.FIRESTORE_EMULATOR_HOST?.match(/^(127\.0\.0\.1|localhost):\d+$/))throw Error('Solo emulador local');
const env=await initializeTestEnvironment({projectId:'demo-gestark-noah',firestore:{rules:readFileSync('rules/test-v41-analytics.rules','utf8')}});
const name='gestark_analytics_historico_v1',month='2026-01';
try{
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const [uid,username,role,active] of [['a','CIBC','admin',true],['b','AGCH','user',true],['c','OTHER','admin',true],['d','CIBC','admin',false]])await setDoc(doc(db,'authorized_users',uid),{username,role,active});await setDoc(doc(db,name,month),{month,sale:100,orders:10});});
 const admin=env.authenticatedContext('a').firestore();await assertSucceeds(getDoc(doc(admin,name,month)));await assertSucceeds(getDocs(collection(admin,name)));await assertFails(setDoc(doc(admin,name,month),{month,sale:200}));await assertFails(setDoc(doc(admin,name,'2026-02'),{month:'2026-02'}));await assertFails(deleteDoc(doc(admin,name,month)));
 for(const db of [env.authenticatedContext('b').firestore(),env.authenticatedContext('c').firestore(),env.authenticatedContext('d').firestore(),env.unauthenticatedContext().firestore()]){await assertFails(getDoc(doc(db,name,month)));await assertFails(getDocs(collection(db,name)));await assertFails(setDoc(doc(db,name,month),{month,sale:200}));}
 console.log('OK V41: histórico exclusivo CIBC activo, sin escrituras cliente, sin acceso anónimo');
}finally{await env.cleanup()}
