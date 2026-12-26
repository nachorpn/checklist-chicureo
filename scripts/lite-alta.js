// Alta puntual. Reutiliza la identidad y la conexión activas de Transferencias.
const openCase=$('quick-open'),caseDialog=$('quick-dialog'),caseForm=$('quick-form');
const inputs=caseForm.elements,caseMessage=$('quick-msg');
let registering=false;
for(const t of catalog)inputs.kind.add(new Option(t,t));
function permitted(p){
 return p && p.accessProfile!=='practicante' && !(p.deniedPermissions||[]).includes('gestiones');
}
document.addEventListener('gestark:ready',e=>{openCase.hidden=!permitted(e.detail)});
document.addEventListener('gestark:sessionlost',()=>{
 openCase.hidden=true;caseDialog.close();caseForm.reset();$('quick-ok').hidden=true;
});
openCase.onclick=()=>{
 if(!activeSession()||!permitted(state.profile))return;
 $('quick-ok').hidden=true;
 caseMessage.textContent='';caseDialog.showModal();inputs.client.focus();
};
$('quick-cancel').onclick=()=>{if(!registering){caseDialog.close();caseForm.reset()}};
caseDialog.addEventListener('cancel',e=>{if(registering)e.preventDefault()});
caseForm.onsubmit=async e=>{
 e.preventDefault();
 if(registering)return;
 const of=inputs.of.value.trim(),name=inputs.client.value.trim(),type=inputs.kind.value;
 const raw=cleanPhoneInput(inputs.phone.value),phone=clPhone(raw);
 if(!name||!catalog.includes(type)||!/^\d{9}$/.test(of)){caseMessage.textContent='Revisa cliente, OF y requerimiento.';return}
 if(raw&&!phone){caseMessage.textContent='Revisa el teléfono o deja el campo vacío.';return}
 const uid=state.user?.uid,F=state.fs,db=state.db,col='gestark_gestiones_v1';
 const guard=()=>{
  requireOnline();
  if(!uid||state.user.uid!==uid||!permitted(state.profile))throw Error('Revisa tu acceso a Gestiones.');
 };
 const save=async()=>{
  guard();
  const result=await F.getDocsFromServer(F.query(F.collection(db,col),F.where('data.of','==',of)));
  if(result.docs.some(d=>{const c=d.data().data;return c.source!=='topdesk'&&c.state<3})){
   caseMessage.textContent='Esta OF ya tiene una gestión pendiente.';return;
  }
  guard();
  const v=crypto.getRandomValues(new Uint32Array(2)),id=(v[0]&65535)*4294967296+v[1]+1;
  const data={id,of,name,type,source:'normal',phone:phone?'+'+phone:'',rut:inputs.rut.value.trim(),
   note:inputs.note.value.trim(),createdAt:Date.now(),state:0,ticket:'',replacement:'',destination:'',
   destinationPhone:'',result:'',history:[],dls:false,mail:false,managed:false,notified:false,
   verified:false,cancelled:false,contingency:false,ticketSaved:false,dataRequested:false,
   ticketClosed:false,newOfConfirmed:false,responseInitialized:false,initialSent:false};
  const ref=F.doc(db,col,String(id));
  await F.runTransaction(db,async tx=>{
   guard();
   if((await tx.get(ref)).exists())throw Error('Conflicto al registrar. Intenta otra vez.');
   guard();
   tx.set(ref,{data,revision:1,createdBy:uid,updatedBy:uid,updatedAt:F.serverTimestamp()});
  });
  if(!activeSession()||state.user.uid!==uid)return;
  caseDialog.close();caseForm.reset();
  $('quick-ok').textContent='✓ Gestión registrada · OF '+of;$('quick-ok').hidden=false;
 };
 registering=true;caseMessage.textContent='Guardando…';
 for(const el of inputs)el.disabled=true;
 try{
  if(navigator.locks)await navigator.locks.request('lite-of-'+of,save);
  else await save();
 }catch(err){caseMessage.textContent=err.code==='permission-denied'?'Tu cuenta no tiene permiso para registrar gestiones.':'No se confirmó el registro. Revisa la conexión y vuelve a intentar.'}
 finally{registering=false;for(const el of inputs)el.disabled=false}
};
