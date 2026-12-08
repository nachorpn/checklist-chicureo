/* Gestark Analytics - lectura exclusivamente; no cifras de negocio en este archivo. */
(function(root){
'use strict';
const HIST='gestark_analytics_historico_v1',SALES='gestark_ventas_diarias_v1';
const num=v=>Number.isSafeInteger(v)&&v>=0;
const monthOk=m=>typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m);
function dayOk(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const t=new Date(d+'T12:00:00Z');return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===d;}
const sum=(rows,key)=>rows.reduce((a,r)=>a+r[key],0);
function monthData(month,h,live=[],today){
 if(!monthOk(month))throw Error('Mes inválido');
 const original=h&&h.month===month?h:null, issues=[...(original?.issues||[])], merged=new Map(),conflicts=[];
 const valid=r=>dayOk(r.day)&&r.day.slice(0,7)===month&&r.day<=today&&num(r.sale)&&num(r.orders);
 for(const r of original?.daily||[]){if(!valid(r)||merged.has(r.day))throw Error('Histórico diario inválido');merged.set(r.day,{...r,origin:'Excel'});}
 for(const r of live){if(!valid(r)){issues.push('Registro Gestark inválido o futuro; no contabilizado.');continue;}const before=merged.get(r.day);
  if(before&&(before.sale!==r.sale||before.orders!==r.orders))conflicts.push({day:r.day,excel:{sale:before.sale,orders:before.orders},gestark:{sale:r.sale,orders:r.orders}});
  if(!before&&original?.closed)issues.push('Día Gestark no incluido en cierre Excel: '+r.day);
  merged.set(r.day,{day:r.day,sale:r.sale,orders:r.orders,deliveries:before?.deliveries??null,origin:before?'Gestark + Excel':'Gestark',excelSale:before?.sale??null,excelOrders:before?.orders??null});}
 const rows=[...merged.values()].sort((a,b)=>a.day.localeCompare(b.day)), monthlyOnly=original&&!original.daily?.length;
 if(monthlyOnly&&live.length)issues.push('Histórico mensual sin desglose: registros Gestark no se suman al total histórico.');
 const sale=monthlyOnly?original.sale:rows.length?sum(rows,'sale'):null,orders=monthlyOnly?original.orders:rows.length?sum(rows,'orders'):null;
 const deliveries=original?.deliveries??null,avg=sale!==null&&orders>0?sale/orders:null;
 const byWeek=new Map();for(const r of rows){const day=new Date(r.day+'T12:00:00Z').getUTCDay();const x=byWeek.get(day)||{day,count:0,sale:0,orders:0};x.count++;x.sale+=r.sale;x.orders+=r.orders;byWeek.set(day,x);}
 return {month,sale,orders,avg,deliveries,rows,issues,conflicts,monthlyOnly:!!monthlyOnly,closed:!!original?.closed,days:monthlyOnly?null:rows.length||null,starken:original?.starken??null,greenbox:original?.greenbox??null,cutoff:original?.cutoff??null,deliveryCoverage:original?.cutoff|| (original?.closed?'mes completo según Excel':null),byWeek:[...byWeek.values()],best:rows.reduce((a,r)=>!a||r.sale>a.sale?r:a,null)};
}
function annualData(year,months,limit){const included=months.filter(m=>m.month.startsWith(year+'-')&&Number(m.month.slice(-2))<=limit);const coverage=key=>included.filter(m=>m[key]!==null).length;const total=key=>coverage(key)===limit&&included.length===limit?sum(included,key):null;const sale=total('sale'),orders=total('orders');return {month:year+' · '+limit+' meses',sale,orders,avg:sale!==null&&orders>0?sale/orders:null,deliveries:total('deliveries'),starken:total('starken'),greenbox:total('greenbox'),days:total('days'),rows:included.flatMap(m=>m.rows),conflicts:included.flatMap(m=>m.conflicts),issues:included.flatMap(m=>m.issues),coverage:{sale:coverage('sale'),orders:coverage('orders'),expected:limit},closed:included.every(m=>m.closed)&&included.length===limit};}
function delta(a,b){return typeof a==='number'&&typeof b==='number'&&a>0?(b/a-1)*100:null;}
root.GestarkAnalyticsCore={monthData,annualData,delta,HIST,SALES};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),fmt=n=>n===null||n===undefined?'—':Math.round(n).toLocaleString('es-CL'),clp=n=>n===null||n===undefined?'—':'$'+fmt(n),pct=n=>n===null?'—':(n>0?'+':'')+n.toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const dayNames=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const monthLabel=m=>months[Number(m.slice(-2))-1]+' '+m.slice(0,4);
const today=()=>root.GestarkOperations.chileDay();
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn)=>{const n=el('button',text);n.type='button';n.onclick=fn;return n;};
const allowed=()=>{const u=root.GestarkAuth?.getUser();return u?.provider==='firebase'&&u.role==='admin'&&u.username==='CIBC'&&u.uid?u:null;};
let dialog=null, generation=0, off=null;
function clear(){generation++;off?.();off=null;if(dialog){dialog.close();dialog.remove();dialog=null;}}
function select(values,selected,change,label){const s=el('select');s.setAttribute('aria-label',label);for(const [v,t] of values){const o=el('option',t);o.value=v;s.append(o);}s.value=selected;s.onchange=()=>change(s.value);return s;}
function section(title){const s=el('section',undefined,'ga-card');s.append(el('h3',title));return s;}
function kpi(label,value,detail){const n=el('div',undefined,'ga-kpi');n.append(el('small',label),el('strong',value));if(detail)n.append(el('small',detail));return n;}
function table(head,rows){const wrap=el('div',undefined,'ga-table');const t=el('table'),h=el('thead'),hr=el('tr');for(const c of head)hr.append(el('th',c));h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');for(const c of row)tr.append(el('td',String(c)));b.append(tr);}t.append(b);wrap.append(t);return wrap;}
function goalCard(label,actual,target){const n=el('div',undefined,'ga-goal');n.append(el('b',label),el('span',clp(target)+' · meta'));if(actual===null||!target){n.append(el('small','No disponible'));return n;}const gap=actual/target*100-100,bar=el('div',undefined,'ga-track'),fill=el('div');fill.style.width=Math.min(100,Math.max(0,actual/target*100))+'%';bar.append(fill);n.append(bar,el('strong',Math.abs(gap)<0.005?'Meta alcanzada':Math.abs(gap).toLocaleString('es-CL',{maximumFractionDigits:2})+'% '+(gap>0?'sobre la meta':'por debajo de la meta')),el('small',clp(Math.abs(actual-target))+(gap>0?' adicionales':' de diferencia')));return n;}
function notice(data){const n=el('div',undefined,'ga-note');const notes=[...data.issues];if(data.conflicts.length)notes.push(data.conflicts.length+' diferencia(s) Excel/Gestark: la vista muestra Gestark, conserva ambos valores y no constituye cierre conciliado.');if(data.monthlyOnly)notes.push('Solo consolidado mensual; no hay detalle diario histórico.');if(data.cutoff)notes.push('Excel hasta '+data.cutoff+'. Entregas únicamente hasta ese corte.');if(data.coverage)notes.push('Cobertura ventas '+data.coverage.sale+'/'+data.coverage.expected+' meses · OF '+data.coverage.orders+'/'+data.coverage.expected+'.');if(!notes.length)return null;for(const text of [...new Set(notes)])n.append(el('p',text));return n;}
function cards(d){const n=el('div',undefined,'ga-kpis');n.append(kpi('Ventas por emisión',clp(d.sale)),kpi('OF emitidas',fmt(d.orders)),kpi('Valor promedio por OF',clp(d.avg)),kpi('OF por jornada registrada',d.days&&d.orders!==null?fmt(d.orders/d.days):'—'),kpi('Venta por jornada registrada',d.days&&d.sale!==null?clp(d.sale/d.days):'—'),kpi('Entregas · solo Excel',clp(d.deliveries)));return n;}
async function open(){
 const user=allowed();if(!user||dialog)return;const run=++generation;
 dialog=el('dialog',undefined,'ga-dialog');const shell=el('div',undefined,'ga-shell'),head=el('header',undefined,'ga-head'),heading=el('div');heading.append(el('small','GESTARK · STGO. CHICUREO'),el('h2','Analytics'));head.append(heading,button('Cerrar',clear));const content=el('main'),status=el('p','Conectando de forma segura…','ga-note');content.append(status);shell.append(head,content);dialog.append(shell);document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();clear();});dialog.showModal();
 const valid=()=>generation===run&&allowed()?.uid===user.uid&&!!dialog;
 try{
 const sdk='https://www.gstatic.com/firebasejs/12.11.0/',[app,A,F]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]);if(!valid())return;
 const auth=A.getAuth(app.getApp()),db=F.getFirestore(app.getApp());if(auth.currentUser?.uid!==user.uid)throw Error('Sesión no confirmada');off=A.onAuthStateChanged(auth,u=>{if(u?.uid!==user.uid)clear();});
 let history=new Map(),cache=new Map(),tab='Resumen',selected=today().slice(0,7),left=String(Number(selected.slice(0,4))-1)+selected.slice(4),right=selected,mode='Mes',request=0;
 async function readHistory(){const s=await F.getDocsFromServer(F.collection(db,HIST));if(!valid())throw Error('Sesión finalizada');history=new Map(s.docs.map(d=>[d.id,d.data()]));}
 async function readMonth(m){if(cache.has(m))return cache.get(m);const s=await F.getDocsFromServer(F.query(F.collection(db,SALES),F.where('month','==',m)));if(!valid())throw Error('Sesión finalizada');const d=monthData(m,history.get(m),s.docs.map(x=>x.data()),today());cache.set(m,d);return d;}
 async function readYear(y,limit){const keys=Array.from({length:limit},(_,i)=>y+'-'+String(i+1).padStart(2,'0'));const missing=keys.filter(m=>!cache.has(m));if(missing.length){const s=await F.getDocsFromServer(F.query(F.collection(db,SALES),F.where('month','>=',keys[0]),F.where('month','<=',keys.at(-1))));if(!valid())throw Error('Sesión finalizada');const rows=s.docs.map(x=>x.data());for(const m of missing)cache.set(m,monthData(m,history.get(m),rows.filter(r=>r.month===m),today()));}return annualData(y,keys.map(m=>cache.get(m)),limit);}
 const years=()=>Array.from({length:Math.max(1,Number(today().slice(0,4))-2024+1)},(_,i)=>String(2024+i));
 const monthOptions=()=>years().flatMap(y=>months.map((t,i)=>[y+'-'+String(i+1).padStart(2,'0'),t+' '+y])).filter(([m])=>m<=today().slice(0,7));
 function monthControls(value,set){const box=el('div',undefined,'ga-selects'),year=value.slice(0,4);box.append(select(years().map(y=>[y,y]),year,y=>{let m=y+value.slice(4);if(m>today().slice(0,7))m=today().slice(0,7);set(m);},'Año'),select(monthOptions().filter(([m])=>m.startsWith(year)).map(([m,t])=>[m,t.split(' ')[0]]),value,set,'Mes'));return box;}
 const nav=el('nav',undefined,'ga-tabs');const body=el('div',undefined,'ga-body');
 async function render(){const seq=++request;if(!valid())return;nav.replaceChildren();for(const name of ['Resumen','Comparar','Registros','Histórico']){const b=button(name,()=>{tab=name;void render();});b.setAttribute('aria-pressed',String(tab===name));nav.append(b);}body.replaceChildren(el('p','Consultando…','ga-note'));try{const nodes=[];
 if(!history.size)nodes.push(el('p','Histórico privado aún no importado. Solo se muestran registros Gestark confirmados.','ga-note'));
 if(tab==='Comparar'){const controls=section('Comparación de períodos');controls.append(select([['Mes','Mes vs. mes'],['Año','Año vs. año (meses cerrados equivalentes)']],mode,v=>{mode=v;void render();},'Tipo de comparación'));
 let a,b;
 if(mode==='Mes'){controls.append(el('small','Referencia'),monthControls(left,v=>{left=v;void render();}),el('small','Comparado'),monthControls(right,v=>{right=v;void render();}));[a,b]=await Promise.all([readMonth(left),readMonth(right)]);}
 else{const y1=left.slice(0,4),y2=right.slice(0,4),cy=today().slice(0,4),limit=(y1===cy||y2===cy)?Number(today().slice(5,7))-1:12;controls.append(select(years().map(y=>[y,y]),y1,y=>{left=y+left.slice(4);void render();},'Año referencia'),select(years().map(y=>[y,y]),y2,y=>{right=y+right.slice(4);void render();},'Año comparado'));if(!limit){nodes.push(controls,el('p','Aún no hay meses cerrados equivalentes.','ga-note'));if(valid()&&seq===request)body.replaceChildren(...nodes);return;}controls.append(el('small','Comparación de enero a '+months[limit-1]));[a,b]=await Promise.all([readYear(y1,limit),readYear(y2,limit)]);}
 nodes.push(controls);const c=section('Resultados');const incomplete=mode==='Mes'&&(!a.closed||!b.closed);if(incomplete)c.append(el('p','Al menos un período no está cerrado. Se muestran montos, sin variación interanual engañosa.','ga-note'));c.append(table(['Indicador','Referencia','Comparado','Variación'],[['Ventas',clp(a.sale),clp(b.sale),incomplete?'—':pct(delta(a.sale,b.sale))],['OF',fmt(a.orders),fmt(b.orders),incomplete?'—':pct(delta(a.orders,b.orders))],['Promedio OF',clp(a.avg),clp(b.avg),incomplete?'—':pct(delta(a.avg,b.avg))]]));for(const d of [a,b]){const n=notice(d);if(n)c.append(n);}nodes.push(c);
 }else if(tab==='Histórico'){const y=selected.slice(0,4),cy=today().slice(0,4),limit=y===cy?Number(today().slice(5,7)):12;const controls=section('Histórico por año');controls.append(select(years().map(y=>[y,y]),y,v=>{selected=v+'-01';void render();},'Año'));const d=await readYear(y,limit);nodes.push(controls,cards(d));const t=section('Evolución mensual');t.append(table(['Mes','Emisiones','OF','Promedio OF'],Array.from({length:limit},(_,i)=>{const m=cache.get(y+'-'+String(i+1).padStart(2,'0'));return [months[i],clp(m.sale),fmt(m.orders),clp(m.avg)];})));nodes.push(t);const n=notice(d);if(n)nodes.push(n);
 }else{const controls=section('Selecciona el período');controls.append(monthControls(selected,v=>{selected=v;void render();}));const d=await readMonth(selected);controls.append(el('small',monthLabel(selected)+(d.closed?' · consolidado Excel':' · período sin cierre confirmado')));nodes.push(controls,cards(d));const n=notice(d);if(n)nodes.push(n);
 if(tab==='Registros'){const t=section('Registros diarios');if(!d.rows.length)t.append(el('p','No hay detalle diario disponible para este mes.'));else t.append(table(['Fecha','Venta','OF','Promedio','Origen'],[...d.rows].reverse().map(r=>[r.day,clp(r.sale),fmt(r.orders),clp(r.orders?r.sale/r.orders:null),r.origin])));if(d.conflicts.length)t.append(el('h3','Diferencias pendientes'),table(['Fecha','Excel · venta / OF','Gestark · venta / OF'],d.conflicts.map(r=>[r.day,clp(r.excel.sale)+' / '+fmt(r.excel.orders),clp(r.gestark.sale)+' / '+fmt(r.gestark.orders)])));nodes.push(t);}
 else{const g=section('Metas según Excel');g.append(goalCard('Starken',d.sale,d.starken),goalCard('Green Box',d.sale,d.greenbox));nodes.push(g);if(d.best){const t=section('Rendimiento por jornada');t.append(kpi('Mayor venta registrada',clp(d.best.sale),d.best.day+' · '+fmt(d.best.orders)+' OF'),table(['Día','Jornadas','Venta promedio','OF promedio'],d.byWeek.sort((a,b)=>(a.day+6)%7-(b.day+6)%7).map(r=>[dayNames[r.day],fmt(r.count),clp(r.sale/r.count),fmt(r.orders/r.count)])));nodes.push(t);}}
 }
 if(valid()&&seq===request)body.replaceChildren(...nodes);
 }catch(e){if(valid()&&seq===request)body.replaceChildren(el('p','No fue posible obtener datos confirmados. Reintenta; no se muestran ceros por errores de conexión.','ga-note'));}}
 await readHistory();if(!valid())return;const refresh=button('Actualizar datos',async()=>{cache.clear();try{await readHistory();if(valid())void render();}catch(e){if(valid())body.replaceChildren(el('p','No fue posible actualizar.','ga-note'));}});content.replaceChildren(nav,refresh,body);await render();
 }catch(e){if(valid())status.textContent='Analytics no disponible. Se necesita sesión de administrador y reglas de lectura del histórico privado. No se realizaron cambios.';}
}
function ready(){const b=$('ga-open');if(b){b.hidden=!allowed();b.onclick=()=>void open();}}
document.addEventListener('gestark:ready',ready);document.addEventListener('gestark:sessionlost',()=>{clear();ready();});root.addEventListener('pagehide',clear);ready();
})(typeof window==='undefined'?globalThis:window);
