/* Gestark PWA v2026.12.07.59: shell nativo, carga local de archivos estáticos.
 * Las consultas de autenticación y Firestore no pasan por este trabajador.
 */
const VERSION='2026.12.07.59';
const CACHE='gestark-pwa-'+VERSION+'-cob591a-vta1-analytics11-salespush1-advanceLV1-cob592a-apps2-practicante1-perfiles61a-nova62d-micro63a-nova64a-motion65b-close1-prioridad1-exp1-tel1-audit360d-ux70b-v71b-gs73a-flujos2-save2-tr45-reserva2';
const CORE=[
 './gestark-clientes-cloud.js?v=71a','./gestark-admin-v61.js?v=71a','./mis-viajes/app.js?v=71a','./entregas-clientes.js?v=71a',

 './gestark-pwa.js?v=71a','./gestark-clientes-ui.js?v=71a','./directorio-clientes.js?v=72d',
 './gestark-apertura.css?v=73a','./gestark-auth.js?v=73a','./gestark-gestiones/oficina.webmanifest?v=73a',
 './cobranza.html?v=2026120759','./gestark-cobranza-core.js?v=20261209592a','./gestark-cobranza.js?v=71a',
 './','./index.html','./gestark-app.html','./gestark-inicio.html?v=2026120759','./gestark-rapido.html','./checklist.html','./notas-transferencias.html',
 './entregas-clientes.html','./directorio-clientes.html','./repositorio.html','./entregas-contingentes.html',
 './gestark-analytics.html?v=20261209a1','./gestark-gestiones/oficina.html','./gestark-gestiones/movil.html','./gestark-gestiones/expediente-v6917.js?v=20261225flujos1','./gestark-gestiones/expediente-v6917.css?v=20261217exp1','./gestark-gestiones/preingresos-v678-prod.js?v=20261217exp1','./gestark-gestiones/sync-v16-noah.js?v=save2-tr44','./gestark-gestiones/oficina-jade-pulse-v694.js?v=20261213v694','./gestark-gestiones/oficina-field-feedback-v698.js?v=20261214save1','./gestark-gestiones/movil-field-feedback-v6915.js?v=20261213v6915','./gestark-analytics-entry.js?v=20261209a1','./gestark-analytics-print.js?v=20261214thermLV1','./gestark-analytics.js?v=71a','./gestark-analytics-jade-v68.css?v=20261213v682','./gestark-analytics.css?v=20261209a1','./gestark-operations-v38-noah.js?v=71a','./gestark-operations-v38-noah.js?v=tr44','./gestark-read-hub.js?v=2026113050','./gestark-gestiones-inicio.js?v=2026113050','./gestark-firebase-config.js','./gestark-operational-alerts.js?v=71a','./gestark-retire-draft.js','./gestark-client-autocomplete.js?v=2026113050','./gestark-updates.js','./gestark-ui.css',
 './gestark-whatsapp-business.js?v=20261210apps2','./notas-transferencias.js','./notas-transferencias.js?v=tr45-reserva2','./entregas-clientes.js','./gestark-clientes-cloud.js',
 './gestark-clientes-ui.js','./gestark-push.js?v=71a','./gestark-push-config.json',
 './gestark-retire-draft.js?v=2026113050','./gestark-updates.js?v=2026113050','./gestark-ui.css?v=2026113050',
 './gestark-dialog-close.js?v=20261214close1','./usuarios.js','./gestark-version.json','./manifest.webmanifest',
 './nova/nova-v111.js?v=20261212v64a','./nova/gestark-nova-v64.js?v=71a',
 './nova/nova-v111.js?v=20261212v65a','./nova/gestark-motion-v65.js?v=71b',
 './nova-arkon/apertura-v3.svg','./nova-arkon/firma-vector-v62b.svg','./nova-arkon/estrella-v3.svg','./nova-arkon/estrella-estatica-v3.svg',
 './identidad/v73/favicon-16.png?v=73a','./identidad/v73/favicon-32.png?v=73a','./identidad/v73/favicon.ico?v=73a','./identidad/v73/badge-96.png?v=73a',
 './icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'
];
const BASE=new URL(self.registration.scope);
const STATIC=/\.(?:html?|js|css|json|png|jpg|jpeg|svg|webp|ico|webmanifest)$/i;
// Preserve explicit asset versions; discard navigation-only timestamps.
const canonical=url=>{const key=new URL(url.origin+url.pathname);if(url.searchParams.has('v'))key.searchParams.set('v',url.searchParams.get('v'));return new Request(key.href,{method:'GET'});};
// No activar una versión incompleta: conservar el trabajador anterior hasta
// que la pantalla principal y los scripts críticos estén disponibles.
const ESSENTIAL=new Set([
 './directorio-clientes.html','./directorio-clientes.js?v=72d',
 './identidad/v73/oscuro.svg?v=73a','./identidad/v73/apertura-oscura.svg?v=73a','./identidad/v73/compacto-oscuro.svg?v=73a',
 './identidad/v73/micro.svg?v=73a','./identidad/v73/micro-oscuro.svg?v=73a','./identidad/v73/oficina.svg?v=73a',
 './identidad/v73/gestark.svg?v=73a','./identidad/v73/apertura.svg?v=73a','./identidad/v73/compacto.svg?v=73a',
 './icon-192.png?v=73a','./icon-512.png?v=73a','./icon-maskable-512.png?v=73a','./apple-touch-icon.png?v=73a','./manifest.webmanifest?v=73a',
 './gestark-apariencia.js?v=73a','./gestark-apariencia.css?v=73a','./gestark-jornada.js?v=71a','./gestark-jornada.css?v=73a',
 './gestark-apertura.css?v=73a','./gestark-auth.js?v=73a','./gestark-pwa.js?v=71a','./entregas-contingentes.js?v=71a','./gestark-operations-v38-noah.js?v=71a','./cobranza.html?v=2026120759','./gestark-cobranza-core.js?v=20261209592a','./gestark-cobranza.js?v=71a','./gestark-operations-v38-noah.js?v=71a','./','./index.html','./gestark-app.html','./gestark-inicio.html?v=2026120759','./gestark-auth.js?v=73a','./gestark-firebase-config.js','./gestark-read-hub.js?v=2026113050','./gestark-operational-alerts.js?v=71a','./gestark-pwa.js?v=71a','./gestark-updates.js?v=2026113050','./gestark-ui.css?v=2026113050','./gestark-clientes-cloud.js?v=71a','./gestark-retire-draft.js?v=2026113050','./gestark-client-autocomplete.js?v=2026113050','./gestark-whatsapp-business.js?v=20261210apps2','./notas-transferencias.js?v=tr45-reserva2']);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  const load=path=>cache.add(new Request(new URL(path,BASE),{cache:'reload'}));
  await Promise.all([...ESSENTIAL].map(load));
  const shell=await cache.match(new URL('gestark-app.html',BASE).href);
  const home=await cache.match(new URL('gestark-inicio.html?v=2026120759',BASE).href);
  const html=shell&&await shell.text(),inicio=home&&await home.text();
  if(!html?.includes("const BUILD='"+VERSION+"'")||!inicio?.includes('data-gestark-home="'+VERSION+'"')||!html.includes('identidad/v73/compacto.svg?v=73a')||!inicio.includes('identidad/v73/apertura.svg?v=73a')||!html.includes("const WEB_REVISION='73a'")||!inicio.includes('data-home-action="directorio"')||!inicio.includes('class="gs37-tool" id="go-home-sale"'))throw Error('Gestark: versión de Inicio y contenedor no coinciden');
  const styles=await cache.match(new URL('gestark-apariencia.css?v=73a',BASE).href);
  const manifest=await cache.match(new URL('manifest.webmanifest?v=73a',BASE).href);
  if(!(await styles?.text())?.includes('--g-base:#000000')||!(await manifest?.text())?.includes('icon-maskable-512.png?v=73a'))throw Error('Gestark: tema o iconos pendientes de publicación.');
  const directory=await cache.match(new URL('directorio-clientes.html',BASE).href);
  const directoryScript=await cache.match(new URL('directorio-clientes.js?v=72d',BASE).href);
  if(!(await directory?.text())?.includes('directorio-clientes.js?v=72d')||!(await directoryScript?.text())?.includes('function confirmCommunication()'))throw Error('Gestark: versión del Directorio incompleta.');
  await Promise.allSettled(CORE.filter(path=>!ESSENTIAL.has(path)).map(load));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith('gestark-pwa-')&&name!==CACHE).map(name=>caches.delete(name)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||req.headers.has('authorization'))return;
 const url=new URL(req.url);
 if(url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname)||!(url.pathname.endsWith('/')||STATIC.test(url.pathname)))return;
 event.respondWith((async()=>{
  let cache;
  try{cache=await caches.open(CACHE)}catch{return fetch(req)}
  const key=canonical(url);
  const force=url.searchParams.has('actualizar')||url.searchParams.has('refresh-gestark')||['reload','no-store','no-cache'].includes(req.cache);
  const isPage=req.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/');
  const isCode=/\.(?:js|css|json|webmanifest)$/i.test(url.pathname);
  const networkFirst=force||isPage||(isCode&&!url.searchParams.has('v'));
  const stored=await cache.match(key).catch(()=>null);
  const fetchAndStore=async()=>{
    const response=await fetch(req,networkFirst?{cache:'no-cache'}:{});
    if(response.ok&&response.type==='basic')await cache.put(key,response.clone()).catch(()=>{});
    return response;
  };
  if(!networkFirst&&stored)return stored;
   // Una red conectada pero sin respuesta no debe bloquear una copia estática válida.
   // La actualización en curso sigue poblando la caché. Nunca se intercepta Firebase.
   try{
     const live=fetchAndStore();
     if(!stored||!networkFirst||force)return await live;
     let timer;
     try{
       const fallback=new Promise(resolve=>{timer=setTimeout(()=>resolve(stored),6500)});
       const response=await Promise.race([live,fallback]);
       return response.status>=500?stored:response;
     }finally{clearTimeout(timer)}
   }
  catch(_){return stored||Response.error();}

 })());
});

// Notificaciones Push estándar (Apple Web Push, Android y navegadores compatibles).
// No requiere Firebase Messaging SDK ni otro Service Worker.
self.addEventListener('push',event=>{
 event.waitUntil((async()=>{
  let data={};try{data=event.data?.json()||{}}catch(_){return}
  const kind=String(data.kind||'');
  if(!['prueba','orders_1000','orders_1330','orders_1700','checklist_1230','sales_agch'].includes(kind))return;
  const title=String(data.title||'Gestark').slice(0,90);
  const body=String(data.body||'Tienes un recordatorio de Gestark.').slice(0,220);
  const target=kind==='sales_agch'?'home':data.target==='checklist'?'checklist':'clients';
  const day=String(data.tag||'gestark-recordatorio').slice(0,90);
  await self.registration.showNotification(title,{
   body,icon:new URL('icon-192.png?v=73a',BASE).href,badge:new URL('identidad/v73/badge-96.png?v=73a',BASE).href,
   tag:day,renotify:false,data:{target},timestamp:Date.now()
  });
 })());
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const requested=event.notification?.data?.target;
 const tab=requested==='home'?'home':requested==='checklist'?'checklist':'clients';
 const target=new URL('gestark-app.html#'+tab,BASE).href;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of windows){
   // No sustituir Gestiones, Mis viajes ni otros documentos del mismo dominio.
   try{const current=new URL(client.url),shell=new URL('gestark-app.html',BASE);if(current.origin===shell.origin&&current.pathname===shell.pathname){const moved=await client.navigate(target);if(moved)return moved.focus();}}catch(_){/* Abrir nueva ventana */}
  }
  return self.clients.openWindow(target);
 })());
});
