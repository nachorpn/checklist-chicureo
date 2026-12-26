/* Gestark V69.17 — herramientas compartidas de expediente, sin consultas adicionales. */
(function(root){
'use strict';
const string=v=>String(v??'');
const validOf=v=>/^\d{9}$/.test(string(v));
function ticketFor(c){return c.source!=='topdesk'&&c.contingency?'':string(c.ticket).trim();}
function replacementFor(c){return validOf(c.replacement)&&c.replacement!==c.of?string(c.replacement):'';}
function candidateIds(list){return [...list.querySelectorAll('button.case[data-id]')].map(b=>Number(b.dataset.id)).filter(n=>Number.isSafeInteger(n)&&n>0);}
function neighbor(ids,current,delta){if(!ids.length||![1,-1].includes(delta))return null;const at=ids.indexOf(current),next=at<0?(delta===1?0:ids.length-1):at+delta;return ids[next]??null;}
function editReason(c){if(!c||c.state>=3)return 'La gestión finalizada está protegida.';if(c.noahOmitted===true)return 'Gestión Noah: su historial está protegido por las reglas actuales.';if((c.history||[]).length>=100)return 'El historial alcanzó su límite de 100 modificaciones.';return '';}
function descriptionPatch(c,value,identity,at){
 const reason=editReason(c);if(reason)throw Error(reason);
 const note=string(value).trim();if(note.length>1000)throw Error('La descripción admite hasta 1.000 caracteres.');
 if(note===string(c.note))return null;
 if(!/^[A-Z0-9_-]{2,30}$/.test(identity||'')||!Number.isSafeInteger(at)||at<=0)throw Error('No se pudo verificar la identidad de edición.');
 return {note,history:[...(c.history||[]),{from:c.type,to:c.type,at,actor:identity,actions:'Descripción editada.\nAnterior: '+(c.note||'(sin descripción)')+'\nNueva: '+(note||'(sin descripción)')}]};
}
const requests={'Reemplazo de orden':'reemplazo de la orden','Redestinación':'redestinación de la encomienda','Corregir comuna dentro de Santiago':'corrección de la comuna','Traer de Colina':'traslado a la sucursal Chicureo','Sacar a reparto':'salida a reparto de la encomienda','Recuperación de rezago':'recuperación de la encomienda en rezago','Modificación de datos':'gestión de la modificación de datos','Cambio de datos destinatario / Sacar a reparto':'modificación de datos del destinatario y salida a reparto','Devolución a origen':'devolución a origen','Seguimiento de encomienda':'seguimiento de la encomienda','Encomienda mal entregada':'revisión y recuperación de la encomienda mal entregada','Otro requerimiento':'requerimiento registrado'};
function draft(c){
 const ticket=ticketFor(c),newOf=replacementFor(c),type=string(c.type),request=Object.prototype.hasOwnProperty.call(requests,type)?requests[type]:'requerimiento registrado';
 const subject='Insistencia | '+type+' | OF '+c.of+(ticket?' | Ticket '+ticket:'');
 const lines=['Estimados,','','Junto con saludar, reiteramos la solicitud de '+request+' correspondiente a la OF '+c.of+'.','','OF original: '+c.of];
 if(newOf)lines.push('Nueva OF: '+newOf);if(ticket)lines.push('Ticket Topdesk: '+ticket);else if(c.contingency&&c.source!=='topdesk')lines.push('Solicitud por contingencia, sin ticket Topdesk.');
 lines.push('','Agradeceremos confirmar el estado de la solicitud y apoyar su resolución a la brevedad.','','Saludos cordiales,','Starken · Sucursal Chicureo');
 const body=lines.join('\n');return {subject,body,full:'Asunto: '+subject+'\n\n'+body};
}
function keyboardAllowed(e,modal){return !modal&&!e.defaultPrevented&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&['ArrowUp','ArrowDown'].includes(e.key)&&!e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="combobox"],[role="textbox"],a,button:not(.case):not(.gs-exp-nav-btn),summary');}
const models={validOf,ticketFor,replacementFor,candidateIds,neighbor,editReason,descriptionPatch,draft,keyboardAllowed};root.GestarkExpedienteModels=models;
const doc=root.document;if(!doc||!doc.getElementById('requirement-filter'))return;
const el=(tag,cls='',text='')=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const list=$('list'),title=$('detail-title'),filter=$('requirement-filter');
// Las opciones usan el catálogo operativo real, también el tipo especial recibido de Topdesk.
for(const type of new Set([...catalog,...tdTypes])){const option=el('option','',type);option.value=type;filter.append(option);}
filter.addEventListener('change',()=>renderList());
function active(){return ready&&!blocked&&!!actor;}
function current(id){const c=getCase();return active()&&c?.id===id?c:null;}
function renderedIds(){return list.ltIds||candidateIds(list);}
function refreshNavigation(){const ids=renderedIds(),i=ids.indexOf(selected),nav=title.querySelector('.gs-exp-nav');if(!nav)return;const disabled=!active()||finalizing;nav.querySelector('[data-exp-dir="-1"]').disabled=disabled||neighbor(ids,selected,-1)===null;nav.querySelector('[data-exp-dir="1"]').disabled=disabled||neighbor(ids,selected,1)===null;nav.querySelector('.gs-exp-position').textContent=i<0?'Fuera del filtro':(i+1)+' / '+ids.length;}
async function move(delta){
 if(!active()||finalizing||doc.querySelector('dialog[open]')||neighbor(renderedIds(),selected,delta)===null)return false;
 const token=epoch,id=selected,stageRoot=$('stage-root');finalizing=true;stageRoot.inert=true;stageRoot.setAttribute('aria-busy','true');refreshNavigation();
 try{
  // Utiliza la misma cola de confirmación de las transiciones. Nunca abre otro caso antes del guardado.
  await flush();
  if(epoch!==token||!active()||selected!==id||doc.querySelector('dialog[open]'))return false;
  const next=neighbor(renderedIds(),id,delta);if(next===null||!cases.some(c=>c.id===next))return false;
  finalizing=false;selectCase(next);return true;
 }catch{if(epoch===token&&active())toast('No se confirmó el guardado. Permanece en el expediente.');return false;}
 finally{if(epoch===token){finalizing=false;stageRoot.inert=false;stageRoot.removeAttribute('aria-busy');refreshNavigation();}}
}
function btn(label,cls,action,svg){const b=el('button',cls);b.type='button';b.setAttribute('aria-label',label);b.title=label;if(svg)b.innerHTML=svg;else b.textContent=label;b.addEventListener('click',action);return b;}
function copyButton(id,key,expected){const label=key==='of'?'Copiar OF original':key==='replacement'?'Copiar nueva OF':'Copiar ticket';return btn(label,'gs-exp-copy',()=>{const c=current(id);if(!c||finalizing)return;const v=key==='of'?string(c.of):key==='replacement'?replacementFor(c):ticketFor(c);if(v&&v===expected)void copy(v);else toast('El dato cambió. Revisa el expediente antes de copiar.');},icon('copy'));}
const dialog=el('dialog','modal gs-exp-dialog');dialog.id='gs-exp-description-dialog';dialog.setAttribute('aria-labelledby','gs-exp-description-heading');
dialog.innerHTML='<form><h2 id="gs-exp-description-heading">Editar descripción</h2><button type="button" class="gs-exp-close" aria-label="Cerrar ventana">×</button><p id="gs-exp-edit-ref"></p><div class="field"><label for="gs-exp-description">Descripción del requerimiento</label><textarea id="gs-exp-description" rows="5" maxlength="1000"></textarea></div><p class="gs-exp-edit-status" role="status" aria-live="polite" hidden></p><div class="bottom-actions"><button type="button" class="ghost gs-exp-cancel">Cancelar</button><button type="submit" class="primary gs-exp-save">Guardar cambios</button></div></form>';
doc.body.append(dialog);
const form=dialog.querySelector('form'),area=dialog.querySelector('textarea'),status=dialog.querySelector('.gs-exp-edit-status'),cancel=dialog.querySelector('.gs-exp-cancel'),close=dialog.querySelector('.gs-exp-close'),save=dialog.querySelector('.gs-exp-save');let editing=null,editBusy=false;
function editNotice(msg){status.textContent=msg;status.hidden=!msg;}
function editLock(b){editBusy=b;dialog.setAttribute('aria-busy',String(b));area.disabled=cancel.disabled=close.disabled=save.disabled=b;if(!b)save.disabled=!editing||area.value.trim()===editing.note;}
function endEdit(){if(!editBusy&&dialog.open)dialog.close();}
cancel.addEventListener('click',endEdit);close.addEventListener('click',endEdit);dialog.addEventListener('cancel',e=>{e.preventDefault();endEdit();});dialog.addEventListener('close',()=>{editing=null;area.value='';editBusy=false;editNotice('');editLock(false);});area.addEventListener('input',()=>{if(!editBusy)editLock(false);});
function openEditor(id){const c=current(id);if(!c||finalizing||doc.querySelector('dialog[open]'))return;const reason=editReason(c);if(reason){toast(reason);return;}editing={id,epoch,actor:actor.uid,note:string(c.note),type:c.type};area.value=editing.note;dialog.querySelector('#gs-exp-edit-ref').textContent='OF '+c.of+' · '+c.type;editNotice('');editLock(false);dialog.showModal();area.focus();}
function sameEdit(ctx){const c=current(ctx.id);return epoch===ctx.epoch&&actor?.uid===ctx.actor&&c&&string(c.note)===ctx.note&&c.type===ctx.type&&!editReason(c);}
form.addEventListener('submit',async e=>{e.preventDefault();if(editBusy||!editing||!sameEdit(editing)||finalizing){editNotice('El expediente cambió. Cierra la ventana y vuelve a abrirlo.');return;}const ctx=editing,value=area.value;editLock(true);editNotice('Guardando…');try{
 // Primero confirma cualquier cambio operativo anterior; después añade solo nota e historial.
 await flush();if(!dialog.open||editing!==ctx||!sameEdit(ctx)||finalizing){if(dialog.open&&editing===ctx)editNotice('El expediente cambió. Revisa su estado antes de editar.');return;}
 const c=getCase(),patch=descriptionPatch(c,value,actor.username,Date.now());if(!patch){dialog.close();return;}
 const ok=await saveCaseAdvance(c,x=>{x.note=patch.note;x.history=patch.history;},()=>{renderList();renderDetail();toast('Descripción guardada correctamente.');});
 if(dialog.open&&editing===ctx){if(ok)dialog.close();else editNotice('No se confirmó el guardado. Revisa la conexión y el estado del expediente.');}
 }catch(e){if(dialog.open&&editing===ctx)editNotice(e.message||'No se pudo confirmar el guardado.');}finally{if(editing===ctx){editLock(false);refreshNavigation();}}});
function toolsFor(c){
 const h2=title.querySelector('h2');if(h2&&!h2.querySelector('.gs-exp-of-group')){const oldSub=h2.querySelector('.subof');const group=el('span','gs-exp-of-group');group.append(el('span','',string(c.of)));if(validOf(c.of))group.append(copyButton(c.id,'of',string(c.of)));h2.replaceChildren(group);if(oldSub){const pair=el('span','gs-exp-of-group');pair.append(oldSub);if(replacementFor(c))pair.append(copyButton(c.id,'replacement',replacementFor(c)));h2.append(pair);}}
 title.querySelector('.gs-exp-nav')?.remove();
 const nav=el('div','gs-exp-nav');const prev=btn('Expediente anterior','gs-exp-nav-btn',()=>void move(-1),'<span aria-hidden="true">‹</span>');prev.dataset.expDir='-1';const next=btn('Expediente siguiente','gs-exp-nav-btn',()=>void move(1),'<span aria-hidden="true">›</span>');next.dataset.expDir='1';const position=el('span','gs-exp-position');position.setAttribute('aria-live','polite');nav.append(prev,position,next);
 if(c.state<3){const reason=editReason(c),edit=btn('Editar descripción','gs-exp-edit',()=>openEditor(c.id));if(reason){edit.disabled=true;edit.title=reason;edit.setAttribute('aria-label','Editar descripción · '+reason);}nav.append(edit);}
 title.append(nav);refreshNavigation();
 if(completedState(c)!==2)return;
 const stageBox=$('stage-root').querySelector('.stage');if(!stageBox)return;
 stageBox.querySelector('.gs-exp-followup')?.remove();
 const card=el('section','white gs-exp-followup');card.setAttribute('aria-label','Resumen de seguimiento');card.append(el('strong','','Resumen de seguimiento'));
 const fields=el('div','gs-exp-fields');const add=(label,value,key)=>{const row=el('div','gs-exp-field');const info=el('div','gs-exp-field-info');info.append(el('small','',label),el('b','',value||'No registrado'));row.append(info);if(value)row.append(copyButton(c.id,key,value));fields.append(row);};
 add('OF original',validOf(c.of)?string(c.of):'','of');if(c.type==='Reemplazo de orden'||c.replacement)add('Nueva OF',replacementFor(c),'replacement');add('Ticket Topdesk',ticketFor(c),'ticket');card.append(fields);
 const details=el('details','gs-exp-mail-preview'),summary=el('summary','','Ver correo de insistencia');const subject=el('p','gs-exp-subject'),message=el('div','message');const email=draft(c);subject.textContent='Asunto: '+email.subject;message.textContent=email.body;details.append(summary,subject,message);card.append(details);
 const copyEmail=btn('Copiar correo de insistencia','action gs-exp-mail-copy',()=>{const live=current(c.id);if(live&&!finalizing&&completedState(live)===2)void copy(draft(live).full);});copyEmail.prepend(el('span','gs-exp-copy-icon'));copyEmail.firstChild.innerHTML=icon('copy');card.append(copyEmail);
 const stageTitle=stageBox.querySelector('.stage-title');if(stageTitle)stageTitle.after(card);else stageBox.prepend(card);
}
// Wrappers no destructivos: se ejecutan después del render original y de los módulos existentes.
const baseList=renderList;renderList=function(...args){const out=baseList.apply(this,args);refreshNavigation();return out;};
const baseDetail=renderDetail;renderDetail=function(...args){const out=baseDetail.apply(this,args);const c=getCase();if(active()&&c)toolsFor(c);return out;};
doc.addEventListener('keydown',e=>{if(!active()||finalizing||!keyboardAllowed(e,!!doc.querySelector('dialog[open]')))return;const delta=e.key==='ArrowDown'?1:-1;if(neighbor(renderedIds(),selected,delta)===null)return;e.preventDefault();void move(delta);});
// En una carga normal la autenticación aún está en curso; si ya terminó, refresca sin pedir datos.
if(active()){renderList();if(getCase())renderDetail();}
})(typeof window==='undefined'?globalThis:window);
