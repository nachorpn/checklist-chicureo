import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../gestark-gestiones/sync-v16-noah.js',import.meta.url),'utf8');
const part=s.slice(s.indexOf('async function flush(){'),s.indexOf('function schedule('));
const make=new Function(part+`
let epoch=1,ready=true,blocked=false,actor={uid:'A'},saving=false,flushTask=null,dirtyTimer=null,remote=null,known=new Map(),cases=[{id:1,name:'A'}],writes=0,failures=0,status=[],db={},COL='test';
let releases=[],reads=0;
const clearTimeout=()=>{},context=()=>{},reconcile=()=>{},snapshotBehindKnown=()=>false;
const pendingChanges=()=>cases.filter(c=>JSON.stringify(c)!==JSON.stringify(known.get(String(c.id))?.data)).map(c=>({data:{...c},base:known.get(String(c.id))}));
const setStatus=x=>status.push(x),fail=()=>{blocked=true;failures++};
const F={doc:(_d,_c,id)=>id,serverTimestamp:()=>0,runTransaction:async(_d,cb)=>{reads++;const tx={get:async()=>({exists:()=>false}),set:()=>writes++};const result=await cb(tx);await new Promise((resolve,reject)=>releases.push({resolve,reject}));return result}};
const GestarkOperations={queueNeeded:()=>false};
return {flush,release:()=>releases.shift().resolve(),reject:()=>releases.shift().reject(Error('offline')),switchUser:()=>{epoch++;actor={uid:'B'};known=new Map();cases=[{id:2,name:'B'}];flushTask=null;saving=false;blocked=false},stats:()=>({writes,reads,failures,status,known:[...known.keys()],blocked,saving:!!saving}),readyRelease:()=>releases.length};
`);
const until=async f=>{for(let i=0;i<50&&!f();i++)await Promise.resolve();assert.ok(f(),'transacción en curso')};
let h=make();const a=h.flush(),b=h.flush();await until(()=>h.readyRelease()===1);assert.equal(h.stats().reads,1);h.release();await Promise.all([a,b]);assert.equal(h.stats().writes,1);assert.deepEqual(h.stats().known,['1']);
h=make();const old=h.flush().then(()=>false,()=>true);await until(()=>h.readyRelease()===1);h.switchUser();const next=h.flush();await until(()=>h.readyRelease()===2);h.release();assert.equal(await old,true);assert.equal(h.stats().failures,0);assert.deepEqual(h.stats().known,[]);assert.equal(h.stats().saving,true);h.release();await next;assert.deepEqual(h.stats().known,['2']);assert.equal(h.stats().blocked,false);
h=make();const failing=h.flush().then(()=>false,()=>true);await until(()=>h.readyRelease()===1);h.reject();assert.equal(await failing,true);assert.equal(h.stats().failures,1);assert.equal(h.stats().blocked,true);
console.log('OK guardado concurrente, aislamiento de sesión y error real.');
