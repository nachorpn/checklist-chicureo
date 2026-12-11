import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,collection,getDoc,getDocs,setDoc,deleteDoc} from 'firebase/firestore';
import {readFileSync} from 'node:fs';
if(!process.env.FIRESTORE_EMULATOR_HOST?.match(/^(127\.0\.0\.1|localhost):\d+$/))throw Error('Solo emulador local');
const env=await initializeTestEnvironment({projectId:'demo-gestark-noah',firestore:{rules:readFileSync('rules/test-v42-practicante.rules','utf8')}});
try{
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const [uid,username,role,accessProfile] of [['p','TESTP','user','practicante'],['w','TESTW','user',''],['a','CIBC','admin',''],['n','AGCH','user','']])await setDoc(doc(db,'authorized_users',uid),{username,role,active:true,...(accessProfile?{accessProfile}:{})});});
 const p=env.authenticatedContext('p').firestore(),w=env.authenticatedContext('w').firestore(),n=env.authenticatedContext('n').firestore();
 for(const name of ['gestark_gestiones_v1','gestark_anulaciones_v1','pilot_transfers','pilot_orders']){
   await assertFails(getDocs(collection(p,name)));await assertFails(getDoc(doc(p,name,'123456789')));await assertFails(setDoc(doc(p,name,'123456789'),{}));await assertSucceeds(getDocs(collection(w,name)));await assertSucceeds(getDocs(collection(n,name)));
 }
 for(const name of ['gestark_transfers_v1','gestark_directorio_clientes_v1','gestark_ventas_diarias_v1','gestark_cobranza_meses_v1'])await assertSucceeds(getDocs(collection(p,name)));
 for(const name of ['gestark_analytics_historico_v1','gestark_gestiones_papelera_v1'])await assertFails(getDocs(collection(p,name)));
 await assertSucceeds(getDoc(doc(p,'authorized_users','p')));await assertFails(setDoc(doc(p,'authorized_users','p'),{role:'admin',active:true}));
 console.log('OK perfil practicante: límites de lectura/escritura, acceso operativo normal, permisos AGCH y trabajador conservados');
}finally{await env.cleanup()}
