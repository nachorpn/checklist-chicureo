// Offline regression test. No Firebase imports, network, storage, or writes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const cloud=read('gestark-clientes-cloud.js'),draft=read('gestark-retire-draft.js');
new Function(cloud);new Function(draft);
const helper=draft.slice(draft.indexOf('function connectRoster('),draft.indexOf('async function start(){'));
assert.ok(helper.includes('stopShared=api.watchRoster'));
const make=new Function('user','window','document','setTimeout','clearTimeout','cleanup','console',
 "const ROSTERS='rosters';let rostersReady=false,rosters=new Map();"+helper+"\nreturn {connectRoster,state:()=>({ready:rostersReady,count:rosters.size})};");
function setup(withApi=true){
 let uid='U1',calls=0,stops=0,cleanupCalls=0,sharedStop=0,callbacks=[],listeners=new Map(),timers=new Map(),seq=0,sharedCb=null,sharedErr=null;
 const api={watchRoster(u,n,e){if(u!==uid)return null;sharedCb=n;sharedErr=e;return ()=>{sharedStop++;}}};
 const win={GestarkAuth:{getUser:()=>uid?{uid}:null},GestarkClientsCloud:withApi?api:undefined};
 const doc={addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}};
 const fs={collection:()=>({}),onSnapshot(q,opts,n,e){calls++;callbacks.push({n,e});return ()=>{stops++}}};
 const auth={get currentUser(){return uid?{uid}:null}};
 const out=make({uid:'U1'},win,doc,f=>{timers.set(++seq,f);return seq},k=>timers.delete(k),()=>{cleanupCalls++},{warn:()=>{}});
 out.connectRoster(fs,{},auth);
 return {state:out.state,stats:()=>({calls,stops,cleanupCalls,sharedStop}),shared:s=>sharedCb(s),err:()=>sharedErr(Error('network')),tick:()=>{for(const [k,f] of [...timers]){timers.delete(k);f()}},fallback:(s,i=0)=>callbacks[i].n(s),attach:()=>{win.GestarkClientsCloud=api;listeners.get('gestark:roster-feed-ready')?.()},logout:()=>{uid=null;listeners.get('gestark:sessionlost')?.()}};
}
const snap=(cache=false,pending=false)=>({metadata:{fromCache:cache,hasPendingWrites:pending},docs:[{id:'r1',data:()=>({orders:[]})}]});
let passed=0;function check(name,value){assert.ok(value,name);passed++;console.log('OK '+name);}
let h=setup();
h.shared(snap(true));check('initial cache does not start another query',h.stats().calls===0&&!h.state().ready);
h.shared(snap());h.tick();check('confirmed source prevents fallback',h.stats().calls===0&&h.state().ready);
h.shared(snap(false,true));check('pending writes pause confirmation without query',h.stats().calls===0&&!h.state().ready&&h.stats().cleanupCalls===1);
h.shared(snap());check('confirmation resumes',h.state().ready);
h.err();check('source error enables fallback',h.stats().calls===1&&!h.state().ready);
h.fallback(snap());check('fallback confirms',h.state().ready);
h.shared(snap());check('source recovery cancels fallback',h.stats().stops===1&&h.state().ready);
h.fallback(snap(true));check('old callback ignored',h.state().ready);
h.logout();h.shared(snap());check('logout clears state and blocks callbacks',!h.state().ready&&h.state().count===0&&h.stats().sharedStop===1);
h=setup(false);h.tick();check('old version or missing source uses fallback',h.stats().calls===1);
h.fallback(snap());h.attach();h.shared(snap());check('late source replaces fallback',h.stats().stops===1&&h.state().ready);
h=setup();h.shared(snap(true));h.tick();check('unconfirmed cache eventually uses fallback',h.stats().calls===1&&!h.state().ready);
const start=cloud.indexOf('let rosterSnapshot=null'),end=cloud.indexOf('let indicator',start);
assert.ok(start>=0&&end>start);
const pub=new Function('window','console',"let current={uid:'U1'},stopped=false;"+cloud.slice(start,end)+";return {watchRoster,publishRoster};");
let identity='U1',seen=[],errors=[];const p=pub({GestarkAuth:{getUser:()=>({uid:identity})}},{warn:()=>{}});
check('source rejects another UID',p.watchRoster('U2',()=>{},()=>{})===null);
const stop=p.watchRoster('U1',s=>seen.push(s),e=>errors.push(e));p.publishRoster(snap());check('source delivers snapshot',seen.length===1);
let replay=0;p.watchRoster('U1',()=>replay++,()=>{});check('late observer receives last snapshot',replay===1);
stop();p.publishRoster(null,Error('x'));check('unsubscribed observer receives no later events',errors.length===0);
identity='U2';check('source rejects subscription after UID change',p.watchRoster('U1',()=>{},()=>{})===null);
console.log(passed+' offline regression checks passed.');
