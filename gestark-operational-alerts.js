/* Gestark v24 · alertas visibles en Inicio y burbuja de 3 segundos al abrir.
 * Usa el mismo Firebase que la nómina; no altera las notificaciones push.
 */
(()=>{
'use strict';
const SDK='https://www.gstatic.com/firebasejs/12.11.0/';
const ROSTERS='gestark_client_deliveries_v1';
const DRAFTS='gestark_client_scan_drafts_v1';
const host=document.getElementById('gestark-home-alerts');
const bubble=document.getElementById('gestark-open-bubble');
if(!host||!bubble)return;
let uid=null,role=null,username=null,rosterReady=false,draftsReady=false,rosterError='',draftsError='',rosters=[],drafts=[],bubbleShown=false,bubbleTimer=null,hiddenAt=0;
const el=(tag,klass,text)=>{const x=document.createElement(tag);if(klass)x.className=klass;if(text!=null)x.textContent=text;return x};
function navigateClients(){const btn=document.querySelector('#native-tabs button[data-tab="clients"]');btn?.click()}
function countRosterPending(){let n=0;for(const r of rosters){if(r?.deleted===true||!Array.isArray(r?.orders))continue;const closures=r?.closures&&typeof r.closures==='object'?r.closures:{};for(const o of r.orders){if(/^\d{9}$/.test(String(o?.of||''))&&closures[o.of]!==true)n++}}return n}
// Las instantáneas de metadatos siguen actualizando la confirmación de servidor.
const rosterMap=new Map(),draftMap=new Map();
let rosterPending=0;
function pendingCount(){return rosterPending;}
function applyChanges(map,snap,withId=false){
 let changed=false;
 for(const change of snap.docChanges()){
  const id=change.doc.id;
  if(change.type==='removed')map.delete(id);
  else{const data=change.doc.data();map.set(id,withId?{...data,id}:data);}
  changed=true;
 }
 return changed;
}
function needAttention(){
 const found=drafts.filter(d=>(d.state==='active'||d.state==='awaiting-cloud')&&Array.isArray(d.orders)&&d.orders.length>0);
 // Protección local: la alerta no depende de que las reglas cloud ya estén activas.
 if(username){
  try{
   const raw=localStorage.getItem('gestark:clients:draft:v1:'+username),d=JSON.parse(raw||'null');
   const orders=Array.isArray(d?.orders)?d.orders.filter(o=>/^\d{9}$/.test(String(o.of||''))):[];
   const sid=localStorage.getItem('gestark:clients:scan-session:v1:'+username);
   if(orders.length&&!found.some(x=>sid&&x.id===sid))found.push({id:'local-current',ownerUid:uid,username,orders,state:'active'});
   const queue=JSON.parse(localStorage.getItem('gestark:clients:scan-cloud-outbox:v1:'+username)||'[]');
   if(Array.isArray(queue))for(const op of queue){
    const r=op?.record;if(r?.orders?.length&&!found.some(x=>x.id===op.id))found.push({...r,id:op.id});
   }
  }catch(_){/* No interrumpir Gestark por un respaldo local deteriorado. */}
 }
 return found;
}
function makeNotice({critical,title,detail}){
 const b=el('button','gs-alert '+(critical?'gs-alert-critical':'gs-alert-warning'));
 b.type='button';const sym=el('span','gs-alert-symbol',critical?'⚠':'📦');sym.setAttribute('aria-hidden','true');
 const body=el('span','gs-alert-content');body.append(el('span','gs-alert-title',title),el('span','gs-alert-detail',detail));
 b.append(sym,body,el('span','gs-alert-arrow','›'));
 b.addEventListener('click',navigateClients);return b;
}
function currentQueueShown(){
 const pane=document.getElementById('pane-home');
 return pane?.hasAttribute('data-jornada')&&pane.classList.contains('active');
}
function showBubble(p){
 if(p<=0||currentQueueShown())return;
 bubble.textContent='⚠ '+p+' '+(p===1?'orden sin cerrar':'órdenes sin cerrar')+' · Revisa Nómina operativa';
 bubble.hidden=false;clearTimeout(bubbleTimer);
 bubbleTimer=setTimeout(()=>{bubble.hidden=true},3000);
}
function render(){
 host.replaceChildren();const current=needAttention(),p=pendingCount();
 if(current.length){
  const totalOrders=current.reduce((n,d)=>n+d.orders.length,0);
  const sources=Array.from(new Set(current.map(d=>d.username||d.operator||''))).filter(Boolean);
  let detail=totalOrders+(totalOrders===1?' OF escaneada':' OF escaneadas')+' sin confirmación en el historial';
  if(role==='admin'&&sources.length)detail+=' · '+sources.slice(0,3).join(', ');
  host.append(makeNotice({critical:true,title:current.length===1?'1 retiro sin finalizar o confirmar':current.length+' retiros sin finalizar o confirmar',detail}));
 }
 if(rosterReady&&p>0&&!document.getElementById('pane-home')?.hasAttribute('data-jornada')){
  host.append(makeNotice({critical:false,title:p===1?'1 orden pendiente de cierre':p+' órdenes pendientes de cierre',detail:'Ya figuran en la nómina, pero aún falta confirmar su cierre en sistema.'}));
 }
 if(rosterError||draftsError){
  host.append(makeNotice({critical:true,title:'No se pudieron verificar todas las alertas',detail:'Revisa tu conexión. Si el problema continúa, avisa al administrador.'}));
 }
 host.hidden=host.children.length===0;
 window.dispatchEvent(new Event('gestark:operational-summary'));
 // Mostrar el aviso breve una sola vez por apertura, tras la primera lectura real.
 if(rosterReady&&!bubbleShown){bubbleShown=true;showBubble(p)}
}
async function init(user){
 if(!user?.uid||!['admin','user'].includes(user.role)||uid||(user.deniedPermissions||[]).includes('entregas'))return;
 uid=user.uid;role=user.role;username=user.username;
 window.addEventListener('storage',e=>{if(e.key?.startsWith('gestark:clients:'))render()});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){hiddenAt=Date.now();bubble.hidden=true}
  else if(hiddenAt&&Date.now()-hiddenAt>=20000&&rosterReady)showBubble(pendingCount());
 });
 render();
 try{
  let cfg=window.GestarkFirebaseConfig;
  if(!cfg){cfg=await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='./gestark-firebase-config.js';s.onload=()=>resolve(window.GestarkFirebaseConfig);s.onerror=()=>reject(Error('Falta configuración Firebase'));document.head.append(s)})}
  if(!cfg?.enabled)throw Error('Firebase no está habilitado');
  const [appSDK,authSDK,fs]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
  const app=appSDK.getApps().find(x=>x.name==='[DEFAULT]')||appSDK.initializeApp(cfg),auth=authSDK.getAuth(app);
  await auth.authStateReady();if(auth.currentUser?.uid!==uid)throw Error('La sesión no coincide con el usuario autenticado');
  const db=fs.getFirestore(app);
  const rosterNext=snap=>{
    if(snap.metadata.hasPendingWrites)return;
    rosterError='';rosterReady=!snap.metadata.fromCache;
    // Puede cambiar la fuente del listener: reconstruir desde la instantánea completa.
    rosters=snap.docs.map(d=>d.data());rosterPending=countRosterPending();render();
  };
  const rosterFailed=err=>{rosterReady=false;rosterError=err.code||err.message||'Error de lectura';render()};
  const startRoster=(next,error)=>fs.onSnapshot(fs.collection(db,ROSTERS),{includeMetadataChanges:true},next,error);
  const stopRoster=window.GestarkReadHub?.watchRoster(uid,startRoster,rosterNext,rosterFailed)||startRoster(rosterNext,rosterFailed);
  window.addEventListener('pagehide',e=>{if(!e.persisted)stopRoster()});
  // Los empleados ven únicamente sus borradores; el administrador los de todos.
  const reference=fs.collection(db,DRAFTS);
  const query=role==='admin'?reference:fs.query(reference,fs.where('ownerUid','==',uid));
  fs.onSnapshot(query,{includeMetadataChanges:true},snap=>{
    const previousReady=draftsReady,previousError=draftsError;
    draftsError='';draftsReady=!snap.metadata.fromCache;
    const changed=applyChanges(draftMap,snap,true);
    if(changed)drafts=[...draftMap.values()];
    if(changed||previousReady!==draftsReady||previousError)render();
  },err=>{draftsReady=false;draftsError=err.code||err.message||'Error de lectura';render()});
 }catch(e){rosterError=e.message||String(e);render()}
}
window.GestarkOperationalAlerts={init,status:()=>({ready:rosterReady&&!rosterError,pending:pendingCount()})};
if(window.__gestarkPendingPushUser)void init(window.__gestarkPendingPushUser);
})();
