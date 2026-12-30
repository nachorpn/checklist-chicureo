/* Gestark · Transferencias principal + Firestore · v2026.11.22.5
 * Fuente principal: gestark_transfers_v1 (Firebase Auth).
 * Cola local contingente: sólo se elimina una transferencia después de que Firestore
 * la confirma; los cobros en efectivo permanecen en el dispositivo.
 * No se importan manuales antiguos ni se borran registros de entregas.
 */
(()=>{
'use strict';
const SDK='https://www.gstatic.com/firebasejs/12.11.0/';
const COLLECTION='gestark_transfers_v1';
const QUEUE_KEY='gestark:contingency:payments:v1';
const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0});
const state={identity:null,profile:null,user:null,db:null,fs:null,auth:null,unsubscribe:null,items:[],queue:[],busy:false,online:false,syncingQueue:false,connected:false,initialized:false,toastTimer:null,modal:null,sessionClosed:false};
const activeSession=()=>!state.sessionClosed&&!!state.user?.uid&&state.auth?.currentUser?.uid===state.user.uid&&window.GestarkAuth?.getUser?.()?.uid===state.user.uid;
const currency=n=>fmt.format(n).replace(/\s/g,' ');
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const nameKey=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es-CL');
function amountParse(value){
 const parts=String(value??'').trim().split('+');
 let total=0;
 for(const part of parts){
  const n=amountParseTerm(part);
  if(n===null||total+n>999999999)return null;
  total+=n;
 }
 return total>0?total:null;
}
function amountParseTerm(value){
 const raw=String(value??'').trim().replace(/^\$[ \u00a0\u202f]*/,'').replace(/[\u00a0\u202f]/g,' ');
 if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?: \d{3})+)$/.test(raw))return null;
 const n=Number(raw.replace(/[. ]/g,''));
 return Number.isSafeInteger(n)&&n>=0&&n<=999999999?n:null;
}
function today(at=Date.now()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at));const g=k=>p.find(x=>x.type===k)?.value||'';return `${g('year')}-${g('month')}-${g('day')}`}
function dateStr(iso){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');return m?`${m[3]}/${m[2]}/${m[1]}`:iso||''}
function toast(msg,error=false){const e=$('feedback');if(!e)return;e.textContent=msg;e.classList.toggle('error',error);clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>{e.textContent='';e.classList.remove('error')},5500)}
function errorText(e){return ({'permission-denied':'Tu cuenta no tiene permiso para esta acción.','unavailable':'Revisa tu conexión y vuelve a intentarlo.','failed-precondition':'No se puede completar la operación. Revisa la conexión y vuelve a intentarlo.','resource-exhausted':'El servicio está ocupado. Inténtalo más tarde.'})[e?.code]||(!e?.code&&!(e instanceof TypeError)&&e?.message)||'No se pudo completar la operación.'}
function notice(text,kind=''){let e=$('gestark-cloud-status');if(!e){e=el('span','gestark-cloud-status');e.id='gestark-cloud-status';const hdr=document.querySelector('header.hero')||document.querySelector('.hero');(hdr||document.body).append(e);const css=el('style');css.textContent='.gestark-cloud-status{display:inline-flex;align-items:center;margin-top:9px;padding:6px 10px;border-radius:99px;background:#e9f7ef;color:#126143;font:700 11px system-ui,sans-serif}.gestark-cloud-status.warn{background:#fff1d8;color:#764a14}.gestark-cloud-status.err{background:#fee5e4;color:#972b30}.entry-actions .edit-transfer{background:#eaf5ef;color:#1b6c4e}.data-note{font-weight:600}.gestark-cloud-modal{border:1px solid #d6e6db;border-radius:17px;max-width:420px;width:min(420px,calc(100vw - 30px));padding:20px;background:white;color:#203c31;box-shadow:0 22px 65px #0005}.gestark-cloud-modal::backdrop{background:#0a251baf}.gestark-cloud-modal h2{margin:0 0 12px}.gestark-cloud-modal label{display:block;font-size:12px;font-weight:750;margin:10px 0 5px}.gestark-cloud-modal input,.gestark-cloud-modal select{width:100%;min-height:42px;padding:8px 11px;background:#fff;color:#1b4132;border:1px solid #c7dcd0;border-radius:9px;font-size:16px}.gestark-cloud-modal .actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}.gestark-cloud-modal button{min-height:42px;border-radius:9px;padding:9px 13px;font-weight:750;background:#eaf4ed;border:1px solid #bdd7c6;color:#1b6748}.gestark-cloud-modal button[type=submit]{background:#15704e;color:white}.gestark-cloud-modal button:disabled{opacity:.5}';document.head.append(css)}e.className='gestark-cloud-status'+(kind?' '+kind:'');e.textContent=text;e.style.display=text?'':'none';e.setAttribute('role','status')}
function readPaymentQueue(){
 const raw=localStorage.getItem(QUEUE_KEY);
 const q=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(q))throw Error('No se pudo validar la cola de cobros.');
 return q;
}
function loadQueue(){try{const q=JSON.parse(localStorage.getItem(QUEUE_KEY)||'[]');return Array.isArray(q)?q.filter(x=>x&&typeof x.id==='string'&&['cash','transfer'].includes(x.method)&&typeof x.of==='string'&&/^\d{9}$/.test(x.of)&&Number.isSafeInteger(x.amount)&&x.amount>0):[]}catch{return []}}
function currentCash(){return state.queue.filter(x=>x.method==='cash')}
function bankGroups(){const group=new Map();for(const x of state.items){const key=JSON.stringify([nameKey(x.client),x.date,x.status,x.status==="si"?x.id:""]);if(!key)continue;const g=group.get(key);if(g){g.amount+=Number(x.amount)||0;g.items.push(x)}else group.set(key,{name:x.client,amount:Number(x.amount)||0,items:[x]})}return [...group.values()]}
function groupStatus(g){return g.items.length>0&&g.items.every(x=>x.status==='si')?'si':'no'}
function requireOnline(){if(!state.connected||!state.db||!state.user||!state.profile||!activeSession())throw Error('Vuelve a iniciar sesión para continuar.');if(!state.online)throw Error('Espera a recuperar la conexión. No hubo cambios.')}
function makeDocData(info){return {client:info.client,amount:info.amount,status:'no',source:info.source||'manual',sourceKey:info.sourceKey||'',of:info.of||'',date:info.date||today(),createdBy:state.user.uid,createdByUsername:state.profile.username,createdAt:state.fs.serverTimestamp(),updatedBy:state.user.uid,updatedAt:state.fs.serverTimestamp(),schemaVersion:1}}
async function manualDocId(client){const raw=new TextEncoder().encode(nameKey(client));const hash=await crypto.subtle.digest('SHA-256',raw);return 'manual_'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('').slice(0,40)}
const LEDGER='gestark_pagos_log_v1';
function freshCode(prefix='TR'){
 return prefix+'-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function terms(raw){return String(raw).split('+').map(amountParseTerm).filter(x=>x>0)}
function partsOf(r){
 if(!r.parts){
  // Los registros preexistentes carecen de desglose. Su código no cambia entre equipos.
  if(r.op||!r.createdAt||!r.id)throw Error('Falta el detalle confirmado. Revisa el movimiento.');
  let h=0;for(const c of r.id)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;
  return [['TR-L'+[r.createdAt.seconds,r.createdAt.nanoseconds,h].map(x=>x.toString(16).padStart(8,'0')).join('').toUpperCase(),r.amount]];
 }
 const rows=r.parts.split(',').map(x=>x.split(':'));
 if(rows.some(a=>a.length!==2||!/^TR-L?[A-F0-9]{24}$/.test(a[0])||!(/^[1-9][0-9]{0,8}$/).test(a[1]))||
  new Set(rows.map(a=>a[0])).size!==rows.length||rows.reduce((n,a)=>n+Number(a[1]),0)!==r.amount)
  throw Error('El detalle no coincide con el total. Revisa el registro.');
 return rows.map(([k,v])=>[k,Number(v)]);
}
function formula(rows){
 if(new Set(rows.map(x=>x[0])).size!==rows.length)throw Error('Hay identificadores repetidos.');
 return '='+rows.map(([k,v])=>v+'+N("'+k+'")').join('+');
}
function checkFormula(raw,r){
 const f=raw.trim().toUpperCase();
 if(!/^=[1-9][0-9]{0,8}\+N\("(?:TR-L?|EX-)[A-F0-9]{24}"\)(?:\+[1-9][0-9]{0,8}\+N\("(?:TR-L?|EX-)[A-F0-9]{24}"\))*$/.test(f)||f.length>8192)return false;
 const rows=Array.from(f.matchAll(/([0-9]+)\+N\("([^"]+)"\)/g),m=>[m[2],Number(m[1])]),byCode=new Map(rows);
 return rows.length===byCode.size&&partsOf(r).every(([k,v])=>byCode.get(k)===v);
}
function indexed(name,day){return day+'|'+nameKey(name).replace(/[\s._-]+/g,'')}
function logChange(tx,id,snapshot,kind='registro',proof='',override=false){
 // En versiones anteriores el mismo cliente podía reutilizar el ID incluso el mismo día.
 let eventId=snapshot.op;
 if(kind!=='registro'){
  if(snapshot.op)eventId='OUT-'+snapshot.op;
  else{
   const {seconds,nanoseconds}=snapshot.createdAt;
   const millis=seconds*1000+Math.floor(nanoseconds/1000000);
   eventId='OUTL-'+id+'-'+millis+'-'+nanoseconds;
  }
 }
 const ref=state.fs.doc(state.db,LEDGER,eventId);
 tx.set(ref,{ref:id,snapshot,kind,proof,override,actor:state.user.uid,at:state.fs.serverTimestamp(),lookup:indexed(snapshot.client,snapshot.date)});
}
function askDuplicate(client,amount,at){
 return new Promise(resolve=>{
  const dlg=el('dialog','gestark-cloud-modal');dlg.id='payment-duplicate';dlg.setAttribute('role','alertdialog');dlg.setAttribute('aria-labelledby','dup-title');
  dlg.style.cssText='width:min(340px,88vw);box-sizing:border-box;padding:18px;border:1px solid #efa6a6;border-radius:18px;background:#fff2f2;color:#82212b';
  const title=el('h2','','Posible duplicado');title.id='dup-title';title.style.color='#a22230';
  const details=el('strong','',client+' · '+currency(amount)+(at?' · '+new Date(at.seconds*1000).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',timeZone:'America/Santiago'}):''));
  const cancel=el('button','','Cancelar'),ok=el('button','','Guardar igualmente');
  cancel.style.cssText='background:white;color:#82212b;border:1px solid #ce8585;width:100%;margin:14px 0 8px';
  ok.style.cssText='background:#ad2938;color:white;width:100%';
  dlg.append(title,el('p','','Ya registraste una transferencia de este cliente por el mismo monto. ¿Deseas guardarla igualmente?'),details,cancel,ok);
  cancel.onclick=()=>dlg.close();ok.onclick=()=>dlg.close('yes');
  dlg.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
  dlg.onclose=()=>{dlg.remove();resolve(dlg.returnValue==='yes')};
  document.body.append(dlg);dlg.showModal();cancel.focus();
 });
}
async function duplicateCheck(client,date,values,skip){
 const fs=state.fs,key=indexed(client,date);
 const past=await fs.getDocsFromServer(fs.query(fs.collection(state.db,LEDGER),fs.where('lookup','==',key),fs.where('kind','==','retiro')));
 const rows=state.items.filter(x=>x.id!==skip&&indexed(x.client,x.date)===key).concat(past.docs.map(d=>({...d.data().snapshot,id:d.data().ref})));
 const amounts=new Set([...values,values.reduce((a,b)=>a+b,0)]);
 for(const r of rows){
  const n=[r.amount,...partsOf(r).map(a=>a[1])].find(v=>amounts.has(v));
  if(n){
   if(!await askDuplicate(r.client,n,r.updatedAt))throw Error('No se guardó. Puedes revisar los datos.');
   return true;
  }
 }
 return false;
}
async function saveMovement({id,client,date,raw,record,edit,of}){
 requireOnline();
 const fs=state.fs,uid=state.user.uid,ref=fs.doc(state.db,COLLECTION,id);
 const seen=state.items.find(r=>r.id===id);
 const values=terms(raw),amount=amountParse(raw);
 if(!amount)throw Error('Revisa el monto.');
 if(record)checkPayment('pagosEditar');
 const token='gestark:op:'+uid+':'+await manualDocId(JSON.stringify([id,client,date,values,edit,record?.op,record?.updatedAt?.seconds]));
 let op=of?'OF-'+of:freshCode(),retry=false;
 try{const old=sessionStorage.getItem(token);if(!of&&/^TR-[A-F0-9]{24}$/.test(old)){op=old;retry=true}}catch{}
 const event=fs.doc(state.db,LEDGER,op);
 const reused=s=>{
  const e=s.data(),r=e.snapshot;
  if(e.ref!==id||of&&(r.amount!==amount||clean(r.client)!==client||r.of!==of))throw Error('El cobro ya registrado es diferente. Revisa la O.F.');
  return {amount:r.amount,name:r.client,replayed:true};
 };
 if(retry||of){
  const prior=await fs.getDocFromServer(event);
  if(prior.exists()){try{sessionStorage.removeItem(token)}catch{}return reused(prior)}
 }
 const original=record&&edit?partsOf(record):[];
 const changed=!edit||indexed(client,date)!==indexed(record.client,record.date)||record.amount!==amount;
 const override=changed&&await duplicateCheck(client,date,values,edit?record.id:null);
 const added=values.map((v,i)=>[original[i]?.[0]||freshCode(),v]);
 try{sessionStorage.setItem(token,op)}catch{}
 const result=await fs.runTransaction(state.db,async tx=>{
  const receipt=await tx.get(event),snap=await tx.get(ref);
  if(!activeSession()||uid!==state.user.uid)throw Error('Sesión finalizada.');
  if(receipt.exists())return reused(receipt);
  const prev=snap.exists()?snap.data():null;
  if(of&&prev){
   if(prev.source!=='import_contingency'||prev.of!==of||prev.sourceKey!==of||prev.amount!==amount||clean(prev.client)!==client)
    throw Error('La transferencia guardada difiere del cobro local. Revisa la O.F. antes de continuar.');
   return {amount,name:client,replayed:true};
  }
  checkPayment(prev?'pagosEditar':'pagosCrear');
  if((record||seen)?!samePayment(record||seen,prev):prev)throw Error('La lista cambió. Revisa el monto antes de volver a guardar.');
  if(prev&&!edit&&(prev.date!==date||prev.status!=='no'||nameKey(prev.client)!==nameKey(client)))throw Error('El registro cambió o ya está pagado.');
  const data=prev?{...prev,...edit,amount:edit?amount:prev.amount+amount,updatedBy:uid,updatedAt:fs.serverTimestamp()}:
    makeDocData({client,amount,date,...(of?{source:'import_contingency',sourceKey:of,of}:{})});
  if(data.amount>999999999)throw Error('La suma supera el máximo permitido.');
  const rows=prev&&!edit?partsOf({...prev,id}).concat(added):added;
  if(formula(rows).length>8192)throw Error('Este detalle supera el límite de Excel. Revisa el registro.');
  data.op=op;data.parts=rows.map(x=>x.join(':')).join(',');
  partsOf(data);
  tx.set(ref,data);logChange(tx,id,data,'registro','',override);
  return {amount:data.amount,name:data.client};
 });
 try{sessionStorage.removeItem(token)}catch{}
 return result;
}
async function addManual(client,amount){
 const date=today(),raw=$('amount').value;
 const match=state.items.find(x=>x.source==='manual'&&x.status==='no'&&x.date===date&&nameKey(x.client)===nameKey(client));
 const base=await manualDocId(date+'|'+client);
 const id=match?.id||(state.items.some(x=>x.id===base)?base+'_'+freshCode():base);
 if(amountParse(raw)!==amount)throw Error('El importe cambió.');
 const result=await saveMovement({id,client,date,raw});
 return result.replayed?null:id;
}
function addAmount(record,raw){
 return saveMovement({id:record.id,client:record.client,date:record.date,raw,record});
}
function paymentDenied(key){return (state.profile?.deniedPermissions||[]).includes(key)}
function checkPayment(action){
 if(!activeSession())throw Error('Sesión finalizada.');
 if(paymentDenied(action))throw Error('Tu perfil no permite esta operación.');
}
function samePayment(record,current){
 const keys=['op','parts','client','amount','status','source','sourceKey','of','date','createdBy','updatedBy'];
 return !!current&&keys.every(k=>record[k]===current[k])&&['createdAt','updatedAt'].every(k=>{
  const a=record[k],b=current[k];
  return !!a&&!!b&&Number.isInteger(a.seconds)&&Number.isInteger(a.nanoseconds)&&a.seconds===b.seconds&&a.nanoseconds===b.nanoseconds;
 });
}
async function commitReviewed(records,fields,proof=''){
 checkPayment('pagosEliminar');
 const fs=state.fs,uid=state.user.uid;
 const refs=records.map(r=>fs.doc(state.db,COLLECTION,r.id));
 await fs.runTransaction(state.db,async tx=>{
  const docs=await Promise.all(refs.map(ref=>tx.get(ref)));
  checkPayment('pagosEliminar');
  if(state.user.uid!==uid||docs.some((doc,i)=>!doc.exists()||!samePayment(records[i],doc.data())))
   throw Error('La lista cambió en otro dispositivo. Revisa los registros antes de continuar.');
  refs.forEach((ref,i)=>{
   logChange(tx,ref.id,docs[i].data(),proof?'retiro':'baja',proof);
   tx.delete(ref);
  });
 });
}
async function updateRecord(record,fields,raw){
 checkPayment('pagosEditar');
 const data={...record,...fields};
 if(!raw&&data.amount!==record.amount)raw=String(data.amount);
 if(!raw||(!raw.includes('+')&&data.amount===record.amount))raw=partsOf(record).map(x=>x[1]).join('+');
 await saveMovement({id:record.id,record,edit:fields,client:data.client,date:data.date,raw});
}
async function deleteRecord(record){requireOnline();await commitReviewed([record])}
// Modo de reserva: el historial y los códigos siguen activos en Firebase.
 // Reactivar en el origen y regenerar Lite cuando se habilite el nuevo protocolo de Excel.
const EXCEL_ADVANCED=false;
function copyExcelText(advanced=EXCEL_ADVANCED){if(advanced&&new Set(state.items.map(r=>r.date)).size>1)throw Error('Hay varias fechas. Usa Detalle y Excel para copiar cada fórmula en su fecha.');return bankGroups().map(g=>g.name.replace(/[\t\r\n]+/g,' ').replace(/^([=+\-@])/,'\'$1')+'\t'+(advanced?formula(g.items.flatMap(partsOf)):String(g.amount))+'\t'+groupStatus(g)).join('\n')}
function whatsappText(){const a=['*Transferencias pendientes*',''];for(const g of bankGroups())a.push('• '+g.name+' — '+currency(g.amount));a.push('','Registros: '+bankGroups().length);return a.join('\n')}
async function copy(text){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(text);return true}catch{}}const a=el('textarea');a.value=text;a.style.cssText='position:fixed;left:-9999px';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}
function appendRow(root,name,amount,meta,actions=[],bank=false,record=null){const li=el('li','entry');const row=el('div','entry-row'),info=el('div','entry-info');info.append(el('div','entry-name',name),el('div','entry-meta',meta));row.append(info,el('span','entry-amount',currency(amount)));
 if(bank&&record){const label=el('label','bank-confirm-label');label.append(el('span','bank-confirm-text','¿Transfirió?'));const sel=el('select','bank-confirm-select');sel.setAttribute('aria-label','¿Transfirió? '+record.client);for(const [val,name] of [['no','No'],['si','Sí']]){const o=el('option','',name);o.value=val;sel.append(o)}sel.value=record.status==='si'?'si':'no';sel.disabled=!state.online||paymentDenied('pagosEditar');sel.addEventListener('change',async()=>{const next=sel.value;sel.disabled=true;try{await updateRecord(record,{status:next});toast('Estado guardado')}catch(e){sel.value=record.status;toast(errorText(e),true)}finally{sel.disabled=!state.online||paymentDenied('pagosEditar')}});label.append(sel);row.append(label)}
 li.append(row);if(actions.length){const b=el('div','entry-actions');for(const x of actions)b.append(x);li.append(b)}root.append(li);return li}
function excelDetail(r){
 const panel=el('details'),title=el('summary','','Detalle y Excel · '+dateStr(r.date));
 panel.style.cssText='margin-top:6px;font-size:13px;overflow-wrap:anywhere';panel.append(title);
 panel.ontoggle=()=>{
  if(!panel.open||panel.children.length>1)return;
  try{
   const rows=partsOf(r),f=formula(rows);
   for(const [id,n] of rows)panel.append(el('p','',currency(n)+' · '+id));
   const btn=el('button','micro','Copiar fórmula J');btn.type='button';
   btn.onclick=async()=>toast(await copy(f)?'Fórmula copiada':'No se pudo copiar');
   panel.append(btn);
  }catch(e){panel.append(el('p','',errorText(e)))}
 };
 return panel;
}
function recordActions(record){const edit=el('button','micro edit-transfer','Editar');edit.type='button';edit.disabled=!state.online||(state.profile?.deniedPermissions||[]).includes('pagosEditar');edit.addEventListener('click',()=>openEditor(record));const plus=el('button','micro','+ Sumar monto');plus.type='button';plus.disabled=!state.online||(state.profile?.deniedPermissions||[]).includes('pagosEditar');const remove=el('button','micro danger','Eliminar');remove.type='button';remove.disabled=!state.online||(state.profile?.deniedPermissions||[]).includes('pagosEliminar');
 const form=el('form','add-form');form.hidden=true;const inp=el('input');inp.inputMode='text';inp.maxLength=32;inp.setAttribute('aria-label','Monto adicional de '+record.client);inp.required=true;inp.placeholder='Ej. 100+100';const ok=el('button','micro','Sumar');ok.type='submit';const cancel=el('button','micro','Cancelar');cancel.type='button';form.append(inp,ok,cancel);plus.addEventListener('click',()=>{form.hidden=!form.hidden;if(!form.hidden)inp.focus()});cancel.addEventListener('click',()=>{form.hidden=true;inp.value='' });form.addEventListener('submit',e=>{e.preventDefault();void sumLite(record,inp,ok)});
 remove.addEventListener('click',async()=>{if(!confirm(`¿Eliminar definitivamente la transferencia de ${record.client} por ${currency(record.amount)}? Se quitará de la lista activa en todos los dispositivos. Se conservará el historial interno.`))return;remove.disabled=true;try{await deleteRecord(record);toast('Transferencia eliminada')}catch(e){toast(errorText(e),true)}finally{remove.disabled=false}});
 const resend=el('button','micro');resend.type='button';resend.title='Reenviar total por WhatsApp Business';resend.setAttribute('aria-label','Reenviar total por WhatsApp Business a '+record.client);resend.disabled=!state.online||record.status!=='no';resend.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a9 9 0 0 1-13.4 7.9L3 21l1.6-4.6A9 9 0 1 1 21 11.5Z"/><path d="M8 10h8m-8 4h5"/></svg>';resend.addEventListener('click',()=>void resendTransfer(record,resend));
 return {actions:[edit,plus,resend,remove],form}
}
function editor(){if(state.modal)return state.modal;const dlg=el('dialog','gestark-cloud-modal');dlg.id='gestark-cloud-edit';dlg.innerHTML='<h2>Editar transferencia</h2><form id="gestark-cloud-edit-form"><label for="gestark-edit-name">Nombre del cliente</label><input id="gestark-edit-name" required maxlength="80"><label for="gestark-edit-amount">Monto ($)</label><input id="gestark-edit-amount" inputmode="text" placeholder="Ej. 100+100" required maxlength="32"><label for="gestark-edit-date">Fecha</label><input id="gestark-edit-date" type="date" required><label for="gestark-edit-status">¿Transfirió?</label><select id="gestark-edit-status"><option value="no">No</option><option value="si">Sí</option></select><p id="gestark-edit-error" style="color:#a42e36;font-size:12px" role="alert"></p><div class="actions"><button type="button" id="gestark-edit-cancel">Cancelar</button><button type="submit" id="gestark-edit-submit">Guardar cambios</button></div></form>';document.body.append(dlg);dlg.querySelector('#gestark-edit-cancel').onclick=()=>dlg.close();state.modal=dlg;return dlg}
function openEditor(record){if(state.busy||!state.online||paymentDenied('pagosEditar'))return;const dlg=editor();if(dlg.querySelector('#gestark-edit-submit').disabled)return;dlg.querySelector('#gestark-edit-name').value=record.client;dlg.querySelector('#gestark-edit-amount').value=String(record.amount);if(EXCEL_ADVANCED){const expr=partsOf(record).map(x=>x[1]).join('+');if(expr.length<=32)dlg.querySelector('#gestark-edit-amount').value=expr;}dlg.querySelector('#gestark-edit-date').value=record.date||today();dlg.querySelector('#gestark-edit-status').value=record.status==='si'?'si':'no';dlg.querySelector('#gestark-edit-error').textContent='';const form=dlg.querySelector('form');form.onsubmit=async e=>{e.preventDefault();if(dlg.querySelector('#gestark-edit-submit').disabled)return;const name=clean(dlg.querySelector('#gestark-edit-name').value),amount=amountParse(dlg.querySelector('#gestark-edit-amount').value),date=dlg.querySelector('#gestark-edit-date').value,status=dlg.querySelector('#gestark-edit-status').value;if(!name||name.length>80||amount===null||!/^(\d{4})-(\d{2})-(\d{2})$/.test(date)){dlg.querySelector('#gestark-edit-error').textContent='Revisa el cliente, monto y fecha.';return}const btn=dlg.querySelector('#gestark-edit-submit');btn.disabled=true;try{await updateRecord(record,{client:name,amount,date,status},dlg.querySelector('#gestark-edit-amount').value);dlg.close();toast('Cambios guardados')}catch(err){dlg.querySelector('#gestark-edit-error').textContent=errorText(err)}finally{btn.disabled=false}};dlg.showModal()}
function render(){const entries=$('entries'),bank=state.items,groups=bankGroups().length;
 $('manual-panel').hidden=paymentDenied('pagosCrear');
 const pending=state.queue.filter(item=>item.method==='transfer').length;
 const hint=$('pending-sync');
 if(hint){
  hint.hidden=!pending;
  hint.textContent=pending?'Transferencias locales sin confirmar ('+pending+'). Aún no se incluyen en la exportación. '+(paymentDenied('pagosCrear')?'Solicita revisión a un perfil con permiso de registro.':'Revisa la conexión y los cobros de Entregas antes de volver a registrarlos.'):'';
 }
 const draft=new Map();
 for(const field of entries.querySelectorAll('form.add-form:not([hidden]) input')){
  const row=field.closest('li');
  if(row)draft.set(row.dataset.payment,{value:field.value,focused:document.activeElement===field,client:row.querySelector('.entry-name')?.textContent});
 }
 entries.replaceChildren();$('record-count').textContent=groups+' '+(groups===1?'cliente':'clientes');$('empty').hidden=bank.length>0;
 for(const r of bank){const info=r.source==='import_contingency'?'Contingente · O.F. '+r.of:r.source==='import_manual'?'Anterior · '+dateStr(r.date):'Transferencia · '+dateStr(r.date);const {actions,form}=recordActions(r);const li=appendRow(entries,r.client,r.amount,info,actions,true,r);li.dataset.payment=r.id;li.append(form);if(EXCEL_ADVANCED)li.append(excelDetail(r));
 const prior=draft.get(r.id);
 if(prior&&prior.client===r.client&&!paymentDenied('pagosEditar')){
  form.hidden=false;const input=form.querySelector('input');input.value=prior.value;
  if(prior.focused)input.focus({preventScroll:true});
 }
 }
 for(const id of ['copy-excel','send-wa','copy-open-excel-online'])$(id).disabled=bank.length===0||!state.online;
 $('bank-clear-zone').hidden=bank.length===0||paymentDenied('pagosEliminar');$('clear-bank').disabled=!state.online||state.busy;const cash=currentCash();$('cash-count').textContent=cash.length+' '+(cash.length===1?'cobro':'cobros');$('cash-entries').replaceChildren();$('cash-empty').hidden=cash.length>0;$('clear-auto-cash').hidden=!cash.length;for(const x of [...cash].reverse())appendRow($('cash-entries'),x.payer,x.amount,'O.F. '+x.of+' · '+(x.user||'Gestark')+' · efectivo recibido');
 const note=document.querySelector('.data-note');if(note)note.textContent='El efectivo se guarda solo en este dispositivo. Verifica los comprobantes de pago.';
}
function updateQueueView(){
 const next=loadQueue();
 if(JSON.stringify(next)===JSON.stringify(state.queue))return;
 state.queue=next;render();
}
// Al registrar una entrega contingente con pago por transferencia, sincronizarla una sola vez.
// La cola local se retira SÓLO después del commit confirmado por Firestore.
let contingencyRetryAfter=0;
async function syncContingencyQueue(){if(paymentDenied('pagosCrear')||state.syncingQueue||!state.connected||!state.online||!activeSession()||Date.now()<contingencyRetryAfter)return;const pending=loadQueue().filter(x=>x.method==='transfer');if(!pending.length)return;state.syncingQueue=true;let done=0;
 try{for(const item of pending){if(!state.online||!activeSession())break;const client=clean(item.payer),amount=item.amount;if(!client||client.length>80||!Number.isSafeInteger(amount)||amount<=0||amount>999999999){toast('Cobro O.F. '+item.of+' pendiente. Revisa nombre y monto.',true);continue;}const id='cont_'+item.of;try{await saveMovement({id,client,raw:amount,of:item.of,date:today(item.at||Date.now())});
 // Eliminar exclusivamente esta entrada de transferencia; no tocar el efectivo.
 if(!activeSession())break;
 const current=readPaymentQueue();
 const index=current.findIndex(q=>q?.method==='transfer'&&q.of===item.of&&q.id===item.id&&q.amount===amount&&clean(q.payer)===client);
 if(index<0)continue;
 current.splice(index,1);localStorage.setItem(QUEUE_KEY,JSON.stringify(current));done++;
 }catch(e){contingencyRetryAfter=Date.now()+30000;toast('Cobro O.F. '+item.of+' pendiente de guardar. '+errorText(e),true);if(e?.code||!activeSession())break}}
 if(done&&Date.now()>=contingencyRetryAfter)toast(done+' cobro(s) de contingencia guardado(s)');
 }finally{state.syncingQueue=false;updateQueueView()}}
async function clearBankData(reviewed,progress){
 requireOnline();
 if(!reviewed.length)throw Error('Sin registros para eliminar.');
 for(let i=0;i<reviewed.length;i+=4){
  const chunk=reviewed.slice(i,i+4);
  await commitReviewed(chunk);
  progress.done+=chunk.length;
 }
 return progress.done;
}
async function loadConfig(){if(window.GestarkFirebaseConfig)return window.GestarkFirebaseConfig;return new Promise((resolve,reject)=>{const script=el('script');script.src='./gestark-firebase-config.js?v=2026.11.21.43';script.onload=()=>window.GestarkFirebaseConfig?resolve(window.GestarkFirebaseConfig):reject(Error('No pudimos preparar Pagos. Vuelve a abrir Gestark.'));script.onerror=()=>reject(Error('No se pudo cargar gestark-firebase-config.js.'));document.head.append(script)})}
async function initFirebase(identity){if(state.initialized||state.sessionClosed)return;state.initialized=true;notice('Cargando transferencias…','warn');
 try{const cfg=await loadConfig();if(!cfg.enabled)throw Error('El servicio no está disponible. Avisa al administrador.');const [appLib,authLib,fs]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);const app=appLib.getApps().find(x=>x.name==='[DEFAULT]')||appLib.initializeApp(cfg);const auth=authLib.getAuth(app);state.auth=auth;state.fs=fs;state.db=fs.getFirestore(app);const u=await new Promise(resolve=>{let stop=()=>{};stop=authLib.onAuthStateChanged(auth,x=>{stop();resolve(x)},()=>resolve(null))});if(!u||u.uid!==identity.uid)throw Error('Cambió tu cuenta. Cierra la sesión y vuelve a entrar.');state.user=u;if(!activeSession())throw Error('Sesión finalizada.');const membership=await fs.getDocFromServer(fs.doc(state.db,'authorized_users',u.uid));const p=membership.exists()?membership.data():null;if(!p||p.active!==true||p.username!==identity.username||!['admin','user'].includes(p.role))throw Error('Tu cuenta no tiene acceso a Transferencias.');if(!activeSession())throw Error('Sesión finalizada.');state.profile=p;state.connected=true;
 $('workspace').hidden=false;$('manual-panel').hidden=false;state.queue=loadQueue();render();notice('Conectando los registros…','warn');
 state.unsubscribe=fs.onSnapshot(fs.query(fs.collection(state.db,COLLECTION),fs.orderBy('createdAt','desc')),{includeMetadataChanges:true},snap=>{if(!activeSession())return;state.items=snap.docs.map(d=>({...d.data(),id:d.id}));state.online=!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites;render();notice(snap.metadata.hasPendingWrites?'Confirmando cambios…':snap.metadata.fromCache?'Últimos datos disponibles. Falta confirmar los cambios.':'',state.online?'':'warn');if(state.online)void syncContingencyQueue()},e=>{if(!activeSession())return;state.online=false;notice('No pudimos actualizar los datos','err');toast(errorText(e),true);render()});
 }catch(e){state.initialized=false;notice('Sin conexión','err');$('workspace').hidden=true;toast(errorText(e),true);showAccessMessage(errorText(e))}
}
function showAccessMessage(msg){let box=$('gestark-cloud-access-message');if(!box){box=el('div');box.id='gestark-cloud-access-message';box.style.cssText='max-width:750px;margin:15px auto;padding:15px;border:1px solid #dfc9a8;border-radius:12px;background:#fff7e8;color:#694c26;font:600 13px/1.6 system-ui,sans-serif';document.querySelector('header.hero')?.insertAdjacentElement('afterend',box)}box.textContent=msg}
// Compartir un cobro individual únicamente después de confirmar el registro.
const transferGroupNames=new Set(['moda chic','camperiza','gabriela chandia','tio usa']);
function transferMobile(value){const raw=String(value??'').trim();if(!/^\+?[\d\s().-]+$/.test(raw))return '';let n=raw.replace(/\D/g,'');if(n.length===9&&!raw.startsWith('+'))n='56'+n;return /^569\d{8}$/.test(n)?n:'';}
function transferPaymentText(total,day,previous,mode='initial',extra=null){const date=new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Santiago'}).format(new Date(day+'T12:00:00-03:00'));const opening=mode==='extra'?(previous?'Hemos actualizado el total pendiente de tus envíos.':'Hemos actualizado el total de tus envíos de hoy.'):mode==='resend'?(previous?'Te compartimos nuevamente el total pendiente registrado de tus envíos.':'Te compartimos nuevamente el total pendiente de tus envíos de hoy.'):(previous?'Te compartimos el total pendiente registrado de tus envíos.':'Te compartimos el total de tus envíos de hoy.');const details=mode==='extra'&&extra&&extra.amount>0&&total>=extra.amount?['','Monto anterior: '+currency(total-extra.amount),'Envíos adicionales: '+currency(extra.amount)]:[];return ['¡Hola! 😊','',opening,...details,'',mode==='extra'?'💳 *NUEVO TOTAL A TRANSFERIR*':'💳 *TOTAL A TRANSFERIR*','','*'+currency(total)+'*',...(mode==='extra'?['','Este monto reemplaza al informado anteriormente.']:[]),'','📅 '+date,'','¡Gracias por preferirnos!','','*Starken Chicureo*'].join('\n');}
function transferPaymentTotal(rows,name,id,day){const matches=rows.filter(r=>nameKey(r.client)===nameKey(name));const saved=matches.find(r=>r.id===id);if(!saved)throw Error('El registro cambió antes de confirmar el total.');if(saved.status!=='no')throw Error('El registro está marcado como pagado. Revisa su estado antes de solicitar otro pago.');const pending=matches.filter(r=>r.status==='no');if(pending.some(r=>!Number.isSafeInteger(r.amount)||r.amount<=0))throw Error('Hay montos pendientes que requieren revisión.');const total=pending.reduce((sum,r)=>sum+r.amount,0);if(!Number.isSafeInteger(total)||total<=0)throw Error('No se pudo confirmar un total pendiente válido.');return {total,previous:pending.some(r=>r.date!==day)};}
async function transferPaymentDraft(name,id,mode='initial',extra=null){if(!activeSession())throw Error('Sesión finalizada.');const fs=state.fs,db=state.db,day=today(),key=nameKey(name);const names=[...new Set([name,...state.items.filter(r=>nameKey(r.client)===key).map(r=>r.client)])];const rows=new Map();for(let i=0;i<names.length;i+=30){const snap=await fs.getDocsFromServer(fs.query(fs.collection(db,COLLECTION),fs.where('client','in',names.slice(i,i+30))));for(const d of snap.docs)rows.set(d.id,{...d.data(),id:d.id});}
 if(!rows.has(id)){const d=await fs.getDocFromServer(fs.doc(db,COLLECTION,id));if(d.exists())rows.set(id,{...d.data(),id:d.id});}
 const {total,previous}=transferPaymentTotal([...rows.values()],name,id,day);
 let phone='';if(!transferGroupNames.has(key)){try{const directory=await fs.getDocsFromServer(fs.query(fs.collection(db,'gestark_directorio_clientes_v1'),fs.where('nombre','==',name),fs.limit(2)));if(directory.docs.length===1)phone=transferMobile(directory.docs[0].data().telefono);}catch{}}
 if(!activeSession())throw Error('Sesión finalizada.');const msg=transferPaymentText(total,day,previous,mode,extra&&rows.get(id)?.amount===extra.committed?extra:null);
 return {msg,url:'https://wa.me/'+phone+'?text='+encodeURIComponent(msg),group:transferGroupNames.has(key)};
}
function closeTransferTab(tab){try{tab?.close()}catch{}}
function reserveTransferTab(){const h=window.GestarkWhatsApp;return h?.device()==='desktop'?h.reserve('Confirmando registro…'):null;}
function showTransferLink(draft,notice='Mensaje preparado. Abre WhatsApp para enviar.'){toast(notice);const feedback=$('feedback');if(!feedback)return;const box=el('span');box.style.cssText='display:inline-grid;gap:6px;margin-left:8px';const helper=window.GestarkWhatsApp;if(helper)helper.appendLinks(document,box,helper.links(draft.url));else{const a=el('a','','Abrir WhatsApp');a.href=draft.url;box.append(a);}for(const a of box.querySelectorAll('a')){a.target='_blank';a.rel='noopener noreferrer';}feedback.append(box);clearTimeout(state.toastTimer);}
async function shareConfirmedTransfer(tab,name,id,mode='initial',extra=null){const draft=await transferPaymentDraft(name,id,mode,extra);if(draft.group&&!confirm('Selecciona únicamente el grupo de '+name+' en WhatsApp. ¿Continuar?')){closeTransferTab(tab);return;}if(!activeSession()){closeTransferTab(tab);return;}const helper=window.GestarkWhatsApp;if(helper?.device()!=='desktop'&&helper?.openDirect){closeTransferTab(tab);const uid=state.user.uid;helper.openDirect(draft.url,true,()=>activeSession()&&state.user.uid===uid);return;}if(helper?.launch(tab,draft.url))return;closeTransferTab(tab);showTransferLink(draft);}
async function registerLite(e){e.preventDefault();const name=clean($('client').value),amount=amountParse($('amount').value);if(!name||name.length>80||amount===null){toast('Indica cliente y monto en pesos. Ejemplo 12.500+3.000.',true);return}if(state.busy)return;try{requireOnline()}catch(err){toast(errorText(err),true);return}
 state.busy=true;const button=$('note-form').querySelector('button[type=submit]');try{button.disabled=true;await addManual(name,amount);
 if(clean($('client').value)===name&&amountParse($('amount').value)===amount){
  $('client').value='';$('amount').value='';$('client').focus();
 }
 toast('Transferencia guardada');}
 catch(err){toast(errorText(err),true);}finally{state.busy=false;button.disabled=false;$('clear-bank').disabled=!state.online;}
}
async function sumLite(record,inp,button){const submitted=inp.value,n=amountParse(submitted);if(!n){toast('Usa pesos enteros o una suma. Ejemplo 12.500+3.000.',true);return}if(state.busy)return;try{requireOnline()}catch(err){toast(errorText(err),true);return}
 state.busy=true;button.disabled=true;try{await addAmount(record,submitted);if(inp.value===submitted)inp.value='';
 for(const row of $('entries').children)if(row.dataset.payment===record.id){
  const input=row.querySelector('form.add-form input');
  if(input&&input.value===submitted)input.value='';
 }
 toast('Monto sumado');}
 catch(err){toast(errorText(err),true);}finally{state.busy=false;button.disabled=false;$('clear-bank').disabled=!state.online;}
}
async function resendTransfer(record,button){if(state.busy)return;try{requireOnline()}catch(err){toast(errorText(err),true);return}
 state.busy=true;button.disabled=true;let tab=null;try{tab=reserveTransferTab();await shareConfirmedTransfer(tab,record.client,record.id,'resend');}catch(err){closeTransferTab(tab);toast('No se abrió WhatsApp: '+errorText(err),true);}finally{state.busy=false;button.disabled=record.status!=='no';$('clear-bank').disabled=!state.online;}
}

// Excel: mismo documento, sin cambiar la copia de datos ni permisos de OneDrive.
function excelDevice(ua='',platform='',touch=0){if(/Android/i.test(ua))return 'android';if(/iPhone|iPad|iPod/i.test(ua)||(platform==='MacIntel'&&touch>1))return 'ios';return 'other';}
function excelRoutes(raw,device){const web=new URL(raw);if(web.protocol!=='https:'||web.hostname!=='onedrive.live.com'||web.username||web.password||web.port)throw Error('Enlace de Excel inválido.');web.searchParams.set('web','1');const app=new URL(web.href);app.searchParams.delete('web');app.searchParams.delete('rtime');const native='ms-excel:ofe|u|'+app.href;let alternate='';try{const token=app.searchParams.get('redeem');if(token){const short=new URL(atob(token.replace(/-/g,'+').replace(/_/g,'/')));if(short.protocol==='https:'&&short.hostname==='1drv.ms'&&!short.username&&!short.password&&!short.port)alternate='ms-excel:ofe|u|'+short.href;}}catch{}const useShort=device==='ios'&&!!alternate;return {device,web:web.href,native:useShort?alternate:native,alternate:useShort?native:alternate,preferNative:device==='ios',useShort};}
function configureExcel(){const n=navigator,device=excelDevice(n.userAgent,n.platform,n.maxTouchPoints),routes=excelRoutes($('open-excel-online').href,device);const web=$('open-excel-online'),native=$('open-excel-native'),label=$('copy-open-excel-label'),help=$('excel-device-help');web.href=routes.web;native.href=routes.native;
 if(device==='ios'){label.textContent='Copiar y abrir Excel';native.hidden=false;native.style.removeProperty('display');native.textContent='Solo abrir Excel';web.textContent='Abrir en navegador';help.textContent='Se intentará abrir Excel directamente. Si no se abre, utiliza el navegador.';}
 else if(device==='android'){label.textContent='Copiar y abrir en navegador';native.hidden=false;native.style.removeProperty('display');native.textContent='Abrir directamente en Excel (alternativa)';web.textContent='Solo abrir Excel Online';web.before(native);help.textContent='En Android se conserva el navegador por defecto hasta validar el acceso nativo. También puedes probar Excel directamente.';}
 else{label.textContent='Copiar y abrir Excel Online';web.textContent='Solo abrir Excel Online';help.textContent='La plantilla se abrirá en el navegador.';}return routes;}
function excelTabLinks(tab,routes){const doc=tab.document;doc.title='Gestark · Excel';doc.body.replaceChildren();const meta=doc.createElement('meta');meta.name='viewport';meta.content='width=device-width,initial-scale=1';doc.head.append(meta);const style=doc.createElement('style');style.textContent='body{font:16px system-ui,sans-serif;color:#234839;background:#f2f6f3;padding:24px;margin:0}main{max-width:430px;margin:24px auto;background:white;padding:22px;border:1px solid #d7e7df;border-radius:16px}h1{font-size:22px}a{display:block;padding:14px;border-radius:10px;margin:10px 0;background:#14684a;color:white;text-align:center;text-decoration:none;font-weight:700}a+a{background:#e6f3eb;color:#14684a}';doc.head.append(style);const main=doc.createElement('main'),h=doc.createElement('h1'),p=doc.createElement('p');h.textContent='Datos copiados';p.textContent='Si Excel no se abre automáticamente, pulsa una de las opciones. Después, selecciona una celda vacía y pega los datos.';main.append(h,p);const add=(href,text)=>{const a=doc.createElement('a');a.href=href;a.textContent=text;a.rel='noopener noreferrer';main.append(a);return a;};const primary=add(routes.native,'Abrir directamente en Excel');if(routes.alternate)add(routes.alternate,routes.useShort?'Probar enlace original de Excel':'Probar enlace corto de Excel');add(routes.web,'Abrir en navegador');doc.body.append(main);try{primary.click()}catch{}}
async function copyAndOpenExcel(routes){if(!state.items.length||!state.online)return;const button=$('copy-open-excel-online');if(button.disabled)return;button.disabled=true;let tab=null,copied=false;try{const task=copy(copyExcelText());try{tab=window.open('about:blank','_blank');if(tab){tab.document.title='Gestark · Excel';tab.document.body.textContent='Copiando datos…';tab.opener=null;}}catch{}if(!await task){closeTransferTab(tab);toast('No se pudo copiar la lista.',true);return;}copied=true;if(!activeSession()){closeTransferTab(tab);return;}if(!tab||tab.closed){toast(routes.preferNative?'Datos copiados. Usa «Solo abrir Excel» o «Abrir en navegador».':'Datos copiados. Usa «Solo abrir Excel Online».');return;}if(routes.preferNative){excelTabLinks(tab,routes);toast('Datos copiados. Abriendo Excel…');}else{tab.location.replace(routes.web);toast('Copiado. Abriendo Excel Online…');}}catch(err){closeTransferTab(tab);toast(copied?'Datos copiados. Abre Excel desde el enlace disponible.':'No se pudo copiar la lista.',!copied);}finally{button.disabled=!state.items.length||!state.online||!activeSession();}}

function initEvents(){
 const guide=$('excel-copy-guide');if(guide&&EXCEL_ADVANCED)guide.textContent='Copia cliente, fórmula del monto y estado. Usa solo filas vacías de Chicureo con la fecha correcta. Comprueba los códigos en la barra de fórmulas antes de retirar cada registro.';
 document.addEventListener('gestark:sessionlost',()=>{state.sessionClosed=true;state.connected=false;state.online=false;state.unsubscribe?.();state.unsubscribe=null;state.items=[];if(state.modal?.open)state.modal.close();$('payment-duplicate')?.close();if($('clear-bank-dialog').open)$('clear-bank-dialog').close();$('workspace').hidden=true;$('manual-panel').hidden=true;},{once:true});
 $('note-form').addEventListener('submit',registerLite);
 $('copy-excel').addEventListener('click',async()=>{const groups=bankGroups();if(!groups.length)return;let ok;try{ok=await copy(copyExcelText())}catch(e){toast(errorText(e),true);return}toast(ok?'Copiados '+groups.length+' cliente(s): Nombre · Monto · Sí/No':'No se pudo copiar para Excel.',!ok)});
 $('send-wa').addEventListener('click',()=>{if(!state.items.length)return;const msg=whatsappText(),url='https://wa.me/?text='+encodeURIComponent(msg);if(url.length>6000){copy(msg).then(ok=>toast(ok?'Lista copiada para WhatsApp.':'No se pudo copiar.',!ok))}else{const helper=window.GestarkWhatsApp;if(helper?.device()!=='desktop'&&helper?.openDirect){const uid=state.user?.uid;helper.openDirect(url,true,()=>activeSession()&&state.user?.uid===uid);return;}const tab=reserveTransferTab();if(!helper?.launch(tab,url)){closeTransferTab(tab);showTransferLink({url});}}});
 let routes;try{routes=configureExcel();}catch(err){console.warn('Gestark: enlace de Excel no disponible',err);}
 $('copy-open-excel-online').addEventListener('click',()=>{if(!routes){toast('No se pudo preparar el enlace de Excel.',true);return;}void copyAndOpenExcel(routes);});
 const dlg=$('clear-bank-dialog'),ack=$('clear-bank-ack'),btn=$('clear-bank-confirm');
 let reviewed=[],clearing=false;
 function resetClear(){reviewed=[];ack.checked=false;btn.disabled=true}
 async function confirmClear(){
  if(clearing||!reviewed.length)return;
  const snapshot=reviewed,progress={done:0};
  clearing=true;btn.disabled=true;ack.disabled=true;
  if(dlg.open)dlg.close();
  try{
   const n=await clearBankData(snapshot,progress);
   if(activeSession())toast(n+' transferencia(s) eliminada(s). El efectivo se conserva.');
  }catch(e){
   if(activeSession())toast('Eliminaciones confirmadas: '+progress.done+' de '+snapshot.length+'. '+errorText(e)+' Verifica la lista antes de repetir.',true);
  }finally{clearing=false;ack.disabled=false;resetClear()}
 }
 $('clear-bank').addEventListener('click',()=>{
  if(clearing||!state.items.length||state.busy||!state.online||paymentDenied('pagosEliminar'))return;
  reviewed=state.items.slice();
  const message='Se eliminarán '+reviewed.length+' transferencia(s) revisadas en todos los dispositivos. Los registros nuevos y el efectivo se conservarán. Esta acción no se puede deshacer.';
  $('clear-bank-description').textContent=message;ack.checked=false;btn.disabled=true;
  if(dlg.showModal)dlg.showModal();else if(confirm(message))void confirmClear();else resetClear();
 });
 ack.addEventListener('change',()=>btn.disabled=clearing||!ack.checked);
 $('clear-bank-cancel').addEventListener('click',()=>dlg.close());
 dlg.addEventListener('close',()=>{if(!clearing&&!dlg.open)resetClear()});
 btn.addEventListener('click',()=>{if(ack.checked)void confirmClear()});
 $('clear-auto-cash').addEventListener('click',()=>{const reviewedCash=currentCash(),count=reviewedCash.length;if(!count)return;if(!confirm(`¿Ya registraste estos ${count} cobros en efectivo? Se borrarán únicamente de este dispositivo.`))return;try{const keys=new Set(reviewedCash.map(x=>JSON.stringify(x)));const next=readPaymentQueue().filter(x=>!keys.has(JSON.stringify(x)));localStorage.setItem(QUEUE_KEY,JSON.stringify(next));updateQueueView();toast('Efectivo vaciado en este dispositivo ✓')}catch{toast('No se pudo vaciar el efectivo.',true)}});
 document.addEventListener('gestark:ready',e=>{state.identity=e.detail;if(e.detail?.provider!=='firebase'){notice('Inicia sesión','warn');showAccessMessage('Inicia sesión en Gestark con una cuenta autorizada para ver las transferencias.');return}void initFirebase(e.detail)});
 if(window.GestarkAuth?.getUser?.()){const identity=window.GestarkAuth.getUser();if(identity?.provider==='firebase')void initFirebase(identity)};
 window.addEventListener('storage',e=>{if(e.key===QUEUE_KEY&&state.connected){updateQueueView();void syncContingencyQueue()}});
 window.addEventListener('online',()=>{contingencyRetryAfter=0;if(state.connected)void syncContingencyQueue()});
 window.addEventListener('focus',()=>{if(state.connected){updateQueueView();void syncContingencyQueue()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.connected){updateQueueView();void syncContingencyQueue()}});
}
initEvents();
const incorrectDeliveryType='Encomienda mal entregada';
// Enable only after the production Firestore allowlist accepts this new type.
const incorrectDeliveryEnabled=true;
const catalog=['Reemplazo de orden','Redestinación','Corregir comuna dentro de Santiago','Traer de Colina','Sacar a reparto','Recuperación de rezago','Modificación de datos','Devolución a origen','Seguimiento de encomienda','Otro requerimiento',...(incorrectDeliveryEnabled?[incorrectDeliveryType]:[])];
function cleanPhoneInput(v){return String(v??'').normalize('NFKC').replace(/[\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g,'').replace(/[\u2010-\u2015\u2212]/g,'-').trim();}
function clPhone(v){const raw=cleanPhoneInput(v);if(!/^\+?[\d\s().-]+$/.test(raw))return '';let n=raw.replace(/\D/g,'');if(raw.startsWith('+')&&!/^56\d{9}$/.test(n))return '';if(n.length===9)n='56'+n;return /^56[2-9]\d{8}$/.test(n)?n:''}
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

// Directorio compartido por los dos formularios. Caché breve solo en memoria.
let liteDirectory=null,liteDirectoryAt=0,liteDirectoryTask=null,liteDirectoryEpoch=0;
const liteDirectoryAllowed=()=>activeSession() && state.connected &&
 !(state.profile?.deniedPermissions||[]).includes('directorio') &&
 !(state.identity?.deniedPermissions||[]).includes('directorio');

async function liteContacts(){
 if(!liteDirectoryAllowed())throw Error('Directorio no disponible');
 if(liteDirectory&&Date.now()-liteDirectoryAt<300000)return liteDirectory;
 if(liteDirectoryTask)return liteDirectoryTask;
 const token=liteDirectoryEpoch,uid=state.user.uid;
 const task=state.fs.getDocsFromServer(state.fs.collection(state.db,'gestark_directorio_clientes_v1')).then(snapshot=>{
  if(token!==liteDirectoryEpoch||!liteDirectoryAllowed()||state.user.uid!==uid)throw Error('Sesión cambió');
  liteDirectory=snapshot.docs.map(d=>d.data()).filter(c=>typeof c.nombre==='string'&&clean(c.nombre)).map(c=>({
   name:clean(c.nombre),alias:clean(c.nombreAlternativo),phone:clean(c.telefono),rut:clean(c.rut),
   n:nameKey(c.nombre),a:nameKey(c.nombreAlternativo)
  }));
  liteDirectoryAt=Date.now();return liteDirectory;
 });
 liteDirectoryTask=task;
 try{return await task}finally{if(liteDirectoryTask===task)liteDirectoryTask=null}
}

function litePredictor(input,key,phone=null,rut=null){
 const list=document.createElement('div');list.id='lite-suggestions-'+key;list.className='lite-suggestions';
 list.hidden=true;list.setAttribute('role','listbox');list.setAttribute('aria-label','Clientes del directorio');
 const status=document.createElement('div');status.className='lite-predictor-info';status.setAttribute('role','status');status.hidden=true;
 input.after(list,status);input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');
 input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','false');
 input.setAttribute('autocomplete','off');input.setAttribute('spellcheck','false');
 let rows=[],active=-1,seq=0,picked=null,timer=null;
 const hide=()=>{seq++;clearTimeout(timer);rows=[];active=-1;list.hidden=true;list.replaceChildren();status.hidden=true;status.textContent='';input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')};
 function clearPicked(){
  if(picked&&input.value!==picked.name){
   if(phone&&phone.value===picked.phone)phone.value='';
   if(rut&&rut.value===picked.rut)rut.value='';
   picked=null;
  }
 }
 function message(s){status.hidden=false;status.textContent=s}
 function choose(c){
  if(!liteDirectoryAllowed()||input.disabled)return hide();
  input.value=c.name;
  if(phone)phone.value=c.phone;
  if(rut)rut.value=c.rut;
  picked=c;hide();input.focus({preventScroll:true});
 }
 function highlight(i){
  active=i;
  Array.from(list.children).forEach((node,k)=>node.setAttribute('aria-selected',String(k===i)));
  if(i>=0){const selected=list.children[i];input.setAttribute('aria-activedescendant',selected.id);selected.scrollIntoView({block:'nearest'})}
  else input.removeAttribute('aria-activedescendant');
 }
 async function search(token,q){
  if(token!==seq||document.activeElement!==input)return;
  if(!liteDirectoryAllowed()){if(state.identity?.deniedPermissions?.includes('directorio'))message('Directorio no autorizado. Puedes escribir manualmente.');return}
  message('Buscando clientes…');
  try{
   const contacts=await liteContacts();
   if(token!==seq||!liteDirectoryAllowed()||document.activeElement!==input||q!==nameKey(input.value))return;
   const rank=c=>c.n===q||c.a===q?0:c.n.startsWith(q)||c.a.startsWith(q)?1:2;
   rows=contacts.filter(c=>c.name.length<=input.maxLength&&(c.n.includes(q)||c.a.includes(q))).sort((a,b)=>rank(a)-rank(b)||a.n.localeCompare(b.n,'es')).slice(0,6);
   status.hidden=true;status.textContent='';
   if(!rows.length){message('Sin coincidencias. Puedes escribir manualmente.');return}
   rows.forEach((c,i)=>{
    const option=document.createElement('div');option.id=list.id+'-'+i;option.className='lite-suggestion';
    option.setAttribute('role','option');option.setAttribute('aria-selected','false');
    const name=document.createElement('strong');name.textContent=c.name;option.append(name);
    const meta=[c.alias&&c.alias!==c.name?c.alias:'',rut?c.rut:''].filter(Boolean).join(' · ');
    if(meta){const detail=document.createElement('small');detail.textContent=meta;option.append(detail)}
    option.addEventListener('pointerdown',e=>e.preventDefault());
    option.addEventListener('click',()=>choose(c));list.append(option);
   });
   list.hidden=false;input.setAttribute('aria-expanded','true');
  }catch(e){if(token===seq&&document.activeElement===input)message('Directorio no disponible. Puedes escribir manualmente.')}
 }
 function update(){
  clearPicked();hide();const q=nameKey(input.value);
  if(q.length<2||picked)return;
  const token=seq;timer=setTimeout(()=>void search(token,q),120);
 }
 input.addEventListener('input',update);
 input.addEventListener('focus',update);
 input.addEventListener('blur',hide);
 input.addEventListener('keydown',e=>{
  if(list.hidden)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();highlight((active+(e.key==='ArrowDown'?1:active<0?rows.length:-1)+rows.length)%rows.length);
  }else if(e.key==='Enter'&&active>=0){e.preventDefault();choose(rows[active])}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide()}
 });
 input.form.addEventListener('reset',()=>{picked=null;hide()});
 input.form.addEventListener('submit',hide);
 const dialog=input.closest('dialog');if(dialog)dialog.addEventListener('close',()=>{picked=null;hide()});
 document.addEventListener('gestark:sessionlost',()=>{picked=null;hide()});
}
litePredictor($('client'),'payment');
litePredictor(inputs.client,'case',inputs.phone,inputs.rut);
document.addEventListener('gestark:sessionlost',()=>{liteDirectoryEpoch++;liteDirectory=null;liteDirectoryAt=0;liteDirectoryTask=null});

})();
