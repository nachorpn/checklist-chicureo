// Inicio usa los mismos expedientes y revisiones que Oficina y Móvil.
(()=>{
'use strict';
const COL='gestark_gestiones_v1', sdk='https://www.gstatic.com/firebasejs/12.11.0/';
const titles=['Reemplazar órdenes','Modificar en DLS'];
const types=['Modificación de datos','Corregir comuna dentro de Santiago','Sacar a reparto','Traer de Colina'];
function kind(c){
 if(!c||c.state!==0||c.managed||!/^\d{9}$/.test(c.of))return -1;
 if(c.type==='Reemplazo de orden')return c.newOfConfirmed||c.mail||c.ticketClosed||c.source!=='topdesk'&&c.ticketSaved&&c.replacement?-1:0;
 return c.source!=='topdesk'&&!c.dls&&types.includes(c.type)?1:-1;
}
const node=(tag,txt,cl)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cl)n.className=cl;return n};
const button=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b};
const allowed=u=>u&&['admin','user'].includes(u.role)&&u.accessProfile!=='practicante'&&!u.deniedPermissions?.includes('gestiones');
function mount(F,db,user,active){
 const anchor=document.querySelector('#gs37-home .gs37-ops');
 if(!anchor||!allowed(user))return ()=>{};
 const box=node('div');box.id='gs-of-tasks';anchor.after(box);
 const css=node('style',`
#gs-of-tasks{margin:12px 0 0;display:grid;gap:8px;min-width:0}
#gs-of-tasks *{box-sizing:border-box;min-width:0}
#gs-of-tasks button,#gs-of-tasks input{font:inherit;color:inherit;border:none;background:none;padding:0;margin:0;cursor:pointer}
#gs-of-tasks button:focus-visible,#gs-of-tasks input:focus{outline:2px solid var(--g-accent);outline-offset:-2px}
#gs-of-tasks .block{background:var(--g-surface);border-radius:15px;box-shadow:inset 0 0 0 1px var(--g-line);overflow:hidden}
#gs-of-tasks .line{display:flex;align-items:center;gap:10px;padding:12px 15px;width:100%;text-align:left;min-height:50px;font-weight:630;font-size:.94rem}
#gs-of-tasks .line:after{content:'';width:7px;height:7px;border:solid currentColor;border-width:0 1.6px 1.6px 0;transform:rotate(45deg);margin:0 3px 4px;transition:transform .15s}
#gs-of-tasks [aria-expanded=true]:after{transform:rotate(225deg);margin-bottom:-3px}
#gs-of-tasks .line b{margin-left:auto;font-size:.85rem;background:var(--g-base);padding:2px 9px;border-radius:14px}
#gs-of-tasks .line svg{width:22px;height:22px;flex:none}
#gs-of-tasks .queue{max-height:min(62dvh,590px);overflow:auto;overscroll-behavior:contain}
#gs-of-tasks .order{border-top:1px solid var(--g-line);font-size:.9rem;justify-content:space-between}
#gs-of-tasks .order span{flex:1;overflow-wrap:anywhere}
#gs-of-tasks small{display:block;color:var(--g-muted);font-size:.81rem;font-weight:500;overflow-wrap:anywhere}
#gs-of-tasks .detail{padding:12px 15px;display:grid;gap:10px;background:var(--g-base);font-size:.91rem}
#gs-of-tasks .value{display:flex;align-items:center;justify-content:space-between;gap:8px;white-space:pre-wrap;overflow-wrap:anywhere}
#gs-of-tasks .value button{color:var(--g-accent);font-size:.82rem;padding:8px 3px;flex:none}
#gs-of-tasks input{display:block;width:100%;border:1px solid var(--g-line);padding:12px;border-radius:12px;background:var(--g-surface);font-size:16px;cursor:text;margin-top:5px}
#gs-of-tasks .save{background:var(--g-primary);color:var(--g-on);border-radius:12px;padding:12px;font-weight:650}
#gs-of-tasks button:disabled{opacity:.55;cursor:default}
#gs-of-tasks .msg:not(:empty){padding:6px 12px}
#gs-of-tasks .msg:empty{display:none}
`);box.append(css);
 let mode=-1,id=null,rows=[],busy=false,closed=false,loaded=false,selectedRev=null;
 const msg=node('small','','msg');msg.setAttribute('role','status');
 const ok=()=>!closed&&active();
 const panels=titles.map((t,i)=>{
  const part=node('div',null,'block'),head=button('',()=>{if(busy)return;mode=mode===i?-1:i;id=null;msg.textContent='';paint()});
  head.className='line';head.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="'+(i?'#668ccb':'#b88737')+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+(i?'M13 3H5v18h14v-8M10 14l1-4 8-8 3 3-8 8zM8 17h8':'M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8')+'"/></svg>';
  const count=node('b','…'),list=node('div',null,'queue');list.id='gs-of-list-'+i;head.setAttribute('aria-controls',list.id);
  head.append(t,count);part.append(head,list);box.append(part);return {head,count,list};
 });
 box.append(msg);
 function value(parent,key,v){
  if(!String(v||'').trim())return;
  const line=node('div',null,'value'),txt=node('div');txt.append(node('small',key),String(v));
  const cp=button('Copiar',async()=>{try{await navigator.clipboard.writeText(String(v));cp.textContent='Copiado';setTimeout(()=>cp.textContent='Copiar',1300)}catch{msg.textContent='Selecciona el dato y cópialo manualmente.'}});
  cp.setAttribute('aria-label','Copiar '+key);line.append(txt,cp);parent.append(line);
 }
 function detail(r,i){
  const c=r.data,el=node('div',null,'detail');
  value(el,'OF original',c.of);value(el,'Cliente',c.name);value(el,'RUT',c.rut);value(el,'Teléfono',c.phone);
  value(el,'Destinatario o destino',c.destination);value(el,'Teléfono de destino',c.destinationPhone);
  const lines=String(c.note||'').split(/\n/).map(x=>x.trim()).filter(Boolean);
  for(const l of lines){const m=l.match(/^([^:]{1,40}):\s*(.+)$/);value(el,m?m[1]:i?'Cambio solicitado':'Detalle',m?m[2]:l)}
  if(!lines.length)el.append(node('small','Falta el detalle. Revísalo en Gestiones antes de continuar.'));
  const input=node('input'),hint=node('small');hint.setAttribute('role','alert');
  const save=button(i?'Confirmar modificación':'Confirmar reemplazo',()=>confirm(r,i,input.value.trim(),hint,save));
  save.className='save';
  if(!i){
   const label=node('label','Nueva orden');input.placeholder='Escanear o ingresar 9 dígitos';input.inputMode='numeric';input.autocomplete='off';input.value=c.replacement||'';
   input.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
   input.oninput=()=>{const v=input.value.trim();hint.textContent=v&&(!/^\d{9}$/.test(v)||taken(v))?'Ingresa 9 dígitos de una OF distinta y sin usar.':'';save.disabled=busy||!v||!!hint.textContent||!lines.length};
   input.oninput();label.append(input);el.append(label);
  }else save.disabled=busy||!lines.length;
  el.append(hint,save);return el;
 }
 function taken(v){return rows.some(x=>x.data.of===v||x.key!==id&&x.data.replacement===v)}
 function paint(){
  for(const [i,{head,count,list}] of panels.entries()){
   const items=rows.filter(r=>kind(r.data)===i);
   count.textContent=loaded?items.length:'…';head.setAttribute('aria-expanded',mode===i);list.hidden=mode!==i;
   const scroll=list.scrollTop,keep=list.querySelector('.detail'),focus=document.activeElement;
   list.replaceChildren();if(list.hidden)continue;
   if(!items.length)list.append(node('small',loaded?'Sin órdenes pendientes':'Consultando Gestiones…','msg'));
   for(const r of items){
    const c=r.data,b=button('',()=>{if(busy)return;id=id===r.key?null:r.key;selectedRev=null;msg.textContent='';paint();list.querySelector('[aria-expanded=true]')?.scrollIntoView({block:'nearest'})});
    b.className='line order';b.setAttribute('aria-expanded',id===r.key);
    const line=node('span','OF '+c.of);line.append(node('small',[c.name,i?c.type:c.destination].filter(Boolean).join(' · ')));b.append(line);list.append(b);
    if(r.key===id){list.append(keep&&selectedRev===r.revision?keep:detail(r,i));selectedRev=r.revision}
   }
   if(keep?.contains(focus)&&focus.isConnected)focus.focus({preventScroll:true});
   list.scrollTop=scroll;
  }
 }
 async function confirm(row,i,v,hint,save){
  if(!loaded||!navigator.onLine){hint.textContent='Espera a recuperar la conexión con Gestiones.';return}
  if(!ok()||busy||id!==row.key||(!i&&(!/^\d{9}$/.test(v)||taken(v))))return;
  busy=true;save.disabled=true;hint.textContent='Guardando…';
  const input=box.querySelector('input');if(input)input.disabled=true;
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
    if(i)c.dls=true;
    else{
     c.replacement=v;c.newOfConfirmed=true;
     if(c.source==='topdesk')c.result='Estimados,\n\nSe reemplaza la orden de flete '+c.of+' por la orden de flete '+v+'.\n\nFavor su gestión para realizar el reemplazo en bodega.\n\nAgradecido de antemano.';
    }
    tx.update(row.ref,{data:c,revision:original.revision+1,updatedBy:user.uid,updatedAt:F.serverTimestamp()});
   });
   if(ok()){id=null;rows=rows.filter(x=>x.key!==row.key||x.revision!==row.revision);msg.textContent='OF '+row.data.of+' · '+(i?'Modificación confirmada':'Reemplazo confirmado con OF '+v);paint()}
  }catch(e){
   const message=e.message==='duplicate'?'Esa OF ya está registrada.':e.message==='changed'?'La ficha cambió. Revisa los datos actualizados.':'No se pudo confirmar. Revisa la conexión y los permisos en Gestiones.';
   if(ok()){hint.textContent=message;if(!hint.isConnected)msg.textContent=message}
  }finally{busy=false;save.disabled=false;if(input)input.disabled=false}
 }
 paint();
 const stop=F.onSnapshot(F.query(F.collection(db,COL),F.where('data.state','==',0)),{includeMetadataChanges:true},s=>{
  if(!ok()||s.metadata.hasPendingWrites)return;
  if(s.metadata.fromCache){loaded=false;msg.textContent='Esperando conexión con Gestiones.';return}
  if(!loaded)msg.textContent='';loaded=true;
  rows=s.docs.map(d=>({...d.data(),key:d.id,ref:d.ref})).sort((a,b)=>a.data.createdAt-b.data.createdAt);
  if(id&&!rows.some(x=>x.key===id&&kind(x.data)===mode&&x.revision===selectedRev)){id=null;if(!busy)msg.textContent='La ficha se actualizó en Gestiones. Revisa los pendientes.'}
  paint();
 },()=>{rows=[];loaded=false;id=null;paint();msg.textContent='No se pudo consultar Gestiones. Vuelve a iniciar sesión.'});
 return ()=>{closed=true;stop();box.remove()};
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
