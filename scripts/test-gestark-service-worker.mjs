// Offline only: uses standard Node web primitives and fake CacheStorage/clients.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

const base='https://offline.invalid/checklist-chicureo/';
const version=JSON.parse(read('gestark-version.json')).version;
const source=read('gestark-sw.js');
// El recurso compartido conserva su propia versión, independiente del lanzamiento PWA.
const cacheName='gestark-pwa-'+version+'-cob591a-vta1-analytics11-salespush1-advanceLV1-cob592a-apps2-practicante1-perfiles61a-nova62d-micro63a-nova64a-motion65b-close1-prioridad1-exp1-tel1-audit360d-ux70b-v71b-gs73a-flujos2-save2-tr44-reserva1';
const tag=/gestark-read-hub\.js\?v=(\d+)/.exec(source)?.[1];
assert.ok(tag,'read hub version must be explicitly cached');
let passed=0;
function check(name,v){assert.ok(v,name);passed++;console.log('OK '+name);}
function setup({storageBlocked=false,stalled=false,status=200,missing='',staleHome=false,windows=[]}={}){
 const handlers=new Map(),cache=new Map(),deleted=[],notices=[],opened=[],network=[];
 let skipped=0,claimed=0,offline=false;
 const response=(content='ok')=>({ok:true,type:'basic',text:async()=>content,clone:()=>response(content)});
 const key=x=>typeof x==='string'?x:x.url;
 const content=url=>url.includes('gestark-inicio.html')?(staleHome?'old':read('gestark-inicio.html')):url.includes('gestark-app.html')?read('gestark-app.html'):url.includes('gestark-apariencia.css')?read('gestark-apariencia.css'):url.includes('manifest.webmanifest')?read('manifest.webmanifest'):url.includes('directorio-clientes.html')?read('directorio-clientes.html'):url.includes('directorio-clientes.js')?read('directorio-clientes.js'):'asset';
 const store={
  add:async req=>{if(missing&&req.url.endsWith(missing))throw Error('missing');cache.set(req.url,response(content(req.url)));},
  match:async k=>cache.get(key(k)),
  put:async(k,v)=>{cache.set(key(k),v);}
 };
 const self={registration:{scope:base,showNotification:async(t,o)=>notices.push({t,o})},
  addEventListener:(k,f)=>handlers.set(k,f),
  skipWaiting:async()=>{skipped++},
  clients:{claim:async()=>{claimed++},matchAll:async()=>windows,openWindow:async u=>{opened.push(u);return {url:u};}}};
 const caches={open:async()=>{if(storageBlocked)throw Error("storage disabled");return store},keys:async()=>['gestark-pwa-old',cacheName,'mis-viajes-cache','unrelated'],delete:async k=>{deleted.push(k);return true;}};
 const fetch=async(req,options)=>{network.push({url:req.url,options});if(offline)throw Error('offline');if(stalled)return new Promise(()=>{});return {...response('network'),status,ok:status===200};};
 new Function('self','caches','fetch','URL','Request','Response',source)(self,caches,fetch,URL,Request,Response);
 function dispatch(name,extra={}){let promise;handlers.get(name)({...extra,waitUntil:p=>{promise=p;},respondWith:p=>{promise=p;}});return promise;}
 return {dispatch,cache,deleted,notices,opened,network,stats:()=>({skipped,claimed}),goOffline:()=>{offline=true;}};
}
let h=setup();await h.dispatch('install');check('complete installation activates candidate',h.stats().skipped===1);
await h.dispatch('activate');check('activation deletes only earlier Gestark static caches',h.stats().claimed===1&&h.deleted.length===1&&h.deleted[0]==='gestark-pwa-old');
h=setup({missing:'gestark-read-hub.js?v='+tag});let rejected=false;try{await h.dispatch('install')}catch{rejected=true}check('missing essential file prevents activation',rejected&&h.stats().skipped===0);
h=setup({staleHome:true});rejected=false;try{await h.dispatch('install')}catch{rejected=true}check('mismatched shell and home prevents activation',rejected&&h.stats().skipped===0);
h=setup({missing:'gestark-operations-v38-noah.js?v=71a'});rejected=false;try{await h.dispatch('install')}catch{rejected=true}check('missing current operations module prevents activation',rejected&&h.stats().skipped===0);
h=setup({missing:'nova/gestark-motion-v65.js?v=71b'});await h.dispatch('install');check('missing optional motion module does not block install',h.stats().skipped===1);
for (const file of ['gestark-apariencia.js','gestark-apariencia.css','gestark-jornada.css','gestark-jornada.js']){
 h=setup({missing:file+'?v='+(file==='gestark-jornada.js'?'71a':'73a')});rejected=false;try{await h.dispatch('install')}catch{rejected=true}
 check('mantener la versión anterior si falta '+file,rejected&&h.stats().skipped===0)
}
for(const resource of ['apertura-oscura.svg?v=73a','compacto-oscuro.svg?v=73a','oscuro.svg?v=73a','oficina.svg?v=73a','apertura.svg?v=73a','compacto.svg?v=73a','gestark.svg?v=73a','icon-192.png?v=73a','manifest.webmanifest?v=73a','directorio-clientes.js?v=72d','directorio-clientes.html']){
 h=setup({missing:resource});rejected=false;try{await h.dispatch('install')}catch{rejected=true}
 check('identidad íntegra antes de activar '+resource,rejected&&h.stats().skipped===0)
}
h=setup({missing:'icon-192.png'});await h.dispatch('install');check('noncritical missing image does not block install',h.stats().skipped===1);
h=setup();await h.dispatch('install');
const req=(url,options={})=>new Request(url,options);
const cached=await h.dispatch('fetch',{request:req(base+'gestark-read-hub.js?v='+tag)});check('versioned script uses cache',await cached.text()==='asset'&&h.network.length===0);
let r=await h.dispatch('fetch',{request:req(base+'gestark-read-hub.js?v='+tag+'&actualizar=1')});check('explicit refresh uses network',await r.text()==='network'&&h.network.length===1);
h.goOffline();r=await h.dispatch('fetch',{request:req(base+'gestark-app.html?actualizar=1')});check('offline shell falls back to installed cache',(await r.text()).includes("const BUILD='"+version+"'"));
check('Firestore request not intercepted',h.dispatch('fetch',{request:req('https://firestore.googleapis.com/v1/documents')})===undefined);
check('authenticated request not cached',h.dispatch('fetch',{request:req(base+'data.json',{headers:{authorization:'Bearer fake'}})})===undefined);
check('POST request not cached',h.dispatch('fetch',{request:req(base+'data.json',{method:'POST'})})===undefined);
check('unrelated same-origin scope not intercepted',h.dispatch('fetch',{request:req('https://offline.invalid/elsewhere/index.html')})===undefined);
await h.dispatch('push',{data:{json:()=>({kind:'orders_1000',title:'Gestark',body:'Test',target:'clients'})}});check('valid orders push produces correct target',h.notices.length===1&&h.notices[0].o.data.target==='clients');
await h.dispatch('push',{data:{json:()=>({kind:'trips_closed',title:'Mis viajes'})}});check('separate Mis viajes push ignored by Gestark worker',h.notices.length===1);
await h.dispatch('push',{data:{json:()=>{throw Error('invalid')}}});check('malformed notification ignored',h.notices.length===1);
await h.dispatch('push',{data:{json:()=>({kind:'sales_agch',title:'Gestark · Nueva venta de AGCH',body:'Venta registrada',target:'home',tag:'gestark-venta-2099-01-01-r1'})}});check('sales push displays and targets home',h.notices.length===2&&h.notices[1].o.data.target==='home'&&h.notices[1].o.tag==='gestark-venta-2099-01-01-r1');
await h.dispatch('push',{data:{json:()=>({kind:'sales_agch',target:'https://evil.invalid'})}});check('sales push cannot select external destination',h.notices.length===3&&h.notices[2].o.data.target==='home');
await h.dispatch('notificationclick',{notification:{close:()=>{},data:{target:'home'}}});check('sales click opens Gestark home',h.opened[0]===base+'gestark-app.html#home');
const visits=[],focuses=[];
const client=url=>({url,navigate:async u=>{visits.push([url,u]);return {focus:async()=>focuses.push(u)};}});
h=setup({windows:[client(base+'mis-viajes/index.html'),client(base+'gestark-gestiones/oficina.html'),client(base+'gestark-gestiones/movil.html')]});
const notification={close:()=>{},data:{target:'checklist'}};
await h.dispatch('notificationclick',{notification});
check('notification does not replace other applications',visits.length===0&&h.opened[0]===base+'gestark-app.html#checklist');
h=setup({windows:[client(base+'mis-viajes/index.html'),client(base+'gestark-app.html')]});
await h.dispatch('notificationclick',{notification:{close:()=>{},data:{target:'clients'}}});
check('notification reuses only existing Gestark shell',visits.length===1&&visits[0][0]===base+'gestark-app.html'&&focuses[0]===base+'gestark-app.html#clients'&&h.opened.length===0);
h=setup({storageBlocked:true});
r=await h.dispatch('fetch',{request:req(base+'gestark-app.html')});
check('storage blocked still allows online navigation',await r.text()==='network'&&h.network.length===1);
h=setup({status:503});await h.dispatch('install');
r=await h.dispatch('fetch',{request:req(base+'gestark-app.html')});
check('temporary server error uses cached shell',(await r.text()).includes("const BUILD='"+version+"'"));
h=setup({stalled:true});await h.dispatch('install');
const start=Date.now();
r=await h.dispatch('fetch',{request:req(base+'gestark-app.html')});
check('stalled network yields valid shell within budget',Date.now()-start<10000&&(await r.text()).includes("const BUILD='"+version+"'"));
console.log(passed+' offline service worker checks passed.');
