/* Gestión administrativa: ninguna operación directa con privilegios en el navegador. */
(()=>{'use strict';
const $=id=>document.getElementById(id),sdk='https://www.gstatic.com/firebasejs/12.11.0/';
const items=[["checklist","Checklist"],["entregas","Entregas y nómina"],["contingencias","Entregas contingentes"],["pagos","Pagos"],["cobranza","Cobranza"],["directorio","Directorio"],["calendario","Calendario"],["ventas","Ventas"],["gestiones","Gestiones y Por anular"],["repositorio","Repositorio de Links"],["pagosCrear","Registrar transferencias"],["pagosEditar","Editar transferencias"],["pagosEliminar","Eliminar transferencias"],["ventasCrear","Registrar ventas"],["ventasEditar","Corregir ventas"],["cobranzaMarcar","Marcar cobros en Gestark"]];
let current=null,auth,api,actor,busy=false,users=[];
const message=s=>$('msg').textContent=s;
const allowed=()=>actor?.uid&&window.GestarkAuth?.getUser()?.uid===actor.uid&&auth?.currentUser?.uid===actor.uid;
async function call(action,data={}){if(!allowed())throw Error('Sesión administrativa no disponible');const token=await auth.currentUser.getIdToken();if(!allowed())throw Error('Sesión cambió');const res=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,...data}),cache:'no-store'});const v=await res.json();if(!res.ok)throw Error(v.error||'Solicitud no confirmada');return v}
async function run(fn){if(busy)return;busy=true;const buttons=[...document.querySelectorAll('button')];const prev=buttons.map(b=>b.disabled);buttons.forEach(b=>b.disabled=true);try{await fn()}catch(e){message(e.code?'No se confirmó la operación. Revisa tu acceso y vuelve a intentarlo.':e.message||'Operación no confirmada.')}finally{busy=false;buttons.forEach((b,i)=>b.disabled=prev[i]);if(!$('editor').hidden)constraints()}}
function node(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function constraints(){const p=$('profile').value,locked=current?.protected||current?.missing;for(const [key] of items){const c=$('p-'+key);const baseBlocked=p==='practicante'&&['gestiones','repositorio'].includes(key);if(baseBlocked)c.checked=false;c.disabled=!!locked||baseBlocked;}for(const id of ['name','profile','save'])$(id).disabled=!!locked;$('username').disabled=!!current;$('email').disabled=!!current;$('reset').hidden=!current||!!locked||!current.active||current.disabled;$('status').hidden=!current||!!locked;$('status').textContent=current?.active?'Suspender cuenta':'Reactivar cuenta'}
function findUsers(){
 const fold=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const terms=fold($('user-search').value.trim()).split(/\s+/);
 const rows=[...$('list').children];let n=0;
 for(const b of rows){
  const text=fold(b.querySelector('strong').textContent+' '+b.querySelector('small').textContent);
  b.hidden=!terms.every(t=>text.includes(t));b.style.display=b.hidden?'none':'';if(!b.hidden)n++;
 }
 $('user-results').textContent=n+' de '+rows.length+' perfiles';
}
$('user-search').addEventListener('input',findUsers);
let initialProfile='';
function currentForm(){
 return JSON.stringify([...$('form').querySelectorAll('input,select')].map(x=>x.type==='checkbox'?x.checked:x.value));
}
function edit(u){current=u;$('users').hidden=true;$('history').hidden=true;$('editor').hidden=false;$('title').textContent=u?'Editar perfil':'Nuevo usuario';$('meta').textContent=u?(u.protected?'Cuenta protegida · solo lectura':(u.active&&!u.disabled?'Activa':'Suspendida o requiere revisión')+' · Último acceso: '+(u.lastLogin||'sin registro')):'';$('name').value=u?.name||'';$('username').value=u?.username||'';$('email').value=u?.email||'';$('profile').value=u?.profile||'trabajador';for(const [k] of items)$('p-'+k).checked=!(u?.deniedPermissions||[]).includes(k);constraints();initialProfile=currentForm()}
async function load(){const v=await call('list');users=v.users;const list=$('list');list.replaceChildren();for(const u of [...users].sort((a,b)=>a.name.localeCompare(b.name,'es'))){const b=node('button','');b.className='user';b.append(node('strong',u.name),node('small',u.username+' · '+(u.protected?'Protegida':u.profile)+' · '+(u.active&&!u.disabled?'Activa':'Suspendida/revisión')));b.onclick=()=>edit(u);list.append(b)}findUsers();$('editor').hidden=true;$('history').hidden=true;$('users').hidden=false;message('Perfiles actualizados.')}
async function send(email){if(!allowed())throw Error('Sesión cambió');const A=await import(sdk+'firebase-auth.js');await A.sendPasswordResetEmail(auth,email)}
for(const [k,label] of items){const l=node('label',label);l.className='permission';const c=document.createElement('input');c.type='checkbox';c.id='p-'+k;l.append(c);$('permissions').append(l)}
$('profile').onchange=constraints;$('new').onclick=()=>edit(null);$('refresh').onclick=()=>run(load);$('back').onclick=()=>{if(initialProfile===currentForm()||confirm('¿Descartar los cambios de este perfil y volver a la lista?'))run(load)};
$('form').onsubmit=e=>{e.preventDefault();run(async()=>{const data={name:$('name').value,profile:$('profile').value,deniedPermissions:items.filter(([k])=>!$('p-'+k).checked).map(([k])=>k)};if(current){await call('edit',{...data,uid:current.uid,revision:current.revision});await load();message('Cambios guardados. Las reglas se aplican en las siguientes operaciones.')}else{if(!confirm('¿Crear esta cuenta de trabajador?'))return;const v=await call('create',{...data,username:$('username').value.trim().toUpperCase(),email:$('email').value});try{await send(v.email);await load();message('Cuenta creada. Correo de contraseña solicitado.')}catch{await load();message('Cuenta creada, pero correo no confirmado. Usa la opción de reenviar.') }}})};
$('status').onclick=()=>run(async()=>{if(!current||!confirm(current.active?'¿Suspender esta cuenta?':'¿Reactivar esta cuenta?'))return;await call('status',{uid:current.uid,revision:current.revision,active:!current.active});await load();message('Estado actualizado.')});
$('reset').onclick=()=>run(async()=>{if(!current||!confirm('¿Enviar correo de contraseña a '+current.email+'?'))return;const v=await call('reset',{uid:current.uid});await send(v.email);message('Correo solicitado. La entrega no está confirmada.')});
$('historyBtn').onclick=()=>run(async()=>{const v=await call('history');const list=$('events');list.replaceChildren();for(const e of v.events)list.append(node('p',(e.at?new Date(e.at).toLocaleString('es-CL'):'')+' · '+e.operation+' · '+e.target));$('history').hidden=false});$('closeHistory').onclick=()=>$('history').hidden=true;
async function init(){const u=window.GestarkAuth?.getUser();if(!u||u.role!=='admin'||u.username!=='CIBC'||actor)return;actor=u;try{const [A,F]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js')]);const app=A.getApp();auth=F.getAuth(app);const project=app.options.projectId;if(!['gestark-lab','gestark-213f7'].includes(project))throw Error('Proyecto no autorizado');api='https://southamerica-west1-'+project+'.cloudfunctions.net/gestarkAdminPerfiles';await run(load)}catch(e){message('No pudimos cargar los perfiles. Revisa tu sesión y vuelve a intentarlo.')}}
document.addEventListener('gestark:ready',()=>void init());document.addEventListener('gestark:sessionlost',()=>{actor=null;current=null;users=[];initialProfile='';$('user-search').value='';$('user-results').textContent='';$('list').replaceChildren();$('events').replaceChildren();$('users').hidden=$('editor').hidden=$('history').hidden=true});if(window.GestarkAuth?.getUser())void init();
})();
