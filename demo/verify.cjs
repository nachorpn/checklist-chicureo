const handler=require("child_process").fork(__dirname+"/local.cjs",[],{stdio:["ignore","ignore","inherit","ipc"]});process.on("exit",()=>handler.kill());
const assert=require('node:assert/strict');
const projectId='demo-gestark';
Object.assign(process.env,{FIRESTORE_EMULATOR_HOST:'127.0.0.1:8189',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9198',GCLOUD_PROJECT:projectId,NO_PROXY:'127.0.0.1,localhost'});
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
const admin=require('./import-of/node_modules/firebase-admin');
admin.initializeApp({projectId});const db=admin.firestore(),auth=admin.auth();
const {initializeApp}=require('firebase/app'),F=require('firebase/firestore'),A=require('firebase/auth'),H=require('firebase/functions');
F.setLogLevel('silent');
require('./import-of/model.cjs');const P=global.GestarkPreparacionOF;
require('./import-of/plan.cjs');
const people={noah:['AGCH','user'],owner:['CIBC','admin'],other:['ADMIN2','admin'],worker:['OPER','user'],duplicate:['AGCH','user'],intern:['TEST','user']};
const sessions={};
const profile=(key,extra={})=>db.doc('authorized_users/lab-'+key).set({active:true,username:people[key][0],role:people[key][1],...extra});
async function session(key){
 const app=initializeApp({projectId,apiKey:'demo-only',appId:'demo'},key);
 const a=A.getAuth(app),f=F.getFirestore(app),h=H.getFunctions(app,'southamerica-west1');
 A.connectAuthEmulator(a,'http://127.0.0.1:9198',{disableWarnings:true});F.connectFirestoreEmulator(f,'127.0.0.1',8189);H.connectFunctionsEmulator(h,'127.0.0.1',5018);
 if(key!=='anon'){
 const uid='lab-'+key,email=key+'@test.invalid',password=crypto.randomUUID();
 await auth.deleteUser(uid).catch(e=>{if(e.code!=='auth/user-not-found')throw e});
 await auth.createUser({uid,email,password});await profile(key,key==='intern'?{accessProfile:'practicante'}:{});
 await A.signInWithEmailAndPassword(a,email,password);
 }
 sessions[key]={f,call:q=>H.httpsCallable(h,'gestarkImportDraft')(q).then(x=>x.data)};
}
function fixture(id,type='Reemplazo de orden'){
 const data={id,of:String(123456780+id),name:'Ficticio',type,source:'normal',state:0,createdAt:1,history:[]};
 for(const field of 'note phone rut ticket replacement destination destinationPhone result'.split(' '))data[field]='';
 for(const field of 'dls mail managed notified verified cancelled contingency ticketSaved dataRequested ticketClosed newOfConfirmed responseInitialized initialSent'.split(' '))data[field]=false;
 return {data,revision:1,createdBy:'lab-worker',updatedBy:'lab-worker',updatedAt:new Date()};
}
const path=id=>'gestark_gestiones_v1/'+id, audit=id=>'gestark_import_audit_v1/'+id+'_2';
async function seed(id,type){
 await db.doc(audit(id)).delete();const row=fixture(id,type);
 await db.doc(path(id)).set(row);return row.data;
}
const read=async id=>(await db.doc(path(id)).get()).data();
async function append(key,id,event){
 const {f}=sessions[key],old=await read(id);
 return F.updateDoc(F.doc(f,path(id)),{'data.history':[...old.data.history,event],revision:old.revision+1,updatedAt:F.serverTimestamp(),updatedBy:'lab-'+key});
}
const reject=p=>assert.rejects(p,e=>e.code==='permission-denied'||e.code==='functions/permission-denied'||e.code==='functions/unauthenticated');
const invalid=p=>assert.rejects(p,e=>e.code==='functions/failed-precondition');
const review=out=>JSON.stringify(out.lines.map(l=>[l.campo,l.valor,l.fuente,l.ref,l.columna]).sort());
function block(c,fields){return {mode:'preview',id:String(c.id),input:{of:c.of,tipo:c.type,revision:1,DLS:{of:c.of,ref:'DEMO 1',fields}}}}
async function prepare(key,q){const doc=await read(q.id);const r=global.GestarkPlanOF.plan(doc.data,doc.revision,q.input);assert.equal(r.errors.length,0);return {...q,mode:'draft',review:review(r),requestId:crypto.randomUUID()}}
async function main(){
 await Promise.all([...Object.keys(people),'anon'].map(session));
 await db.doc('gestark_import_policy_v1/operators').set({noah:'lab-noah'});
 const c=await seed(1),q=block(c,{nombre:'Ficticio',documento:'00014',cantidad:'1',packages:[{peso:'2'}]});
 const probe={mode:'probe'};
 for(const [key,{call,f}] of Object.entries(sessions)){
 const a=F.doc(f,audit(1));
 await reject(F.getDocFromServer(a));await reject(F.getDocs(F.collection(f,'gestark_import_audit_v1')));await reject(F.setDoc(a,{test:true}));await reject(F.deleteDoc(a));
 await reject(F.setDoc(F.doc(f,'gestark_import_policy_v1/operators'),{noah:'other'}));
 if(['owner','noah'].includes(key))assert((await call(probe)).ok);
 else {await reject(call(probe));await reject(call(q));await reject(call({...q,mode:'draft'}))}
 console.log('audit denied + callable policy',key);
 }
 const call=sessions.noah.call;
 for(const flags of [{active:false},{role:'admin'},{accessProfile:'practicante'},{deniedPermissions:['gestiones']}]){
 await profile('noah',flags);await reject(call(probe))}
 await profile('noah');
 await auth.updateUser('lab-noah',{disabled:true});await reject(call(probe));await auth.updateUser('lab-noah',{disabled:false});
 console.log('inactive, mismatched role, intern, denied, disabled OK');
 await seed(2);await invalid(call({...q,id:'2'}));await invalid(call({...q,mode:'publish'}));
 const forged=P.event(c,{},true,{username:'AGCH'});
 const load=async file=>{
   const env=await require('@firebase/rules-unit-testing').initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8189,rules:require('fs').readFileSync(file,'utf8')}});
   await env.cleanup()
 };
 // Differential test, confined to a disposable demo instance.
 await seed(7);
 try{
  await load('../rules/gestark-v45.txt');
  await append('worker',7,P.event(fixture(7).data,{},true,{username:'AGCH'}));
  assert(P.read((await read(7)).data).ready);
  console.log('V45 baseline accepts synthetic forged V1');
 }finally{await load('candidate.rules')}
 const old=await seed(8);
 const fake={...forged,actor:'CIBC',actions:P.prefix+JSON.stringify({of:old.of,tipo:old.type,ready:false,importId:'8_1',data:{nombre:'Falso'}})};
 await db.doc(path(8)).update({'data.history':[fake]});
 assert.equal(P.read((await read(8)).data),null);
 const oldAttempt=await prepare('noah',block(old,{pago:'Pagado'}));await invalid(call(oldAttempt));
 console.log('Legacy CIBC with fake importId ignored and blocked');
 
 for(const key of ['worker','owner','other','duplicate'])await reject(append(key,1,forged));
 for(const key of ['noah','owner','worker'])await reject(append(key,1,{...forged,actor:people[key][0],actions:P.importedPrefix+'{}'}));
 const f=sessions.worker.f;
 await reject(F.setDoc(F.doc(f,path(99)),{...fixture(99),data:{...fixture(99).data,history:[forged]},updatedAt:F.serverTimestamp()}));
 await append('worker',2,{from:c.type,to:c.type,actor:'OPER',actions:'Nota de prueba',at:1});
 await append('noah',2,P.event(fixture(2).data,{},false,{username:'AGCH'}));
 assert.equal(P.read((await read(2)).data).ready,false);
 console.log('forgery, isolation, manual note + draft OK');
 const draft=await prepare('owner',q);
 await invalid(call({...draft,mode:'publish'}));
 await invalid(call({...draft,input:{...draft.input,DLS:{...draft.input.DLS,fields:{documento:'otra'}}}}));
 await invalid(call({...draft,id:'2'}));await invalid(call({...draft,review:'wrong'}));
 assert.equal((await read(1)).revision,1);
 const results=await Promise.allSettled([sessions.owner.call(draft),call({...draft,requestId:crypto.randomUUID()})]);
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1,JSON.stringify(results));
 assert.equal(results.find(x=>x.status==='rejected').reason.code,'functions/failed-precondition');
 const won=results[0].status==='fulfilled'?'owner':'noah';
 const row=await read(1),proof=(await db.doc(audit(1)).get()).data();
 assert.equal(row.revision,2);assert.equal(row.data.history.length,1);assert.equal(proof.uid,'lab-'+won);
 assert.equal(P.read(row.data).data.documento,'00014');assert(!P.read(row.data).ready);
 for(const {f} of Object.values(sessions)){await reject(F.getDocFromServer(F.doc(f,audit(1))));await reject(F.updateDoc(F.doc(f,audit(1)),{event:'fake'}))}
 await reject(F.updateDoc(F.doc(f,path(1)),{'data.history':[],revision:3,updatedAt:F.serverTimestamp(),updatedBy:'lab-worker'}));
 console.log('race OK',won);
 const c3=await seed(3),d3=await prepare('owner',block(c3,{nombre:'A',documento:'00009'}));
 await db.doc(audit(3)).create({occupied:true});await invalid(sessions.owner.call(d3));assert.equal((await read(3)).revision,1);
 await db.doc(audit(3)).delete();await sessions.owner.call(d3);assert((await sessions.owner.call(d3)).replayed);
 assert.equal((await read(3)).data.history.length,1);
 const reload=(await F.getDocFromServer(F.doc(sessions.noah.f,path(3)))).data();
 assert.equal(P.read(reload.data).data.documento,'00009');assert.equal(reload.data.history[0].actor,'CIBC');
 const follow=block(c3,{telefono:'000000000'});follow.input.revision=2;const attempt=await prepare('owner',follow);
 await db.doc(audit(3)).update({event:'inconsistent'});await invalid(call(attempt));
 console.log('abort, retry, replay, CIBC reload, invalid provenance OK');
 await new Promise(r=>setTimeout(r,1200));await auth.revokeRefreshTokens('lab-owner');await reject(sessions.owner.call(probe));console.log('revoked session OK');
}
module.exports={session,sessions,seed,block,prepare,review,read,db};
if(require.main===module)main().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)});
