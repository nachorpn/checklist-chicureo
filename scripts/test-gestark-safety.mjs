// Offline only: no real Firebase, network, browser, or production data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

let passed=0;
function check(name,v){assert.ok(v,name);passed++;console.log('OK '+name);}
function extract(s,from,to){const a=s.indexOf(from),b=s.indexOf(to,a);assert.ok(a>=0&&b>a,from);return s.slice(a,b);}
const parseRoute=new Function('location','available',extract(read('gestark-app.html'),'function parseHash()','function stopCamera(')+'return parseHash();');
for(const [hash,target] of [['#%zz','home'],['#constructor','home'],['#more','more'],['#%63lients','clients']]){
 check('route '+hash,parseRoute({hash},{clients:{}})===target);
}
const g=read('gestark-gestiones/sync-v16-noah.js');
new Function(g);
const helper=extract(g,'const LISTENER_GRACE_MS','const fields=')+extract(g,'function confirmedTrashResult(','async function changeTrash(');
const t=new Function(helper+'return {snapshotBehindKnown,waitForListenerConfirmation,confirmedTrashResult};')();
const known=new Map([['A',{revision:4}]]),oldMap=new Map([['A',{revision:3}]]),fresh=new Map([['A',{revision:4}]]);
check('older snapshot rejected',t.snapshotBehindKnown(known,oldMap));
check('missing known ID rejected',t.snapshotBehindKnown(known,new Map()));
check('confirmed revision accepted',!t.snapshotBehindKnown(known,fresh));
check('null snapshot needs no unnecessary refresh',!t.snapshotBehindKnown(known,null));
let ready=false,current=true,waits=0;
let result=await t.waitForListenerConfirmation(()=>ready,()=>current,async ms=>{waits++;assert.ok(ms===250);ready=true;});
check('listener confirmation within grace avoids fallback',result&&waits===1);
result=await t.waitForListenerConfirmation(()=>ready,()=>current,async()=>{waits++});
check('already confirmed no delay',result&&waits===1);
ready=false;result=await t.waitForListenerConfirmation(()=>ready,()=>current,async()=>{waits++});
check('missing confirmation retains fallback',!result&&waits===2);
result=await t.waitForListenerConfirmation(()=>ready,()=>current,async()=>{waits++;current=false;ready=true});
check('session change invalidates late confirmation',!result&&waits===3);
result=await t.waitForListenerConfirmation(()=>true,()=>current,async()=>{waits++});
check('invalid session does not wait',!result&&waits===3);
const base={id:'A',restoring:false,rev:3,uid:'U',liveBefore:2,trashBefore:4,liveAfter:3,trashAfter:5,liveRows:new Map(),archiveRows:new Map([['A',{deleted:true,actionBy:'U',actionAt:{},original:{revision:3}}]]),ready:true};
const restore={...base,restoring:true,expected:{original:{revision:3}},liveRows:new Map([['A',{revision:4}]]),archiveRows:new Map()};
for(const [name,args,want] of [['delete confirmed',base,true],['restore confirmed',restore,true],['live snapshot stale',{...base,liveAfter:2},false],['trash snapshot stale',{...base,trashAfter:4},false],['different user',{...base,uid:'X'},false],['old revision',{...base,rev:4},false],['not ready',{...base,ready:false},false],['still live',{...base,liveRows:new Map([['A',{revision:3}]])},false],['archive still deleted',{...restore,archiveRows:base.archiveRows},false],['restored old revision',{...restore,liveRows:new Map([['A',{revision:3}]])},false],['missing restore revision',{...restore,expected:null},false]])check(name,t.confirmedTrashResult(args)===want);

const draft=read('gestark-retire-draft.js');new Function(draft);
const capture=extract(draft,'function capture(){','async function flush(){');
const make=new Function('localStorage','env',"let sessionId=env.id||'',lastDraft=env.initial,lastJSON=JSON.stringify(lastDraft),restoring=false;const user={uid:'U1'},sessionKey='session';const activeSession=()=>true,local=()=>env.current,random=()=>'id',makeRecord=(id,d,state='active',entryId='')=>({id,d,state,entryId}),enqueue=(id,record)=>{env.calls.push(record);return env.ok;},findCompleted=()=>env.completed,updateUI=()=>{},setStatus=()=>{};"+capture+"\nreturn {capture,state:()=>({sessionId,lastDraft})};");
const a={orders:[{of:'111111111'}]},b={orders:[{of:'111111111'},{of:'222222222'}]},empty={orders:[]};
let env={id:'',initial:empty,current:a,ok:true,calls:[]},fail=true;
const test=make({setItem(){if(fail)throw Error('quota');},removeItem(){}},env);
test.capture();check('session ID persistence failure retains state',test.state().sessionId===''&&test.state().lastDraft===empty&&env.calls.length===0);
fail=false;env.ok=false;test.capture();check('queue failure does not mark capture complete',test.state().lastDraft===empty&&env.calls.length===1);
env.ok=true;test.capture();check('retry succeeds',test.state().lastDraft===a&&env.calls.length===2);
test.capture();check('unchanged draft avoids duplicate enqueue',env.calls.length===2);
env.current=b;env.ok=false;test.capture();check('failed additional scan keeps prior capture',test.state().lastDraft===a);
env.ok=true;test.capture();check('additional scan retried',test.state().lastDraft===b);
env.current=empty;test.capture();check('empty without history keeps original orders',test.state().lastDraft===b&&test.state().sessionId!=='');
env.completed={id:'r1'};env.ok=false;test.capture();check('failed finalization retains session',test.state().sessionId!==''&&test.state().lastDraft===b);
env.ok=true;test.capture();check('confirmed local queue clears session',test.state().sessionId===''&&test.state().lastDraft===empty&&env.calls.at(-1).state==='awaiting-cloud');

const transfer=read('notas-transferencias.js');new Function(transfer);
const delivery=read('entregas-contingentes.js');
const moneyA=new Function(extract(transfer,'function amountParse(','function today(')+'return amountParse')();
const [moneyB,holder]=new Function(extract(delivery,'function parsePaymentAmount(','function paymentChoice(')+'return [parsePaymentAmount,payerError]')();
for(const [input,expected] of [['$ 12.500',12500],['1 200 000',1200000],['999999999',999999999],['$ 1.000',1000],['00001',1],['12.5',null],['12,50',null],['1$2',null],['1.00.000',null],['-120',null],['1.000.000.000',null],['0',null],['1 2',null],['',null]]){
 check('CLP '+input,moneyA(input)===expected&&moneyB(input)===expected);
}
check('80 characters after whitespace normalization',!holder('a'.repeat(78)+'   b')&&!!holder('a'.repeat(81))&&!!holder('  '));
const sumSource=extract(transfer,'async function sumAndShare(','async function resendTransfer(');
// Simular solo el SDK. Ejecutar el flujo real, incluida la validación de la versión.
const trace=extract(transfer,'function amountParse(','function dateStr(')+extract(transfer,'function makeDocData(','function copyExcelText(');
const setup="const COLLECTION='mock',clean=String,nameKey=String;"+trace;
const fakeSDK={
 doc:(_,c,id)=>({id,log:c==='gestark_pagos_log_v1'}),serverTimestamp:()=>0,
 collection:()=>0,query:()=>0,where:()=>0,getDocsFromServer:async()=>({docs:[]}),getDocFromServer:async()=>({exists:()=>false})
};
const record={id:'x',client:'Prueba',amount:100,date:'2026-12-28',status:'no',createdAt:{seconds:4,nanoseconds:0},updatedAt:{seconds:4,nanoseconds:1}};
// La reserva solo modifica la salida y la presentación; conserva la integración avanzada.
for(const path of ['notas-transferencias.js','lite/pagos.js']){
 const source=read(path);
 const scope=extract(source,'function bankGroups(','function requireOnline(')+extract(source,'function partsOf(','function indexed(')+extract(source,'const EXCEL_ADVANCED=','function whatsappText(');
 const id='TR-'+'1'.repeat(24),id2='TR-'+'2'.repeat(24);
 const rows=[{...record,amount:100,parts:id+':100'},{...record,id:'y',amount:200,parts:id2+':200'}];
 const state={items:rows};
 const api=new Function('state','nameKey',scope+'return {copyExcelText,EXCEL_ADVANCED};')(state,s=>s);
 check(path+' modo reserva',!api.EXCEL_ADVANCED);
 check(path+' portapapeles numérico',api.copyExcelText()==='Prueba\t300\tno');
 check(path+' exportación avanzada conservada',api.copyExcelText(true)==='Prueba\t=100+N("'+id+'")+200+N("'+id2+'")\tno');
 state.items=[...rows,{...record,id:'z',amount:25,date:'2026-12-27'}];
 check(path+' separa fechas sin códigos',api.copyExcelText()==='Prueba\t300\tno\nPrueba\t25\tno');
 check(path+' panel reservado',source.includes('if(EXCEL_ADVANCED)li.append(excelDetail(r))'));
}
const reservedRecord={...record,op:'TR-'+'3'.repeat(24),parts:'TR-'+'4'.repeat(24)+':100'};
const legacyWrites=[],legacyDeletes=[];
const reservedApi=new Function('state','activeSession','requireOnline',setup+'return {deleteRecord};')({
 user:{uid:'test'},db:{},items:[reservedRecord],profile:{},
 fs:{...fakeSDK,runTransaction:async(_,work)=>work({get:async()=>({exists:()=>true,data:()=>reservedRecord}),set:(ref,value)=>legacyWrites.push({ref,value}),delete:ref=>legacyDeletes.push(ref.id)})}
},()=>true,()=>{});
await reservedApi.deleteRecord(reservedRecord);
check('reserve individual deletion records unverified history before retirement',legacyWrites.length===1&&legacyWrites[0].ref.id==='OUT-'+reservedRecord.op&&legacyWrites[0].value.kind==='baja'&&legacyWrites[0].value.proof===''&&legacyWrites[0].value.snapshot.parts===reservedRecord.parts&&legacyDeletes.join(',')===reservedRecord.id);
async function whileSaving(nextValue,repaint){
 let resolve,updates=0,messages=0;
 const gate=new Promise(done=>resolve=done);
 const original={value:'500'},current=repaint?{value:'500'}:original;
 const row={dataset:{payment:'x'},querySelector:()=>current};
 const state={items:[record],busy:false,online:true,db:{},user:{uid:'u'},fs:{...fakeSDK,runTransaction:async(_,work)=>work({
   get:async ref=>{await gate;return {exists:()=>!ref.log,data:()=>record}},
   set:(ref,fields)=>{if(!ref.log){assert.equal(fields.amount,600);updates++}}
  })
 }};
 const f=new Function('state','money','$','shareConfirmedTransfer',
 setup+"const toast=()=>{},activeSession=()=>true,requireOnline=()=>{},reserveTransferTab=()=>null;"+sumSource+"return sumAndShare;")(state,moneyA,()=>({children:[row]}),async()=>{messages++});
 const job=f(record,original,{});
 current.value=nextValue;resolve();await job;
 assert.equal(updates,1);assert.equal(messages,1);
 return current.value;
}
for(const repaint of [false,true]){
 check('next draft survives late sum '+repaint,await whileSaving('700',repaint)==='700');
 check('confirmed draft clears '+repaint,await whileSaving('500',repaint)==='');
}
const authSource=read('gestark-auth.js');
const listenerSource=extract(authSource,'if((!EMBEDDED||HOME_LOGIN)&&user.role===', "document.documentElement.classList.toggle('gestark-practicante'");
const attachProfile=new Function('window','firebaseClient','user','sessionLost','const EMBEDDED=false,HOME_LOGIN=true,activeUser=user;'+listenerSource);
let hideProfile,profileError,unsubProfile=0,ended=0;
attachProfile({addEventListener:(event,cb)=>{if(event==='pagehide')hideProfile=cb}},async()=>({dbSDK:{doc:()=>1,onSnapshot:(ref,opts,cb,err)=>{profileError=err;return ()=>unsubProfile++}}}),{role:'user',username:'demo',uid:'synthetic'},()=>ended++);
await Promise.resolve();
hideProfile({persisted:true});check('profile stays subscribed in BFCache',unsubProfile===0);
profileError({code:'permission-denied'});check('profile rejection ends local session',ended===1);
hideProfile({persisted:false});check('profile unsubscribes on exit',unsubProfile===1);
const logic=setup+extract(transfer,'async function clearBankData(','async function loadConfig(');
const bankFn=new Function('state','activeSession','requireOnline',logic+'return {clearBankData,updateRecord,deleteRecord};');
function bank({count=805,loseSession=false,failRead=false,denied=[]}={}){
 let active=true,reads=0,commits=[],online=true;
 const reviewed=Array.from({length:count},(_,i)=>({id:String(i),client:'Prueba',amount:10,status:'no',createdAt:{seconds:4,nanoseconds:0},updatedAt:{seconds:4,nanoseconds:1}}));
 const data=new Map(reviewed.map(r=>[r.id,structuredClone(r)]));
 const fs={...fakeSDK,runTransaction:async(_db,work)=>{
  const ids=[];
  await work({get:async ({id,log})=>{if(log)return {exists:()=>false};reads++;if(failRead)throw Error('offline');return {exists:()=>data.has(id),data:()=>data.get(id)}},
   delete:ref=>ids.push(ref.id),set:ref=>{if(!ref.log)ids.push(ref.id)}});
  commits.push(ids);online=false;if(loseSession)active=false;
 }};
 const api=bankFn({items:reviewed,fs,db:{},user:{uid:'test'},profile:{deniedPermissions:denied}},()=>active,()=>{if(!active||!online)throw Error('offline')});
 const progress={done:0};
 return {run:()=>api.clearBankData(reviewed,progress),commits,reviewed,api,data,progress,reads:()=>reads};
}
let bk=bank();bk.data.set('late',{amount:123});
check('only reviewed transfers, including during pending metadata',await bk.run()===805&&bk.reads()===805&&bk.commits.length===202&&bk.commits.every(a=>a.length<=4)&&new Set(bk.commits.flat()).size===805&&!bk.commits.flat().includes('late'));
bk=bank({loseSession:true});await assert.rejects(bk.run());check('logout stops further batches',bk.commits.length===1&&bk.progress.done===4);
bk=bank({failRead:true});await assert.rejects(bk.run());check('unconfirmed read never starts deletion',bk.commits.length===0);
for(const mutate of [r=>r.amount++,r=>r.updatedAt.nanoseconds++,r=>r.client='Otro',r=>r.status='si']){
 bk=bank({count:2});mutate(bk.data.get('1'));
 await assert.rejects(bk.run(),/lista cambió/);
 await assert.rejects(bk.api.updateRecord(bk.reviewed[1],{amount:20}),/lista cambió/);
 await assert.rejects(bk.api.deleteRecord(bk.reviewed[1]),/lista cambió/);
 check('concurrent change aborts entire transaction',!bk.commits.length);
}
bk=bank({count:2,denied:['pagosEliminar','pagosEditar']});await assert.rejects(bk.run());await assert.rejects(bk.api.updateRecord(bk.reviewed[0],{amount:1}));check('profile denies before reads',bk.reads()===0);
bk=bank({count:1});await bk.api.updateRecord(bk.reviewed[0],{amount:1});check('confirmed update',bk.commits.length===1);
bk=bank({count:1});bk.data.delete('0');await assert.rejects(bk.run());check('missing row aborts deletion',!bk.commits.length);
const queueSource=extract(transfer,'function readPaymentQueue','function currentCash')+extract(transfer,'let contingencyRetryAfter','async function clearBankData(');
async function queueTest(change){
 const item={id:'a',method:'transfer',amount:50,payer:'Prueba',of:'123456789'};
 let raw=JSON.stringify([null,item,{...item,id:'b',method:'cash'}]);
 const saved={client:item.payer,source:'import_contingency',sourceKey:item.of,of:item.of,amount:item.amount,...change};
 const fs={...fakeSDK,runTransaction:async(_,work)=>work({get:async ref=>({exists:()=>!ref.log,data:()=>saved})})};
 const local={getItem:()=>raw,setItem:(_,s)=>{raw=s}};
 await new Function('state','localStorage','activeSession','requireOnline','toast','updateQueueView','errorText',
 setup+"const QUEUE_KEY='q';"+queueSource+"return syncContingencyQueue()")({fs,items:[],user:{uid:'u'},connected:true,online:true},local,()=>true,()=>{},()=>{},()=>{},String);
 return JSON.parse(raw);
}
for(const diff of [{amount:60},{client:'Otro'},{source:'manual'},{of:'000000000'}])check('divergent pending charge preserved',(await queueTest(diff)).length===3);
const rest=await queueTest({});check('only matching transfer leaves queue',rest.length===2&&rest[0]===null&&rest[1].method==='cash');
let blocked=false;

const hub=read('gestark-read-hub.js');new Function(hub);
const create=new Function(extract(hub,'function createHub(','async function startDirectory(')+'return createHub;')();
let uid='A',seenA=[],seenB=[],stops=0,fallbackCB;
const h=create(()=>({uid}),async()=>()=>{});
const start=(n,e)=>{fallbackCB=n;return()=>stops++};
const snap={metadata:{fromCache:false,hasPendingWrites:false},docs:[]};
const old=h.watchRoster('A',start,s=>seenA.push(s),()=>{});const feedA=h.offerRoster('A');feedA.publish(snap);
check('old source delivers',seenA.length===1&&stops===1);
uid='B';const feedB=h.offerRoster('B');feedB.publish(snap);feedA.publish(snap);fallbackCB(snap);
check('old UID cannot receive new feed',seenA.length===1);
const next=h.watchRoster('B',start,s=>seenB.push(s),()=>{});check('new UID can subscribe',!!next&&seenB.length===1);
old();feedB.publish(snap);check('old unsubscribe does not affect new session',seenB.length===2);
h.reset();feedB.publish(snap);check('reset blocks old callbacks',seenB.length===2);
let errors=0;h.watchRoster('B',()=>{throw Error('sync failure')},()=>{},()=>errors++);
check('synchronous listener error handled',errors===1);

const push=read('scripts/gestark-send-push.mjs');
const run=new Function('console','BASE',extract(push,'function fromFirestore(','function pendingOF(')+extract(push,'async function listSubscriptions(','async function main(')+'return listSubscriptions;')({warn:()=>{}},'https://offline.invalid/documents');
const doc=(name,flag,enabled)=>({document:{name:'projects/mock/documents/sub/'+name,fields:{uid:{stringValue:name},endpoint:{stringValue:'https://example.invalid'},[flag]:{booleanValue:enabled}}}});
let requests=[],fallbackCalls=0;
const fallback=async()=>{fallbackCalls++;return [{uid:'fallback',ordersEnabled:true}];};
const mock=rows=>async(url,opts)=>{requests.push({url,body:JSON.parse(opts.body)});return {ok:true,json:async()=>rows}};
let q=await run('orders_1000','mock-token',mock([doc('a','ordersEnabled',true),doc('b','ordersEnabled',false),{readTime:'x'}]),fallback);
check('orders query filters enabled',requests.at(-1).body.structuredQuery.where.fieldFilter.field.fieldPath==='ordersEnabled'&&q.length===1&&q[0].uid==='a');
q=await run('checklist_1230','mock-token',mock([doc('a','checklistEnabled',true)]),fallback);
check('checklist query filters enabled',requests.at(-1).body.structuredQuery.where.fieldFilter.field.fieldPath==='checklistEnabled'&&q.length===1);
q=await run('orders_1700','mock-token',mock([{readTime:'x'}]),fallback);check('no subscribed devices',q.length===0&&fallbackCalls===0);
q=await run('prueba','mock-token',async()=>{throw Error('must not call')},fallback);check('manual test preserves full list',fallbackCalls===1&&q[0].uid==='fallback');
q=await run('orders_1330','mock-token',async()=>({ok:false,json:async()=>({error:{}})}),fallback);check('HTTP failure falls back',fallbackCalls===2&&q[0].uid==='fallback');
q=await run('orders_1330','mock-token',mock([{error:{}}]),fallback);check('stream error falls back',fallbackCalls===3);
q=await run('orders_1330','mock-token',mock([]),fallback);check('unexpected empty response falls back',fallbackCalls===4);
q=await run('orders_1330','mock-token',async()=>{throw Error('network')},fallback);check('network failure falls back',fallbackCalls===5);
console.log(passed+' offline safety checks passed.');
