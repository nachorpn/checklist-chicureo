/* Gestark · operaciones v38. Sin escrituras locales ni acceso a DLS. */
(function(root){
'use strict';
const CANCEL='gestark_anulaciones_v1', SALES='gestark_ventas_diarias_v1', GOALS='gestark_metas_mensuales_v1';
const ofOk=v=>typeof v==='string'&&/^\d{9}$/.test(v);
const money=v=>'$'+Number(v).toLocaleString('es-CL');
function chileDay(now=new Date()){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const get=k=>p.find(x=>x.type===k).value;return get('year')+'-'+get('month')+'-'+get('day');}
function validSale(sale,orders){return Number.isSafeInteger(sale)&&sale>=0&&sale<=1000000000&&Number.isSafeInteger(orders)&&orders>=0&&orders<=100000;}
function saleChange(old,sale,orders,identity,stamp,day,expected){
 if(!validSale(sale,orders)||!(/^\d{4}-\d{2}-\d{2}$/.test(day)))throw Error('Datos inválidos');
 if((old?.revision||0)!==expected)throw Error('El registro cambió. Revisa los datos antes de confirmar.');
 if(old&&old.sale===sale&&old.orders===orders)throw Error('No hay cambios que guardar.');
 if(old&&old.history.length>=100)throw Error('Límite de correcciones alcanzado.');
 return {day,month:day.slice(0,7),sale,orders,revision:expected+1,createdAt:old?old.createdAt:stamp,createdBy:old?old.createdBy:identity.uid,updatedAt:stamp,updatedBy:identity.uid,username:identity.username,history:old?[...old.history,{sale:old.sale,orders:old.orders,updatedAt:old.updatedAt,updatedBy:old.updatedBy,username:old.username}]:[]};
}
function cancelRecord(c,actor,stamp){if(c.type!=='Reemplazo de orden'||c.state!==3||c.cancelled||!c.verified||!ofOk(c.of)||!ofOk(c.replacement)||c.of===c.replacement)throw Error('Reemplazo inválido');return {of:c.of,replacement:c.replacement,caseId:String(c.id),name:c.name,status:'pendiente',createdAt:stamp,createdBy:actor.uid,cancelledAt:null,cancelledBy:'',cancelledUsername:''};}
function queueNeeded(c,old){return c.state===3&&old?.state<3&&c.type==='Reemplazo de orden'&&!c.cancelled;}
function totals(rows){return rows.reduce((a,c)=>({sale:a.sale+c.sale,orders:a.orders+c.orders}),{sale:0,orders:0});}
function element(tag,txt,cls){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;}
function button(txt,fn,cls='go-btn'){const b=element('button',txt,cls);b.type='button';b.onclick=fn;return b;}
function styles(){if(document.getElementById('go-style'))return;const s=element('style');s.id='go-style';s.textContent='.go-count{border:1px solid #efc4c4;background:#fce8e8;color:#ad3037;border-radius:10px;padding:7px 12px;font:600 13px system-ui;display:inline-flex;gap:7px;align-items:center;white-space:nowrap;cursor:pointer}.go-count,.go-count[data-empty="true"]{background:#FCE3E3!important;color:#A72C36!important;border-color:#efc4c9!important}.go-count .go-count-label{display:flex;flex-direction:column;gap:2px;line-height:1.15;text-align:left}.go-count .go-count-sub{font-size:10px;font-weight:500;color:inherit;opacity:.88}.go-count b{font-size:19px}.go-dialog{box-sizing:border-box;width:min(92vw,570px);max-height:85dvh;overflow:auto;border:1px solid #dce5df;border-radius:16px;padding:20px;background:#fff;color:#293d37;font:14px/1.5 system-ui;text-align:left;margin:auto}.go-dialog::backdrop{background:#20382b80}.go-dialog h2{font-size:20px;margin:0 0 8px}.go-dialog p{margin:8px 0;color:#52675b}.go-dialog .go-btn{font:600 13px system-ui;border:1px solid #dbe4dd;border-radius:9px;background:#fff;color:#294c3a;padding:10px 13px;min-height:42px;cursor:pointer}.go-dialog .go-primary{background:#366e52;color:#fff;border-color:#366e52}.go-dialog button:disabled{opacity:.5;cursor:not-allowed}.go-dialog .go-actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.go-dialog .go-row{border-top:1px solid #e1e8e3;padding:12px 0;display:grid;gap:5px;overflow-wrap:anywhere}.go-dialog .go-row strong{font-size:18px;font-variant-numeric:tabular-nums}.go-dialog .go-label{display:grid;gap:4px;margin:10px 0;font-weight:600}.go-dialog input{border:1px solid #cfdbd2;border-radius:8px;padding:10px;font:inherit;width:100%;box-sizing:border-box;min-height:42px}.go-dialog .go-msg{color:#9f2d32;font-weight:600;min-height:20px}.go-dialog [hidden]{display:none!important}@media(max-width:720px){.heading .go-count{padding:5px 10px;min-height:38px;font-size:12px}.go-count b{font-size:16px}.go-dialog{padding:15px}}';document.head.append(s);}
function dialog(container,title){styles();const d=element('dialog',undefined,'go-dialog');const head=element('h2',title);d.append(head);container.append(d);return d;}
function confirmed(s){return !s.metadata.fromCache&&!s.metadata.hasPendingWrites;}
function mountCancellation({F,db,actor,container,control,count,active=()=>true}){
 styles();let rows=null,history=null,mode='pending',busy=false,closed=false,generation=0;
 const d=dialog(container,'Órdenes por anular'),note=element('p','Anula la OF original en DLS y después confirma aquí.'),nav=element('div',undefined,'go-actions'),body=element('div'),msg=element('p','', 'go-msg');
 msg.setAttribute('role','status');const pendingBtn=button('Por anular',()=>{mode='pending';generation++;msg.textContent='';render();}),histBtn=button('Anuladas',()=>{mode='history';history=null;render();void loadHistory();}),close=button('Cerrar',()=>d.close());nav.append(pendingBtn,histBtn,close);d.append(note,nav,msg,body);
 const safe=()=>!closed&&active();
 function render(){if(closed)return;count.textContent=rows===null?'—':String(rows.length);control.dataset.empty=String(rows!==null&&rows.length===0);if(!d.open)return;pendingBtn.disabled=busy;histBtn.disabled=busy;close.disabled=busy;body.replaceChildren();const data=mode==='pending'?rows:history;
 if(data===null){body.append(element('p','Esperando datos confirmados del servidor.'));return;}
 if(!data.length){body.append(element('p',mode==='pending'?'No hay órdenes pendientes.':'No hay anulaciones registradas.'));return;}
 for(const c of [...data].sort((a,b)=>(b.cancelledAt||b.createdAt)?.toMillis()-(a.cancelledAt||a.createdAt)?.toMillis())){
 const row=element('div',undefined,'go-row');row.append(element('small','OF original'),element('strong',c.of),element('span','Nueva OF: '+c.replacement),element('span',c.name),element('small','Expediente #'+c.caseId+' · '+(c.createdAt?.toDate()?.toLocaleString('es-CL',{timeZone:'America/Santiago'})||'')));
 const acts=element('div',undefined,'go-actions');acts.append(button('Copiar OF',async()=>{try{await navigator.clipboard.writeText(c.of);msg.textContent='OF copiada.';}catch{msg.textContent='No se pudo copiar. Selecciona la OF manualmente.';}}));
 if(mode==='pending'){const b=button('Se anuló',()=>void mark(c),'go-btn go-primary');b.disabled=busy||!safe();acts.append(b);}
 else row.append(element('small','Confirmada por '+c.cancelledUsername+' · '+(c.cancelledAt?.toDate()?.toLocaleString('es-CL',{timeZone:'America/Santiago'})||'')));
 row.append(acts);body.append(row);
 }}
 async function loadHistory(){const token=++generation;try{const s=await F.getDocsFromServer(F.query(F.collection(db,CANCEL),F.where('status','==','anulada')));if(safe()&&token===generation){history=s.docs.map(x=>x.data());render();}}catch(e){if(safe()&&token===generation)msg.textContent='No se pudo cargar el historial.';}}
 async function mark(c){if(busy||!safe()||rows===null||!confirm('¿Confirmas que la OF '+c.of+' ya fue anulada en DLS?'))return;busy=true;msg.textContent='Guardando…';render();try{await F.runTransaction(db,async tx=>{if(!safe())throw Error('Sesión cambió');const r=F.doc(db,CANCEL,c.of),s=await tx.get(r);if(!s.exists()||s.data().status!=='pendiente')throw Error('La orden ya cambió.');tx.update(r,{status:'anulada',cancelledAt:F.serverTimestamp(),cancelledBy:actor.uid,cancelledUsername:actor.username});});if(safe())msg.textContent='Anulación confirmada en Firebase.';}catch(e){if(safe())msg.textContent='No se confirmó. Revisa la conexión o si otro usuario ya la anuló.';}finally{busy=false;render();}}
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 const unsub=F.onSnapshot(F.query(F.collection(db,CANCEL),F.where('status','==','pendiente')),{includeMetadataChanges:true},s=>{if(!safe())return;if(s.metadata.hasPendingWrites)return;rows=confirmed(s)?s.docs.map(x=>x.data()):null;render();},()=>{rows=null;msg.textContent='No se pudo acceder al repositorio.';render();});
 control.onclick=()=>{if(!safe()||busy)return;mode='pending';msg.textContent='';d.showModal();render();};render();
 return ()=>{closed=true;generation++;unsub();d.close();d.remove();control.onclick=null;count.textContent='—';control.dataset.empty='false';};
}
function mountSales({F,db,actor,container,control,amount,progress,goalText,bar,active=()=>true}){
 let rows=null,goal=null,goalReady=false,month='',stopRows=null,stopGoal=null,closed=false,busy=false,selectedDay='',expected=0;
 const d=dialog(container,'Registrar venta'),msg=element('p','','go-msg'),dates=element('div'),form=element('div'),hist=element('div');
 const label=element('p'),sale=element('input'),orders=element('input');sale.inputMode=orders.inputMode='numeric';sale.autocomplete=orders.autocomplete='off';sale.placeholder='Ej. 2350000';orders.placeholder='Ej. 185';
 for(const [t,e] of [['Venta del día (CLP)',sale],['Cantidad de OF emitidas',orders]]){const l=element('label',t,'go-label');l.append(e);form.append(l);}
 const save=button('Revisar y confirmar',()=>void writeSale(),'go-btn go-primary'),back=button('Cerrar',()=>d.close()),acts=element('div',undefined,'go-actions');acts.append(save,back);form.append(acts);d.append(label,dates,form,msg,hist);msg.setAttribute('role','status');
 const safe=()=>!closed&&active(),current=()=>chileDay();
 function summary(){const t=rows===null?null:totals(rows);amount.textContent=t?money(t.sale):'—';const pct=t&&goalReady&&goal>0?t.sale/goal*100:null;progress.textContent=pct===null?'—':pct.toLocaleString('es-CL',{maximumFractionDigits:1})+'%';bar.style.width=pct===null?'0%':Math.min(100,pct)+'%';goalText.textContent=!goalReady?'Sin sincronización':goal>0?'Meta: '+money(goal):'Meta sin configurar';}
 function startMonth(){const m=current().slice(0,7);if(m===month)return;month=m;stopRows?.();stopGoal?.();rows=null;goal=null;goalReady=false;summary();const key=m;
 stopRows=F.onSnapshot(F.query(F.collection(db,SALES),F.where('month','==',m)),{includeMetadataChanges:true},s=>{if(!safe()||key!==month||s.metadata.hasPendingWrites)return;rows=confirmed(s)?s.docs.map(x=>x.data()):null;summary();if(d.open)renderList();},()=>{if(key===month){rows=null;summary();if(d.open)renderList();}});
 stopGoal=F.onSnapshot(F.doc(db,GOALS,m),{includeMetadataChanges:true},s=>{if(!safe()||key!==month||s.metadata.hasPendingWrites)return;goalReady=confirmed(s);goal=goalReady&&s.exists()?s.data().target:null;summary();},()=>{if(key===month){goalReady=false;summary();}});
 }
 function pick(day){selectedDay=day;const r=rows?.find(x=>x.day===day);expected=r?.revision||0;label.textContent=day+(r?' · Registro existente':' · Nuevo registro');sale.value=r?String(r.sale):'';orders.value=r?String(r.orders):'';msg.textContent='';renderList();}
 function renderList(){dates.replaceChildren();hist.replaceChildren();save.disabled=busy||!safe()||rows===null||!selectedDay||selectedDay.slice(0,7)!==month;const today=current();const r=rows?.find(x=>x.day===selectedDay);if(r?.revision!==undefined&&r.revision>expected)msg.textContent='El registro cambió en otro dispositivo. Selecciona nuevamente la fecha antes de guardar.';
 const top=element('div',undefined,'go-actions'),todayBtn=button('Hoy',()=>pick(today));todayBtn.disabled=busy;top.append(todayBtn);if(actor.role==='admin'){const metaBtn=button('Configurar meta',()=>void editGoal());metaBtn.disabled=busy||!goalReady;top.append(metaBtn);}dates.append(top);back.disabled=busy;sale.disabled=busy;orders.disabled=busy;
 if(rows===null){hist.append(element('p','Esperando datos confirmados del servidor.'));return;}
 hist.append(element('h3','Historial del mes'));
 for(const x of [...rows].sort((a,b)=>b.day.localeCompare(a.day))){const row=element('div',undefined,'go-row');row.append(element('strong',x.day),element('span',money(x.sale)+' · '+x.orders+' OF'),element('small','Registrado/actualizado por '+x.username),(()=>{const b=button('Editar',()=>pick(x.day));b.disabled=busy;return b;})());if(x.history?.length){const details=element('details');details.append(element('summary',x.history.length+' correcciones anteriores'));for(const h of x.history)details.append(element('p',money(h.sale)+' · '+h.orders+' OF · '+h.username+' · '+(h.updatedAt?.toDate()?.toLocaleString('es-CL',{timeZone:'America/Santiago'})||'')));row.append(details);}hist.append(row);}
 }
 async function writeSale(){if(busy||!safe()||rows===null)return;const a=sale.value.trim(),b=orders.value.trim(),v=Number(a),n=Number(b),day=selectedDay,rev=expected;if(!/^\d+$/.test(a)||!/^\d+$/.test(b)||!validSale(v,n)||day.slice(0,7)!==month||day>current()){msg.textContent='Ingresa un monto y cantidad de OF válidos.';return;}
 if(!confirm((rev?'Confirmar corrección':'Confirmar registro')+' del '+day+':\n'+money(v)+'\n'+n+' OF\n'+(rev?'Reemplazará el valor anterior, sin duplicarlo.':'')))return;
 busy=true;renderList();msg.textContent='Guardando…';
 try{await F.runTransaction(db,async tx=>{if(!safe()||day.slice(0,7)!==current().slice(0,7)||day>current())throw Error('Sesión o fecha cambió');const ref=F.doc(db,SALES,day),snap=await tx.get(ref),old=snap.exists()?snap.data():null;const data=saleChange(old,v,n,actor,F.serverTimestamp(),day,rev);tx.set(ref,data);});if(safe()){expected=rev+1;msg.textContent='Registro confirmado en Firebase.';}}
 catch(e){if(safe())msg.textContent='No se guardó: '+(e.message||'revisa la conexión.');}finally{busy=false;renderList();}}
 async function editGoal(){if(busy||!safe()||!goalReady||actor.role!=='admin')return;const m=month,previous=goal,val=prompt('Meta de venta mensual (CLP), '+m,goal||'');if(val===null)return;const target=Number(val);if(!/^\d+$/.test(val)||!Number.isSafeInteger(target)||target<=0||target>100000000000||!confirm('¿Confirmas meta '+money(target)+' para '+m+'?'))return;busy=true;renderList();try{await F.runTransaction(db,async tx=>{if(!safe()||month!==m)throw Error('Sesión cambió');const ref=F.doc(db,GOALS,m),snap=await tx.get(ref);if((snap.exists()?snap.data().target:null)!==previous)throw Error('La meta cambió');tx.set(ref,{month:m,target,updatedAt:F.serverTimestamp(),updatedBy:actor.uid});});msg.textContent='Meta guardada.';}catch(e){msg.textContent='No se pudo guardar la meta.';}finally{busy=false;renderList();}}
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 control.onclick=()=>{if(!safe()||busy)return;startMonth();pick(current());d.showModal();renderList();};startMonth();const timer=setInterval(()=>{if(safe())startMonth();},60000);
 return ()=>{closed=true;clearInterval(timer);stopRows?.();stopGoal?.();d.close();d.remove();control.onclick=null;};
}
async function startHome(){
 const user=root.GestarkAuth?.getUser();if(!user?.uid||user.provider!=='firebase'||!document.getElementById('go-home-cancel')||root.__goHomeStarted)return;
 root.__goHomeStarted=true;let stop=[];try{
 const sdk='https://www.gstatic.com/firebasejs/12.11.0/', [app,A,F]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]);const auth=A.getAuth(app.getApp()),db=F.getFirestore(app.getApp()),active=()=>auth.currentUser?.uid===user.uid&&root.GestarkAuth?.getUser()?.uid===user.uid;
 if(!active())throw Error('Sesión no disponible');const $=id=>document.getElementById(id),container=$('gs37-home');
 stop.push(mountCancellation({F,db,actor:user,container,control:$('go-home-cancel'),count:$('go-home-count'),active}));
 stop.push(mountSales({F,db,actor:user,container,control:$('go-home-sale'),amount:$('go-month-sale'),progress:$('go-month-pct'),goalText:$('go-month-goal'),bar:$('go-progress-bar'),active}));
 const dispose=()=>{for(const f of stop.splice(0))f();};const off=A.onAuthStateChanged(auth,u=>{if(u?.uid!==user.uid)dispose();});document.addEventListener('gestark:sessionlost',dispose,{once:true});root.addEventListener('pagehide',e=>{if(!e.persisted){dispose();off();}});
 }catch(e){for(const f of stop)f();console.warn('Gestark operaciones',e);root.__goHomeStarted=false;}
}
root.GestarkOperations={CANCEL,SALES,GOALS,chileDay,validSale,saleChange,cancelRecord,queueNeeded,totals,mountCancellation,mountSales,startHome};
if(typeof document!=='undefined'){document.addEventListener('gestark:ready',()=>void startHome());if(root.GestarkAuth?.getUser())void startHome();}
})(typeof window!=='undefined'?window:globalThis);
