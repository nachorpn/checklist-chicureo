'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {randomBytes}=require('node:crypto');
const P=require('./policy');
const PROJECT=process.env.GESTARK_PROJECT_ID||'';
const OWNER=process.env.GESTARK_ADMIN_UID||'';
const ORIGIN=process.env.GESTARK_ADMIN_ORIGIN||'';
const validConfig=['gestark-lab','gestark-213f7'].includes(PROJECT)&&OWNER.length>10&&(/^https:\/\/[A-Za-z0-9.-]+$/.test(ORIGIN))&&(!process.env.GCLOUD_PROJECT||process.env.GCLOUD_PROJECT===PROJECT);
if(!validConfig)throw Error('Configuración administrativa incompleta');
const app=initializeApp({projectId:PROJECT}),auth=getAuth(app),db=getFirestore(app);
const profiles=db.collection('authorized_users'),audit=db.collection('gestark_perfiles_audit_v1'),aliases=db.collection('gestark_perfiles_alias_v1');
const err=(s,m)=>{throw new P.Fault(s,m)};
const auditData=(actor,target,operation,details={})=>({actor,target,operation,details,at:FieldValue.serverTimestamp()});
async function guard(req){
 const m=/^Bearer (\S+)$/.exec(req.get('Authorization')||'');if(!m)err(401,'Sesión requerida');
 let token;try{token=await auth.verifyIdToken(m[1],true)}catch{err(401,'Sesión inválida o revocada')}
 if(token.aud!==PROJECT||token.uid!==OWNER)err(403,'Sin permiso');
 const p=(await profiles.doc(token.uid).get()).data();if(!P.actorAllowed(token.uid,p,OWNER))err(403,'Sin permiso');
 return token.uid;
}
async function checkActor(tx,actor){if(!P.actorAllowed(actor,(await tx.get(profiles.doc(actor))).data(),OWNER))err(403,'Sin permiso')}
function targetId(v){if(typeof v!=='string'||!(/^[A-Za-z0-9_-]{1,128}$/.test(v)))err(400,'Identificador inválido');return v}
async function target(uid){const ref=profiles.doc(targetId(uid)),s=await ref.get(),p=s.data();if(P.protectedUser(p)||uid===OWNER)err(403,'Cuenta protegida o inexistente');return {ref,p}}
async function list(){
 const snap=await profiles.limit(101).get();if(snap.size>100)err(409,'Se requiere paginación de cuentas');
 const users=await Promise.all(snap.docs.filter(d=>['admin','user'].includes(d.data().role)).map(async d=>{
  const p=d.data();let a;try{a=await auth.getUser(d.id)}catch(e){if(e.code!=='auth/user-not-found')throw e}
  return {uid:d.id,username:p.username,name:p.name||p.username,email:a?.email||'',active:p.active===true,disabled:a?.disabled??true,missing:!a,protected:P.protectedUser(p)||d.id===OWNER,profile:p.accessProfile==='practicante'?'practicante':'trabajador',deniedPermissions:Array.isArray(p.deniedPermissions)?p.deniedPermissions:[],revision:P.version(p),lastLogin:a?.metadata?.lastSignInTime||null};
 }));
 return {users};
}
async function create(actor,b){
 const name=P.cleanName(b.name),email=P.email(b.email),username=P.alias(b.username),access=P.profile(b.profile),denied=P.denies(b.deniedPermissions);
 const reservation=aliases.doc(username);const event=audit.doc();
 await db.runTransaction(async tx=>{await checkActor(tx,actor);const [r,q]=await Promise.all([tx.get(reservation),tx.get(profiles.where('username','==',username).limit(1))]);if(r.exists||!q.empty)err(409,'Alias existente o reservado');tx.create(reservation,{state:'reserved',at:FieldValue.serverTimestamp()});tx.create(event,auditData(actor,username,'create_reserved'))});
 let account;try{
  account=await auth.createUser({email,displayName:name,password:randomBytes(32).toString('base64url')+'Aa1!',disabled:true});
  const ref=profiles.doc(account.uid);
  await db.runTransaction(async tx=>{await checkActor(tx,actor);tx.create(ref,{username,name,email,role:'user',accessProfile:access==='practicante'?'practicante':'',deniedPermissions:denied,active:false,profileRevision:1});tx.update(reservation,{uid:account.uid,state:'created'});tx.create(audit.doc(),auditData(actor,account.uid,'create_disabled',{username,access,denied}))});
  await auth.updateUser(account.uid,{disabled:false});
  await db.runTransaction(async tx=>{await checkActor(tx,actor);tx.update(ref,{active:true,profileRevision:2});tx.create(audit.doc(),auditData(actor,account.uid,'create_active'))});
  return {uid:account.uid,email,created:true};
 }catch(e){
  // No borrar cuentas a ciegas: una operación parcial queda bloqueada y auditada.
  if(account){try{await auth.updateUser(account.uid,{disabled:true})}catch{};try{await profiles.doc(account.uid).update({active:false})}catch{}}
  try{await reservation.update({state:'requires_review',...(account?{uid:account.uid}:{})});await audit.add(auditData(actor,account?.uid||username,'create_failed',{code:String(e.code||'partial').slice(0,80)}))}catch{}
  err(409,'Creación no confirmada; revisar cuenta y reserva en historial. No repetir a ciegas.');
 }
}
async function edit(actor,b){
 const {ref}=await target(b.uid),name=P.cleanName(b.name),access=P.profile(b.profile),denied=P.denies(b.deniedPermissions);
 await db.runTransaction(async tx=>{await checkActor(tx,actor);const p=(await tx.get(ref)).data();if(P.protectedUser(p))err(403,'Cuenta protegida');if(P.version(p)!==b.revision)err(409,'Perfil cambió; actualizar lista');
 tx.update(ref,{name,accessProfile:access==='practicante'?'practicante':'',deniedPermissions:denied,profileRevision:P.version(p)+1});tx.create(audit.doc(),auditData(actor,ref.id,'edit',{old:{name:p.name||p.username,access:p.accessProfile||'',denied:p.deniedPermissions||[]},next:{name,access,denied}}))});
 return {saved:true};
}
async function status(actor,b){
 const {ref,p}=await target(b.uid);if(typeof b.active!=='boolean'||P.version(p)!==b.revision)err(409,'Actualizar lista antes de continuar');
 if(b.active){await auth.updateUser(ref.id,{disabled:false});}
 await db.runTransaction(async tx=>{await checkActor(tx,actor);const q=(await tx.get(ref)).data();if(P.protectedUser(q)||P.version(q)!==b.revision)err(409,'Perfil cambió');tx.update(ref,{active:b.active,profileRevision:P.version(q)+1});tx.create(audit.doc(),auditData(actor,ref.id,b.active?'reactivate':'suspend'))});
 if(!b.active){try{await auth.updateUser(ref.id,{disabled:true});await auth.revokeRefreshTokens(ref.id)}catch{err(409,'Datos bloqueados; falta confirmar suspensión de Authentication. Revisar antes de repetir.')}}
 return {saved:true};
}
async function reset(actor,b){const {ref,p}=await target(b.uid);const a=await auth.getUser(ref.id);if(!p.active||a.disabled||!a.email)err(409,'Cuenta no activa');await audit.add(auditData(actor,ref.id,'reset_requested'));return {email:a.email};}
async function history(){const s=await audit.orderBy('at','desc').limit(50).get();return {events:s.docs.map(d=>{const v=d.data();return {target:v.target,operation:v.operation,at:v.at?.toDate().toISOString()||null,details:v.details||{}}})}}
exports.gestarkAdminPerfiles=async(req,res)=>{
 res.set('Cache-Control','no-store');res.set('Vary','Origin');
 if(req.get('Origin')!==ORIGIN)return res.status(403).json({error:'Origen no autorizado'});
 res.set('Access-Control-Allow-Origin',ORIGIN);res.set('Access-Control-Allow-Headers','Authorization, Content-Type');res.set('Access-Control-Allow-Methods','POST, OPTIONS');
 if(req.method==='OPTIONS')return res.status(204).end();
 if(req.method!=='POST'||!req.is('application/json'))return res.status(405).json({error:'Método no permitido'});
 if(Number(req.get('Content-Length')||0)>8192)return res.status(413).json({error:'Solicitud demasiado grande'});
 try{const actor=await guard(req),b=req.body;if(!b||typeof b!=='object'||Array.isArray(b))err(400,'Solicitud inválida');
  let value;switch(b.action){case 'list':value=await list();break;case 'create':value=await create(actor,b);break;case 'edit':value=await edit(actor,b);break;case 'status':value=await status(actor,b);break;case 'reset':value=await reset(actor,b);break;case 'history':value=await history();break;default:err(400,'Acción inválida')}
  return res.json(value);
 }catch(e){if(!(e instanceof P.Fault))console.error('perfiles',String(e.code||'internal'));return res.status(e instanceof P.Fault?e.status:500).json({error:e instanceof P.Fault?e.message:'Operación no confirmada; revisar antes de repetir.'});}
};
