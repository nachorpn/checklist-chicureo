import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('gestark-gestiones/sync-v16-noah.js');
const models=source.slice(source.indexOf('function allowedGestionesProfile('),source.indexOf('let novaOfficeConfirmed='));
const controller=source.slice(source.indexOf('// V69.18 ·'),source.indexOf('// También ofrecemos recuperación'));
const make=new Function(`
let epoch=0,actor=null,ready=false,blocked=false,saving=false,finalizing=false,flushTask=null,
 profileUnsub=null,unsub=null,stopCancellation=null,saveErrorOverlay=null,dirtyTimer=null,
 cases=[],known=new Map(),directory=[],directoryLoading=null,directoryState='idle',remote=null,
 novaOfficeConfirmed=null,officeMotionConfirmed=null,liveConfirmSeq=0,quick=true;
let now=1,seq=0,requests=[],listeners=[],reloads=0,quickOpens=0,starts=0,trash=0,renders=0,resetCount=0,status='';
const Date={now:()=>now};
const timers=new Map(),setTimeout=(f,ms)=>{const id=++seq;timers.set(id,{f,time:now+ms});return id},clearTimeout=id=>timers.delete(id);
const makeElement=()=>({hidden:true,textContent:'',inert:true,style:{},events:{},addEventListener(k,f){this.events[k]=f},removeAttribute(){},replaceChildren(){},querySelector(){return {}},click(){this.events.click?.();}});
const els=new Map(),$=k=>{if(!els.has(k))els.set(k,makeElement());return els.get(k)};
const shell=makeElement(),overlay=makeElement(),cancelControl=makeElement();
const auth={currentUser:null},db={},COL='cases',navigator={onLine:true},location={reload(){reloads++}};
const window={events:{},addEventListener(k,f){this.events[k]=f}},document={visibilityState:'visible',events:{},addEventListener(k,f){this.events[k]=f},querySelector:k=>$(k)};
const resetTrash=()=>{resetCount++},novaOfficeClear=()=>{},novaOfficeRefresh=()=>{},novaOfficeSnapshot=()=>{},predictors=[{reset(){}}],
 closePanel=()=>{},startTrash=()=>{trash++},startInbox=()=>{starts++},setStatus=x=>status=x,renderList=()=>{renders++},reconcile=()=>{},GestarkOperations={mountCancellation:()=>()=>{}};
$('new-case').events.click=()=>quickOpens++;
function setLocked(s,login=false){ready=false;shell.inert=true;shell.style.visibility='hidden';overlay.hidden=false;$('gs-access-msg').textContent=s;$('gs-login-fields').hidden=!login;$('gs-access-retry').hidden=true;}
function snapshotCases(s){return new Map(s.rows.map(x=>[String(x.id),{revision:1,data:x}]));}
const F={doc:(db,collection,id)=>({collection,id}),collection:(db,collection)=>({collection}),
 getDocFromServer:ref=>new Promise((resolve,reject)=>requests.push({ref,resolve,reject})),
 onSnapshot:(ref,opts,cb,error)=>{const l={ref,cb,error,closed:false};listeners.push(l);return ()=>{l.closed=true}}};
const emit=(target,name)=>target.events[name]?.();
function advance(ms,run=true){
 const end=now+ms;
 if(run){while(true){const next=[...timers].filter(([,t])=>t.time<=end).sort((a,b)=>a[1].time-b[1].time)[0];if(!next)break;timers.delete(next[0]);now=Math.max(now,next[1].time);next[1].f();}}
 now=end;
}
const snapshot=(p,meta={})=>({data:()=>p,metadata:{fromCache:false,hasPendingWrites:false,...meta}});
`+models+controller+`
return {advance,login:uid=>{auth.currentUser=uid?{uid}:null;onGestionesAuth(auth.currentUser)},requests,listeners,
 profile:(i,p,meta)=>requests[i].resolve(snapshot(p,meta)),error:(i,code)=>requests[i].reject({code}),
 cases:(i,rows=[],meta={})=>listeners[i].cb({rows,metadata:{fromCache:false,hasPendingWrites:false,...meta}}),
 profileEvent:(i,p,meta)=>listeners[i].cb(snapshot(p,meta)),listenerError:(i,code)=>listeners[i].error({code}),
 retry:()=>accessButton.click(),visible:b=>{document.visibilityState=b?'visible':'hidden';emit(document,'visibilitychange')},
 online:b=>{navigator.onLine=b;if(b)emit(window,'online')},focus:()=>emit(window,'focus'),pageshow:()=>emit(window,'pageshow'),
 startup:()=>watchAccess(()=>offerStartupRetry('inicio tardío')),
 state:()=>({ready,blocked,accessPhase,accessUid,accessAutoUsed,epoch,actor,caseIds:cases.map(x=>x.id),hidden:shell.inert,overlayHidden:overlay.hidden,
 retry:!accessButton.hidden,login:!$('gs-login-fields').hidden,message:$('gs-access-msg').textContent,requests:requests.length,
 active:listeners.filter(l=>!l.closed).length,timers:timers.size,quickOpens,starts,trash,renders,resetCount,status,reloads})};
`);
let count=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);count++;},ok=(a,m)=>{assert.ok(a,m);count++;};
const p={active:true,role:'user',username:'AGCH'},no={...p,active:false};
const drain=async()=>{for(let i=0;i<4;i++)await Promise.resolve();};
let h=make();h.login('a');eq(h.state().accessPhase,'checking-profile');eq(h.state().requests,1);ok(h.state().hidden);
h.profile(0,p);await drain();eq(h.state().accessPhase,'loading-cases');eq(h.state().active,2);
h.cases(1,[{id:8,createdAt:1}],{fromCache:true});eq(h.state().ready,false);eq(h.state().caseIds,[]);
h.cases(1,[{id:9,createdAt:1}],{hasPendingWrites:true});eq(h.state().ready,false);
h.cases(1,[{id:7,createdAt:1}]);eq(h.state().ready,true);eq(h.state().caseIds,[7]);eq(h.state().timers,0);eq(h.state().quickOpens,1);
h.advance(90000);h.focus();h.pageshow();h.online(true);h.retry();eq(h.state().requests,1,'no retry active');eq(h.state().active,2);eq(h.state().quickOpens,1);
h.profileEvent(0,no,{fromCache:true});eq(h.state().ready,true);h.profileEvent(0,no);eq(h.state().blocked,true);eq(h.state().active,0);eq(h.state().caseIds,[]);eq(h.state().retry,false);
h=make();h.login('a');h.advance(14999);eq(h.state().retry,false);h.advance(1);eq(h.state().retry,true);eq(h.state().ready,false);
h.advance(1200);eq(h.state().requests,2);eq(h.state().accessAutoUsed,true);h.profile(0,p);await drain();eq(h.state().active,0,'old profile ignored');eq(h.state().ready,false);
h.advance(15000);eq(h.state().retry,true);h.advance(90000);h.online(true);h.focus();eq(h.state().requests,2,'bounded automatic retry');
h.retry();eq(h.state().requests,3);h.profile(2,p);await drain();h.cases(1,[{id:3,createdAt:1}]);eq(h.state().caseIds,[3]);eq(h.state().ready,true);
h=make();h.login('a');h.profile(0,p);await drain();h.cases(1,[],{fromCache:true});h.advance(15000);eq(h.state().active,0,'unsubscribe stale listeners');eq(h.state().retry,true);
h.cases(1,[{id:9,createdAt:1}]);eq(h.state().ready,false,'late snapshot ignored');h.advance(1200);h.profile(1,p);await drain();
h.cases(3,[{id:10,createdAt:1}]);eq(h.state().ready,true);eq(h.state().caseIds,[10]);eq(h.state().active,2);
h=make();h.login('a');h.visible(false);h.advance(20000,false);eq(h.state().requests,1);h.visible(true);eq(h.state().retry,true,'resume after frozen timer');h.advance(1200);eq(h.state().requests,2);
h=make();h.online(false);h.login('a');h.advance(80000);eq(h.state().requests,1,'offline no automatic polling');eq(h.state().retry,true);h.online(true);h.advance(1200);eq(h.state().requests,2);
h=make();h.login('a');h.profile(0,no);await drain();eq(h.state().blocked,true);eq(h.state().retry,false);eq(h.state().ready,false);h.advance(60000);eq(h.state().requests,1);
h=make();h.login('a');h.error(0,'permission-denied');await drain();eq(h.state().blocked,true);eq(h.state().requests,1);eq(h.state().retry,false);
h=make();h.login('a');h.error(0,'unavailable');await drain();eq(h.state().retry,true);h.advance(1200);eq(h.state().requests,2);
h=make();h.login('a');h.profile(0,p,{fromCache:true});await drain();eq(h.state().ready,false);eq(h.state().retry,true);eq(h.state().active,0);
h=make();h.login('a');h.profile(0,p);await drain();h.listenerError(1,'unavailable');eq(h.state().retry,true);eq(h.state().active,0);h.advance(1200);eq(h.state().requests,2);
h=make();h.login('a');h.profile(0,p);await drain();h.login('b');h.cases(1,[{id:1,createdAt:1}]);eq(h.state().ready,false);eq(h.state().accessUid,'b');eq(h.state().caseIds,[]);
h.profile(1,{...p,username:'OTRO'});await drain();h.cases(3,[{id:2,createdAt:1}]);eq(h.state().actor.uid,'b');eq(h.state().caseIds,[2]);h.login(null);eq(h.state().login,true);eq(h.state().active,0);eq(h.state().caseIds,[]);h.advance(80000);eq(h.state().requests,2);
h=make();h.login('a');h.advance(15000);h.login(null);h.advance(1200);eq(h.state().requests,1,'logout cancels scheduled retry');eq(h.state().login,true);
h=make();h.startup();h.advance(15000);eq(h.state().accessPhase,'startup-retry');eq(h.state().retry,true);h.retry();eq(h.state().reloads,1);h.login('a');eq(h.state().requests,1,'late SDK/Auth observer can recover');
for(const file of ['oficina','movil'])ok(read('gestark-gestiones/'+file+'.html').includes('sync-v16-noah.js?v=20261217access1'),file);
ok(source.includes('type="button" id="gs-access-retry" hidden'),'button no credential submission');
ok(read('gestark-sw.js').includes("const ESSENTIAL=new Set(['./gestark-gestiones/sync-v16-noah.js?v=20261217access1'"),'critical versioned cache');
console.log('OK '+count+' verificaciones de autorización, recuperación, aislamiento y espera de servidor.');
