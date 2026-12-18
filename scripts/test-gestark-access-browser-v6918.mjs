import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,webkit} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('gestark-gestiones/sync-v16-noah.js');
const overlaySource=src.slice(src.indexOf("const shell=document"),src.indexOf("const syncLabel="));
const lock=src.slice(src.indexOf('function setLocked('),src.indexOf('function fail('));
const models=src.slice(src.indexOf('function allowedGestionesProfile('),src.indexOf('let novaOfficeConfirmed='));
const controller=src.slice(src.indexOf('// V69.18 ·'),src.indexOf('// También ofrecemos recuperación'));
const mock=`
// Aislamos la condición de red y visibilidad de la pestaña headless: la prueba
// unitaria cubre estados offline y suspensión del temporizador.
Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>"visible"});
const $=id=>document.getElementById(id),COL='cases',db={},auth={currentUser:{uid:'test'}};
let epoch=0,actor=null,ready=false,blocked=false,finalizing=false,flushTask=null,saving=false,profileUnsub=null,unsub=null,stopCancellation=null,saveErrorOverlay=null,dirtyTimer,
 cases=[],known=new Map(),directory=[],directoryLoading=null,directoryState='idle',remote=null,predictors=[],novaOfficeConfirmed=null,officeMotionConfirmed=null,liveConfirmSeq=0,quick=false;
const cancelControl=document.createElement('button'),requests=[],listeners=[];
const resetTrash=()=>{},novaOfficeClear=()=>{},novaOfficeRefresh=()=>{},novaOfficeSnapshot=()=>{},closePanel=()=>{},startTrash=()=>{},startInbox=()=>{},renderList=()=>{},setStatus=()=>{},reconcile=()=>{},GestarkOperations={mountCancellation:()=>()=>{}};
const F={doc:(db,col,id)=>({col,id}),collection:(db,col)=>({col}),getDocFromServer:()=>new Promise(resolve=>requests.push(resolve)),onSnapshot:(ref,opts,cb,error)=>{const l={ref,cb,error,closed:false};listeners.push(l);return()=>{l.closed=true}}};
const snapshotCases=s=>new Map(s.rows.map(c=>[String(c.id),{revision:1,data:c}]));
window.testAccess={start:()=>onGestionesAuth(auth.currentUser),resolve:(i)=>requests[i]({data:()=>({active:true,role:'user',username:'AGCH'}),metadata:{fromCache:false,hasPendingWrites:false}}),cases:(i,cached)=>listeners[i].cb({metadata:{fromCache:cached,hasPendingWrites:false},rows:[{id:13,createdAt:1}]}),state:()=>({ready,phase:accessPhase,requests:requests.length,active:listeners.filter(x=>!x.closed).length,autoQueued:accessAutoTimer!==null,online:navigator.onLine,visibility:document.visibilityState,caseIds:cases.map(c=>c.id)})};
`;
const engines=[['chromium',chromium],['webkit',webkit]].filter(([name])=>!process.env.GESTARK_ENGINE||name===process.env.GESTARK_ENGINE);
let n=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);n++},ok=(v,m)=>{assert.ok(v,m);n++};
for(const [name,engine] of engines){
 const browser=await engine.launch({headless:true});try{
 for(const [mode,width] of [['oficina',1440],['movil',320],['movil',390]]){
  const page=await browser.newPage({viewport:{width,height:820}});try{
   await page.route('**/*',r=>r.abort());
   const html=read('gestark-gestiones/'+mode+'.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'');
   await page.setContent(html,{waitUntil:'domcontentloaded'});
   await page.clock.install();
   await page.addScriptTag({content:mock+overlaySource+lock+models+controller});
   await page.evaluate(()=>window.testAccess.start());
   const retry=page.getByRole('button',{name:'Reintentar conexión',exact:true}),msg=page.locator('#gs-access-msg');
   eq(await msg.textContent(),'Verificando autorización…',mode+' verifying');
   eq(await retry.isVisible(),false);
   await page.clock.runFor(15000);ok(await retry.isVisible(),'retry after 15 seconds');
   ok((await msg.textContent()).includes('sin cerrar sesión'),'clear feedback');
   const dims=await page.locator('.gs-access form').evaluate(el=>({left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,limit:document.documentElement.clientWidth}));
   ok(dims.left>=0&&dims.right<=dims.limit,'responsive access card');
   const waiting=await page.evaluate(()=>testAccess.state());ok(waiting.autoQueued,'automatic attempt scheduled: '+JSON.stringify(waiting));
   await page.clock.runFor(2000);eq((await page.evaluate(()=>testAccess.state())).requests,2,'automatic retry');
   await page.evaluate(()=>testAccess.resolve(0));eq((await page.evaluate(()=>testAccess.state())).active,0,'late profile ignored');
   await page.evaluate(()=>testAccess.resolve(1));await page.waitForFunction(()=>testAccess.state().active===2);
   await page.evaluate(()=>testAccess.cases(1,true));eq((await page.evaluate(()=>testAccess.state())).ready,false,'cache does not authorize');
   await page.clock.runFor(15000);ok(await retry.isVisible(),'manual retry after second failure');
   await retry.click();eq((await page.evaluate(()=>testAccess.state())).requests,3,'manual does not reload');
   await page.evaluate(()=>testAccess.resolve(2));await page.waitForFunction(()=>testAccess.state().active===2);
   await page.evaluate(()=>testAccess.cases(3,false));eq((await page.evaluate(()=>testAccess.state())).ready,true);
   eq(await page.locator('.gs-access').isVisible(),false,'screen dismissed only after server confirmation');
   eq((await page.evaluate(()=>testAccess.state())).caseIds,[13]);
   await page.clock.runFor(45000);eq((await page.evaluate(()=>testAccess.state())).requests,3,'no retry while working');
   console.log('OK '+name+' '+mode+' '+width+'px');
  }finally{await page.close()}
 }
 }finally{await browser.close()}
}
console.log('OK '+n+' comprobaciones de pantalla y recuperación de acceso.');
