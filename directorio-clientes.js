/* Gestark · Directorio de clientes · v2026.11.23.31
 * Fuente única: Firestore. No guarda los datos del directorio en GitHub ni localStorage.
 * RUT módulo 11; móvil Chile +56 9 XXXXXXXX; XLSX auténtico autocontenido.
 */
(() => {
'use strict';
const SDK='https://www.gstatic.com/firebasejs/12.11.0/';
const COLLECTION='gestark_directorio_clientes_v1';
const FIELDS=[
  ['nombre','Nombre'],['nombreAlternativo','Nombre alternativo'],['rut','RUT'],['telefono','Teléfono'],['factura','Factura'],
  ['razonSocial','Razón social'],['rutFactura','RUT facturación'],['giro','Giro'],
  ['direccion','Dirección tributaria'],['comuna','Comuna'],['correoFactura','Correo facturación']
];
const $=id=>document.getElementById(id);
const t=(id,v)=>{$(id).textContent=v};
const clean=value=>String(value||'').trim().replace(/\s+/g,' ');
const fold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es-CL');
const collator=new Intl.Collator('es-CL',{sensitivity:'base',numeric:true});
let contacts=[],user=null,client=null,unsub=null,editingId=null,loaded=false,serverReady=false;
let renderQueued=false,pendingContact=null;
function canDeleteContact(profile){return profile?.provider==='firebase'&&!!profile.uid&&profile.role==='admin'&&profile.username==='CIBC';}
// Estado visual en memoria; no se modifica Firestore ni se guardan datos de factura localmente.
const expandedInvoices=new Set();

function rutParts(value){
 const compact=String(value||'').toUpperCase().replace(/[^0-9K]/g,'').slice(0,9);
 if(compact.length<2)return null;
 const body=compact.slice(0,-1),dv=compact.slice(-1);
 if(!/^\d{1,8}$/.test(body)||!/^[0-9K]$/.test(dv)||Number(body)===0)return null;
 let sum=0,weight=2;
 for(let i=body.length-1;i>=0;i--){sum+=Number(body[i])*weight;weight=weight===7?2:weight+1;}
 const rest=11-sum%11;
 const actual=rest===11?'0':rest===10?'K':String(rest);
 return {body,dv,valid:actual===dv,id:body+'-'+dv,formatted:body.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+dv};
}
function formatRutInput(input){
 const v=String(input.value||'').toUpperCase().replace(/[^0-9K]/g,'').slice(0,9);
 if(v.length<2){input.value=v;return}
 const body=v.slice(0,-1),dv=v.slice(-1);
 input.value=body.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+dv;
}
function rutFeedback(id,hint){const part=rutParts($(id).value);const isValid=part&&part.valid;
 t(hint,$(id).value?(isValid?'✓ RUT válido':'RUT sin verificar o inválido'):'');
 $(hint).style.color=isValid?'#15805b':'#b03439';
 return isValid?part:null;
}
// Admite formato chileno completo, +569..., 569..., 9XXXXXXXX y
// XXXXXXXX (ocho dígitos locales, se antepone 9 automáticamente).
// Ignora separadores de WhatsApp, pero jamás trunca dígitos sobrantes.
function mobile(value){
 let d=String(value||'').replace(/\D/g,'');
 if(d.startsWith('0056'))d=d.slice(4);
 else if(d.startsWith('56'))d=d.slice(2);
 if(d.startsWith('09')&&d.length===10)d=d.slice(1);
 if(d.length===8)d='9'+d;
 if(!/^9[0-9]{8}$/.test(d))return null;
 return '+56 9 '+d.slice(1);
}
// No inferir dígitos al contactar: solo móviles completos y separadores conocidos.
function contactDestination(value){
 const raw=String(value||'').trim();
 if(!/^[+0-9 ().-]+$/.test(raw))return null;
 const match=raw.replace(/[ ().-]/g,'').match(/^(?:(?:\+56|0056|56))?(9\d{8})$/);
 if(!match)return null;
 return {digits:'56'+match[1],display:'+56 9 '+match[1].slice(1,5)+' '+match[1].slice(5)};
}
function phoneHint(message,valid=false){
 const field=$('phone'),hint=$('phone-hint');
 hint.textContent=message;
 hint.dataset.invalid=String(!valid&&!!field.value.trim());
 hint.style.color=valid?'#147c56':'#b03439';
 field.setAttribute('aria-invalid',String(!valid&&!!field.value.trim()));
}
function phoneChanged(fromPaste=false,final=false){
 const input=$('phone'),value=input.value.trim();
 if(!value){phoneHint('Escribe o pega desde WhatsApp; se adaptará automáticamente.');return}
 // No anteponer el 9 a los ocho primeros dígitos mientras el usuario escribe:
 // puede estar ingresando un móvil de nueve dígitos, aún incompleto.
 if(!fromPaste&&!final&&/^\d{8}$/.test(value)){
  phoneHint('Completa los 9 dígitos o sal del campo para adaptar 8 dígitos.',true);
  return;
 }
 const formatted=mobile(value);
 if(formatted){
  input.value=formatted;
  phoneHint(fromPaste?'✓ Número de WhatsApp adaptado al formato Gestark.':'✓ Teléfono válido',true);
 }else{
  phoneHint('Revisa el número: se requiere un móvil chileno de 9 dígitos (9 + 8 dígitos).');
 }
}
function phonePasted(event){
 const incoming=event.clipboardData?.getData('text/plain');
 if(!incoming)return;
 event.preventDefault();
 // En un campo de teléfono el pegado sustituye el contenido anterior.
 // Si llega más de un número o uno mal formado, se deja visible para corregir.
 const text=incoming.trim();
 $('phone').value=mobile(text)||text.slice(0,90);
 phoneChanged(true);
}
function normalizeContact(x,id){
 const invoice=x?.facturacion&&typeof x.facturacion==='object'?x.facturacion:null;
 return {id,nombre:clean(x?.nombre),nombreAlternativo:clean(x?.nombreAlternativo),rut:clean(x?.rut),telefono:clean(x?.telefono),
   factura:!!invoice,razonSocial:clean(invoice?.razonSocial),rutFactura:clean(invoice?.rut),
   giro:clean(invoice?.giro),direccion:clean(invoice?.direccion),comuna:clean(invoice?.comuna),
   correoFactura:clean(invoice?.correo)};
}
function matched(){
 const words=fold($('filter').value).split(/\s+/).filter(Boolean);
 return !words.length?contacts:contacts.filter(c=>{
  const line=fold(FIELDS.map(([key])=>key==='factura'?(c.factura?'sí factura':'no factura'):c[key]).join(' '));
  const numbers=[c.telefono,c.rut,c.rutFactura].filter(Boolean).map(v=>fold(v).replace(/[^0-9k]/g,''));
  return words.every(w=>{
   if(line.includes(w))return true;
   if(!/^[+()\d.k-]+$/.test(w))return false;
   const digits=w.replace(/[^0-9k]/g,'');
   return digits.length>=3&&numbers.some(v=>v.includes(digits));
  });
 });
}
function el(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e}
// La ficha tributaria se construye con textContent: los datos son de solo lectura.
function invoicePanel(c){
 const panel=el('section','invoice-details');panel.id='invoice-details-'+c.id;panel.hidden=!expandedInvoices.has(c.id);
 panel.setAttribute('aria-label','Datos de facturación de '+c.nombre);
 panel.append(el('h3','invoice-details-title','Datos de facturación'));
 const list=el('dl','invoice-details-grid');
 for(const [key,label,wide] of [
  ['razonSocial','Razón social',true],['rutFactura','RUT de facturación',false],
  ['giro','Giro',false],['direccion','Dirección tributaria',true],
  ['comuna','Comuna',false],['correoFactura','Correo de facturación',false]
 ]){
  const field=el('div','invoice-detail'+(wide?' full':''));
  field.append(el('dt','',label),el('dd',c[key]?'':'not-provided',c[key]||'No informado'));
  list.append(field);
 }
 panel.append(list);return panel;
}
function invoiceToggleState(row,open){
 const panel=row.querySelector('.invoice-details');if(!panel)return;
 panel.hidden=!open;row.classList.toggle('invoice-expanded',open);
 for(const toggle of row.querySelectorAll('[data-invoice-toggle]'))toggle.setAttribute('aria-expanded',String(open));
 const label=row.querySelector('.invoice-toggle-label');if(label)label.textContent=open?'Ocultar factura':'Ver factura';
 const badge=row.querySelector('.invoice-toggle');if(badge)badge.title=open?'Ocultar datos de facturación':'Mostrar datos de facturación';
}
function communicationIcon(kind){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 for(const data of kind==='whatsapp'
  ?['M21 11.7a9 9 0 0 1-9.2 9 9 9 0 0 1-4.1-1L3 21l1.3-4.5A9 9 0 1 1 21 11.7Z','M8.4 7.1c-.7.5-.8 1.3-.5 2.3.8 2.6 3.1 5 5.7 5.8 1 .3 1.8.2 2.3-.5l.4-.7-2.5-1.3-.7.8a6.6 6.6 0 0 1-3-3l.8-.7-1.3-2.5Z']
  :['M7 3H4.5C3.7 3 3 3.7 3 4.5 3 13.6 10.4 21 19.5 21c.8 0 1.5-.7 1.5-1.5V17l-5-2-1.8 2a14 14 0 0 1-7.2-7.2L9 8Z']){
  const path=document.createElementNS(ns,'path');path.setAttribute('d',data);svg.append(path);
 }
 return svg;
}
function phoneCell(c){
 const cell=el('div','phone-cell cell'),destination=contactDestination(c.telefono);
 cell.append(el('span','phone',c.telefono||'Sin teléfono'));
 if(!destination)return cell;
 const group=el('div','communication-actions');group.setAttribute('role','group');group.setAttribute('aria-label','Contactar a '+c.nombre);
 for(const [kind,label] of [['whatsapp','WhatsApp'],['call','Llamar']]){
  const b=el('button','communication-button');b.type='button';b.dataset.communicate=kind;b.dataset.contactId=c.id;
  b.setAttribute('aria-label',label+' · '+c.nombre);b.setAttribute('aria-haspopup','dialog');b.title=label;
  b.append(communicationIcon(kind),el('span','',label));group.append(b);
 }
 cell.append(group);return cell;
}
function requestCommunication(id,kind){
 if(!user||!loaded||!['call','whatsapp'].includes(kind))return;
 const c=contacts.find(x=>x.id===id),destination=c&&contactDestination(c.telefono);
 if(!destination||$('communication-dialog').open)return;
 const selection={id,kind,digits:destination.digits,name:c.nombre};pendingContact=selection;
 const whatsapp=kind==='whatsapp';
 t('communication-heading',whatsapp?'¿Abrir WhatsApp?':'¿Llamar a este contacto?');
 t('communication-name',c.nombre);
 t('communication-phone',destination.display);
 t('communication-description',whatsapp?'Se abrirá el chat. No se enviará ningún mensaje automáticamente.':'Se abrirá el teléfono de tu dispositivo para realizar la llamada.');
 t('communication-confirm',whatsapp?'Abrir WhatsApp':'Llamar');
 t('communication-error','');
 openDialog('communication-dialog');
 $('communication-cancel').focus({preventScroll:true});
 // Evita que un segundo toque accidental abra el destino al aparecer el diálogo.
 $('communication-confirm').disabled=true;
 setTimeout(()=>{if(pendingContact===selection&&$('communication-dialog').open)$('communication-confirm').disabled=false},400);
}
function clearCommunication(){
 pendingContact=null;
 t('communication-name','');t('communication-phone','');t('communication-error','');
}
function confirmCommunication(){
 const pending=pendingContact;
 if(!$('communication-dialog').open||!pending||$('communication-confirm').disabled)return;
 const c=contacts.find(x=>x.id===pending.id),destination=c&&contactDestination(c.telefono);
 // Revalidar el destinatario por si se cambió o eliminó durante la confirmación.
 if(!user||!loaded||!destination||c.nombre!==pending.name||destination.digits!==pending.digits){
  t('communication-error','El contacto cambió o ya no está disponible. Cancela y revisa su teléfono.');
  return;
 }
 const a=el('a','');
 a.href=pending.kind==='whatsapp'?'https://wa.me/'+destination.digits:'tel:+'+destination.digits;
 if(pending.kind==='whatsapp'){a.target='_blank';a.rel='noopener noreferrer';}
 // Solo el clic explícito del botón de confirmación puede abrir un destino externo.
 pendingContact=null;closeDialog('communication-dialog');
 a.hidden=true;document.body.append(a);a.click();a.remove();
}
function render(){
 renderQueued=false;
 const matches=matched();t('total',($('filter').value.trim()?matches.length+' de ':'')+contacts.length+' clientes');
 const host=$('list');host.replaceChildren();
 if(!matches.length){host.append(el('div','empty',loaded?'No hay clientes que coincidan.':'Cargando contactos…'));return}
 const head=el('div','head');['Nombre','RUT','Teléfono','Factura',''].forEach(s=>head.append(el('span','',s)));host.append(head);
 const frag=document.createDocumentFragment();
 for(const c of matches){
  const row=el('div',c.factura?'entry needs-invoice':'entry');
  const nameStack=el('div','name-stack cell');
  const name=el(c.factura?'button':'div','person'+(c.factura?' invoice-name-toggle':''),c.nombre);
  if(c.factura){name.type='button';name.dataset.invoiceToggle=c.id;name.setAttribute('aria-controls','invoice-details-'+c.id);name.setAttribute('aria-label','Datos de facturación de '+c.nombre);}
  nameStack.append(name);
  if(c.nombreAlternativo)nameStack.append(el('div','alternate-name','También: '+c.nombreAlternativo));
  row.append(nameStack,el('div','rut cell',c.rut));
  row.append(phoneCell(c));
  const badge=el(c.factura?'button':'div',c.factura?'tag is-invoice invoice-toggle':'tag',c.factura?undefined:'—');
  if(c.factura){
   badge.type='button';badge.dataset.invoiceToggle=c.id;badge.setAttribute('aria-controls','invoice-details-'+c.id);
   badge.append(el('span','invoice-toggle-label','Ver factura'),el('span','invoice-chevron',''));
  }
  row.append(badge);
  const actions=el('div','rowactions');
  const edit=el('button','iconbtn','Editar');edit.type='button';edit.dataset.edit=c.id;edit.setAttribute('aria-label','Editar '+c.nombre);
  actions.append(edit);
  if(canDeleteContact(user)){const del=el('button','iconbtn','×');del.type='button';del.dataset.delete=c.id;del.title='Eliminar';del.setAttribute('aria-label','Eliminar '+c.nombre);actions.append(del);}
  row.append(actions);
  if(c.factura){row.append(invoicePanel(c));invoiceToggleState(row,expandedInvoices.has(c.id));}
  frag.append(row);
 }
 host.append(frag);
}
function queueRender(){if(renderQueued)return;renderQueued=true;requestAnimationFrame(render)}
function setStatus(msg,bad){t('status',msg);$('status').style.color=bad?'#ad4439':'#71887a'}
function openDialog(id){$(id).showModal()}
function closeDialog(id){$(id).close()}
function invoiceVisibility(){
 const enabled=$('invoice-enabled').checked;
 $('invoice-fields').hidden=!enabled;
 // Solo razón social y giro son obligatorios si se habilita facturación.
 $('invoice-name').required=enabled;
 $('invoice-business').required=enabled;
}
function editContact(id){
 const c=contacts.find(x=>x.id===id);if(!c)return;
 editingId=id;$('contact-form').reset();t('contact-heading','Editar contacto');t('contact-error','');
 $('name').value=c.nombre;$('alternate-name').value=c.nombreAlternativo;$('rut').value=c.rut;$('phone').value=c.telefono;
 $('invoice-enabled').checked=c.factura;invoiceVisibility();
 $('invoice-name').value=c.razonSocial;$('invoice-rut').value=c.rutFactura;
 $('invoice-business').value=c.giro;$('invoice-address').value=c.direccion;
 $('invoice-city').value=c.comuna;$('invoice-email').value=c.correoFactura;
 rutFeedback('rut','rut-hint');rutFeedback('invoice-rut','invoice-rut-hint');
 phoneChanged();openDialog('contact-dialog');
}
function addContact(){
 editingId=null;$('contact-form').reset();t('contact-heading','Agregar contacto');t('contact-error','');
 t('rut-hint','');t('invoice-rut-hint','');phoneHint('Escribe o pega desde WhatsApp; se adaptará automáticamente.');invoiceVisibility();
 // Evitar que iOS abra el teclado y amplíe la vista al mostrar el formulario.
 openDialog('contact-dialog');
}
function getFormData(){
 const nombre=clean($('name').value),nombreAlternativo=clean($('alternate-name').value);
 if(!nombre)throw Error('Ingresa el nombre del cliente.');
 if(nombreAlternativo.length>100)throw Error('El nombre alternativo admite hasta 100 caracteres.');
 const rut=rutFeedback('rut','rut-hint');if(!rut)throw Error('El RUT del cliente es inválido (módulo 11).');
 const telefono=mobile($('phone').value);if(!telefono)throw Error('El teléfono debe ser un móvil chileno: +56 9 91919191.');
 let facturacion=null;
 if($('invoice-enabled').checked){
   const razonSocial=clean($('invoice-name').value);
   const giro=clean($('invoice-business').value);
   const rutEscrito=clean($('invoice-rut').value);
   const direccion=clean($('invoice-address').value),comuna=clean($('invoice-city').value);
   const correo=clean($('invoice-email').value).toLowerCase();
   if(!razonSocial||!giro)throw Error('Para facturar, completa Razón social y Giro.');
   // RUT y correo son opcionales, pero se validan si el usuario los completa.
   let invoiceRut=null;
   if(rutEscrito){
    invoiceRut=rutFeedback('invoice-rut','invoice-rut-hint');
    if(!invoiceRut)throw Error('El RUT de facturación es inválido. Déjalo vacío o ingresa uno válido.');
   }else{
    t('invoice-rut-hint','');
   }
   if(correo&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo))throw Error('El correo de facturación no es válido. Déjalo vacío o ingresa uno válido.');
   // Firestore conserva los seis campos; los opcionales vacíos se guardan como ''.
   facturacion={razonSocial,rut:invoiceRut?invoiceRut.formatted:'',giro,direccion,comuna,correo};
 }
 return {id:rut.id,nombre,nombreAlternativo,rut:rut.formatted,telefono,facturacion};
}
async function saveContact(event){
 event.preventDefault();t('contact-error','');
 if(!client||!serverReady){t('contact-error','Espera a que se actualice el directorio antes de guardar.');return}
 if(!navigator.onLine){t('contact-error','Sin conexión. Conserva el formulario abierto e inténtalo al volver la red.');return}
 let data;try{data=getFormData()}catch(e){t('contact-error',e.message);return}
 const save=$('save');save.disabled=true;save.textContent='Guardando…';
 try{
  const fs=client.fs,db=client.db,newRef=fs.doc(db,COLLECTION,data.id);
  const oldId=editingId;
  await fs.runTransaction(db,async tx=>{
   const existing=await tx.get(newRef);
   let oldRef=null,old=null;
   if(oldId&&oldId!==data.id){oldRef=fs.doc(db,COLLECTION,oldId);old=await tx.get(oldRef);if(!old.exists())throw Error('El contacto original ya no existe.');}
   if(existing.exists()&&oldId!==data.id)throw Error('Este RUT ya está registrado en el directorio.');
   if(oldId&&!existing.exists()&&oldId===data.id)throw Error('Este contacto fue eliminado por otro usuario.');
   const createdAt=(old||existing).exists()?(old||existing).data().createdAt:fs.serverTimestamp();
   tx.set(newRef,{nombre:data.nombre,nombreAlternativo:data.nombreAlternativo,rut:data.rut,telefono:data.telefono,facturacion:data.facturacion,
     createdAt,updatedAt:fs.serverTimestamp(),updatedBy:user.uid});
   if(oldRef)tx.delete(oldRef);
  });
  closeDialog('contact-dialog');setStatus('Contacto guardado.',false);
 }catch(e){t('contact-error',e?.code==='permission-denied'?'Tu cuenta no puede guardar contactos. Consulta al administrador.':(e?.code?'No pudimos guardar el contacto. Revisa la conexión.':e?.message||'No pudimos guardar el contacto.'));}
 finally{save.disabled=false;save.textContent='Guardar contacto'}
}
async function deleteContact(id){
 if(!canDeleteContact(user)||!canDeleteContact(window.GestarkAuth?.getUser?.())||window.GestarkAuth.getUser().uid!==user.uid){setStatus('Solo el administrador puede eliminar clientes.',true);return;}
 const c=contacts.find(x=>x.id===id);if(!c||!client)return;
 if(!confirm('¿Eliminar a '+c.nombre+' ('+c.rut+') del directorio?'))return;
 if(!navigator.onLine){setStatus('Sin internet. No se eliminó el contacto.',true);return}
 try{await client.fs.deleteDoc(client.fs.doc(client.db,COLLECTION,id));setStatus('Contacto eliminado.',false)}
 catch(e){setStatus('No pudimos eliminar el contacto. Revisa la lista antes de reintentar.',true)}
}
function buildExportFields(){
 const host=$('export-fields');host.replaceChildren();
 for(const [key,label] of FIELDS){const wrapper=el('label');const check=el('input');check.type='checkbox';check.value=key;check.checked=true;check.addEventListener('change',syncSelectAll);wrapper.append(check,document.createTextNode(label));host.append(wrapper)}
 syncSelectAll();
}
function syncSelectAll(){const checks=[...$('export-fields').querySelectorAll('input')];$('select-all-fields').checked=checks.every(x=>x.checked);$('select-all-fields').indeterminate=!checks.every(x=>x.checked)&&checks.some(x=>x.checked)}
function openExport(){buildExportFields();document.querySelector('input[name=export-scope][value=all]').checked=true;t('export-error','');openDialog('export-dialog')}

// XLSX real, sin dependencias externas: Office Open XML + ZIP no comprimido.
function xml(value){return String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
function excelCol(n){let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
function makeXlsx(items,columns){
 const rows=[columns.map(x=>x[1]),...items.map(c=>columns.map(([key])=>key==='factura'?(c.factura?'Sí':'No'):c[key]||''))];
 let sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
 sheet+='<cols>'+columns.map((v,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.min(43,Math.max(15,v[1].length+7))+'" customWidth="1"/>').join('')+'</cols><sheetData>';
 rows.forEach((row,ri)=>{
  sheet+='<row r="'+(ri+1)+'">';
  row.forEach((value,ci)=>{sheet+='<c r="'+excelCol(ci)+(ri+1)+'" t="inlineStr"'+(ri===0?' s="1"':'')+'><is><t xml:space="preserve">'+xml(value)+'</t></is></c>'});
  sheet+='</row>';
 });
 sheet+='</sheetData><autoFilter ref="A1:'+excelCol(columns.length-1)+rows.length+'"/></worksheet>';
 const files={
  '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
  '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Clientes" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
  'xl/styles.xml':'<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B8057"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  'xl/worksheets/sheet1.xml':sheet
 };
 return makeZip(files);
}
function crc32(bytes){let crc=-1;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return(crc^(-1))>>>0}
function makeZip(files){
 const encoder=new TextEncoder(),parts=[],central=[];let offset=0;
 const little=(view,at,num,size)=>{if(size===2)view.setUint16(at,num,true);else view.setUint32(at,num,true)};
 for(const [name,body] of Object.entries(files)){
  const file=encoder.encode(body),fname=encoder.encode(name),crc=crc32(file);
  const header=new Uint8Array(30+fname.length),v=new DataView(header.buffer);
  little(v,0,0x04034b50,4);little(v,4,20,2);little(v,6,0,2);little(v,8,0,2);
  little(v,14,crc,4);little(v,18,file.length,4);little(v,22,file.length,4);little(v,26,fname.length,2);header.set(fname,30);
  parts.push(header,file);
  const c=new Uint8Array(46+fname.length),cv=new DataView(c.buffer);
  little(cv,0,0x02014b50,4);little(cv,4,20,2);little(cv,6,20,2);little(cv,16,crc,4);little(cv,20,file.length,4);little(cv,24,file.length,4);
  little(cv,28,fname.length,2);little(cv,42,offset,4);c.set(fname,46);central.push(c);
  offset+=header.length+file.length;
 }
 const centralSize=central.reduce((n,x)=>n+x.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);
 little(v,0,0x06054b50,4);little(v,8,central.length,2);little(v,10,central.length,2);little(v,12,centralSize,4);little(v,16,offset,4);
 return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function downloadExcel(){
 t('export-error','');const selected=[...$('export-fields').querySelectorAll('input:checked')].map(x=>x.value);
 const columns=FIELDS.filter(([k])=>selected.includes(k));
 if(!columns.length){t('export-error','Selecciona al menos un campo.');return}
 if(!loaded){t('export-error','El directorio aún se está actualizando.');return}
 if(!serverReady){t('export-error','Espera a que el directorio se actualice antes de exportar.');return}
 const scope=document.querySelector('input[name=export-scope]:checked')?.value;
 const rows=scope==='filtered'?matched():contacts;
 if(!rows.length){t('export-error','No hay contactos para exportar.');return}
 try{
  const blob=makeXlsx(rows,columns),href=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=href;a.download='gestark-directorio-'+new Date().toLocaleDateString('en-CA')+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),2000);
  closeDialog('export-dialog');
 }catch(e){t('export-error','No se pudo generar el Excel: '+(e?.message||'error'))}
}
async function firebaseClient(){
 let cfg=window.GestarkFirebaseConfig;
 if(!cfg){cfg=await new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='./gestark-firebase-config.js?v=2026.11.21.43';s.onload=()=>resolve(window.GestarkFirebaseConfig);s.onerror=()=>reject(Error('No pudimos conectar. Revisa tu conexión.'));document.head.append(s)
 });}
 if(!cfg?.enabled)throw Error('El directorio no está disponible. Avisa al administrador.');
 const [apps,authSDK,fs]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
 const app=apps.getApps().find(a=>a.name==='[DEFAULT]')||apps.initializeApp(cfg);
 const auth=authSDK.getAuth(app),db=fs.getFirestore(app);
 await auth.authStateReady();
 if(auth.currentUser?.uid!==user.uid)throw Error('Tu cuenta cambió. Vuelve a iniciar sesión.');
 return {auth,db,fs};
}
async function init(profile){
 if(!profile?.uid||profile.provider!=='firebase'||user)return;
 user=profile;
 try{
  client=await firebaseClient();
  unsub=client.fs.onSnapshot(client.fs.collection(client.db,COLLECTION),{includeMetadataChanges:true},snap=>{
   const list=snap.docs.map(d=>normalizeContact(d.data(),d.id));
   list.sort((a,b)=>collator.compare(a.nombre,b.nombre));contacts=list;loaded=true;
   const invoiceIds=new Set(list.filter(c=>c.factura).map(c=>c.id));
   for(const id of expandedInvoices)if(!invoiceIds.has(id))expandedInvoices.delete(id);
   serverReady=!snap.metadata.fromCache;
   setStatus(serverReady?'':('Mostramos la última lista disponible. Intentando conectar…'),!serverReady);
   queueRender();
  },err=>{
   loaded=false;serverReady=false;setStatus(err.code==='permission-denied'?'Tu cuenta no tiene acceso al directorio.':'No pudimos cargar los contactos. Revisa tu conexión.',true);
  });
 }catch(e){setStatus('No pudimos abrir el directorio. Revisa tu sesión y la conexión.',true)}
}
// La tecla numérica de iPhone no muestra la letra K: botón accesible en cada RUT.
function putRutK(id){
 const input=$(id);
 if(!input)return;
 const compact=String(input.value||'').toUpperCase().replace(/[^0-9K]/g,'');
 const numbers=compact.replace(/K/g,'');
 if(!numbers.length){input.focus();return}
 // Máximo ocho dígitos de cuerpo. Si ya había DV numérico, reemplazarlo.
 input.value=numbers.slice(0,8)+'K';
 input.dispatchEvent(new Event('input',{bubbles:true}));
 try{input.focus({preventScroll:true})}catch(_){input.focus()}
}
function setup(){
 $('open-add').addEventListener('click',addContact);
 $('open-export').addEventListener('click',openExport);
 $('filter').addEventListener('input',queueRender);
 $('filter').addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing||!e.target.value.trim())return;
  e.preventDefault();render();
  const rows=$('list').querySelectorAll('.entry');
  if(rows.length===1){rows[0].tabIndex=-1;rows[0].focus();rows[0].scrollIntoView({block:'nearest'})}
 });
 $('contact-form').addEventListener('submit',saveContact);
 $('invoice-enabled').addEventListener('change',invoiceVisibility);
 for(const [input,hint] of [['rut','rut-hint'],['invoice-rut','invoice-rut-hint']]){
  $(input).addEventListener('input',()=>{formatRutInput($(input));rutFeedback(input,hint)});
  $(input).addEventListener('blur',()=>{formatRutInput($(input));rutFeedback(input,hint)});
 }
 document.querySelectorAll('[data-rut-k]').forEach(b=>b.addEventListener('click',()=>putRutK(b.dataset.rutK)));
 $('phone').addEventListener('paste',phonePasted);
 $('phone').addEventListener('input',()=>phoneChanged(false));
 $('phone').addEventListener('change',()=>phoneChanged(false,true));
 $('phone').addEventListener('blur',()=>phoneChanged(false,true));
 $('list').addEventListener('click',ev=>{
  const communication=ev.target.closest('[data-communicate]');
  if(communication){requestCommunication(communication.dataset.contactId,communication.dataset.communicate);return;}
  const toggle=ev.target.closest('[data-invoice-toggle]');
  if(toggle){
   const id=toggle.dataset.invoiceToggle,row=toggle.closest('.entry');
   if(!row||!contacts.some(c=>c.id===id&&c.factura))return;
   const open=!expandedInvoices.has(id);if(open)expandedInvoices.add(id);else expandedInvoices.delete(id);
   invoiceToggleState(row,open);return;
  }
  const edit=ev.target.closest('[data-edit]'),del=ev.target.closest('[data-delete]');
  if(edit)editContact(edit.dataset.edit);else if(del)void deleteContact(del.dataset.delete);
 });
 $('communication-confirm').addEventListener('click',confirmCommunication);
 $('communication-dialog').addEventListener('close',()=>{if(!$('communication-dialog').open)clearCommunication()});
 document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDialog(b.dataset.close)));
 $('select-all-fields').addEventListener('change',e=>{for(const c of $('export-fields').querySelectorAll('input'))c.checked=e.target.checked;syncSelectAll()});
 $('download').addEventListener('click',downloadExcel);
 document.addEventListener('gestark:ready',event=>{void init(event.detail)});
 document.addEventListener('gestark:sessionlost',()=>{unsub?.();unsub=null;user=null;contacts=[];expandedInvoices.clear();clearCommunication();if($('communication-dialog').open)closeDialog('communication-dialog');loaded=false;serverReady=false;queueRender();setStatus('Sesión finalizada.',true)});
 // Conservar el listener al suspender el documento mediante BFCache.
 window.addEventListener('pagehide',event=>{clearCommunication();if($('communication-dialog').open)closeDialog('communication-dialog');if(!event.persisted){unsub?.();unsub=null;}});
 window.addEventListener('online',()=>{if(client&&!serverReady)setStatus('Recuperando la conexión…',false)});
 const existing=window.GestarkAuth?.getUser?.();if(existing)void init(existing);
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
