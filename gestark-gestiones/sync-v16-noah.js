/* Gestark Gestiones · integración V1.2. Sin credenciales de servicio ni datos ficticios. */
'use strict';
const MOBILE=location.pathname.endsWith('/movil.html');
const SDK='https://www.gstatic.com/firebasejs/12.11.0/';
const COL='gestark_gestiones_v1';
const shell=document.querySelector('.shell');
const overlay=document.createElement('div');overlay.className='gs-access';overlay.innerHTML='<form><img src="../icon-192.png" alt="Gestark" width="56" height="56" style="border-radius:12px"><strong>Gestark · Gestiones</strong><p id="gs-access-msg" role="status">Preparando tu sesión…</p><div id="gs-login-fields" hidden><label>Correo electrónico<input id="gs-email" type="email" autocomplete="username" style="width:100%"></label><label>Contraseña<input id="gs-password" type="password" autocomplete="current-password" style="width:100%"></label><button type="submit">Iniciar sesión</button></div><a href="../gestark-app.html">Volver a Gestark</a></form>';const intro=document.getElementById('gs-intro');
if(intro){
 overlay.classList.add(...intro.classList);
 const surface=overlay.querySelector('form');
 surface.querySelector('img').replaceWith(intro.querySelector('.gs-crest'));
 surface.querySelector('strong').remove();
 surface.querySelector('#gs-access-msg').after(intro.querySelector('.gs-wave'));
 surface.append(intro.querySelector('.gs-sign'));intro.remove();document.documentElement.classList.remove('gs-start');
}
document.body.append(overlay);
const retryAccess=document.createElement('button');
retryAccess.type='button';retryAccess.hidden=true;retryAccess.textContent='Reintentar conexión';
retryAccess.onclick=()=>{if(!ready&&!overlay.hidden)location.reload()};
$('gs-access-msg').after(retryAccess);
let accessTimer;
function watchAccess(){
 clearTimeout(accessTimer);retryAccess.hidden=true;
 accessTimer=setTimeout(()=>{
  if(ready||overlay.hidden||!$('gs-login-fields').hidden)return;
  $('gs-access-msg').textContent=navigator.onLine===false?'Sin conexión. Revisa tu red y vuelve a intentarlo.':'La verificación está tardando. Puedes reintentar sin cerrar la sesión.';
  retryAccess.hidden=false;
 },15000);
}
watchAccess();
const syncLabel=document.createElement('span');syncLabel.className='gs-sync';syncLabel.setAttribute('role','status');document.querySelector('.top-right').append(syncLabel);
const homeLink=document.createElement('a');homeLink.className='gs-home';homeLink.href='../gestark-app.html';homeLink.textContent='← Inicio';homeLink.addEventListener('click',e=>{if(!ready||blocked)return;e.preventDefault();void flush().then(()=>location.assign(homeLink.href)).catch(()=>{});});document.querySelector('.top-right').prepend(homeLink);
const switchLink=document.createElement('a');switchLink.className='gs-home';switchLink.href=MOBILE?'./oficina.html':'./movil.html';switchLink.textContent=MOBILE?'Oficina':'Móvil';if(!MOBILE)document.querySelector('.top-right').prepend(switchLink);
const demo=document.querySelector('.demo');if(demo)demo.hidden=true;
$('reset').onclick=null;$('reset').hidden=true;
let db,auth,F,A,actor=null,unsub=null,ready=false,saving=false,blocked=false,dirtyTimer,remote=null,known=new Map(),directory=[],directoryLoading=null,epoch=0;
// Contadores exclusivamente en memoria de instantáneas confirmadas del servidor.
let liveConfirmSeq=0,trashConfirmSeq=0;
let flushTask=null,profileUnsub=null,saveErrorOverlay=null;
function allowedGestionesProfile(p){return !!p?.active&&p.accessProfile!=='practicante'&&!(p.deniedPermissions||[]).includes('gestiones')&&['admin','user'].includes(p.role)&&/^[A-Z0-9_-]{2,30}$/.test(p.username||'');}
function sameGestionesProfile(p,identity){return allowedGestionesProfile(p)&&p.username===identity.username&&p.role===identity.role;}
let novaOfficeConfirmed=null;
let officeMotionConfirmed=null;
function officeMotionProjection(c){if(!replacement(c))return null;const number=String(c.replacement||'');if(!/^\d{9}$/.test(number)||number===c.of)return null;return {id:Number(c.id),number,original:String(c.of),stage:Number(completedState(c)),phase:c.verified?'verified':c.state===3?'finished':waitingReplacement(c)?'waiting':(received(c)?c.newOfConfirmed:c.newOfConfirmed||(MOBILE&&c.ticketSaved&&String(c.ticket||'').trim())||c.managed&&!validManaged(c))?'confirmed':'draft'};}
function officeMotionRefresh(){try{const m=window.GestarkOfficeMotion;if(!m)return;if(!ready||blocked||!actor||!officeMotionConfirmed){m.clear();return}m.update({authorized:true,identity:actor.uid,local:cases.map(officeMotionProjection).filter(Boolean),confirmed:officeMotionConfirmed,selected});}catch(_){}}

function novaOfficeClear(){novaOfficeConfirmed=null;officeMotionConfirmed=null;if(!MOBILE)try{window.GestarkNova?.clear()}catch(_){}try{window.GestarkOfficeMotion?.clear(true)}catch(_){}}
function novaOfficeRefresh(){if(!ready||blocked||!actor)return;if(!MOBILE)try{window.GestarkNova?.cases({uid:actor.uid,rows:novaOfficeConfirmed,selected,view})}catch(_){}officeMotionRefresh()}
function novaOfficeSnapshot(s){try{if(!MOBILE)novaOfficeConfirmed=s.docs.map(d=>{const v=d.data(),c=cleanCase(v.data);return {id:Number(c.id),state:Number(completedState(c)),type:String(c.type),waiting:waitingReplacement(c),savedAt:v.updatedAt?.toMillis?.()??null}});officeMotionConfirmed=s.docs.map(d=>officeMotionProjection(cleanCase(d.data().data))).filter(Boolean)}catch(_){novaOfficeConfirmed=null;officeMotionConfirmed=null}}
let stopCancellation=null;
const cancelControl=document.createElement('button');cancelControl.type='button';cancelControl.className='go-count';cancelControl.innerHTML='<span class="go-count-label">Por anular<small class="go-count-sub">Gestiones</small></span><b>—</b>';cancelControl.setAttribute('aria-label','Por anular · Gestiones');cancelControl.style.cssText=MOBILE?'display:flex;width:max-content;max-width:100%;margin:4px 0;min-height:38px':'margin-left:10px;vertical-align:middle';const title=$('page-title');if(MOBILE)title.parentElement.append(cancelControl);else{const titleRow=document.createElement('div');titleRow.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:6px';title.before(titleRow);titleRow.append(title,cancelControl);}
// Vista derivada de las gestiones activas. Sin colección ni permisos nuevos.
const refreshIncidents = (() => {
  const key='gs-incident', btn=document.createElement('button');
  btn.id=key; btn.type='button'; btn.className='ghost';
  btn.textContent='Incidencias'; btn.style.cssText='padding:9px 12px;color:#11564e;background:#e3f5f0;border:1px solid #abd6ca;border-radius:12px;cursor:pointer';
  if(MOBILE && $('cancel75')) $('cancel75').after(btn);
  else cancelControl.after(btn);
  const panel=document.createElement('dialog');
  panel.id=key+'-panel';
  panel.setAttribute('aria-label','Incidencias activas');
  panel.innerHTML=`<style>
#gs-incident-panel{width:min(94vw,780px);max-height:88dvh;box-sizing:border-box;overflow:auto;margin:auto;background:white;color:#183b39;border:none;border-radius:18px;padding:20px;font:15px/1.5 system-ui}
#gs-incident-panel::backdrop{background:#102e3977}
#gs-incident-panel header,#gs-incident-panel section{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
#gs-incident-panel button,#gs-incident-panel input,#gs-incident-panel select{padding:10px;border-radius:9px;border:1px solid #bed3ce;background:white;color:#164e47;font:inherit;max-width:100%;box-sizing:border-box;cursor:pointer}
#gs-incident-panel button[data-add]{background:#106358;color:white}
#gs-incident-panel article{padding:13px 0;border-top:1px solid #dce9e6;overflow-wrap:anywhere}
#gs-incident-panel p{margin:8px 0 12px}#gs-incident-panel small{color:#45615f}
</style><header><strong>Incidencias activas</strong><button type="button" data-close>Cerrar</button></header>
<p>Busca la OF antes de registrarla. Si ya existe, abre su ficha y edita la descripción. Conserva la etiqueta entre corchetes al actualizarla.</p>
<section><input aria-label="Orden de flete" placeholder="OF de 9 dígitos" inputmode="numeric" maxlength="9" size="14"><select aria-label="Tipo de incidencia"><option>Despacho atrasado</option><option>Presunción de extravío</option><option>Extravío confirmado</option></select><button data-add type="button">Registrar OF</button></section>
<p role="status"></p><div data-list></div>`;
  document.body.append(panel);
  const q=s=>panel.querySelector(s), of=q('input'), status=q('[role=status]'), list=q('[data-list]');
  const active=()=>ready&&!blocked&&actor;
  const tag=c=>(c.note||'').match(/\[(Despacho atrasado|Presunción de extravío|Extravío confirmado)\]/i)?.[1];
  const openCases=()=>cases.filter(c=>c.state<3);
  function refresh(){
    if(!active()){panel.close();list.replaceChildren();btn.textContent='Incidencias';return}
    const all=openCases(), tracked=all.filter(tag);
    btn.textContent='Incidencias · '+new Set(tracked.map(c=>c.of)).size;
    if(!panel.open)return;
    const id=of.value.trim(), rows=id?all.filter(c=>String(c.of).includes(id)):tracked;
    list.replaceChildren();
    status.textContent=rows.length?rows.length+' gestiones abiertas':id?'Sin coincidencias activas.':'Sin incidencias activas.';
    for(const c of rows){
      const row=document.createElement('article'), head=document.createElement('section'), info=document.createElement('strong'), go=document.createElement('button'), note=document.createElement('p'), meta=document.createElement('small');
      info.textContent=c.of+' · '+(tag(c)||c.type);go.textContent='Abrir ficha';go.type='button';
      go.onclick=()=>{if(active()&&openCases().some(x=>x.id===c.id)){panel.close();selectCase(c.id)}};
      note.textContent=c.note||'Sin descripción';
      meta.textContent=[c.name,c.ticket?'Ticket '+c.ticket:'Sin ticket'].filter(Boolean).join(' · ');
      head.append(info,go);row.append(head,meta,note);list.append(row);
    }
  }
  btn.onclick=()=>{if(!active())return;btn.closest('dialog')?.close();of.value='';panel.showModal();refresh();of.focus()};
  panel.onclose=()=>{list.replaceChildren();of.value='';status.textContent=''};
  q('[data-close]').onclick=()=>panel.close();of.oninput=refresh;
  q('[data-add]').onclick=()=>{
    const id=of.value.trim();
    if(!active()||saving||finalizing){status.textContent='Espera a que termine la sincronización.';return}
    if(!/^\d{9}$/.test(id)){status.textContent='Ingresa los 9 dígitos de la OF.';return}
    if(openCases().some(c=>String(c.of)===id)){refresh();status.textContent='OF activa. Abre la ficha y edita su descripción con ['+q('select').value+'].';return}
    const label=q('select').value;
    panel.close();$('new-case').click();
    if(!$('new-dialog').open)return;
    $('new-of').value=id;
    $('new-type').value='Seguimiento de encomienda';
    if(!$('new-type').value)$('new-type').value='Otro requerimiento';
    $('new-type').dispatchEvent(new Event('change',{bubbles:true}));
    $('new-note').value='['+label+'] ';
    $('new-name').focus();
  };
  return refresh;
})();

// AUDIT2: a successful transition is a server-confirmed transition.
async function saveCaseAdvance(c,change,complete){
 if(!c||finalizing||!ready||blocked||selected!==c.id)return false;
 const id=c.id,token=epoch,root=$('stage-root'),same=()=>epoch===token&&ready&&!blocked&&selected===id;
 finalizing=true;root.inert=true;root.setAttribute('aria-busy','true');
 const delay=setTimeout(()=>{if(same())toast('Guardando todavía. No cierres ni repitas la solicitud.');},8000);
 try{
  change(c);const expected=cleanCase(c);toast('Guardando…');
  await flush();
  if(!same())return false;
  const current=getCase(),stored=known.get(String(id))?.data;
  if(!current||!equal(expected,stored)||!equal(expected,cleanCase(current))){toast('El avance no se confirmó. Revisa los datos.');return false;}
  complete(current);return true;
 }catch(e){if(same())toast('No se pudo confirmar el guardado.');return false;}
 finally{clearTimeout(delay);if(epoch===token){finalizing=false;root.inert=false;root.removeAttribute('aria-busy');}}
}
let checkingPair=false;
finishCase=function(c){return finishChecked(c)};
async function finishChecked(c){
 if(!c||c.state===3||finalizing||checkingPair||!ready||blocked)return;
 const token=epoch,prior=cleanCase(c);
 let decision='';
 if(replacement(c)&&!c.cancelled){
  checkingPair=true;
  try{
   const previous=(await F.getDocFromServer(F.doc(db,GestarkOperations.CANCEL,c.of))).data();
   if(epoch!==token||getCase()!==c||!equal(prior,cleanCase(c))||!ready||blocked)return;
   if(previous&&previous.caseId!==String(c.id)){
    if(previous.status!=='anulada'||previous.replacement===c.replacement||actor.username==='AGCH'){
     toast('La OF '+c.of+' ya está asociada a '+previous.replacement+'. Revisa el otro expediente antes de cerrar.');return;
    }
    const answer=prompt('Reemplazo anterior '+c.of+' → '+previous.replacement+'. Actual '+c.of+' → '+c.replacement+'. Verifica DLS antes de continuar.\nSi la original ya fue anulada, escribe '+c.of+'.\nSi solo se anuló la nueva anterior y la original sigue activa, escribe '+previous.replacement+' para volver a poner la original en Por anular.\nAnte cualquier duda, cancela.');
    if(answer===c.of)decision='DLS original anulada '+c.of;
    else if(answer===previous.replacement)decision='DLS reponer '+previous.caseId+' '+previous.replacement;
    else return;
   }
  }catch{toast('No se pudo verificar Por anular. Reintenta sin repetir mensajes.');return}
  finally{checkingPair=false}
 }
 const done=c.cancelled||decision.startsWith('DLS original');
 if(replacement(c)&&!confirm(done?'¿Finalizar reemplazo con anulación previamente confirmada?':'¿Finalizar reemplazo y registrar la OF original '+c.of+' en Por anular?'))return;
 void saveCaseAdvance(c,x=>{
  if(decision){
   x.history.push({from:x.type,to:x.type,at:Date.now(),actor:actor.username,actions:decision});
   x.cancelled=done;
  }
  x.state=3;
 },x=>{closePanel();toast(replacement(x)&&!x.cancelled?'Gestión finalizada · OF original registrada en Por anular.':'Gestión finalizada · movida al historial.');});
};
// Dar una oportunidad breve a las suscripciones ya abiertas, sin cambiar
// el procedimiento de consulta completa cuando falte una confirmación.
const LISTENER_GRACE_MS=250;
function snapshotBehindKnown(knownRows,candidate){return !!candidate&&[...knownRows].some(([id,x])=>!candidate.has(id)||candidate.get(id).revision<x.revision);}
async function waitForListenerConfirmation(isConfirmed,stillCurrent,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 if(!stillCurrent())return false;
 if(!isConfirmed())await delay(LISTENER_GRACE_MS);
 return stillCurrent()&&isConfirmed();
}
const fields=['id','of','name','type','source','note','phone','rut','ticket','replacement','destination','destinationPhone','result','state','createdAt','dls','mail','managed','notified','verified','cancelled','contingency','ticketSaved','dataRequested','ticketClosed','newOfConfirmed','responseInitialized','initialSent','history'];
const bools=['dls','mail','managed','notified','verified','cancelled','contingency','ticketSaved','dataRequested','ticketClosed','newOfConfirmed','responseInitialized','initialSent'];
function cleanCase(c){const o={};for(const k of fields){if(bools.includes(k))o[k]=c[k]===true;else if(k==='history')o[k]=(c[k]||[]).map(v=>({from:String(v.from||''),to:String(v.to||''),at:Number(v.at),actions:String(v.actions||''),actor:String(v.actor||actor?.username||'')}));else if(['id','state','createdAt'].includes(k))o[k]=Number(c[k]);else o[k]=String(c[k]??(k==='source'?'normal':''));}if(c.noahOmitted===true)o.noahOmitted=true;return o}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function setStatus(s){syncLabel.textContent=s;}
function setLocked(s,login=false){clearTimeout(accessTimer);retryAccess.hidden=login;overlay.classList.toggle('gs-entry',login);novaOfficeClear();stopCancellation?.();stopCancellation=null;ready=false;refreshIncidents();shell.inert=true;shell.style.visibility='hidden';document.querySelectorAll('dialog[open]').forEach(d=>d.close());overlay.hidden=false;$('gs-access-msg').textContent=s;$('gs-login-fields').hidden=!login;}
function saveReason(e){
 if(e.message==='Conflicto de edición')return 'La revisión del expediente cambió. Revisa la versión guardada antes de continuar.';
 if(['OF original ya asociada a otro reemplazo','Reemplazo inválido','Anulación de otro expediente'].includes(e.message))return e.message+'. Revisa ambas órdenes.';
 switch(e.code){
  case 'permission-denied':return 'Firebase rechazó la operación. Revisa los permisos y los requisitos de esta etapa.';
  case 'unauthenticated':return 'La sesión venció. Copia el resultado antes de volver a ingresar.';
  case 'unavailable':case 'deadline-exceeded':return 'El servidor no respondió a tiempo. Comprueba la conexión.';
  case 'aborted':return 'Firebase interrumpió la transacción. Puedes verificarla de nuevo.';
  default:return 'No recibimos confirmación del servidor.';
 }
}
function fail(e,failed){
 if(blocked)return;
 novaOfficeClear();stopCancellation?.();stopCancellation=null;
 console.error('Gestark sync',e);blocked=true;setStatus('No guardado');
 const token=epoch,identity=actor,retry=document.createElement('div');retry.className='gs-access';
 const form=document.createElement('form');retry.append(form);form.onsubmit=event=>event.preventDefault();
 form.style.maxHeight='90dvh';form.style.overflow='auto';
 function add(tag,value){const el=document.createElement(tag);el.textContent=value;if(tag==='button')el.type='button';form.append(el);return el;}
 const title=add('strong','No se pudo confirmar el guardado');
 const reason=add('p','');reason.setAttribute('role','alert');
 const changes=pendingChanges(),x=changes.find(row=>row.data.id===failed?.data.id);
 const active=()=>epoch===token&&actor===identity&&ready&&blocked&&saveErrorOverlay===retry;
 const describe=err=>{
  const stage=x?.data.state===3?'Cierre':'Guardado';
  reason.textContent=stage+' · OF '+(x?.data.of||failed?.data.of||'sin identificar')+' · '+(err.code||'validación local')+' — '+saveReason(err);
 };
 describe(e);
 const warning=add('p','No repitas mensajes ni cierres tickets. Copia los resultados antes de recargar. Los cambios pendientes se perderán.');
 for(const row of changes){
  if(!row.data.result)continue;
  const box=add('textarea','');box.readOnly=true;box.rows=3;box.value=row.data.result;
  box.setAttribute('aria-label','Resultado de la OF '+row.data.of);
  box.style.width='100%';box.style.boxSizing='border-box';
  const copy=add('button','Copiar resultado · '+row.data.of);
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(box.value);copy.textContent='Resultado copiado';}catch{box.focus();box.select();copy.textContent='Copia el texto seleccionado';}};
 }
 const again=add('button',x?.data.state===3?'Verificar y reintentar cierre':'Verificar y reintentar guardado');
 const reload=add('button','Recargar y revisar');
 let saved=false;
 reload.onclick=()=>{if(saved||confirm('¿Recargar y perder los cambios sin guardar?'))location.reload();};
 const canRetry=err=>changes.length===1&&x?.base&&['unavailable','deadline-exceeded','aborted','unknown','internal','cancelled'].includes(err.code);
 again.hidden=!canRetry(e);if(again.hidden)again.style.display='none';
 again.onclick=async()=>{
  if(!active()||again.disabled||again.hidden||flushTask||saving)return;
  again.disabled=reload.disabled=true;reason.textContent='Verificando en el servidor…';
  try{
   const revision=await persistChange(x,identity,active);
   if(!active())return;
   known.set(String(x.data.id),{revision,data:x.data});
   saved=true;title.textContent='Guardado confirmado';setStatus('Guardado');
   reason.textContent='OF '+x.data.of+(x.data.state===3?' · Cierre confirmado.':' · Cambios guardados.');
   warning.textContent='Recarga para ver el estado actualizado.';again.style.display='none';
  }catch(err){if(active()){describe(err);if(!canRetry(err))again.style.display='none';}}
  finally{if(active()){again.disabled=false;reload.disabled=false;}}
 };
 saveErrorOverlay=retry;document.body.append(retry);shell.inert=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());
}
// Gestiones siempre abre la bandeja, sin restaurar la selección anterior.
function context(){/* La navegación no se persiste; los expedientes siguen en Firebase. */}
function startInbox(){
 if(!actor||!ready||blocked||finalizing)return;
 try{localStorage.removeItem('gestark:gestiones:ui:'+actor.uid+':'+(MOBILE?'m':'o'))}catch{}
 $('query').value='';stage=0;accordionOpen=null;showView('pending');$('list').scrollTop=0;
}
function pendingChanges(){return cases.map(c=>({c,data:cleanCase(c),base:known.get(String(c.id))})).filter(x=>!x.base||!equal(x.data,x.base.data));}
function reconcile(){if(!remote||saving||blocked||!ready||flushTask&&snapshotBehindKnown(known,remote))return;if(pendingChanges().length)return;const old=getCase();const oldData=old&&cleanCase(old);const oldStage=stage;const oldAcc=accordionOpen;const oldScroll=$('detail-scroll').scrollTop;const current=remote;remote=null;known=current;cases=[...current.values()].map(x=>structuredClone(x.data)).sort((a,b)=>b.createdAt-a.createdAt);renderList();if(selected!==null){const c=getCase();if(!c){closePanel();return;}if(!equal(oldData,cleanCase(c))){stage=Math.min(oldStage,phaseCount(c)-1);accordionOpen=oldAcc;renderDetail();$('detail-scroll').scrollTop=oldScroll;}}}
async function flush(){
 if(!ready||blocked)throw Error('Sin acceso');
 clearTimeout(dirtyTimer);
 // Coalesce until transaction, listener reconciliation and context have all finished.
 const session=epoch;
 if(flushTask){await flushTask;if(epoch!==session||!ready||blocked)throw Error('Sesión cambió');if(pendingChanges().length)return flush();return;}
 const task=flushPass();flushTask=task;
 try{await task;}finally{if(flushTask===task)flushTask=null;}
}
async function persistChange(x,identity,active){
 const check=()=>{if(!active())throw Error('Sesión cambió');};
 const id=String(x.data.id),ref=F.doc(db,COL,id);
 check();
 return F.runTransaction(db,async tx=>{
  check();const snap=await tx.get(ref);check();
  const current=snap.exists()?snap.data():null,baseRevision=x.base?.revision??0;
  const queue=GestarkOperations.queueNeeded(x.data,x.base?.data??null);
  // Una respuesta perdida puede ocultar una escritura ya confirmada.
  const confirmed=!!current&&current.revision===baseRevision+1&&current.updatedBy===identity.uid&&equal(cleanCase(current.data),x.data);
  if(!confirmed&&(!!current!==!!x.base||(current&&current.revision!==baseRevision)))throw Error('Conflicto de edición');
  if(queue){
   const q=F.doc(db,GestarkOperations.CANCEL,x.data.of),qs=await tx.get(q);check();
   if(qs.exists()){
    const old=qs.data(),audit=x.data.history?.[x.data.history.length-1];
    if(old.replacement!==x.data.replacement){
     if(confirmed||old.caseId===id||old.status!=='anulada'||identity.username==='AGCH'||
      audit?.actor!==identity.username||audit?.actions!=='DLS reponer '+old.caseId+' '+old.replacement||
      x.data.history.length!==(x.base?.data.history?.length||0)+1)throw Error('OF original ya asociada a otro reemplazo');
     tx.set(F.doc(db,'gestark_anulaciones_archivo_v1',old.caseId),old);
     tx.set(q,GestarkOperations.cancelRecord(x.data,identity,F.serverTimestamp()));
    }else if(old.caseId!==id)throw Error('Anulación de otro expediente');
   }else{
    if(confirmed)throw Error('Reemplazo inválido');
    tx.set(q,GestarkOperations.cancelRecord(x.data,identity,F.serverTimestamp()));
   }
  }
  const revision=baseRevision+1;
  if(confirmed)return revision;
  const data={data:x.data,revision,createdBy:current?current.createdBy:identity.uid,updatedBy:identity.uid,updatedAt:F.serverTimestamp()};
  tx.set(ref,data);return revision;
 });
}
async function flushPass(){if(!ready||blocked)throw Error('Sin acceso');clearTimeout(dirtyTimer);const changes=pendingChanges();if(!changes.length){reconcile();context();return;}setStatus('Guardando…');const token=epoch;const identity=actor;const stillCurrent=()=>epoch===token&&ready&&!blocked&&actor===identity;let failed;const transaction=(async()=>{for(const x of changes){failed=x;if(!stillCurrent())throw Error('Sesión cambió');const rev=await persistChange(x,identity,stillCurrent);if(!stillCurrent())throw Error('Sesión cambió');known.set(String(x.data.id),{data:x.data,revision:rev});}
 // Mantener el bloqueo de guardado durante la breve espera: el listener
 // puede actualizar remote, pero no aplicar una instantánea antigua.
 if(epoch===token&&ready&&!blocked&&!pendingChanges().length&&snapshotBehindKnown(known,remote))await waitForListenerConfirmation(()=>!snapshotBehindKnown(known,remote),()=>epoch===token&&ready&&!blocked);
 })();saving=transaction;try{await transaction;if(!stillCurrent())throw Error('Sesión cambió');setStatus('Guardado');}catch(e){if(stillCurrent())fail(e,failed);throw e}finally{if(saving===transaction)saving=false;}if(stillCurrent()){if(pendingChanges().length)await flushPass();else { // do not apply a snapshot older than a confirmed transaction
 if(snapshotBehindKnown(known,remote)){try{const fresh=await F.getDocsFromServer(F.collection(db,COL));if(epoch===token&&snapshotBehindKnown(known,remote))remote=snapshotCases(fresh);}catch{if(epoch===token&&snapshotBehindKnown(known,remote))remote=null;}}
 if(epoch===token&&ready&&!blocked){if(snapshotBehindKnown(known,remote))remote=null;reconcile();context();}}}}
function schedule(delay=160){if(!ready||blocked)return;officeMotionRefresh();context();if(!pendingChanges().length)return;setStatus('Cambios pendientes');clearTimeout(dirtyTimer);dirtyTimer=setTimeout(()=>void flush().catch(()=>{}),delay);}
// Draft text is saved after a pause; committed actions trigger immediate transactions.
for(const name of ['click','change','submit','input'])document.addEventListener(name,()=>schedule(name==='input'?750:0));
window.addEventListener('pagehide',()=>{if(ready&&!blocked)void flush().catch(()=>{});});
// Una reapertura desde el historial no debe borrar datos aún sin confirmar ni interrumpir un formulario abierto.
window.addEventListener('pageshow',e=>{if(e.persisted&&ready&&!blocked&&!finalizing&&!flushTask&&!saving&&!pendingChanges().length&&!document.querySelector('dialog[open]'))startInbox();});
window.addEventListener('beforeunload',e=>{if(ready&&!blocked&&(flushTask||saving||pendingChanges().length)){e.preventDefault();e.returnValue='';}});
// A new ID is generated without exposing identity or relying on a shared serial counter.
for(const form of [$('new-form'),$('td-form')])form.addEventListener('submit',e=>{if(!ready||blocked||finalizing||MOBILE&&form.id==='td-form'){e.preventDefault();e.stopImmediatePropagation();if(form.id==='new-form')newFormNotice(finalizing?'Hay un guardado en curso. No repitas la solicitud.':'No se puede registrar ahora. Comprueba la sesión y la conexión.');return;}const v=new Uint32Array(2);crypto.getRandomValues(v);serial=(v[0]&0xffff)*4294967296+v[1]+1;},true);
// Save before external navigation. Reserve the tab during the original click for mobile browsers.
newExternal=function(url,popup=false){if(!ready||blocked)return;const helper=window.GestarkWhatsApp,l=helper?.externalLinks(url);if(l&&l.mobile!=='desktop'){const token=epoch,id=selected,initial=getCase(),data=initial&&cleanCase(initial);const valid=()=>ready&&!blocked&&epoch===token&&selected===id&&(!data||getCase()&&equal(cleanCase(getCase()),data));context();if(!saving&&!pendingChanges().length){helper.openDirect(url,true,valid);return;}flush().then(()=>{if(valid())helper.openDirect(url,false,valid);else toast('La gestión cambió. Vuelve a abrir la comunicación.');}).catch(()=>{});return;}const w=Math.min(850,screen.availWidth),hh=Math.min(900,screen.availHeight);let p=window.open('about:blank','_blank',!MOBILE&&popup?`popup=yes,width=${w},height=${hh},left=${Math.max(0,screen.availWidth-w)},top=0,resizable=yes,scrollbars=yes`:undefined);if(!p){toast('Permite abrir ventanas o pestañas emergentes.');return;}try{p.opener=null;p.document.title='Gestark · Guardando';p.document.body.textContent='Guardando avance de Gestark…';}catch{}context();flush().then(()=>{if(/^https:\/\/(?:wa\.me(?:\/|$)|web\.whatsapp\.com(?:\/|$))/.test(url)&&window.GestarkWhatsApp?.launch(p,url))return;try{p.location.replace(url)}catch{try{p.location.href=url}catch{toast('No fue posible abrir el destino.')}}}).catch(()=>{try{p.close()}catch{}});};
function openOutlookReal(c){const enc=v=>encodeURIComponent(v.replace(/ /g,'\u00a0'));newExternal('https://outlook.office.com/mail/0/deeplink/compose?subject='+enc(mailSubject(c))+'&body='+enc(mailBody(c)));}
// WhatsApp · destino grupal para cuatro clientes, coincidencia exacta normalizada.
const WA_GROUPS=new Map([['moda chic','Moda Chic'],['camperiza','Camperiza'],['gabriela chandia','Gabriela Chandia'],['tio usa','Tio usa']]);
function waName(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();}
function groupClient(c){return WA_GROUPS.get(waName(c?.name))||'';}
// Validate WhatsApp independently: retain landlines as contact data, but never use them for direct mobile chat.
function waMobile(v){const n=clPhone(v);return /^569\d{8}$/.test(n)?n:'';}
function openCaseWhatsApp(c,text,ask=false,privateOnly=false){
 if(!c||c.state===3)return;
 const group=privateOnly?'':groupClient(c);
 if(group){
  if(text===null){
   // WhatsApp Web has no supported direct link by group name. Open it without a message.
   void copy(group);
   newExternal('https://web.whatsapp.com/');
   return;
  }
  if(!confirm('Destino: grupo de '+group+'.\nSelecciona únicamente el grupo correcto en WhatsApp y verifica sus integrantes antes de enviar. No se enviará automáticamente. ¿Continuar?'))return;
  newExternal('https://wa.me/?text='+encodeURIComponent(text));return;
 }
 const n=waMobile(c.phone);
 if(!n){
  if(privateOnly){toast('Se necesita un celular chileno válido del remitente para el chat privado. No se abrió WhatsApp.');return;}
  if(text!==null){void copy(text);toast('Sin celular chileno válido. Mensaje preparado para copiar.');}else toast('Sin celular chileno válido.');
  return;
 }
 if((ask||privateOnly)&&!confirm((privateOnly?'Chat privado del remitente: ':'Destino: ')+'+'+n+'.\nVerifica el número antes de enviar. No se enviará nada automáticamente. ¿Continuar?'))return;
 newExternal('https://wa.me/'+n+(text===null?'':'?text='+encodeURIComponent(text)));
}
function openWhatsAppReal(c){if(!canNotifyAdvance(c)||c.state===3){toast('Completa y guarda primero Gestión.');return;}openCaseWhatsApp(c,message(c));}

// Explicit directory selection. Typing alone never writes related fields.
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const predictorStyle=document.createElement('style');
predictorStyle.textContent=`.gs-predictor[hidden]{display:none!important}.gs-predictor{display:grid;gap:0;border:1px solid #d6e5dd;border-radius:12px;overflow:hidden;background:#f7fbf8;margin-top:3px;max-height:220px;overflow-y:auto;overscroll-behavior:contain}.gs-predictor button{appearance:none;width:100%;border:0;border-bottom:1px solid #e0eae4;border-radius:0;box-shadow:none;background:transparent;color:#234239;display:grid;gap:3px;text-align:left;padding:10px 12px;font:inherit;min-height:46px;cursor:pointer}.gs-predictor button:last-child{border-bottom:0}.gs-predictor button:focus-visible,.gs-predictor button:hover{background:#e1f0e7;outline-offset:-3px}.gs-predictor button strong{font-size:14px;overflow-wrap:anywhere}.gs-predictor button small,.gs-predictor-status{font-size:12px;color:#526b61;overflow-wrap:anywhere}.gs-predictor-status{padding:9px 12px}.gs-predictor-selected{color:#147755;font-size:12px;line-height:1.35;margin:2px 0 0}.gs-predictor-selected[hidden]{display:none!important}.gs-predictor-hint{font-size:11px;color:#60766b;line-height:1.35;margin-top:4px}.gs-predictor{flex:none;max-height:min(180px,32dvh);touch-action:pan-y}.gs-predictor button{flex:none;min-height:46px}`;
document.head.append(predictorStyle);
let directoryState='idle';
const predictors=[];
function refreshPredictors(){predictors.forEach(p=>p.render());}
function loadDirectory(){if(directoryLoading)return directoryLoading;const token=epoch;directoryState='loading';refreshPredictors();directoryLoading=F.getDocsFromServer(F.collection(db,'gestark_directorio_clientes_v1')).then(s=>{if(token!==epoch)return;directory=s.docs.map(d=>d.data()).filter(c=>typeof c.nombre==='string'&&c.nombre.trim());directoryState='ready';refreshPredictors();}).catch(()=>{if(token!==epoch)return;directoryState='error';directoryLoading=null;refreshPredictors();});return directoryLoading;}
for(const [id,phoneId,rutId] of [['new-name','m-phone','m-rut'],['td-name','td-phone',null]]){
 const el=$(id);if(!el)continue;const phone=$(phoneId),rut=rutId?$(rutId):null,dialog=el.closest('dialog');
 el.removeAttribute('list');el.setAttribute('autocomplete','off');el.setAttribute('autocorrect','off');el.setAttribute('spellcheck','false');
 const results=document.createElement('div');results.className='gs-predictor';results.hidden=true;results.id='gs-predictor-'+id;results.setAttribute('role','group');results.setAttribute('aria-label','Coincidencias del directorio');el.after(results);el.setAttribute('aria-controls',results.id);
 const status=document.createElement('div');status.className='gs-predictor-selected';status.hidden=true;status.setAttribute('role','status');results.after(status);
 const hint=document.createElement('div');hint.className='gs-predictor-hint';hint.textContent='Directorio · Escribe 2 letras y selecciona un cliente (v1.2)';status.after(hint);
 let picked=null,open=false;
 const hide=()=>{open=false;results.hidden=true;};
 function clearPicked(){if(!picked)return;if(phone&&phone.value===picked.phone)phone.value='';if(rut&&rut.value===picked.rut)rut.value='';picked=null;status.hidden=true;status.textContent='';}
 function choose(c){el.value=c.nombre;const p=c.telefono||'',r=c.rut||'';if(phone&&!phone.disabled)phone.value=p;if(rut&&!rut.disabled)rut.value=r;picked={name:el.value,phone:p,rut:r};status.textContent='Cliente seleccionado del directorio';status.hidden=false;hide();if(MOBILE)el.blur();else el.focus({preventScroll:true});}
 function render(){const q=norm(el.value);results.replaceChildren();if(!ready||!dialog?.open||!open||picked||q.length<2){results.hidden=true;return;}results.hidden=false;
  if(directoryState!=='ready'){const m=document.createElement('div');m.className='gs-predictor-status';m.textContent=directoryState==='error'?'Directorio no disponible. Puedes escribir manualmente.':'Buscando en el directorio…';results.append(m);return;}
  const matches=directory.map(c=>({c,n:norm(c.nombre),a:norm(c.nombreAlternativo)})).filter(x=>x.n.includes(q)||x.a.includes(q)).sort((x,y)=>{const rank=z=>z.n===q||z.a===q?0:z.n.startsWith(q)||z.a.startsWith(q)?1:2;return rank(x)-rank(y)||x.n.localeCompare(y.n,'es');}).slice(0,8);
  if(!matches.length){const m=document.createElement('div');m.className='gs-predictor-status';m.textContent='Sin coincidencias. Puedes continuar manualmente.';results.append(m);return;}
  for(const {c} of matches){const btn=document.createElement('button');btn.type='button';const name=document.createElement('strong');name.textContent=c.nombre;btn.append(name);const meta=document.createElement('small');meta.textContent=[c.nombreAlternativo?'Alias: '+c.nombreAlternativo:'',c.rut||''].filter(Boolean).join(' · ');if(meta.textContent)btn.append(meta);btn.addEventListener('click',()=>choose(c));results.append(btn);}
 }
 el.addEventListener('input',()=>{if(picked&&el.value!==picked.name)clearPicked();open=true;render();if(ready&&!directoryLoading)void loadDirectory();});
 el.addEventListener('focus',()=>{if(!picked){open=true;render();if(ready&&!directoryLoading)void loadDirectory();}});
 el.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!results.hidden){const first=results.querySelector('button');if(first){e.preventDefault();first.focus();}}else if(e.key==='Escape'&&!results.hidden){e.preventDefault();e.stopPropagation();hide();}});
 results.addEventListener('keydown',e=>{const bs=[...results.querySelectorAll('button')],i=bs.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(bs[i+(e.key==='ArrowDown'?1:-1)]||el).focus();}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide();el.focus();}});
 const group=el.parentElement;
 // iOS puede emitir focusout sin relatedTarget al tocar una sugerencia.
 // No ocultar antes de que se complete el click del usuario.
 dialog?.addEventListener('pointerdown',e=>{if(!group.contains(e.target))hide();});
 results.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.target.closest('button'))e.preventDefault();});
 const reset=()=>{picked=null;status.hidden=true;status.textContent='';hide();};dialog?.addEventListener('close',reset);el.form?.addEventListener('reset',reset);predictors.push({render,reset});
}
for(const id of ['new-case','m-new','new-topdesk'])$(id)?.addEventListener('click',()=>{if(ready)void loadDirectory()});
// Optional directory creation: never overwrite an existing record and never block the request.
const dirChoice=document.createElement('label');dirChoice.className='check';dirChoice.innerHTML='<input type="checkbox" id="gs-add-directory"> Agregar al directorio si es un cliente nuevo (RUT y celular válidos)';$('new-form').append(dirChoice);
function rutInfo(raw){const n=String(raw||'').toUpperCase().replace(/[^0-9K]/g,'');if(!/^\d{7,8}[0-9K]$/.test(n))return null;const b=n.slice(0,-1),d=n.slice(-1);let sum=0,f=2;for(let i=b.length-1;i>=0;i--){sum+=Number(b[i])*f;f=f===7?2:f+1;}const m=11-sum%11;if(d!==(m===11?'0':m===10?'K':String(m)))return null;return {id:b+'-'+d,formatted:b.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+d};}
$('new-form').addEventListener('submit',()=>{if($('new-dialog').open||!ready||!$('gs-add-directory').checked)return;const c=getCase();if(!c)return;const rut=rutInfo(c.rut),phone=clPhone(c.phone);if(!rut||!/^569\d{8}$/.test(phone)){toast('La solicitud se guarda; no se agrega al directorio sin RUT y celular válidos.');return;}const token=epoch,identity=actor,ref=F.doc(db,'gestark_directorio_clientes_v1',rut.id),active=()=>epoch===token&&ready&&!blocked&&actor===identity;void flush().then(()=>{if(!active())throw Error('Sesión cambió');return F.runTransaction(db,async tx=>{if(!active())throw Error('Sesión cambió');const snap=await tx.get(ref);if(!active())throw Error('Sesión cambió');if(snap.exists())return false;tx.set(ref,{nombre:c.name,nombreAlternativo:'',rut:rut.formatted,telefono:'+56 9 '+phone.slice(3),facturacion:null,createdAt:F.serverTimestamp(),updatedAt:F.serverTimestamp(),updatedBy:identity.uid});return true;});}).then(created=>{if(!active())return;if(created){directoryLoading=null;toast('Cliente incorporado al directorio.');}else toast('Cliente ya existente. No se sobrescribieron sus datos.');}).catch(()=>{if(active())toast('La incorporación al directorio no se confirmó. Revisa el directorio.');});});
// Direct creation from home; return only after server confirmation.
const quick=new URLSearchParams(location.search).get('nueva')==='1';
const closeDetail=$('close-panel');closeDetail.textContent='×';closeDetail.title='Cerrar gestión y volver a la bandeja';closeDetail.setAttribute('aria-label','Cerrar gestión y volver a la bandeja');closeDetail.style.cssText+=';min-width:44px;min-height:44px;font-size:26px;line-height:1;justify-content:center';closeDetail.onclick=()=>{if(!ready||blocked||finalizing)return;const token=epoch,id=selected;void flush().then(()=>{if(epoch===token&&ready&&!blocked&&selected===id)closePanel();}).catch(()=>{});};
if(quick){$('cancel-new').addEventListener('click',()=>location.assign('../gestark-app.html#home'));
const originalDetail=renderDetail;renderDetail=function(direction){originalDetail(direction);if(stage===0&&getCase()&&!received(getCase())){const actions=document.querySelector('#stage-root .bottom-actions');if(actions){const b=document.createElement('button');b.className='ghost';b.type='button';b.textContent='Guardar y volver a Inicio';b.onclick=()=>void flush().then(()=>location.assign('../gestark-app.html#home')).catch(()=>{});actions.prepend(b);}}};}

// Explicit destination; Topdesk personal-data actions always target the sender privately.
const renderWhatsAppBase=renderDetail;
renderDetail=function(direction){
 renderWhatsAppBase(direction);
 const c=getCase();if(!c)return;
 const root=$('stage-root');if(!root)return;
 const group=groupClient(c);
 const privateButtons=root.querySelectorAll('[data-v4="ask-data"],[data-v4="open-chat"]');
 for(const b of privateButtons){
  b.textContent=b.matches('[data-v4="ask-data"]')?'Solicitar datos por WhatsApp privado':'Abrir chat privado del remitente';
  const parent=b.closest('.actions')||b.parentElement;
  if(parent&&!parent.previousElementSibling?.classList.contains('gs-wa-private')){
   const note=document.createElement('p');note.className='gs-wa-private';note.style.cssText='font-size:12px;color:#526b61;margin:8px 0;line-height:1.4';note.textContent=waMobile(c.phone)?'Destino privado: celular del remitente +'+waMobile(c.phone):'No hay un celular válido del remitente. No se abrirá WhatsApp.';parent.before(note);
  }
 }
 // V69.1 · aviso de recepción opcional en Registro de Oficina.
 if(!MOBILE&&!received(c)&&stage===0&&c.state!==3){
  const actions=document.createElement('div');actions.className='actions';
  const chat=document.createElement('button');chat.type='button';chat.className='action';chat.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" width="20" height="20" style="flex:none;fill:currentColor;stroke:none"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 2.3a10.7 10.7 0 1 1-5.8 19.7l-.4-.2-3.5.9.9-3.4-.3-.4A10.7 10.7 0 0 1 16 5.3Zm-4.2 5c-.4 0-.7.2-1 .5-.6.6-1 1.3-1 2.3 0 2.4 2.3 5.2 4.8 6.8 2.6 1.6 5.2 2 6.5.8.5-.4.8-1.4.8-1.8 0-.3-.2-.4-.6-.6l-2.7-1.3c-.4-.2-.6-.2-.8.2l-1 1.2c-.2.2-.4.2-.8 0-1.4-.7-2.7-1.8-3.5-3.2-.2-.3-.2-.5.1-.8l.7-.8c.2-.2.2-.4.1-.7l-1.1-2.5c-.1-.2-.3-.3-.5-.3Z"/></svg><span>Informar a cliente</span>';
  chat.addEventListener('click',()=>{const current=getCase();if(!ready||blocked||!current||current.id!==c.id||stage!==0||received(current)||current.state===3)return;const txt=`Hola, hemos registrado tu solicitud correspondiente a la orden de flete ${current.of}. Te mantendremos informado sobre su avance.\n\nStarken · Sucursal Chicureo`;openCaseWhatsApp(current,txt,true);});
  actions.append(chat);root.querySelector('.bottom-actions')?.before(actions);
 }
 if(!group)return;
 const buttons=root.querySelectorAll('[data-action="whatsapp"],[data-mobile="initial"],[data-mobile="chat"]');
 for(const b of buttons){
  if(b.matches('[data-mobile="chat"]'))b.textContent='Copiar nombre del grupo';
  else b.textContent=b.matches('[data-mobile="initial"]')?'Avisar registro al grupo':'Enviar WhatsApp al grupo';
  const parent=b.closest('.actions')||b.parentElement;
  if(parent&&!parent.previousElementSibling?.classList.contains('gs-wa-group')){const note=document.createElement('p');note.className='gs-wa-group';note.style.cssText='font-size:12px;color:#147755;margin:8px 0;line-height:1.4;font-weight:600';note.textContent='WhatsApp grupal · '+group+' · Selección manual en WhatsApp';parent.before(note);}
 }
};

/* Papelera administrativa · archivo reversible y auditoría transaccional. */
const TRASH_COL='gestark_gestiones_papelera_v1';
let trashUnsub=null,trashRows=new Map(),trashReady=false,trashError=false,trashBusy=false;
const trashStyle=document.createElement('style');
trashStyle.textContent=`
.gs-trash-open[hidden],.gs-trash-delete[hidden]{display:none!important}
.gs-trash-open,.gs-trash-delete{background:#fff;border:1px solid #d8e1e9;color:#50677a;font:inherit;font-size:12px;font-weight:650;min-height:36px;border-radius:8px;padding:7px 11px;white-space:nowrap}
.gs-trash-delete{color:#a33131;border-color:#ead1d1;flex:none;min-height:40px}
 .gs-trash-open{margin-top:6px}
.toolbar .tools .gs-trash-compact,.workspace.open .toolbar .tools .gs-trash-compact{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:0 0 auto;min-width:44px;min-height:36px;padding:5px 9px;margin:0;font-variant-numeric:tabular-nums}
.toolbar .tools .gs-trash-compact .icon{width:17px;height:17px;flex:none}
@media(max-width:540px){.toolbar .tools .gs-trash-compact,.workspace.open .toolbar .tools .gs-trash-compact{min-height:44px;padding:5px 8px}}
.gs-trash-dialog{width:min(92vw,560px);max-height:85dvh;overflow:auto;padding:20px;border:1px solid #d8e1e9;border-radius:14px;background:#fff;color:#243745}
.gs-trash-dialog::backdrop{background:#24374588}
.gs-trash-dialog h2{margin:0;font-size:20px}
.gs-trash-dialog p{font-size:13px;color:#607487;margin:8px 0}
.gs-trash-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #e3e8ee;overflow-wrap:anywhere}
.gs-trash-item strong,.gs-trash-item small{display:block}
.gs-trash-item small{color:#607487;font-size:12px}
.gs-trash-dialog button{border:1px solid #d8e1e9;background:#fff;color:#314e60;padding:9px 12px;min-height:42px;border-radius:8px;font:inherit;font-weight:650}
.gs-trash-dialog button:disabled{opacity:.5}
.gs-trash-dialog .gs-trash-restore{background:#e6f1eb;color:#176344;border-color:#c4dfcf}
.gs-trash-dialog footer{display:flex;justify-content:flex-end;padding-top:12px}
@media(max-width:540px){.gs-trash-delete{padding:7px 8px;font-size:11px;min-height:44px}.gs-trash-open{min-height:40px}.gs-trash-dialog{padding:15px}}
`;
document.head.append(trashStyle);
const trashOpen=document.createElement('button');
trashOpen.type='button';trashOpen.className='gs-trash-open';trashOpen.hidden=true;
if(MOBILE){document.querySelector('.toolbar').append(trashOpen);}else{trashOpen.classList.add('gs-trash-compact');trashOpen.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6m4-6v6"/></svg><span class="gs-trash-count">–</span>';document.querySelector('.toolbar .tools').append(trashOpen);}
const trashDelete=document.createElement('button');
trashDelete.type='button';trashDelete.className='gs-trash-delete';trashDelete.textContent='Eliminar';trashDelete.hidden=true;
$('close-panel').before(trashDelete);
const trashDialog=document.createElement('dialog');
trashDialog.className='gs-trash-dialog';
trashDialog.setAttribute('aria-label','Papelera de gestiones');
trashDialog.innerHTML='<h2>Papelera</h2><p>Solo administración. Las gestiones recuperadas vuelven a su estado anterior. No se eliminan clientes del directorio.</p><div class="gs-trash-status" role="status"></div><div class="gs-trash-items"></div><footer><button type="button" class="gs-trash-close">Cerrar</button></footer>';
document.body.append(trashDialog);
const trashStatus=trashDialog.querySelector('.gs-trash-status');
const trashClose=trashDialog.querySelector('.gs-trash-close');
trashClose.onclick=()=>{if(!trashBusy)trashDialog.close()};
trashDialog.addEventListener('cancel',e=>{if(trashBusy)e.preventDefault()});
const isTrashAdmin=()=>ready&&actor?.role==='admin';
const activeTrash=()=>[...trashRows.entries()].filter(([,v])=>v.deleted===true);
function trashButtons(){
 const allowed=isTrashAdmin();
 trashOpen.hidden=!allowed;
 trashOpen.disabled=!trashReady||trashBusy;
 const trashText=trashError?'Papelera · revisar reglas':trashReady?'Papelera ('+activeTrash().length+')':'Papelera · conectando';
 if(MOBILE){trashOpen.textContent=trashText;}else{trashOpen.querySelector('.gs-trash-count').textContent=trashError?'!':trashReady?String(activeTrash().length):'–';trashOpen.title=trashText;trashOpen.setAttribute('aria-label',trashText);}
 trashDelete.hidden=!allowed||!trashReady;
 trashDelete.disabled=trashBusy;
 trashClose.disabled=trashBusy;
}
function resetTrash(){
 trashUnsub?.();trashUnsub=null;trashRows.clear();trashReady=false;trashError=false;trashBusy=false;
 if(trashDialog.open)trashDialog.close();
 trashStatus.textContent='';trashDialog.querySelector('.gs-trash-items').replaceChildren();trashButtons();
}
function showTrashRows(){
 trashButtons();
 if(!trashDialog.open)return;
 const items=trashDialog.querySelector('.gs-trash-items');items.replaceChildren();
 const rows=activeTrash().sort((a,b)=>(b[1].actionAt?.toMillis?.()||0)-(a[1].actionAt?.toMillis?.()||0));
 if(!rows.length){const p=document.createElement('p');p.textContent=trashReady?'No hay gestiones eliminadas.':'Papelera no disponible.';items.append(p);}
 for(const [id,v] of rows){
  const c=v.original.data;
  const row=document.createElement('div');row.className='gs-trash-item';
  const info=document.createElement('div'),name=document.createElement('strong'),type=document.createElement('small'),meta=document.createElement('small');
  name.textContent='OF '+c.of+' · '+c.name;
  type.textContent=c.type+' · '+stateName(c);
  const when=v.actionAt?.toDate?.();
  const date=when?new Intl.DateTimeFormat('es-CL',{dateStyle:'short',timeStyle:'short',timeZone:'America/Santiago'}).format(when):'Fecha no disponible';
  meta.textContent='Eliminada: '+date+' · Usuario: '+(v.actionBy===actor?.uid?actor.username:v.actionBy);
  info.append(name,type,meta);
  const b=document.createElement('button');b.type='button';b.className='gs-trash-restore';b.textContent='Recuperar';b.disabled=trashBusy||!trashReady;
  b.onclick=()=>{if(confirm('¿Recuperar la OF '+c.of+' en su estado anterior?'))void changeTrash(id,true,v)};
  row.append(info,b);items.append(row);
 }
}
function startTrash(token){
 if(!isTrashAdmin()){trashButtons();return;}
 trashButtons();
 trashUnsub=F.onSnapshot(F.query(F.collection(db,TRASH_COL),F.where('deleted','==',true)),{includeMetadataChanges:true},s=>{
  if(token!==epoch||s.metadata.fromCache||s.metadata.hasPendingWrites)return;
  trashConfirmSeq++;trashRows=new Map(s.docs.map(d=>[d.id,d.data()]));trashReady=true;trashError=false;showTrashRows();
 },e=>{if(token!==epoch)return;console.warn('Gestark papelera',e);trashRows.clear();trashReady=false;trashError=true;trashStatus.textContent='No pudimos abrir la papelera. Revisa la conexión o consulta al administrador.';showTrashRows();});
}
trashOpen.onclick=()=>{if(!isTrashAdmin()||!trashReady||trashBusy)return;trashStatus.textContent='';trashDialog.showModal();showTrashRows()};
trashDelete.onclick=()=>{
 const c=getCase();if(!c||finalizing||!isTrashAdmin()||!trashReady||trashBusy||blocked)return;
 if(confirm('¿Eliminar la gestión OF '+c.of+'? Se moverá a la papelera de Oficina y Móvil.'))void changeTrash(String(c.id),false,null);
};
// No volver a leer dos colecciones completas si los listeners existentes
// ya confirmaron y aplicaron el resultado de la transacción.
function confirmedTrashResult({id,restoring,expected,rev,uid,liveBefore,trashBefore,liveAfter,trashAfter,liveRows,archiveRows,ready}){
 if(!ready||liveAfter<=liveBefore||trashAfter<=trashBefore)return false;
 const live=liveRows.get(id),archived=archiveRows.get(id);
 if(restoring){
  const originalRev=expected?.original?.revision;
  return Number.isSafeInteger(originalRev)&&Number.isSafeInteger(live?.revision)&&live.revision>originalRev&&!archiveRows.has(id);
 }
 return !liveRows.has(id)&&archived?.deleted===true&&archived.actionBy===uid&&Number.isSafeInteger(rev)&&archived.original?.revision===rev&&!!archived.actionAt;
}
async function changeTrash(id,restoring,expected){
 if(!isTrashAdmin()||!trashReady||trashBusy||blocked||finalizing)return;
 const token=epoch,identity=actor;
 trashBusy=true;shell.inert=true;trashStatus.textContent='Guardando…';showTrashRows();
 let committed=false;
 try{
  await flush();
  if(epoch!==token||!isTrashAdmin()||blocked)throw Error('Sesión cambió');
  const rev=known.get(id)?.revision;
  const liveBefore=liveConfirmSeq,trashBefore=trashConfirmSeq;
  const live=F.doc(db,COL,id),archive=F.doc(db,TRASH_COL,id);
  await F.runTransaction(db,async tx=>{
   if(epoch!==token||!isTrashAdmin())throw Error('Sesión cambió');
   const [l,t]=await Promise.all([tx.get(live),tx.get(archive)]);
   const previous=t.exists()?t.data():null;
   const history=previous?[...previous.history,{deleted:previous.deleted,by:previous.actionBy,at:previous.actionAt}]:[];
   const action={deleted:!restoring,actionBy:identity.uid,actionAt:F.serverTimestamp(),history};
   if(restoring){
    if(l.exists()||!previous?.deleted||!previous.actionAt?.isEqual?.(expected?.actionAt))throw Error('La gestión cambió en otro dispositivo');
    const original=previous.original;
    tx.set(live,{data:original.data,revision:original.revision+1,createdBy:original.createdBy,updatedBy:identity.uid,updatedAt:F.serverTimestamp()});
    tx.set(archive,{...action,original});
   }else{
    if(!l.exists()||l.data().revision!==rev||previous?.deleted)throw Error('La gestión cambió en otro dispositivo');
    tx.set(archive,{...action,original:l.data()});tx.delete(live);
   }
  });
  committed=true;
  if(epoch!==token)return;
  const isConfirmed=()=>confirmedTrashResult({id,restoring,expected,rev,uid:identity.uid,liveBefore,trashBefore,liveAfter:liveConfirmSeq,trashAfter:trashConfirmSeq,liveRows:known,archiveRows:trashRows,ready:ready&&!blocked&&trashReady&&!trashError&&!remote&&!saving&&!pendingChanges().length});
  const alreadyConfirmed=await waitForListenerConfirmation(isConfirmed,()=>epoch===token&&ready&&!blocked&&isTrashAdmin());
  if(epoch!==token)return;
  if(!alreadyConfirmed){
   const [liveSnap,archiveSnap]=await Promise.all([F.getDocsFromServer(F.collection(db,COL)),F.getDocsFromServer(F.query(F.collection(db,TRASH_COL),F.where('deleted','==',true)))]);
   if(epoch!==token)return;
   remote=snapshotCases(liveSnap);reconcile();
   trashRows=new Map(archiveSnap.docs.map(d=>[d.id,d.data()]));
  }
  if(!restoring&&String(selected)===id)closePanel();
  const msg=restoring?'Gestión recuperada.':'Gestión movida a la papelera.';
  trashStatus.textContent=msg;toast(msg);
 }catch(e){
  console.error('Gestark papelera',e);
  if(epoch!==token)return;
  const msg=committed?'Operación guardada. Recarga para actualizar la bandeja.':'No se confirmó la operación. Revisa la conexión, los permisos o posibles cambios simultáneos.';
  trashStatus.textContent=msg;toast(msg);
  if(committed){trashReady=false;trashError=true;blocked=true;setLocked('Operación confirmada. Vuelve a cargar la bandeja para ver los cambios.');}
 }finally{
  if(epoch===token){trashBusy=false;if(ready&&!blocked)shell.inert=false;showTrashRows();}
 }
}
function snapshotCases(s){return new Map(s.docs.map(d=>[d.id,{data:cleanCase(d.data().data),revision:d.data().revision}]));}


/* Reapertura auditable: sin modificar Topdesk ni la cola de anulaciones. */
function reopenedReplacement(c){return replacement(c)&&c.history?.some(x=>x.from===x.to&&String(x.actions).startsWith('Reapertura: '));}
function reopenData(c,reason,identity,at){
 if(c.state!==3||!reason.trim()||reason.trim().length>300||(c.history||[]).length>=100)throw Error('Motivo inválido o límite de historial alcanzado.');
 const next=structuredClone(c);next.history=[...(c.history||[]),{from:c.type,to:c.type,at,actor:identity.username,actions:'Reapertura: '+reason.trim()+'\n\nEstado anterior:\n'+snapshot(c)}];
 if(replacement(c)){next.state=2;next.verified=false;}else{delete next.noahOmitted;next.state=0;next.managed=false;next.notified=false;next.verified=false;if(received(c))next.ticketClosed=false;}
 return next;
}
let reopenBusy=false;
async function reopenCase(c){
 if(reopenBusy||finalizing||!ready||blocked||c.state!==3)return;
 const raw=prompt('Motivo de reapertura (obligatorio, máximo 300 caracteres):');if(raw===null)return;const reason=raw.trim();if(!reason||reason.length>300){toast('Ingresa un motivo válido de hasta 300 caracteres.');return;}
 if(!confirm('¿Reabrir la gestión '+c.of+'? Se conservará el historial. No se reabrirá el ticket Topdesk ni se modificarán anulaciones.'+(replacement(c)?'\nEl reemplazo se reabre solo para verificarlo nuevamente.':'')))return;
 reopenBusy=true;finalizing=true;const token=epoch,identity=actor,id=String(c.id);try{
 await flush();if(epoch!==token||!ready||blocked)throw Error('Sesión cambió');const base=known.get(id);if(!base||base.data.state!==3)throw Error('La gestión ya cambió.');
 const ref=F.doc(db,COL,id);const result=await F.runTransaction(db,async tx=>{if(epoch!==token||!ready||blocked)throw Error('Sesión cambió');const snap=await tx.get(ref);if(!snap.exists()||snap.data().revision!==base.revision||snap.data().data.state!==3)throw Error('La gestión cambió en otro dispositivo.');const old=snap.data();const data=cleanCase(reopenData(old.data,reason,identity,Date.now()));const revision=old.revision+1;tx.set(ref,{data,revision,createdBy:old.createdBy,updatedBy:identity.uid,updatedAt:F.serverTimestamp()});return {data,revision};});
 if(epoch!==token||!ready||blocked)return;known.set(id,result);cases=cases.map(x=>String(x.id)===id?structuredClone(result.data):x);if(snapshotBehindKnown(known,remote))remote=null;finalizing=false;showView('pending');selectCase(result.data.id);toast('Gestión reabierta correctamente.');context();
 }catch(e){if(epoch===token&&ready&&!blocked)toast(e.code==='permission-denied'?'No tienes permiso para reabrir este expediente. No hubo cambios.':e.code?'No pudimos reabrir. Revisa la conexión y el estado del expediente.':e.message||'No se pudo reabrir.');}finally{reopenBusy=false;finalizing=false;}
}
const renderReopenBase=renderDetail;
renderDetail=function(direction){renderReopenBase(direction);const c=getCase();if(!c||!ready||blocked)return;
 const root=$('stage-root');if(c.state===3){const b=document.createElement('button');b.className='action';b.type='button';b.textContent='↶ Reabrir gestión';b.addEventListener('click',()=>void reopenCase(c));root.querySelector('.bottom-actions')?.before(b);}
 // An already finalized replacement retains its OF pair and cancellation record.
 if(c.state!==3&&reopenedReplacement(c)&&stage<phaseCount(c)-1){for(const el of root.querySelectorAll('input,textarea,select,button:not([data-action="prev"]):not([data-action="next"]):not([data-v4="r-back"]):not([data-v4="r-next"]):not([data-v4="r-save"]):not([data-action="toggle-acc"])'))el.disabled=true;const note=document.createElement('p');note.className='notice';note.textContent='Reemplazo reabierto solo para verificar el resultado. Las acciones originales y la anulación se conservan.';root.prepend(note);}
};

/* Gestión Noah: acción explícita, restringida a AGCH y dos flujos habituales.
 * Nunca confirma WhatsApp ni correo. El registro se confirma antes de cerrar el panel.
 */
function canNoahOmit(c){
 return !MOBILE&&ready&&!blocked&&actor?.username==='AGCH'&&c&&c.state===1&&stage===2
   &&optionalMail(c)&&!received(c)&&!c.notified&&canNotifyAdvance(c)
   &&(c.history||[]).length<100;
}
const renderNoahBase=renderDetail;
renderDetail=function(direction){
 renderNoahBase(direction);
 const c=getCase(), root=$('stage-root');
 if(!c||!root||!ready||blocked)return;
 if(c.noahOmitted===true){
   const n=document.createElement('p');n.className='notice';
   n.textContent='Gestión Noah: comunicación omitida; cliente no notificado.';
   root.prepend(n);
 }
 if(!canNoahOmit(c))return;
 const box=document.createElement('div');box.className='white';
 const label=document.createElement('label');label.className='check';
 const check=document.createElement('input');check.type='checkbox';
 label.append(check,document.createTextNode(' Gestión Noah'));
 const note=document.createElement('p');note.className='hint';
 note.textContent='Omitir el aviso al cliente y pasar a Por cerrar. No registra un mensaje como enviado.';
 const go=document.createElement('button');go.className='action';go.type='button';go.textContent='Guardar omisión y pasar a Por cerrar';go.disabled=true;
 check.addEventListener('change',()=>{go.disabled=!check.checked;});
 go.addEventListener('click',async()=>{
   if(!check.checked||go.disabled||!canNoahOmit(c)||getCase()!==c)return;
   go.disabled=true;check.disabled=true;
   try{
     await flush();
     const current=getCase();
     if(!current||current.id!==c.id||!canNoahOmit(current)){toast('La gestión cambió. Revisa el expediente.');return;}
     current.history=[...(current.history||[]),{from:current.type,to:current.type,at:Date.now(),actor:'AGCH',actions:'Gestión Noah: comunicación omitida; cliente no notificado.'}];
     current.noahOmitted=true;current.state=2;current.verified=false;
     await flush();
     if(ready&&!blocked){closePanel();toast('Gestión Noah guardada · Por cerrar.');}
   }catch(e){console.error('Gestión Noah',e);}
 });
 box.append(label,note,go);root.querySelector('.bottom-actions')?.before(box);
};

const novaListBase=renderList;renderList=function(){const result=novaListBase();refreshIncidents();novaOfficeRefresh();return result;};
if(window.GestarkOfficeMotion){const motionDetailBase=renderDetail;renderDetail=function(direction){const result=motionDetailBase(direction);officeMotionRefresh();return result;};window.addEventListener('offline',()=>{officeMotionConfirmed=null;officeMotionRefresh()});}
(async()=>{try{const [appSDK,a,f]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);A=a;F=f;const {enabled,...cfg}=window.GestarkFirebaseConfig||{};if(!enabled)throw Error('Configuración no disponible');const app=appSDK.getApps()[0]||appSDK.initializeApp(cfg);auth=A.getAuth(app);db=F.getFirestore(app);overlay.querySelector('form').onsubmit=async e=>{e.preventDefault();const button=e.currentTarget.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;try{$('gs-access-msg').textContent='Comprobando…';await A.setPersistence(auth,A.browserLocalPersistence);await A.signInWithEmailAndPassword(auth,$('gs-email').value.trim(),$('gs-password').value);$('gs-password').value='';}catch{$('gs-access-msg').textContent='No fue posible iniciar sesión. Revisa tus credenciales y la conexión.';}finally{button.disabled=false}};
A.onAuthStateChanged(auth,async u=>{const token=++epoch;profileUnsub?.();profileUnsub=null;saveErrorOverlay?.remove();saveErrorOverlay=null;flushTask=null;saving=false;finalizing=false;$('stage-root').inert=false;$('stage-root').removeAttribute('aria-busy');novaOfficeClear();unsub?.();unsub=null;actor=null;ready=false;blocked=false;resetTrash();clearTimeout(dirtyTimer);cases=[];known.clear();directory=[];directoryLoading=null;directoryState='idle';predictors.forEach(p=>p.reset());remote=null;closePanel();setLocked(u?'Verificando autorización…':'Inicia sesión con tu cuenta de Gestark.',!u);if(!u)return;watchAccess();try{const snap=await F.getDocFromServer(F.doc(db,'authorized_users',u.uid));const p=snap.data();if(!allowedGestionesProfile(p))throw Error('Cuenta no autorizada');if(token!==epoch)return;actor={uid:u.uid,username:p.username,role:p.role};const identity=actor;$('gs-access-msg').textContent='Cargando gestiones…';
const revoke=()=>{if(epoch!==token)return;++epoch;profileUnsub?.();profileUnsub=null;unsub?.();unsub=null;clearTimeout(dirtyTimer);ready=false;blocked=true;flushTask=null;saving=false;finalizing=false;actor=null;known.clear();cases=[];remote=null;directory=[];directoryLoading=null;directoryState='idle';resetTrash();predictors.forEach(p=>p.reset());saveErrorOverlay?.remove();saveErrorOverlay=null;$('stage-root').replaceChildren();$('stage-root').inert=false;$('stage-root').removeAttribute('aria-busy');$('detail-title').replaceChildren();closePanel();setLocked('Tu acceso a Gestiones cambió. Vuelve a Gestark e inicia sesión nuevamente.');};
profileUnsub=F.onSnapshot(F.doc(db,'authorized_users',u.uid),{includeMetadataChanges:true},s=>{if(epoch!==token||s.metadata.fromCache||s.metadata.hasPendingWrites)return;if(!sameGestionesProfile(s.data(),identity))revoke();},()=>revoke());document.querySelector('.avatar').textContent=p.username;let first=true;unsub=F.onSnapshot(F.collection(db,COL),{includeMetadataChanges:true},s=>{if(token!==epoch)return;if(s.metadata.fromCache||s.metadata.hasPendingWrites){novaOfficeConfirmed=null;officeMotionConfirmed=null;novaOfficeRefresh();return;}liveConfirmSeq++;const map=snapshotCases(s);novaOfficeSnapshot(s);if(first){first=false;known=map;cases=[...map.values()].map(x=>structuredClone(x.data)).sort((a,b)=>b.createdAt-a.createdAt);ready=true;clearTimeout(accessTimer);retryAccess.hidden=true;shell.inert=false;shell.style.visibility='visible';overlay.hidden=true;setStatus('');renderList();stopCancellation?.();stopCancellation=GestarkOperations.mountCancellation({F,db,actor,container:shell,control:cancelControl,count:cancelControl.querySelector('b'),active:()=>epoch===token&&ready&&!blocked});startTrash(token);startInbox();if(quick){$('new-case').click()}}else{remote=map;reconcile();novaOfficeRefresh();}},e=>{if(token!==epoch)return;console.error(e);revoke();});}catch(e){if(token===epoch)setLocked('Cuenta no autorizada o sin conexión. Vuelve a Gestark e inicia sesión.');}});
}catch(e){console.error(e);setLocked('No pudimos abrir Gestiones. Revisa tu conexión.');}})();
