'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createHash}=require('node:crypto');
const {makeService}=require('./service');
test('V67.7 conversion atomica, cola, permisos y reintentos',async()=>{
 const data=new Map(), doc=(c,id)=>({key:c+'/'+id,id}), snap=r=>({id:r.id,exists:data.has(r.key),data:()=>data.get(r.key)});
 const db={collection:c=>{function query(filters=[],n=Infinity){return {c,n,filters,where:(field,op,value)=>{assert.equal(op,'==');return query([...filters,[field,value]],n)},limit:size=>query(filters,size)}}return {...query(),doc:id=>doc(c,id)}},runTransaction:async fn=>{
 const w=[];const tx={get:async r=>{if(r.key)return snap(r);const docs=[...data.keys()].filter(k=>k.startsWith(r.c+'/')&&(r.filters||[]).every(([field,value])=>field.split('.').reduce((o,key)=>o?.[key],data.get(k))===value)).slice(0,r.n).map(k=>snap({key:k,id:k.split('/')[1]}));return {docs,size:docs.length};},create:(r,v)=>w.push(()=>{assert(!data.has(r.key));data.set(r.key,v)}),set:(r,v)=>w.push(()=>data.set(r.key,v)),update:(r,v)=>w.push(()=>data.set(r.key,{...data.get(r.key),...v}))};const ret=await fn(tx);w.forEach(f=>f());return ret;}};
 const R='gestark_clientes_preingresos_v67/', G='gestark_gestiones_v1/';
 const id='a'.repeat(32), other='b'.repeat(32), rejected='c'.repeat(32), old='d'.repeat(32);
 const row={status:'pending',client:'Moda Chic',of:'999999999',recipient:'Prueba Lab',description:'Mensaje original',urgent:false,reason:''};
 data.set('authorized_users/u',{active:true,role:'admin',username:'TEST'});data.set('authorized_users/p',{active:true,role:'user',username:'TEST2',accessProfile:'practicante'});
 data.set(R+id,{...row});data.set(R+other,{...row});data.set(R+rejected,{...row,status:'rejected'});data.set(R+old,{...row,of:'999999998',status:'classified',gestionId:null,type:'Rezago',priority:'normal'});
 const s=makeService({db,hash:v=>createHash('sha256').update(v).digest('hex'),timestamp:()=>({seconds:1}),now:()=>new Date('2026-12-13T12:00:00Z')});
 const body={id,type:'Corrección solo dirección',priority:'urgent'};
 assert.equal((await s.list('u',{status:'open'})).total,3);
 await assert.rejects(s.convert('p',body),{status:403});await assert.rejects(s.convert('u',{id}),{status:409});await assert.rejects(s.convert('u',{...body,priority:'bad'}),{status:400});
 assert.equal(data.get(R+id).status,'pending');
 const first=await s.convert('u',body);assert.equal(first.retry,false);assert.equal(data.get(R+id).status,'classified');assert.equal(data.get(R+id).reviewedBy,'u');assert.equal(data.get(R+id).description,row.description);assert.equal(data.get(G+first.gestionId).data.type,'Modificación de datos');assert.equal(data.get(G+first.gestionId).data.state,0);
 assert.equal((await s.convert('u',body)).gestionId,first.gestionId);await assert.rejects(s.convert('u',{...body,priority:'normal'}),{status:409});
 await assert.rejects(s.convert('u',{...body,id:other}),{status:409});assert.equal(data.get(R+other).status,'pending');assert.equal(data.get(R+other).gestionId,undefined);
 await assert.rejects(s.convert('u',{...body,id:rejected}),{status:409});assert.equal((await s.convert('u',{id:old})).retry,false);
 assert.equal((await s.list('u',{status:'open'})).total,1);assert.equal([...data.keys()].filter(k=>k.startsWith(G)).length,2);
});
