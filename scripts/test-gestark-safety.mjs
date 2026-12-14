// Offline only: no real Firebase, network, browser, or production data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

let passed=0;
function check(name,v){assert.ok(v,name);passed++;console.log('OK '+name);}
function extract(s,from,to){const a=s.indexOf(from),b=s.indexOf(to,a);assert.ok(a>=0&&b>a,from);return s.slice(a,b);}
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
const clear=extract(transfer,'async function clearBankData(){','async function loadConfig(){');
const clearFn=new Function('state','activeSession','requireOnline',"const COLLECTION='mock';"+clear+'return clearBankData;');
function bank({count=805,loseSession=false,failRead=false}={}){
 let active=true,reads=0,commits=[],online=true;
 const fs={collection:()=>({}),getDocsFromServer:async()=>{reads++;if(failRead)throw Error('offline');return {docs:Array.from({length:count},(_,i)=>({ref:i}))}},writeBatch:()=>{const ids=[];return {delete:r=>ids.push(r),commit:async()=>{commits.push(ids);online=false;if(loseSession)active=false;}}}};
 return {run:clearFn({fs,db:{}},()=>active,()=>{if(!active||!online)throw Error('offline')}),stats:()=>({reads,commits})};
}
let bk=bank();check('server read then batches continue during pending metadata',await bk.run()===805&&bk.stats().reads===1&&bk.stats().commits.map(a=>a.length).join(',')==='400,400,5');
bk=bank({loseSession:true});let blocked=false;try{await bk.run()}catch{blocked=true}check('logout stops further transfer batches',blocked&&bk.stats().commits.length===1);
bk=bank({failRead:true});blocked=false;try{await bk.run()}catch{blocked=true}check('unconfirmed read never starts deletion',blocked&&bk.stats().commits.length===0);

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
