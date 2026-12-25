import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,collection,getDocs,getDoc,setDoc,updateDoc,deleteDoc,query,where,serverTimestamp,writeBatch} from 'firebase/firestore';import {readFileSync} from 'node:fs';
if(!process.env.FIRESTORE_EMULATOR_HOST?.match(/^(127\.0\.0\.1|localhost):\d+$/))throw Error('Solo emulador');
await import('../gestark-operations-v38-noah.js');
const G=globalThis.GestarkOperations;
const env=await initializeTestEnvironment({projectId:'demo-gestark-noah',firestore:{rules:readFileSync('rules/test-v43-perfiles.rules','utf8')}});
try{await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const [uid,p] of [['w',{}],['n',{username:'AGCH'}],['p',{accessProfile:'practicante'}],['r',{deniedPermissions:['pagos','ventas','cobranza','entregas','directorio','gestiones']}],['d',{deniedPermissions:['pagosEliminar']}],['s',{active:false}]])await setDoc(doc(db,'authorized_users',uid),{username:uid.toUpperCase(),role:'user',active:true,...p});await setDoc(doc(db,'gestark_transfers_v1','test'),{amount:1000});});
const D=u=>env.authenticatedContext(u).firestore();for(const name of ['gestark_transfers_v1','gestark_ventas_diarias_v1','gestark_metas_mensuales_v1','gestark_cobranza_meses_v1','gestark_cobranza_marcas_v1','gestark_client_deliveries_v1','gestark_directorio_clientes_v1','gestark_gestiones_v1','gestark_anulaciones_v1']){await assertFails(getDocs(collection(D('r'),name)));await assertSucceeds(getDocs(collection(D('w'),name)));await assertSucceeds(getDocs(collection(D('n'),name)));await assertFails(getDocs(collection(D('s'),name)))}
for(const uid of ['w','n','r','s']){const q=query(collection(D(uid),'gestark_client_scan_drafts_v1'),where('ownerUid','==',uid));await (['r','s'].includes(uid)?assertFails(q&&getDocs(q)):assertSucceeds(getDocs(q)))}
await assertFails(getDocs(collection(D('w'),'gestark_client_scan_drafts_v1')));
await assertSucceeds(getDocs(collection(D('d'),'gestark_transfers_v1')));await assertFails(deleteDoc(doc(D('d'),'gestark_transfers_v1','test')));await assertSucceeds(deleteDoc(doc(D('w'),'gestark_transfers_v1','test')));
await assertFails(getDocs(collection(D('p'),'gestark_gestiones_v1')));await assertFails(setDoc(doc(D('r'),'authorized_users','r'),{role:'admin'}));await assertFails(getDocs(collection(D('w'),'gestark_perfiles_audit_v1')));console.log('OK V43: permisos individuales, denegación por acción y compatibilidad V42');

 // Una denegación por acción, con payload válido y control positivo.
 const keys=['pagosCrear','pagosEditar','pagosEliminar','ventasCrear','ventasEditar','cobranzaMarcar'];
 await env.withSecurityRulesDisabled(async c=>{
   for(const key of keys)await setDoc(doc(c.firestore(),'authorized_users','deny-'+key),{username:('deny-'+key).toUpperCase(),role:'user',active:true,deniedPermissions:[key]});
 });
 const deny=key=>D('deny-'+key);
 const username=uid=>uid.toUpperCase();
 const day=G.chileDay();
 const transfer=(db,id)=>doc(db,'gestark_transfers_v1',id);
 const transferData=uid=>({client:'Cliente de prueba',amount:1000,status:'no',source:'manual',sourceKey:'',of:'',date:day,createdBy:uid,createdByUsername:username(uid),createdAt:serverTimestamp(),updatedBy:uid,updatedAt:serverTimestamp(),schemaVersion:1});
 await assertFails(setDoc(transfer(deny('pagosCrear'),'individual'),transferData('deny-pagosCrear')));
 await assertSucceeds(setDoc(transfer(D('w'),'individual'),transferData('w')));
 const transferEdit=uid=>({amount:2000,updatedBy:uid,updatedAt:serverTimestamp()});
 await assertSucceeds(getDoc(transfer(deny('pagosEditar'),'individual')));
 await assertFails(updateDoc(transfer(deny('pagosEditar'),'individual'),transferEdit('deny-pagosEditar')));
 await assertSucceeds(updateDoc(transfer(D('w'),'individual'),transferEdit('w')));
 await assertFails(deleteDoc(transfer(deny('pagosEliminar'),'individual')));
 await assertSucceeds(deleteDoc(transfer(D('w'),'individual')));
 const saleRef=db=>doc(db,G.SALES,day);
 const sale=(uid,old=null,v=500)=>G.saleChange(old,v,2,{uid,username:username(uid)},serverTimestamp(),day,old?.revision||0);
 await assertFails(setDoc(saleRef(deny('ventasCrear')),sale('deny-ventasCrear')));
 await assertSucceeds(setDoc(saleRef(D('w')),sale('w')));
 const old=(await getDoc(saleRef(D('w')))).data();
 await assertFails(setDoc(saleRef(deny('ventasEditar')),sale('deny-ventasEditar',old,700)));
 await assertSucceeds(setDoc(saleRef(D('w')),sale('w',old,700)));
 const key='c'.repeat(64);
 const mark=(db,uid,eventId)=>{
   const data={signature:'d'.repeat(64),at:serverTimestamp(),uid,username:username(uid),amount:1000,mode:'manual',eventId};
   const batch=writeBatch(db);
   batch.set(doc(db,'gestark_cobranza_marcas_v1',key),data);
   batch.set(doc(db,'gestark_cobranza_solicitudes_v1',eventId),{...data,clientKey:key});
   return batch.commit();
 };
 await assertFails(mark(deny('cobranzaMarcar'),'deny-cobranzaMarcar','C'.repeat(20)));
 await assertSucceeds(mark(D('w'),'w','D'.repeat(20)));

const newCase={id:90501,of:'700090501',name:'Prueba emulador',type:'Encomienda mal entregada',source:'normal',note:'Entrega incorrecta',phone:'',rut:'',ticket:'',replacement:'',destination:'',destinationPhone:'',result:'',state:0,createdAt:Date.now(),dls:false,mail:false,managed:false,notified:false,verified:false,cancelled:false,contingency:false,ticketSaved:false,dataRequested:false,ticketClosed:false,newOfConfirmed:false,responseInitialized:false,initialSent:false,history:[]};
const caseEnvelope=(uid,data,revision=1)=>({data,revision,createdBy:uid,updatedBy:uid,updatedAt:serverTimestamp()});
const newRef=doc(D('w'),'gestark_gestiones_v1','90501');
await assertSucceeds(setDoc(newRef,caseEnvelope('w',newCase)));
await assertSucceeds(setDoc(newRef,caseEnvelope('w',{...newCase,state:1,managed:true,ticket:'S-TEST',ticketSaved:true},2)));
await assertFails(setDoc(doc(D('r'),'gestark_gestiones_v1','90502'),caseEnvelope('r',{...newCase,id:90502})));
await assertFails(setDoc(doc(D('w'),'gestark_gestiones_v1','90503'),caseEnvelope('w',{...newCase,id:90503,type:'Tipo desconocido'})));
console.log('OK nueva categoría, registro, avance y permisos.');
 // El cambio de membresía debe afectar incluso una sesión ya abierta.
 const existing=D('w');
 await assertSucceeds(getDoc(saleRef(existing)));
 await env.withSecurityRulesDisabled(async c=>updateDoc(doc(c.firestore(),'authorized_users','w'),{deniedPermissions:['ventas']}));
 await assertFails(getDoc(saleRef(existing)));
 await env.withSecurityRulesDisabled(async c=>updateDoc(doc(c.firestore(),'authorized_users','w'),{deniedPermissions:[]}));
 await assertSucceeds(getDoc(saleRef(existing)));
 await env.withSecurityRulesDisabled(async c=>updateDoc(doc(c.firestore(),'authorized_users','w'),{active:false}));
 await assertFails(getDoc(saleRef(existing)));
 console.log('OK V43: seis acciones, controles positivos y cambios en sesión existente');
}finally{
 // El siguiente conjunto usa el mismo proyecto demo y espera ventas sin registros previos.
 // El guard inicial solo admite un emulador local, nunca Firestore real.
 try{await env.clearFirestore()}finally{await env.cleanup()}
}
