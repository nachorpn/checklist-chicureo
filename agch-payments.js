// Revisión individual. Ninguna escritura en Gestark o Excel.
export function mount({state,allowed,partsOf,copy,nameKey,samePayment,dateStr,currency,requireOnline,COLLECTION}){
 const root=document.createElement('section');
 root.id='agch-review';root.className='panel';root.style.gridColumn='1/-1';
 root.innerHTML=`<h2 class="title">Revisar para Excel</h2>
 <div style="display:flex;flex-wrap:wrap;gap:8px">
 <label>Fecha de la fila B<input type="date" required></label>
 <label>Cliente a revisar<input type="search" autocomplete="off"></label>
 <label>Estado registrado<select><option value="">Elige estado</option><option value="no">No</option><option value="si">Sí</option></select></label>
 </div>
 <p role="status"></p><label>Movimiento individual<select style="width:100%"></select></label>
 <p data-summary style="overflow-wrap:anywhere"></p>
 <button type="button" class="secondary">Verificar en servidor</button>
 <button type="button" class="primary">Copiar I/J/K</button>
 <p aria-live="polite"></p>
 <small>Solo este movimiento. Comprueba la fecha y la fila guardada en Excel. La lista general de abajo conserva todos los registros.</small>`;
 document.getElementById('workspace').prepend(root);
 const [day,client,status,choice]=root.querySelectorAll('input,select');
 const [signal,detail,msg]=root.querySelectorAll('p');
 const [verify,send]=root.querySelectorAll('button');
 let selected,until=0,timer,serial=0,busy=false,consumed=false;
 const events=new AbortController(),opts={signal:events.signal};
 const online=()=>allowed(state.profile)&&state.online&&navigator.onLine&&state.connected&&!state.busy;
 const clock=new Intl.DateTimeFormat('es-CL',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'America/Santiago'});
 const stamp=r=>r.createdAt?.toDate?clock.format(r.createdAt.toDate()):'Hora no disponible';
 const matches=r=>r.date===day.value&&r.status===status.value&&nameKey(r.client).includes(nameKey(client.value));
 const current=()=>state.items.find(r=>r.id===selected?.id&&matches(r));
 function invalidate(reason=''){
  serial++;until=0;clearTimeout(timer);send.disabled=true;msg.textContent=reason
 }
 function reset(reason=''){
  selected=null;consumed=false;invalidate(reason);choice.value=''
 }
 function draw(){
  if(!allowed(state.profile)){reset();events.abort();root.remove();return}
  if(!online())invalidate('Sin verificación de servidor. No copies.');
  const rows=day.value&&status.value?state.items.filter(matches):[];
  if(selected&&!samePayment(selected,current()))reset('Movimiento actualizado o fuera del filtro. Vuelve a seleccionarlo.');
  choice.replaceChildren(new Option('Elige un movimiento',''));
  rows.forEach((r,i)=>choice.add(new Option((i+1)+' · '+r.client+' · '+currency(r.amount)+' · '+dateStr(r.date)+' · '+stamp(r)+' · '+(r.status==='si'?'Sí':'No'),r.id)));
  choice.value=selected?.id||'';
  signal.textContent=(online()?'Última lista confirmada por servidor':'Sin conexión o con cambios pendientes')+' · '+rows.length+' resultados';
  detail.textContent='';verify.disabled=true;send.disabled=true;
  if(!selected)return;
  if(state.queue.some(x=>x.method==='transfer')){invalidate('Hay transferencias locales pendientes. Espera la sincronización.');return}
  try{
   const values=partsOf(selected).map(([,v])=>v);
   if(!['si','no'].includes(selected.status)||!values.length||values.some(v=>!Number.isSafeInteger(v)||v<=0)||values.reduce((a,v)=>a+v,0)!==selected.amount||!selected.client.trim()||/^[=+@-]/.test(selected.client.trim())||/[\x00-\x1f]/.test(selected.client))throw Error();
   detail.textContent='B '+dateStr(selected.date)+' · I '+selected.client+' · J '+values.map(currency).join(' + ')+' = '+currency(selected.amount)+' · K '+(selected.status==='si'?'Sí':'No');
   verify.disabled=busy||!online()||consumed;
   send.disabled=verify.disabled||Date.now()>=until;
  }catch{invalidate('Detalle inválido. No se puede copiar.')}
 }
 for(const field of [day,client,status])field.oninput=()=>{reset();draw()};
 choice.onchange=()=>{const r=state.items.find(x=>x.id===choice.value&&matches(x));reset();selected=r;draw()};
 verify.onclick=async()=>{
  if(verify.disabled||!online())return;
  invalidate('Verificando…');const token=serial,r=selected;
  busy=true;draw();
  try{
   requireOnline();
   const f=state.fs,read=(col,id)=>f.getDocFromServer(f.doc(state.db,col,id));
   const [profile,doc]=await Promise.all([read('authorized_users',state.user.uid),read(COLLECTION,r.id)]);
   if(token!==serial)return;
   if(!online()||profile.metadata.fromCache||profile.metadata.hasPendingWrites||doc.metadata.fromCache||!allowed(profile.data())||!samePayment(r,doc.data())||!samePayment(r,current())||doc.metadata.hasPendingWrites)throw Error();
   until=Date.now()+15000;
   msg.textContent='Servidor verificado. Revisa B antes de copiar I/J/K.';
   timer=setTimeout(()=>{invalidate('Verificación vencida. Vuelve a verificar.');draw()},15000)
  }catch{if(token===serial)reset('No se confirmó la versión o el acceso. Vuelve a revisar.')}
  finally{busy=false;draw()}
 };
 send.onclick=async()=>{
  if(send.disabled||!online()||Date.now()>=until||!samePayment(selected,current())){invalidate('Vuelve a verificar.');return}
  const r=selected;
  invalidate();const token=serial;consumed=true;draw();
  let ok=false;
  try{ok=await copy([r.client,String(r.amount),r.status].join('\t'))}catch{}
  if(token===serial)msg.textContent=ok?'Copiado para '+dateStr(r.date)+'. Guardado en Excel sin verificar.':'No se pudo copiar. Selecciona y verifica de nuevo.';
  else if(root.isConnected)msg.textContent='La selección cambió. Descarta el portapapeles.'
 };
 window.addEventListener('offline',draw,opts);
 window.addEventListener('online',draw,opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidate('Vuelve a verificar al regresar.')},opts);
 draw();return draw
}
