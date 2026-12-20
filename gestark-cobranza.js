/* Gestark Cobranza V59: interfaz, importación y auditoría Firebase. */
(function browserCobranza(){
'use strict';
function reasonFor(e){
 if(e?.code==='permission-denied')return 'Tu cuenta no tiene permiso para esta acción.';
 return e?.code||e instanceof TypeError?'No se pudo confirmar la operación. Revisa la conexión y los datos antes de reintentar.':e.message;
}
const core=window.GestarkCobranzaCore,SDK='https://www.gstatic.com/firebasejs/12.11.0/';
const LEDGER='gestark_cobranza_meses_v1',AUDIT='gestark_cobranza_revision_v1',MARK='gestark_cobranza_marcas_v1',EVENT='gestark_cobranza_solicitudes_v1';
const $=id=>document.getElementById(id),el=(t,v,cl)=>{const e=document.createElement(t);if(v!==undefined)e.textContent=String(v);if(cl)e.className=cl;return e;};
const fmt=t=>new Intl.DateTimeFormat('es-CL',{dateStyle:'short',timeStyle:'short',timeZone:'America/Santiago'}).format(new Date(t));
const groupNames=new Set(['moda chic','camperiza','gabriela chandia','tio usa','tío usa']);
let identity,fs,db,auth,ledgers={},marks={},ledgerOnline=false,markOnline=false,busy=false,unsubs=[],preview=null,initialized=false,clock=null,renderSeq=0,pendingDraft=null,localFeedback=null;
const active=()=>!!identity&&window.GestarkAuth?.getUser?.()?.uid===identity.uid&&auth?.currentUser?.uid===identity.uid;
const mayResolve=()=>active()&&identity.role==='admin';
const mayImport=()=>active()&&(identity.role==='admin'||identity.username==='AGCH');
const status=(s,err=false)=>{$('status').textContent=s;$('status').className=err?'warning':'muted';};
function stop(){$('technical-box').open=false;$('technical-box').hidden=true;$('import-box').open=false;$('resolve-box').open=false;$('coverage').textContent='';$('last-sync').textContent='';clearResolution();$('resolve-box').hidden=true;renderSeq++;pendingDraft=null;localFeedback=null;identity=null;ledgers={};marks={};ledgerOnline=markOnline=false;for(const u of unsubs)u();unsubs=[];clearInterval(clock);$('customers').replaceChildren();$('history-list').replaceChildren();$('issues').replaceChildren();$('classified-list').replaceChildren();$('classified-box').hidden=true;$('month-inputs').replaceChildren();$('search').value='';$('charge-state').value='all';$('charge-info').textContent='';$('complete').checked=false;clearPreview();$('workspace').hidden=true;initialized=false;}
async function hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');}
function decode(d){
 const x=d.data();if(x.month!==d.id||!Number.isSafeInteger(x.revision)||x.revision<1||typeof x.payload!=='string'||!x.updatedAt?.toMillis)throw Error('Registro de Cobranza inválido.');
 return {...JSON.parse(x.payload),revision:x.revision,reviewedAt:x.updatedAt.toMillis(),resolution:x.resolution||''};
}
function decodeAll(s){const out={};for(const d of s.docs)out[d.id]=decode(d);return out;}
function freshness(data,now=Date.now()){
 const ms=core.months(new Date(now));
 return ms.every(m=>{const t=data[m]?.reviewedAt;return Number.isFinite(t)&&now-t>=-60000&&now-t<=45*60000;});
}
const ref=(col,id)=>fs.doc(db,col,id);
const coll=col=>fs.collection(db,col);
async function readServer(){if(!active())throw Error('Sesión finalizada.');const s=await fs.getDocsFromServer(coll(LEDGER));if(!active())throw Error('Sesión finalizada.');return decodeAll(s);}
function markId(g){return hash(g.key)}
function signature(g){return hash(g.signature)}
function eligibleMonths(data,now=Date.now()){return [...new Set([...core.months(new Date(now)),...Object.entries(data).filter(([m,v])=>v.reviewNote&&v.resolution&&Number.isFinite(v.reviewedAt)&&now-v.reviewedAt>=-60000&&now-v.reviewedAt<=45*60000).map(([m])=>m)])];}
function isReady(){return active()&&ledgerOnline&&markOnline&&freshness(ledgers);}
async function render(){
 const seq=++renderSeq;
 if(!active())return;
 try{
 const ms=core.months(),result=core.summarize(ledgers,eligibleMonths(ledgers)),ready=isReady();
 const fold=s=>core.nameKey(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const filter=fold($('search').value).split(/\s+/).filter(Boolean),scope=$('charge-state').value,g=result.groups;
 const total=g.reduce((s,r)=>s+r.total,0);if(!Number.isSafeInteger(total))throw Error('Total fuera de rango.');
 $('total').textContent=Object.keys(ledgers).length?core.money(total):'—';
 $('count').textContent=g.length+(g.length===1?' cliente pendiente':' clientes pendientes')+(g.some(r=>r.blocked)?' · '+g.filter(r=>r.blocked).length+' requieren revisión':'');
 $('coverage').textContent=ms.map(m=>m+': '+(ledgers[m]?.reviewedAt?fmt(ledgers[m].reviewedAt)+' · fila '+ledgers[m].lastRow:'Sin revisión confirmada')).join('\n');
 const times=ms.map(m=>ledgers[m]?.reviewedAt);
 $('last-sync').textContent=times.every(Number.isFinite)?'Última conciliación: '+fmt(Math.min(...times)):'Sin conciliación completa';
 $('stale').hidden=ready;$('stale').textContent='Saldo sin actualización confirmada. Cobro no disponible hasta la próxima conciliación.';
 if(result.issues.length)$('count').textContent+=' · saldo no definitivo: existen incidencias';
 const templateList=document.createDocumentFragment();let templateCount=0,duplicateCount=0,internalCount=0;
 for(const [month,ledger] of Object.entries(ledgers)){
  internalCount+=(ledger.internalAdjustments||[]).length;
  for(const t of ledger.templates||[]){templateCount++;templateList.append(el('li',month+' · fila '+t.row+' · '+t.client+' · '+t.reason));}
  for(const d of ledger.paidDuplicates||[]){duplicateCount++;templateList.append(el('li',month+' · '+d.client+' · filas '+d.rows.join(', ')+' · coincidencias pagadas conservadas'));}
 }
 $('classified-box').hidden=!templateCount&&!duplicateCount&&!internalCount;
 $('classified-title').textContent='Registros informativos · '+templateCount+' plantillas · '+duplicateCount+' pares/grupos pagados · '+internalCount+' ajustes internos excluidos';
 if(internalCount)templateList.append(el('li',internalCount+' ajustes internos excluidos de Cobranza; evidencia conservada en revisión.'));
 $('classified-list').replaceChildren(templateList);
 const issues=[...result.issues];for(const q of g.filter(x=>x.blocked&&x.items.some(r=>!eligibleMonths(ledgers).includes(r.month))))issues.push({month:'Histórico',client:q.client,reason:'Fuera de la ventana mensual; requiere revisión específica'});
 $('issues-box').hidden=!issues.length;$('issues-title').textContent='Requieren revisión · '+issues.length;
 const issueList=document.createDocumentFragment();for(const i of issues)issueList.append(el('li',[i.month,i.row?'fila '+i.row:'',i.client||'Sin cliente',i.reason,i.evidence?JSON.stringify(i.evidence):''].filter(Boolean).join(' · ')));
 const fragment=document.createDocumentFragment();
 for(const q of g.filter(x=>filter.every(term=>fold(x.client).includes(term)))){
  const id=await markId(q),sig=await signature(q);if(seq!==renderSeq||!active())return;
  const marked=marks[id]?.signature===sig;
  if(scope!=='all'&&scope!==(q.blocked?'review':marked?'marked':'open'))continue;
  const card=el('article'),top=el('div',undefined,'line');top.append(el('strong',q.client,'customer'),el('strong',core.money(q.total)));card.append(top);
  const badge=el('span',q.blocked?'Revisión necesaria':marked?'Cobrado':'Por cobrar','tag '+(q.blocked?'block':marked?'ok':'wait'));card.append(badge);
  if(marked)card.append(el('p','Solicitud iniciada '+(marks[id].at?.toMillis?fmt(marks[id].at.toMillis()):'')+' · '+marks[id].username,'muted'));
  if(!marked&&marks[id])card.append(el('p','Saldo actualizado desde el último cobro.','muted'));
  const detail=el('details');detail.append(el('summary',q.items.length+' cargo(s) pendientes'));for(const item of q.items){const line=el('div',undefined,'line row');line.append(el('span',item.date.replace(/^(\d{4})-(\d{2})-(\d{2})(?:\.\.(\d{2}))?$/,(v,y,m,d,b)=>d+(b?' y '+b:'')+'/'+m+'/'+y),'muted'),el('strong',core.money(item.amount)));detail.append(line);}card.append(detail);
  if(q.blocked)card.append(el('p','Saldo registrado, no apto para solicitar cobro automático.','warning'));
  const actions=el('div',undefined,'actions'),wa=el('button',marked?'Volver a cobrar':'Cobrar por WhatsApp'),copy=el('button','Copiar mensaje','secondary');wa.type=copy.type='button';wa.disabled=copy.disabled=!ready||q.blocked||busy||(identity?.deniedPermissions||[]).includes('cobranzaMarcar');wa.addEventListener('click',()=>void collect(q,false));copy.addEventListener('click',()=>void collect(q,true));actions.append(wa,copy);card.append(actions);
  if(localFeedback?.key===q.key)card.append(el('p',localFeedback.text,localFeedback.error?'warning':'muted'));
  if(pendingDraft?.key===q.key){
   const draft=pendingDraft;
   const note=el('p',draft.manual?'No hay teléfono individual verificado. Selecciona exclusivamente la conversación correcta.':'Destino verificado. Pulsa para abrir WhatsApp.','muted');card.append(note);
   const open=el('button','Abrir WhatsApp ahora');open.type='button';open.disabled=!ready||busy||q.blocked||q.signature!==draft.signature||Date.now()>draft.expires;
   open.addEventListener('click',()=>void openPrepared(draft));card.append(open);
   const cancel=el('button','Cancelar','secondary');cancel.type='button';cancel.addEventListener('click',()=>{pendingDraft=null;localFeedback=null;void render()});card.append(cancel);
  }
  fragment.append(card);
 }
 if(seq!==renderSeq||!active())return;
 $('charge-info').textContent=filter.length||scope!=='all'?fragment.childNodes.length+' de '+g.length+' clientes. El total superior incluye todos los estados.':'';
 if(!fragment.childNodes.length)fragment.append(el('p',!Object.keys(ledgers).length?'Todavía no hay una revisión válida.':g.length?'Sin coincidencias. Revisa la búsqueda o el estado.':'No hay cargos pendientes registrados.','muted'));
 if(seq!==renderSeq||!active())return;
 $('customers').replaceChildren(fragment);$('issues').replaceChildren(issueList);
 }catch(e){$('customers').replaceChildren();$('total').textContent='—';status('Cobranza bloqueada: '+reasonFor(e),true);}
}
function feedback(key,text,error=false){localFeedback={key,text,error};status(text,error);}
async function persistMark(draft){
 if(!active()||identity.uid!==draft.uid)throw Error('Sesión finalizada.');
 const event=fs.doc(coll(EVENT)),data={signature:draft.sig,at:fs.serverTimestamp(),uid:identity.uid,username:identity.username,amount:draft.total,mode:draft.manual?'manual':'direct',eventId:event.id};
 const batch=fs.writeBatch(db);batch.set(ref(MARK,draft.id),data);batch.set(event,{...data,clientKey:draft.id});await batch.commit();
}
async function openPrepared(draft){
 if(busy||!isReady()||pendingDraft!==draft||!active()||identity.uid!==draft.uid||Date.now()>draft.expires){feedback(draft.key,'Preparación vencida. Pulsa Cobrar nuevamente.',true);pendingDraft=null;void render();return;}
 const q=core.summarize(ledgers,eligibleMonths(ledgers)).groups.find(x=>x.key===draft.key);
 if(!q||q.blocked||q.signature!==draft.signature){pendingDraft=null;feedback(draft.key,'Saldo actualizado. Prepara un nuevo cobro.',true);void render();return;}
 // Un gesto real del usuario, sin espera asíncrona previa. Si falla, no marcar.
 const helper=window.GestarkWhatsApp;
 let tab=null,opened=false;
 try{if(helper?.device()!=='desktop'&&helper?.openDirect){opened=helper.openDirect(draft.url,true,()=>active()&&identity.uid===draft.uid&&Date.now()<=draft.expires);}else{tab=helper?.reserve('Abriendo WhatsApp…');opened=!!tab&&helper.launch(tab,draft.url);}}catch{}
 if(!opened){try{tab?.close()}catch{}feedback(draft.key,'El navegador bloqueó WhatsApp. Permite ventanas emergentes para Gestark y vuelve a pulsar Abrir WhatsApp ahora.',true);void render();return;}
 pendingDraft=null;busy=true;feedback(draft.key,'WhatsApp preparado. Guardando marca…');void render();
 try{await persistMark(draft);feedback(draft.key,'Cobrado: solicitud iniciada. No confirma envío ni pago.');}
 catch(e){feedback(draft.key,'WhatsApp preparado, pero no se guardó la marca: '+reasonFor(e),true);}
 finally{busy=false;void render();}
}
async function collect(original,copyOnly){
 if(busy||!isReady()||original.blocked)return;
 const helper=window.GestarkWhatsApp;
 // Reservar pestaña para destino directo, sin diálogos confirm() tras la consulta.
 let tab=null,launched=false;
 pendingDraft=null;localFeedback=null;
 if(!copyOnly&&helper?.device()==='desktop')try{tab=helper?.reserve('Verificando saldo vigente…')||null;}catch{}
 busy=true;feedback(original.key,'Verificando saldo vigente…');void render();
 try{
  const fresh=await readServer(),q=core.summarize(fresh,eligibleMonths(fresh)).groups.find(x=>x.key===original.key);
  if(!freshness(fresh)||!q||q.blocked||q.signature!==original.signature)throw Error('El saldo cambió o no está actualizado. Revisa el listado.');
  const message=core.message(q);
  if(copyOnly){if(!active())throw Error('Sesión finalizada.');await navigator.clipboard.writeText(message);feedback(q.key,'Mensaje copiado. No se marcó como Cobrado.');return;}
  let phone='',manual=false;
  if(!groupNames.has(q.key)){
   const directory=await fs.getDocsFromServer(coll('gestark_directorio_clientes_v1'));
   const found=core.phoneFor(directory.docs.map(d=>d.data()),q.client);
   if(found.ambiguous)throw Error('Hay más de un contacto posible. Verifica el destinatario o copia el mensaje.');
   phone=found.phone;manual=!phone;
  }else manual=true;
  if(!active())throw Error('Sesión finalizada.');
  const id=await markId(q),sig=await signature(q);
  const latest=await readServer(),again=core.summarize(latest,eligibleMonths(latest)).groups.find(x=>x.key===q.key);
  if(!active()||!freshness(latest)||!again||again.blocked||again.signature!==q.signature)throw Error('Saldo actualizado durante la preparación. Vuelve a cobrar.');
  const url='https://wa.me/'+phone+'?text='+encodeURIComponent(message);
  if(url.length>8000)throw Error('El detalle es demasiado largo para el enlace. Utiliza Copiar mensaje.');
  const draft={key:q.key,signature:q.signature,id,sig,total:q.total,manual,url,uid:identity.uid,expires:Date.now()+60000};
  if(manual||!tab||!helper?.launch(tab,url)){
   pendingDraft=draft;feedback(q.key,manual?'Mensaje preparado. Confirma la apertura con el botón inferior.':'Mensaje preparado. Pulsa Abrir WhatsApp ahora.');return;
  }
  launched=true;await persistMark(draft);
  feedback(q.key,'Cobrado: solicitud iniciada. No confirma envío ni pago.');
 }catch(e){feedback(original.key,(launched?'WhatsApp preparado, pero la marca no se guardó: ':'')+reasonFor(e),true);}
 finally{if(!launched)try{tab?.close()}catch{}busy=false;void render();}
}
const HEADER='fila\tfecha\tcliente\tmonto\tpagado';
function buildInputs(){
 const box=$('month-inputs');box.replaceChildren();
 for(const m of core.months()){
  const f=el('fieldset');f.append(el('legend',m));
  const label=el('label','Última fila revisada');label.htmlFor='last-'+m;
  const n=el('input');n.type='number';n.min='1';n.max='100000';n.required=true;n.id='last-'+m;
  const dataLabel=el('label','Filas de Chicureo (TSV)');dataLabel.htmlFor='data-'+m;
  const t=el('textarea');t.id='data-'+m;t.required=true;t.spellcheck=false;t.value=HEADER+'\n';
  f.append(label,n,dataLabel,t);box.append(f);
 }
}
let resolutionPreview=null;
function clearResolution(){resolutionPreview=null;$('resolve-save').disabled=true;$('resolve-result').textContent='';}
function resolutionInputs(){
 if(!mayResolve()||!$('resolve-confirm').checked)throw Error('Solo administrador; confirma la revisión completa de la fuente.');
 const month=$('resolve-month').value, note=$('resolve-note').value.trim();
 return {month,note,confirmAdjustments:$('resolve-adjustments').checked,obs:core.parse(month,$('resolve-data').value,Number($('resolve-last').value))};
}
async function validateResolution(){
 clearResolution();if(busy)return;busy=true;
 try{
  const o=resolutionInputs(), data=await readServer(),prior=data[o.month],next=core.resolve(o.month,prior,o.obs,o.note,o.confirmAdjustments);
  resolutionPreview={inputs:JSON.stringify(o),revision:prior.revision};
  $('resolve-result').textContent='Revisión administrativa válida. '+next.records.filter(r=>r.status==='no').length+' cargos pendientes conservados; '+next.issues.length+' incidencias. Guarda solo si verificaste la fuente.';
  $('resolve-save').disabled=false;
 }catch(e){$('resolve-result').textContent=reasonFor(e);}finally{busy=false;void render();}
}
async function saveResolution(e){
 e.preventDefault();if(busy||!mayResolve()||!resolutionPreview)return;
 busy=true;$('resolve-save').disabled=true;
 try{
  const o=resolutionInputs(),expected=resolutionPreview,user={uid:identity.uid,username:identity.username};
  if(JSON.stringify(o)!==expected.inputs)throw Error('Los datos cambiaron. Valida nuevamente.');
  await fs.runTransaction(db,async tx=>{
   if(!mayResolve()||identity.uid!==user.uid)throw Error('Sesión finalizada.');
   const p=ref(LEDGER,o.month),snap=await tx.get(p);
   if(!snap.exists()||snap.data().revision!==expected.revision)throw Error('Otra revisión fue guardada. Valida nuevamente.');
   const before=decode(snap),next=core.resolve(o.month,before,o.obs,o.note,o.confirmAdjustments),payload=JSON.stringify(next);
   if(new TextEncoder().encode(payload).length>450000)throw Error('Mes supera límite seguro.');
   const revision=before.revision+1,auditId=o.month+'_'+revision,changed=snap.data().payload!==payload;
   const common={month:o.month,revision,updatedAt:fs.serverTimestamp(),uid:user.uid,username:user.username,resolution:o.note};
   tx.set(p,{...common,payload,auditId});
   tx.set(ref(AUDIT,auditId),{...common,payload:changed?payload:'',changed});
  });
  clearResolution();$('resolve-confirm').checked=false;$('resolve-adjustments').checked=false;$('resolve-result').textContent='Revisión administrativa guardada con auditoría.';
 }catch(e){clearResolution();$('resolve-result').textContent='No se guardó: '+reasonFor(e);}finally{busy=false;void render();}
}
function clearPreview(){preview=null;$('save-btn').disabled=true;$('preview').textContent='';}
function observations(){
 if(!mayImport()||!$('complete').checked)throw Error('Confirma la cobertura completa de ambas hojas.');
 return core.months().map(m=>({month:m,obs:core.parse(m,$('data-'+m).value,Number($('last-'+m).value))}));
}
async function validate(){
 clearPreview();if(busy)return;busy=true;
 try{
  const o=observations(),data=await readServer(),next={...data};
  for(const x of o)next[x.month]=core.reconcile(x.month,data[x.month],x.obs);
  const sum=core.summarize(next,core.months()),total=sum.groups.reduce((a,g)=>a+g.total,0);
  preview={inputs:JSON.stringify(o),versions:o.map(x=>data[x.month]?.revision||0)};
  $('preview').textContent=o.map(x=>x.month+': '+x.obs.rows.length+' movimientos positivos válidos; '+(x.obs.templates?.length||0)+' plantillas futuras; '+x.obs.issues.filter(i=>i.reason==='Monto negativo: ajuste sin aplicación automática').length+' ajustes negativos por revisar; '+(x.obs.internalAdjustments?.length||0)+' ajustes internos excluidos; '+x.obs.issues.filter(i=>i.reason!=='Monto negativo: ajuste sin aplicación automática').length+' filas inválidas; '+(next[x.month].paidDuplicates?.length||0)+' grupos repetidos pagados; '+next[x.month].records.filter(r=>!r.uncertain&&data[x.month]?.records.some(p=>p.id===r.id&&p.row!==r.row)).length+' traslados de fila reconocidos.').join('\n')+'\nSaldo proyectado tras validación: '+core.money(total)+'\nIncidencias: '+sum.issues.length+' · '+sum.groups.filter(g=>g.blocked).length+' clientes bloqueados.'+o.flatMap(x=>x.obs.issues.map(i=>'\n'+x.month+' · fila '+i.row+' · '+i.reason)).join('');
  $('save-btn').disabled=false;
 }catch(e){$('preview').textContent=reasonFor(e);}finally{busy=false;void render();}
}
async function save(e){
 e.preventDefault();if(!preview||busy||!mayImport())return;
 busy=true;$('save-btn').disabled=true;
 try{
  const o=observations(),expected=preview;
  if(JSON.stringify(o)!==expected.inputs)throw Error('La extracción cambió; vuelve a validar.');
  const user={uid:identity.uid,username:identity.username};
  await fs.runTransaction(db,async tx=>{
   if(!mayImport()||identity.uid!==user.uid)throw Error('Sesión finalizada.');
   const refs=o.map(x=>ref(LEDGER,x.month)),snaps=await Promise.all(refs.map(r=>tx.get(r)));
   if(snaps.some((s,i)=>(s.exists()?s.data().revision:0)!==expected.versions[i]))throw Error('Otra revisión fue registrada. Vuelve a validar.');
   for(let i=0;i<o.length;i++){
    const {month,obs}=o[i],snap=snaps[i],before=snap.exists()?decode(snap):null;
    const next=core.reconcile(month,before,obs),payload=JSON.stringify(next);
    if(new TextEncoder().encode(payload).length>450000)throw Error('El mes supera el límite seguro; requiere revisión técnica.');
    const revision=(before?.revision||0)+1,changed=!snap.exists()||snap.data().payload!==payload;
    const auditId=month+'_'+revision;
    const data={month,revision,payload,updatedAt:fs.serverTimestamp(),uid:user.uid,username:user.username,auditId};
    tx.set(refs[i],data);
    tx.set(ref(AUDIT,auditId),{month,revision,payload:changed?payload:'',changed,updatedAt:fs.serverTimestamp(),uid:user.uid,username:user.username});
   }
  });
  clearPreview();$('complete').checked=false;$('preview').textContent='Revisión guardada. No se modificaron las transferencias.';
  status('Conciliación guardada correctamente.');
 }catch(e){clearPreview();$('preview').textContent='No se guardó: '+reasonFor(e);}finally{busy=false;void render();}
}
async function history(){
 if(!active())return;const list=$('history-list');list.replaceChildren(el('li','Consultando…'));
 try{const s=await fs.getDocsFromServer(fs.query(coll(AUDIT),fs.orderBy('updatedAt','desc'),fs.limit(30)));if(!active())return;list.replaceChildren();for(const d of s.docs){const v=d.data();list.append(el('li',v.month+' · revisión '+v.revision+' · '+(v.updatedAt?.toMillis?fmt(v.updatedAt.toMillis()):'')+' · '+v.username+' · '+(v.changed?'Cambios':'Sin cambios')));}if(!s.size)list.append(el('li','Sin revisiones.'));const data=await readServer();if(!active())return;const paid=Object.entries(data).flatMap(([month,v])=>v.records.filter(r=>r.status==='si').map(r=>({...r,month}))).sort((a,b)=>b.date.localeCompare(a.date));if(paid.length){list.append(el('li','Cargos retirados por marca Sí de Excel (no confirmación bancaria):'));for(const r of paid.slice(0,100))list.append(el('li',r.client+' · '+r.date+' · '+core.money(r.amount)+' · fila '+r.row+(r.uncertain?' · revisión necesaria':'')));}}catch(e){list.replaceChildren(el('li',reasonFor(e)));}
}
async function init(u){
 if(initialized||u?.provider!=='firebase')return;
 initialized=true;identity=u;$('workspace').hidden=false;
 try{
 const cfg=window.GestarkFirebaseConfig;if(!cfg?.enabled)throw Error('Servicio no disponible. Vuelve a intentarlo.');
 const [appLib,authLib,dbLib]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
 const app=appLib.getApps().find(a=>a.name==='[DEFAULT]');
 if(!app||app.options.projectId!==cfg.projectId)throw Error('No pudimos verificar el acceso. Vuelve a iniciar sesión.');
 fs=dbLib;db=fs.getFirestore(app);auth=authLib.getAuth(app);
 if(!active())throw Error('Sesión no verificada.');
 $('technical-box').hidden=!mayImport();$('import-box').hidden=!mayImport();if(mayImport())buildInputs();$('resolve-box').hidden=!mayResolve();
 unsubs.push(fs.onSnapshot(coll(LEDGER),{includeMetadataChanges:true},s=>{if(!active())return;try{ledgers=decodeAll(s);ledgerOnline=!s.metadata.fromCache&&!s.metadata.hasPendingWrites;status(ledgerOnline?'':'Esperando confirmación del servidor');void render();}catch(e){ledgerOnline=false;status(reasonFor(e),true);void render();}},e=>{ledgerOnline=false;status('No se pudo leer Cobranza: '+reasonFor(e),true);void render();}));
 unsubs.push(fs.onSnapshot(coll(MARK),{includeMetadataChanges:true},s=>{if(!active())return;marks=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));markOnline=!s.metadata.fromCache&&!s.metadata.hasPendingWrites;void render();},e=>{markOnline=false;status('No se pudo leer marcas: '+reasonFor(e),true);void render();}));
 clock=setInterval(()=>void render(),60000);
 }catch(e){status('No se pudo iniciar Cobranza: '+reasonFor(e),true);}
}
$('resolve-form').addEventListener('input',clearResolution);$('resolve-form').addEventListener('submit',saveResolution);$('resolve-preview').addEventListener('click',validateResolution);
$('charge-state').addEventListener('change',()=>void render());
$('search').addEventListener('input',()=>void render());
$('refresh').addEventListener('click',async()=>{try{ledgers=await readServer();void render();status('Saldo actualizado.');}catch(e){status(reasonFor(e),true);}});
$('import-form').addEventListener('input',clearPreview);$('import-form').addEventListener('submit',save);$('preview-btn').addEventListener('click',validate);$('history-btn').addEventListener('click',history);
document.addEventListener('gestark:sessionlost',stop);
document.addEventListener('gestark:ready',e=>void init(e.detail));
if(window.GestarkAuth?.getUser?.())void init(window.GestarkAuth.getUser());
})();
