/* Gestark · lecturas compartidas en memoria, exclusivamente en el mismo shell y UID.
 * No comparte transacciones, datos persistentes ni permisos. La nómina conserva
 * su listener original de escritura; Inicio lo reutiliza mientras esté confirmado.
 */
(function(root){
'use strict';
function createHub(identity,startDirectory){
 let watch=null,source=null,dir=null;
 const valid=uid=>!!uid&&identity()?.uid===uid;
 const safely=(fn,...args)=>{try{fn(...args)}catch(e){console.warn('Gestark lector compartido',e)}};
 function stopFallback(w){w.generation++;w.stop?.();w.stop=null;}
 function fallback(){
  const w=watch;if(!w||!valid(w.uid)||w.stop||(source?.confirmed&&source.uid===w.uid))return;
  const gen=++w.generation;
  const eligible=()=>watch===w&&gen===w.generation&&valid(w.uid)&&!(source?.confirmed&&source.uid===w.uid);
  let stop;try{stop=w.start(s=>{if(eligible())safely(w.next,s)},e=>{if(eligible())safely(w.error,e)});}catch(e){if(eligible())safely(w.error,e);return;}
  if(watch===w&&gen===w.generation)w.stop=stop;else stop?.();
 }
 function watchRoster(uid,start,next,error){
  if(!valid(uid))return null;
  if(watch&&watch.uid!==uid){const old=watch;watch=null;stopFallback(old);}
  if(source&&source.uid!==uid)source=null;
  if(watch)return null;
  const w={uid,start,next,error,stop:null,generation:0};watch=w;
  if(source?.confirmed&&source.uid===uid)safely(next,source.latest);else fallback();
  return ()=>{if(watch===w){watch=null;stopFallback(w)}};
 }
 function offerRoster(uid){
  if(!valid(uid))return null;
  if(watch&&watch.uid!==uid){const old=watch;watch=null;stopFallback(old);}
  const s={uid,confirmed:false,latest:null};source=s;fallback();
  return {
   publish(snapshot){
    if(source!==s||!valid(uid))return;
    if(snapshot.metadata.hasPendingWrites)return;
    if(snapshot.metadata.fromCache){s.confirmed=false;s.latest=null;fallback();if(watch?.uid===uid&&valid(watch.uid)&&!watch.stop)safely(watch.next,snapshot);return;}
    s.latest=snapshot;s.confirmed=true;
    if(watch?.uid===uid&&valid(watch.uid)){stopFallback(watch);safely(watch.next,snapshot);}
   },
   end(){if(source===s){source=null;fallback();}}
  };
 }
 function stopDirectory(d){if(dir===d)dir=null;d.closed=true;d.stop?.();d.stop=null;d.latest=null;d.subs.clear();}
 function watchDirectory(uid,next,error){
  if(!valid(uid))return null;
  if(dir&&dir.uid!==uid)stopDirectory(dir);
  if(!dir){
   const d={uid,subs:new Set(),latest:null,stop:null,closed:false};dir=d;
   Promise.resolve().then(()=>startDirectory(uid,s=>{
    if(d.closed||dir!==d||!valid(uid))return;
    d.latest=s;for(const x of [...d.subs])safely(x.next,s);
   },e=>{
    if(d.closed||dir!==d)return;
    const subs=[...d.subs];stopDirectory(d);for(const x of subs)safely(x.error,e);
   })).then(stop=>{if(d.closed||dir!==d||!valid(uid))stop?.();else d.stop=stop;}).catch(e=>{
    if(d.closed||dir!==d)return;
    const subs=[...d.subs];stopDirectory(d);for(const x of subs)safely(x.error,e);
   });
  }
  const d=dir,x={next,error};d.subs.add(x);
  if(d.latest)queueMicrotask(()=>{if(!d.closed&&d.subs.has(x)&&valid(uid)&&d.latest)safely(next,d.latest)});
  return ()=>{d.subs.delete(x);if(!d.closed&&!d.subs.size)stopDirectory(d)};
 }
 function reset(){if(watch){const w=watch;watch=null;stopFallback(w)}source=null;if(dir)stopDirectory(dir)}
 return {watchRoster,offerRoster,watchDirectory,reset};
}
async function startDirectory(uid,next,error){
 const SDK='https://www.gstatic.com/firebasejs/12.11.0/';
 let cfg=root.GestarkFirebaseConfig;
 if(!cfg)cfg=await new Promise((resolve,reject)=>{const s=root.document.createElement('script');s.src='./gestark-firebase-config.js';s.onload=()=>resolve(root.GestarkFirebaseConfig);s.onerror=()=>reject(Error('Configuración no disponible'));root.document.head.append(s)});
 if(!cfg?.enabled)throw Error('Firebase no habilitado');
 const [a,authSDK,fs]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
 const app=a.getApps().find(x=>x.name==='[DEFAULT]')||a.initializeApp(cfg),auth=authSDK.getAuth(app);
 await auth.authStateReady();
 if(auth.currentUser?.uid!==uid||root.__gestarkPendingPushUser?.uid!==uid)throw Error('Sesión Firebase no coincide');
 const db=fs.getFirestore(app);
 return fs.onSnapshot(fs.collection(db,'gestark_directorio_clientes_v1'),{includeMetadataChanges:true},s=>{if(auth.currentUser?.uid===uid)next(s);else error(Error('Sesión finalizada'));},error);
}
root.GestarkReadHub=createHub(()=>root.__gestarkPendingPushUser,startDirectory);
})(window);
