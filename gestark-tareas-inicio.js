// Inicio usa los mismos expedientes y revisiones que Oficina y Móvil.
(()=>{
'use strict';
const COL='gestark_gestiones_v1', sdk='https://www.gstatic.com/firebasejs/12.11.0/';
const titles=['Reemplazar órdenes','Modificar en DLS','Redestinar órdenes'];
const P=window.GestarkPreparacionOF;
if(!P)return;
function kind(c){const k=P.type(c);return k>=0&&P.read(c)?.ready?k:-1}
const node=(tag,txt,cl)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cl)n.className=cl;return n};
const button=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b};
const allowed=u=>u&&['admin','user'].includes(u.role)&&u.accessProfile!=='practicante'&&!u.deniedPermissions?.includes('gestiones');
function mount(F,db,user,active){
 const anchor=document.querySelector('#gs37-home .gs37-ops');
 if(!anchor||!allowed(user))return ()=>{};
 const box=node('div');box.id='gs-of-tasks';anchor.after(box);
 let closeCamera=()=>{};
 let mode=-1,id=null,rows=[],busy=false,closed=false,loaded=false,selectedRev=null;
 const msg=node('small','','msg');msg.setAttribute('role','status');
 const ok=()=>!closed&&active();
 const panels=titles.map((t,i)=>{
  const part=node('div',null,'block'),head=button('',()=>{if(busy)return;mode=mode===i?-1:i;id=null;msg.textContent='';paint()});
  head.className='line';head.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="'+(i?'#668ccb':'#b88737')+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+(i===2?'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 5h9a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9':i?'M13 3H5v18h14v-8M10 14l1-4 8-8 3 3-8 8zM8 17h8':'M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8')+'"/></svg>';
  const count=node('b','…'),list=node('div',null,'queue');list.id='gs-of-list-'+i;head.setAttribute('aria-controls',list.id);
  head.append(t,count);part.append(head,list);box.append(part);return {head,count,list};
 });
 box.append(msg);
 function copyButton(key,valueText){
   const copyIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
   const cp=button('',async()=>{try{await navigator.clipboard.writeText(valueText);cp.textContent='✓';cp.title='Copiado';setTimeout(()=>{cp.innerHTML=copyIcon;cp.title='Copiar '+key},1300)}catch{msg.textContent='Selecciona el dato y cópialo manualmente.'}});
   cp.innerHTML=copyIcon;cp.title='Copiar '+key;cp.setAttribute('aria-label','Copiar '+key);return cp;
 }
 function value(parent,key,v,wide=false){
  const line=node('div',null,'value'+(wide?' full-field':'')),valueText=String(v??'').trim();
  if(!valueText)return;
  const display=key==='Valor declarado'&&/^\d{1,14}$/.test(valueText)?Number(valueText).toLocaleString('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}):valueText;
  line.append(node('small',key),node('span',display));
  line.append(copyButton(key,valueText));
  parent.append(line);
 }
 function grid(parent,fields,data,wide=[],cl=''){
  const g=node('div',null,'field-grid '+cl);
  const entries=fields.filter(([key])=>data[key]);
  let startOfRow=true;
  for(const [index,[key,label]] of entries.entries()){
   const span=wide.includes(key)||(cl!=='dimensions'&&startOfRow&&(index===entries.length-1||wide.includes(entries[index+1]?.[0])));
   value(g,label,data[key],span);
   startOfRow=span||!startOfRow;
  }
  if(g.childElementCount)parent.append(g);
  return g;
 }
 function section(parent,title){
  const sec=node('div',null,'task-section');sec.append(node('strong',title,'task-title'));parent.append(sec);return sec;
 }
 function detail(r,i){
  const c=r.data,el=node('div',null,'detail'),data=P.read(c).data;
  if(data.rutRemitente){
   const sender=node('div',null,'sender-rut');
   value(sender,'RUT del remitente',data.rutRemitente);
   el.append(sender);
  }
  if(i===2){
   el.classList.add('route-detail');
   el.append(node('strong',P.routeLabel(c),'task-title'));
   grid(el,P.routeFields.slice(0,2),data,[],'payment-grid');
   if(data.entrega)value(el,'Modalidad de entrega',data.entrega);
  }
  if(!i)grid(el,[['pago','Modalidad de pago'],['entrega','Entrega'],['servicio','Servicio']],data,['servicio'],'payment-grid');
  const hint=node('small');hint.setAttribute('role','alert');
  const input=node('input');
  const save=button(i===2?P.routeAction(c):i?'Confirmar modificación':'Confirmar reemplazo',()=>confirm(r,i,input.value.trim(),hint,save));
  save.className='save';
  const worker=!P.isNoah(user);
  if(!i&&worker){
   const capture=node('div',null,'capture'),line=node('div',null,'capture-row'),label=node('label','Nueva OF');
   const detected=node('small','','detected');detected.setAttribute('role','status');
   input.id='gs-new-of';label.htmlFor=input.id;input.placeholder='9 dígitos';input.inputMode='numeric';input.autocomplete='off';input.value=c.replacement||'';
   const valid=()=>ok()&&!busy&&id===r.key&&selectedRev===r.revision&&input.isConnected;
   const scan=button('Escanear',()=>{
    if(!valid())return;
    if(!window.GestarkEscanerInicio){hint.textContent='Lector no disponible. Ingresa la nueva OF manualmente.';return}
    closeCamera();
    closeCamera=GestarkEscanerInicio.open({valid,manual:()=>input.focus(),accept:v=>{
     if(taken(v))return 'Esta OF ya está en uso. Escanea una distinta.';
     input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));
     detected.textContent='OF leída. Revisa el número antes de confirmar.';
     return '';
    }});
   });
   scan.className='scan';scan.setAttribute('aria-label','Escanear nueva OF');scan.setAttribute('aria-haspopup','dialog');
   scan.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8"/></svg>');
   // Un lector USB puede enviar una etiqueta larga carácter por carácter.
   // Esperar a que termine antes de convertirla a su número de OF.
   let timer;
   const normalize=()=>{
    clearTimeout(timer);
    const parsed=window.GestarkEscanerInicio?.parse(input.value);
    if(parsed&&input.value!==parsed){input.value=parsed;input.oninput()}
   };
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();normalize()}};
   input.onblur=normalize;
   input.oninput=()=>{
    detected.textContent='';
    clearTimeout(timer);if(input.value.length>9)timer=setTimeout(normalize,300);
    const v=input.value.trim();
    hint.textContent=v&&taken(v)?'Esta OF ya está en uso. Ingresa una distinta.':v&&!/^\d{9}$/.test(v)?'La OF debe tener 9 dígitos.':'';
    save.disabled=busy||!v||!!hint.textContent;save.hidden=!v||!!hint.textContent;
    capture.classList.toggle('has-of',!save.hidden);
   };
   input.oninput();line.append(input,scan);capture.append(label,line,hint,detected,save);el.append(capture);
  }
  if(P.recipientFields.some(([key])=>data[key])){
   grid(section(el,'Destinatario'),[['nombre','Nombre'],['rut','RUT'],['telefono','Teléfono'],['comuna','Comuna'],['agencia','Agencia'],['direccion','Dirección']],data,['nombre','direccion'],'contacts');
  }
  if(!i){
   const parcels=data.packages.map((p,index)=>({p,index})).filter(({p})=>Object.values(p).some(Boolean));
   if(data.cantidad||parcels.length){
    const sec=section(el,'Encomienda'+(data.cantidad?' · '+data.cantidad+(data.cantidad==='1'?' bulto':' bultos'):''));
    for(const {p,index} of parcels){
     const parcel=node('div',null,'parcel');
     if(data.packages.length>1||Number(data.cantidad)>1)parcel.append(node('strong','Bulto '+(index+1),'parcel-title'));
     grid(parcel,[['peso','Peso (kg)'],['largo','Largo (cm)'],['ancho','Ancho (cm)'],['alto','Alto (cm)']],p,[],'dimensions');sec.append(parcel);
    }
   }
   if(data.valor||data.documento)grid(section(el,'Declaración'),[['valor','Valor declarado'],['documento','N.º de documento']],data);
  }else if(i===2){
   if(data.motivo)value(el,'Motivo',data.motivo,true);
  }else{
   const sec=section(el,'Cambios solicitados');
   if(!data.changes.length)sec.append(node('small','Sin cambios detallados por Noah.'));
   for(const [index,ch] of data.changes.entries()){
    const item=node('div',null,'parcel');if(ch.campo)value(item,'Campo a modificar',ch.campo);
    grid(item,[['actual','Dato actual'],['nuevo','Dato correcto']],ch);
    sec.append(item);
   }
  }
  if(!i&&!el.querySelector('.field-grid,.task-section'))el.append(node('small','Sin datos de preparación.'));
  if(!worker)el.append(node('small','Confirmación a cargo del trabajador.'));
  if(i){save.disabled=busy||!worker;el.append(hint,save)}
  return el;
 }
 function taken(v){return rows.some(x=>x.data.of===v||x.key!==id&&x.data.replacement===v)}
 function paint(){
  for(const [i,{head,count,list}] of panels.entries()){
   const items=rows.filter(r=>kind(r.data)===i);
   count.textContent=loaded?items.length:'…';head.setAttribute('aria-expanded',mode===i);list.hidden=mode!==i;
   const scroll=list.scrollTop,keep=list.querySelector('.detail'),focus=document.activeElement;
   if(keep&&(list.hidden||!items.some(r=>r.key===id&&r.revision===selectedRev)))closeCamera();
   list.classList.toggle('expanded',!list.hidden&&id!==null);
   list.replaceChildren();if(list.hidden)continue;
   if(!items.length)list.append(node('small',loaded?'Sin órdenes pendientes':'Consultando Gestiones…','msg'));
   for(const r of items){
    const c=r.data,b=button('',()=>{if(busy)return;id=id===r.key?null:r.key;selectedRev=null;msg.textContent='';paint();list.querySelector('[aria-expanded=true]')?.scrollIntoView({block:'start'})});
    b.className='line order';b.setAttribute('aria-expanded',id===r.key);
    const line=node('span',(id===r.key&&i!==1?'OF original ':'OF ')+c.of),data=P.read(c).data;const summary=(i===2?[P.routeLabel(c),data.destino||data.comuna||data.nombre]:[data.nombre,i?c.type:data.comuna]).filter(Boolean).join(' · ');if(summary&&id!==r.key)line.append(node('small',summary));b.append(line);
    if(r.key===id){
     const header=node('div',null,'selected-of');
     header.append(b,copyButton('OF original',c.of));list.append(header);
    }else list.append(b);
    if(r.key===id){list.append(keep&&selectedRev===r.revision?keep:detail(r,i));selectedRev=r.revision}
   }
   if(keep?.contains(focus)&&focus.isConnected)focus.focus({preventScroll:true});
   list.scrollTop=scroll;
  }
 }
 async function confirm(row,i,v,hint,save){
  if(!loaded||!navigator.onLine){hint.textContent='Espera a recuperar la conexión con Gestiones.';return}
  if(!ok()||P.isNoah(user)||busy||id!==row.key||(!i&&(!/^\d{9}$/.test(v)||taken(v))))return;
  busy=true;save.disabled=true;hint.textContent='Guardando…';
  const input=box.querySelector('input'),scan=box.querySelector('.scan');if(input)input.disabled=true;if(scan)scan.disabled=true;
  try{
   const col=F.collection(db,COL);
   const conflict=()=>{throw Error('changed')};
   const refs=[row.ref];
   if(!i){
    const hits=await Promise.all(['data.of','data.replacement'].map(k=>F.getDocsFromServer(F.query(col,F.where(k,'==',v),F.limit(2)))));
    if(hits.some(s=>s.docs.some(d=>d.id!==row.key)))throw Error('duplicate');
    for(const x of rows)if(kind(x.data)===0&&x.key!==row.key)refs.push(x.ref);
   }
   await F.runTransaction(db,async tx=>{
    if(!ok())conflict();
    const [own,...others]=await Promise.all(refs.map(ref=>tx.get(ref)));
    if(!own.exists()||!ok())conflict();
    const original=own.data(),c={...original.data};
    if(original.revision!==row.revision||kind(c)!==i||c.of!==row.data.of)conflict();
    if(!i&&others.some(s=>s.exists()&&[s.data().data.of,s.data().data.replacement].includes(v)))throw Error('duplicate');
    if(i===2)P.confirmRoute(c,user,'Inicio');
    else if(i===1)c.dls=true;
    else{
     c.replacement=v;c.newOfConfirmed=true;
     if(c.source==='topdesk')c.result='Estimados,\n\nSe reemplaza la orden de flete '+c.of+' por la orden de flete '+v+'.\n\nFavor su gestión para realizar el reemplazo en bodega.\n\nAgradecido de antemano.';
    }
    if(i!==2&&Array.isArray(c.history)&&c.history.length<100){
     c.history=[...c.history,{from:c.type,to:c.type,at:Date.now(),actor:String(user.username||''),actions:i?'Modificación en DLS confirmada desde Inicio.':'Reemplazo '+c.of+' → '+v+' confirmado desde Inicio.'}];
    }
    tx.update(row.ref,{data:c,revision:original.revision+1,updatedBy:user.uid,updatedAt:F.serverTimestamp()});
   });
   if(ok()){id=null;rows=rows.filter(x=>x.key!==row.key||x.revision!==row.revision);msg.textContent='OF '+row.data.of+' · '+(i===2?P.routeLabel(row.data)+' confirmada':i?'Modificación confirmada':'Reemplazo confirmado con OF '+v);paint()}
  }catch(e){
   const message=e.message==='history-full'?'El historial está lleno. No se guardó la confirmación.':e.message==='duplicate'?'Esa OF ya está registrada.':e.message==='changed'?'La ficha cambió. Revisa los datos actualizados.':'No se pudo confirmar. Revisa la conexión y los permisos en Gestiones.';
   if(ok()){hint.textContent=message;if(!hint.isConnected)msg.textContent=message}
  }finally{busy=false;save.disabled=false;if(input)input.disabled=false;if(scan)scan.disabled=false}
 }
 paint();
 const stop=F.onSnapshot(F.query(F.collection(db,COL),F.where('data.state','==',0)),{includeMetadataChanges:true},s=>{
  if(!ok()||s.metadata.hasPendingWrites)return;
  if(s.metadata.fromCache){loaded=false;msg.textContent='Esperando conexión con Gestiones.';for(const p of panels)p.count.textContent='…';return}
  if(!loaded)msg.textContent='';loaded=true;
  rows=s.docs.map(d=>({...d.data(),key:d.id,ref:d.ref})).sort((a,b)=>a.data.createdAt-b.data.createdAt);
  if(id&&!rows.some(x=>x.key===id&&kind(x.data)===mode&&x.revision===selectedRev)){id=null;if(!busy)msg.textContent='La ficha se actualizó en Gestiones. Revisa los pendientes.'}
  paint();
 },()=>{rows=[];loaded=false;id=null;paint();msg.textContent='No se pudo consultar Gestiones. Vuelve a iniciar sesión.'});
 return ()=>{closed=true;closeCamera();stop();box.remove()};
}
let generation=0,dispose=()=>{};
function clear(){generation++;dispose();dispose=()=>{}}
async function start(){
 clear();const token=generation,user=window.GestarkAuth?.getUser();
 if(!allowed(user)||!user.uid||user.provider!=='firebase')return;
 try{
  const [app,A,F]=await Promise.all(['app','auth','firestore'].map(k=>import(sdk+'firebase-'+k+'.js')));
  const auth=A.getAuth(app.getApp()),db=F.getFirestore(app.getApp());
  const active=()=>allowed(window.GestarkAuth?.getUser())&&token===generation&&auth.currentUser?.uid===user.uid&&window.GestarkAuth?.getUser()?.uid===user.uid;
  if(token!==generation)return;
  let remove=null;
  const off=A.onAuthStateChanged(auth,u=>{if(token!==generation)return;if(!active()){remove?.();remove=null;return}if(!remove)remove=mount(F,db,user,active)});
  dispose=()=>{off();remove?.()};
 }catch(e){console.warn('Gestark Inicio · tareas',e.code)}
}
document.addEventListener('gestark:ready',start);
document.addEventListener('gestark:sessionlost',clear);
window.addEventListener('pagehide',clear);window.addEventListener('pageshow',e=>{if(e.persisted)start()});
if(window.GestarkAuth?.getUser())start();
})();
