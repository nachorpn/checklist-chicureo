/* Solo la cuenta de Noah prepara datos. Los demás usuarios conservan su flujo. */
(()=>{
'use strict';
const P=window.GestarkPreparacionOF;
if(!P)return;
const el=(tag,text,cl)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cl)n.className=cl;return n};
function button(text,fn,cl='ghost'){const b=el('button',text,cl);b.type='button';b.onclick=fn;return b}
const style=el('style',`
#list .case .req .gs-noah-tag{display:block;width:fit-content;max-width:100%;padding:3px 7px;border-radius:7px;background:#def4e9;color:#126044;font:650 11px/1.35 system-ui;white-space:normal;overflow-wrap:anywhere}
html[data-gs-theme=dark] #list .case .req .gs-noah-tag{background:#123a30;color:#9df3ce}
#gs-prepare-of{width:min(94vw,770px);max-width:none;max-height:92dvh;overflow:auto;padding:clamp(15px,3vw,24px);box-sizing:border-box;background:var(--g-surface,var(--paper,#fff));color:var(--g-ink,var(--ink,#183934))}
#gs-prepare-of *{box-sizing:border-box;min-width:0}
#gs-prepare-of .prep-head,#gs-prepare-of .prep-buttons{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
#gs-prepare-of h2{font-size:1.2rem;margin:0}
#gs-prepare-of .prep-section{border-top:1px solid var(--g-line,#d8e4df);padding-top:12px;margin-top:13px}
#gs-prepare-of .prep-section>strong{display:block;margin-bottom:8px;font-size:.97rem}
#gs-prepare-of .prep-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
#gs-prepare-of .prep-field{display:flex;flex-direction:column;gap:4px;font-size:.82rem;color:var(--g-muted,var(--muted,#536b65))}
#gs-prepare-of .prep-wide{grid-column:1/-1}
#gs-prepare-of input{width:100%;padding:10px;border:1px solid var(--g-line,#c7d9d3);border-radius:10px;background:var(--g-base,#f6f9f8);color:var(--g-ink,var(--ink,#183934));font:inherit;font-size:16px}
#gs-prepare-of .prep-item{background:var(--g-base,#f4f8f6);padding:12px;border-radius:12px;margin:8px 0}
#gs-prepare-of .prep-item .prep-head{margin-bottom:8px}
#gs-prepare-of .prep-buttons{border-top:1px solid var(--g-line,#d8e4df);margin-top:15px;padding-top:12px}
#gs-prepare-of .prep-buttons button{flex:1 1 auto;white-space:normal}
#gs-prepare-of .prep-status{font-size:.85rem;color:var(--g-muted,var(--muted,#536b65));margin:8px 0}
.gs-prep-access{margin:8px 0 12px;padding:10px;border:1px solid var(--g-line,#c7d9d3);border-radius:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
.gs-prep-access small{font-size:.82rem;color:var(--g-muted,var(--muted,#536b65))}
`);document.head.append(style);
const modal=el('dialog',null,'modal');modal.id='gs-prepare-of';modal.setAttribute('aria-label','Preparar datos de la orden');document.body.append(modal);
let inProgress=false;
function can(c){return ready&&!blocked&&P.isNoah(actor)&&P.type(c)>=0}
function edit(c){
 if(!can(c)||finalizing||modal.open)return;
 const k=P.type(c),token=epoch,revision=known.get(String(c.id))?.revision,caseId=c.id,identity=actor.uid,prior=P.read(c);
 const data=P.normalize(prior?.data,k);
 const current=()=>{const x=getCase();return can(x)&&epoch===token&&actor.uid===identity&&x.id===caseId&&P.type(x)===k&&known.get(String(caseId))?.revision===revision?x:null};
 modal.replaceChildren();
 const top=el('div',null,'prep-head'),title=el('h2',k===2?P.routeLabel(c):k===0?'Preparar reemplazo':'Preparar modificación en DLS');
 top.append(title,button('Cerrar',()=>{if(!inProgress)modal.close()}));modal.append(top,el('div','OF '+c.of+' · Todos los datos son opcionales.','prep-status'));
 const field=(target,pair,wide=false,decimal=false,options=null)=>{
  const [key,label]=pair,wrap=el('label',label,'prep-field'+(wide?' prep-wide':'')),input=el('input');
  input.type='text';input.name=key;input.autocomplete='off';input.value=target[key]||'';
  if(decimal)input.inputMode='decimal';if(key==='cantidad')input.inputMode='numeric';
  if(options){
   const dl=el('datalist');dl.id='gs-prep-options-'+key;
   for(const opt of options){const o=el('option');o.value=opt;dl.append(o)}
   input.setAttribute('list',dl.id);wrap.append(dl);
  }
  input.oninput=()=>{target[key]=input.value};wrap.append(input);return wrap;
 };
 function section(title){const s=el('section',null,'prep-section');s.append(el('strong',title));modal.append(s);return s}
 function fields(parent,target,pairs,wide=[]){const g=el('div',null,'prep-grid');for(const f of pairs)g.append(field(target,f,wide.includes(f[0])));parent.append(g)}
 const sender=field(data,['rutRemitente','RUT del remitente (opcional)'],true);
 const senderInput=sender.querySelector('input');
 senderInput.placeholder='Solo si está verificado en la OF original';
 senderInput.autocapitalize='characters';
 senderInput.addEventListener('input',()=>senderInput.removeAttribute('aria-invalid'));
 modal.append(sender);
 if(k===0){
  const sec=section('Pago y entrega'),g=el('div',null,'prep-grid');
  g.append(field(data,P.replacementFields[0],false,false,['Pagado','Por pagar','Crédito']),field(data,P.replacementFields[1],false,false,['Agencia','Domicilio']),field(data,P.replacementFields[2],true));sec.append(g);
 }
 if(k===2){
  const sec=section('Destino'),g=el('div',null,'prep-grid');
  g.append(field(data,P.routeFields[0]),field(data,P.routeFields[1]),field(data,P.routeFields[2],true,false,['Agencia','Domicilio']),field(data,P.routeFields[3],true));
  sec.append(g);
 }
 fields(section('Destinatario'),data,P.recipientFields,['nombre','direccion']);
 if(k===0){
  const sec=section('Encomienda'),g=el('div',null,'prep-grid');g.append(field(data,['cantidad','Cantidad de bultos']));sec.append(g);
  const list=el('div');sec.append(list);
  const add=()=>{data.packages.push(Object.fromEntries(P.packageFields.map(([key])=>[key,''])));renderRows()};
  function renderRows(){
   list.replaceChildren();
   data.packages.forEach((p,i)=>{const row=el('div',null,'prep-item'),head=el('div',null,'prep-head');head.append(el('strong','Bulto '+(i+1)),button('Quitar',()=>{data.packages.splice(i,1);renderRows()}));row.append(head);
    const grid=el('div',null,'prep-grid');for(const f of P.packageFields)grid.append(field(p,f,false,true));row.append(grid);list.append(row);
   });
  }
  if(!data.packages.length)add();else renderRows();
  sec.append(button('+ Agregar bulto',add));
  fields(section('Valor declarado y documento'),data,P.replacementFields.slice(-2));
 }else if(k===1){
  const sec=section('Cambios solicitados'),list=el('div');sec.append(list);
  const add=()=>{data.changes.push({campo:'',actual:'',nuevo:''});renderRows()};
  function renderRows(){list.replaceChildren();data.changes.forEach((ch,i)=>{const row=el('div',null,'prep-item'),head=el('div',null,'prep-head');head.append(el('strong','Cambio '+(i+1)),button('Quitar',()=>{data.changes.splice(i,1);renderRows()}));row.append(head);fields(row,ch,P.changeFields,['campo']);list.append(row)})}
  if(!data.changes.length)add();else renderRows();sec.append(button('+ Agregar cambio',add));
 }
 const status=el('p',prior?.ready?'La orden ya está disponible en Inicio.':'','prep-status');status.setAttribute('role','status');
 const foot=el('div',null,'prep-buttons');
 async function save(publish){
  if(inProgress||finalizing)return;const x=current();
  if(!x){status.textContent='La ficha cambió. Cierra este formulario y vuelve a abrirla.';return}
  if(senderInput.value.trim()&&!P.formatSenderRut(senderInput.value)){
   status.textContent='Revisa el RUT del remitente y su dígito verificador o deja el campo vacío.';
   senderInput.setAttribute('aria-invalid','true');senderInput.focus();return
  }
  const clean=P.normalize(data,k);
  // Las filas vacías de bulto no implican medidas ni cantidad conocidas.
  while(clean.packages.length&&Object.values(clean.packages.at(-1)).every(v=>!v))clean.packages.pop();
  if(prior&&prior.ready===publish&&JSON.stringify(prior.data)===JSON.stringify(clean)){modal.close();return}
  if(k===2&&(x.history||[]).length>=99){status.textContent='No queda espacio para preparar y confirmar en el historial.';return}
  if((x.history||[]).length>=100){status.textContent='El historial alcanzó el límite de Gestiones. No se guardaron cambios.';return}
  const event=P.event(x,clean,publish,actor);
  inProgress=true;for(const item of modal.querySelectorAll('button,input'))item.disabled=true;status.textContent='Guardando…';
  try{
   const ok=await saveCaseAdvance(x,v=>{v.history=[...(v.history||[]),event]},()=>{modal.close();renderDetail();toast(publish?'Preparación disponible en Inicio.':'Borrador guardado en Gestiones.')});
   if(!ok&&modal.open)status.textContent='No se confirmó el guardado. Revisa la ficha y la conexión.';
  }catch(e){if(modal.open)status.textContent='No se pudo guardar la preparación.'}
  finally{inProgress=false;for(const item of modal.querySelectorAll('button,input'))item.disabled=false}
 }
 foot.append(button(prior?.ready?'Retirar de Inicio y guardar':'Guardar borrador',()=>void save(false)),button(k===2?'Dejar listo en Inicio':k===0?'Dejar listo para reemplazar':'Dejar listo para modificar',()=>void save(true),'primary'));
 modal.append(status,foot);modal.showModal();
}
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()});
modal.addEventListener('cancel',e=>{if(inProgress)e.preventDefault()});
modal.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.preventDefault()});
// Personalización de UI. La autorización permanece en el perfil de servidor y las reglas.
const inboxBinding='31158e7d0c309efd6668ad80de84944f1c5c105f10838149a164a9a8ed45b057';
let checkedActor,loadingCompact=false;
function eligibleInbox(){
 return ready&&!blocked&&P.isNoah(actor)&&actor.role==='user'&&actor.uid&&
   typeof auth!=='undefined'&&auth?.currentUser?.uid===actor.uid;
}
function compact(){
 if(!eligibleInbox()){checkedActor=null;window.GestarkAGCH?.clear();return}
 if(checkedActor===actor)return;
 window.GestarkAGCH?.clear();
 const identity=checkedActor=actor,token=epoch;
 const valid=()=>eligibleInbox()&&identity===actor&&checkedActor===identity&&epoch===token;
 const mount=()=>{if(valid())window.GestarkAGCH?.mount(valid)};
 const key='AGCH/inbox/v1/'+auth.app.options.projectId+'/'+identity.uid;
 globalThis.crypto?.subtle?.digest('SHA-256',new TextEncoder().encode(key)).then(bytes=>{
  if(!valid()||Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')!==inboxBinding)return;
  if(window.GestarkAGCH)return mount();
  if(loadingCompact)return;
  loadingCompact=true;
  const script=document.createElement('script');script.src='./agch-compact.js?v=inbox2';
  script.onload=()=>{loadingCompact=false;if(valid())mount();else{checkedActor=null;compact()}};
  script.onerror=()=>{loadingCompact=false;script.remove()};
  document.head.append(script);
 }).catch(()=>{}); // Conservar la interfaz estándar si no se puede comprobar el vínculo.
}
const requirement=$('requirement-filter');
if(requirement){
 const option=new Option('Pendientes de Noah','pending-noah');
 requirement.add(option,1);
 const syncFilter=()=>{option.disabled=view==='finished'};
 const previous=renderList;
 renderList=function(...args){syncFilter();compact();const result=previous.apply(this,args);window.GestarkAGCH?.summary();return result};
 syncFilter();
 if(ready)renderList();
}
const base=renderDetail;
renderDetail=function(direction){
 const result=base(direction),c=getCase(),r=$('stage-root');
 if(r)r.querySelectorAll('.gs-prep-access').forEach(n=>n.remove());
 const pending=P.pendingNoah(c);
 if(r&&pending&&ready&&!blocked&&P.isNoah(actor)){
  const panel=el('div',null,'gs-prep-access'),token=epoch,revision=known.get(String(c.id))?.revision;
  const of=c.of,number=c.replacement,kind=c.type;
  panel.append(el('strong',pending+' · Pendiente de Noah'),button('Marcar seguimiento realizado',async()=>{
   if(finalizing||inProgress||!ready||blocked||!P.isNoah(actor))return;
   const x=getCase();
   if(token!==epoch||x?.id!==c.id||x.type!==kind||x.of!==of||x.replacement!==number||revision!==known.get(String(c.id))?.revision||P.pendingNoah(x)!==pending){
    toast('La ficha cambió. Revisa el expediente.');return;
   }
   if(x.history.length>=100){toast('El historial está lleno. No se guardó el seguimiento.');return}
   await saveCaseAdvance(x,v=>P.acknowledge(v,actor),()=>{renderList();renderDetail();toast('Seguimiento registrado.')});
  },'action'));
  r.prepend(panel);
  return result;
 }
 if(r&&ready&&!blocked&&actor&&P.isRoute(c)&&(P.routeDone(c)||P.type(c)===2&&!P.isNoah(actor))){
  const box=el('div',null,'gs-prep-access'),done=P.routeDone(c);
  box.append(el('strong',P.routeLabel(c)+(done?' confirmada':'')));
  if(!done){
   const revision=known.get(String(c.id))?.revision,token=epoch,of=c.of,kind=c.type;
   box.append(button(P.routeAction(c),async()=>{
    const x=getCase();
    if(finalizing||inProgress||!ready||blocked||!actor||P.isNoah(actor))return;
    if(token!==epoch||x?.id!==c.id||x.of!==of||x.type!==kind||P.type(x)!==2||revision!==known.get(String(c.id))?.revision){
     toast('La ficha cambió. Revisa el expediente.');return;
    }
    if((x.history||[]).length>=100){toast('El historial está lleno. No se guardó la confirmación.');return}
    await saveCaseAdvance(x,v=>P.confirmRoute(v,actor,'Gestiones'),v=>{renderList();renderDetail();toast(P.routeLabel(v)+' confirmada.')});
   },'action'));
  }
  r.prepend(box);
 }else if(can(c)&&r){
  const prep=P.read(c),section=el('div',null,'gs-prep-access'),info=el('div');
  info.append(el('strong',P.isRoute(c)?P.routeLabel(c):P.type(c)===0?'Datos del reemplazo':'Datos para DLS'),el('small',prep?.ready?'Disponible en Inicio':prep?'Borrador de Noah':'Pendiente de preparación'));
  const prepare=button(prep?'Editar preparación':'Preparar datos',()=>edit(c),'action');prepare.dataset.agchPrepare='';section.append(info,prepare);r.prepend(section);
 }
 return result;
};
// Evitar que la representación interna del evento aparezca en el historial.
const historyBase=historyMarkup;
historyMarkup=function(c){
 return historyBase({...c,history:(c.history||[]).map(e=>{
  if(!P.isEvent(e))return e;
  let text='Preparación de datos de la orden por Noah.';
  try{text=JSON.parse(e.actions.slice(P.prefix.length)).ready?'Noah dejó la orden disponible en Inicio.':'Noah guardó un borrador de preparación.'}catch(_){}
  return {...e,actions:text};
 })});
};
})();
