'use strict';
require('./model.cjs');
const P=globalThis.GestarkPreparacionOF;
require('./plan.cjs');
const {plan,review,Invalid,check}=globalThis.GestarkPlanOF;
function authorize(uid,p,ids){
 check(ids.AGCH&&ids.CIBC&&ids.AGCH!==ids.CIBC&&uid&&p?.active===true&&
 ((uid===ids.AGCH&&p.username==='AGCH'&&p.role==='user')||
 (uid===ids.CIBC&&p.username==='CIBC'&&p.role==='admin'))&&
 p.accessProfile!=='practicante'&&!(p.deniedPermissions||[]).includes('gestiones'),'access');
}
async function run(db,uid,q,ids,time){
 check(uid&&q&&JSON.stringify(q).length<32000,'access');
 return db.runTransaction(async tx=>{
  const profile=(await tx.get(db.doc('authorized_users/'+uid))).data();
  authorize(uid,profile,ids);
  if(q.mode==='probe')return {ok:true};
  check(q.mode==='draft'&&/^[1-9]\d{0,14}$/.test(q.id),'Solicitud inválida');
  const ref=db.doc('gestark_gestiones_v1/'+q.id);
  const doc=(await tx.get(ref)).data();
  check(doc&&String(doc.data.id)===q.id,'Expediente no disponible');
  const c=doc.data;
  check(q.input?.of===c.of&&q.input.tipo===c.type&&Number.isSafeInteger(q.input.revision),'Identidad inválida');
  const key=q.id+'_'+(q.input.revision+1);
  check(typeof q.requestId==='string'&&/^[a-zA-Z0-9-]{12,64}$/.test(q.requestId),'Falta identificador de petición');
  const auditRef=db.doc('gestark_import_audit_v1/'+key);
  if(q.mode==='draft'&&doc.revision===q.input.revision+1){
   const existing=(await tx.get(auditRef)).data();
   check(existing&&existing.uid===uid&&existing.review===q.review&&existing.event===c.history.at(-1)?.actions&&existing.requestId===q.requestId&&q.requestId,'Revisar revisión');
   return {revision:doc.revision,replayed:true};
  }
  check(doc.revision===q.input.revision,'Revisar revisión');
  const last=[...c.history].reverse().find(e=>P.isEvent(e));
  if(last){
   check(last.actions.startsWith(P.importedPrefix),'Preparación manual previa: usar el editor habitual');
   const prior=P.read(c);
   check(prior&&/^\d+_\d+$/.test(prior.importId),'Origen no verificable');
   const proof=(await tx.get(db.doc('gestark_import_audit_v1/'+prior.importId))).data();
   check(proof&&proof.caseId===q.id&&proof.event===last.actions&&proof.actor===last.actor&&proof.of===c.of,'Auditoría inconsistente');
  }
  const r=plan(c,doc.revision,q.input);
  check(!r.errors.length&&r.lines.length&&review(r.lines)===q.review,'Repite la revisión');
  const next=doc.revision+1,at=Date.now(),audit=q.id+'_'+next;
  const event={from:c.type,to:c.type,at,actor:profile.username,actions:P.importedPrefix+JSON.stringify({tipo:c.type,of:c.of,ready:false,data:r.data,importId:audit})};
  tx.create(auditRef,{caseId:q.id,event:event.actions,actor:profile.username,requestId:q.requestId,review:q.review,uid,at:time,revision:next,of:c.of,type:c.type,lines:r.lines});
  tx.update(ref,{'data.history':[...c.history,event],updatedAt:time,updatedBy:uid,revision:next});
  return {revision:next};
 });
}
module.exports={plan,run,Invalid};
