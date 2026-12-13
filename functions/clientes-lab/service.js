'use strict';
const P=require('./policy'),C=require('./capacity');
function makeService({db,hash,now=()=>new Date(),timestamp}){
 const rows=db.collection('gestark_lab_preingresos_v67'),meta=db.collection('gestark_lab_preingresos_limits_v67'),dupes=db.collection('gestark_lab_preingresos_dedupe_v67'),profiles=db.collection('authorized_users');
 async function guard(tx,uid){if(!P.allowed((await tx.get(profiles.doc(uid))).data()))P.fail(403,'Sin permiso');}
 async function receive(body){const {id,...data}=P.receive(body),day=C.chileDay(now()),month=day.slice(0,7),ref=rows.doc(id),daily=meta.doc('day-'+day),total=meta.doc('total'),monthly=meta.doc('month-'+month),dup=dupes.doc(day+'-'+hash(P.signature(data,true))),fingerprint=hash(P.signature(data));
 return db.runTransaction(async tx=>{const old=await tx.get(ref);if(old.exists){if(old.data().fingerprint!==fingerprint)P.fail(409,'Identificador ya utilizado');return {receipt:'MC-LAB-'+id,retry:true};}
 const [d,t,k,m]=await Promise.all([tx.get(daily),tx.get(total),tx.get(dup),tx.get(monthly)]);if(k.exists)P.fail(409,'Ya se recibió una solicitud equivalente hoy. Revisa el comprobante anterior.');
 const dc=P.count(d.data()?.count,C.DAY_LIMIT),tc=P.count(t.data()?.count,Number.MAX_SAFE_INTEGER-1),mc=P.count(m.exists?m.data()?.count:month===C.LEGACY_MONTH?tc:0,C.MONTH_LIMIT);if(m.exists&&m.data()?.count===undefined)P.fail(503,'Control mensual inválido');if(dc>=C.DAY_LIMIT)P.fail(429,'Límite diario alcanzado');if(mc>=C.MONTH_LIMIT)P.fail(429,'Límite mensual alcanzado');
 tx.create(ref,{...data,fingerprint,status:'pending',priority:null,type:null,createdAt:timestamp(),schemaVersion:1});tx.create(dup,{at:timestamp()});tx.set(daily,{count:dc+1});tx.set(total,{count:tc+1});tx.set(monthly,{count:mc+1});return {receipt:'MC-LAB-'+id,retry:false};});}
 async function list(uid,b){P.obj(b,['status']);if(!['pending','classified','rejected','open'].includes(b.status))P.fail(400,'Filtro inválido');return db.runTransaction(async tx=>{await guard(tx,uid);const docs=b.status==='open'?(await Promise.all([tx.get(rows.where('status','==','pending')),tx.get(rows.where('status','==','classified').where('gestionId','==',null))])).flatMap(s=>s.docs):(await tx.get(rows.where('status','==',b.status))).docs;const items=docs.map(d=>{const {fingerprint,...data}=d.data();return {id:d.id,...data};}).sort((a,b)=>Number(b.urgent)-Number(a.urgent)||(b.createdAt?.seconds??0)-(a.createdAt?.seconds??0));return {items:items.slice(0,50),total:items.length,truncated:items.length>50};});}
 async function decide(uid,b){const {id,...patch}=P.decide(b),ref=rows.doc(id);return db.runTransaction(async tx=>{await guard(tx,uid);const old=await tx.get(ref);if(!old.exists)P.fail(404,'Solicitud no disponible');if(old.data().status!=='pending')P.fail(409,'Solicitud ya revisada');tx.update(ref,{...patch,...(patch.status==='classified'?{gestionId:null}:{}),reviewedBy:uid,reviewedAt:timestamp()});return {id,status:patch.status};});}
 const convert = require('./convert').makeConvert(
      {db,hash,now,timestamp}
    );
    return {receive,list,decide,convert};
}
module.exports={makeService};
