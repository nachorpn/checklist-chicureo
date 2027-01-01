/* Datos opcionales de preparación. Un evento versionado por expediente conserva
   el esquema de Gestiones existente y su control de revisiones. */
(function(root){
'use strict';
const prefix='PREPARACION_OF_V1\n';
const replacementFields=[
 ['pago','Modalidad de pago'],['entrega','Modalidad de entrega'],['servicio','Tipo de servicio'],
 ['nombre','Nombre del destinatario'],['rut','RUT del destinatario'],['telefono','Teléfono del destinatario'],
 ['comuna','Comuna'],['agencia','Agencia de destino'],['direccion','Dirección'],
 ['cantidad','Cantidad de bultos'],['valor','Valor declarado ($)'],['documento','N.º de documento asociado']
];
const recipientFields=replacementFields.slice(3,9),packageFields=[['peso','Peso (kg)'],['largo','Largo (cm)'],['ancho','Ancho (cm)'],['alto','Alto (cm)']];
const changeFields=[['campo','Campo a modificar'],['actual','Dato actual'],['nuevo','Dato correcto']];
const dlsTypes=['Modificación de datos','Corregir comuna dentro de Santiago','Sacar a reparto','Traer de Colina','Cambio de datos destinatario / Sacar a reparto'];
const isNoah=u=>!!u&&u.username==='AGCH';
function type(c){
 if(!c||c.state!==0||c.managed||!/^\d{9}$/.test(c.of))return -1;
 if(c.type==='Reemplazo de orden')return c.newOfConfirmed||c.mail||c.ticketClosed||c.source!=='topdesk'&&c.ticketSaved&&c.replacement?-1:0;
 return !c.dls&&!c.ticketClosed&&dlsTypes.includes(c.type)?1:-1;
}
const s=v=>typeof v==='string'?v.trim():'';
const map=(fields,v)=>Object.fromEntries(fields.map(([k])=>[k,s(v?.[k])]));
const nonempty=o=>Object.values(o).some(Boolean);
function normalize(data,kind){
 const fields=map(kind===0?replacementFields:recipientFields,data);
 return {...fields,packages:kind===0&&Array.isArray(data?.packages)?data.packages.map(p=>map(packageFields,p)):[],
  changes:kind===1&&Array.isArray(data?.changes)?data.changes.map(p=>map(changeFields,p)).filter(nonempty):[]};
}
function read(c){
 if(!c||!Array.isArray(c.history))return null;
 for(let i=c.history.length-1;i>=0;i--){
  const e=c.history[i];if(!e)continue;
  // No reutilizar información preparada antes de un cambio de tipo.
  if(e.from!==e.to)break;
  if(e.actor!=='AGCH'||e.to!==c.type||typeof e.actions!=='string'||!e.actions.startsWith(prefix))continue;
  try{
   const v=JSON.parse(e.actions.slice(prefix.length));
   if(v.of===c.of&&v.tipo===c.type&&typeof v.ready==='boolean')return {ready:v.ready,data:normalize(v.data,c.type==='Reemplazo de orden'?0:1),at:e.at};
  }catch(_){/* Un evento no legible nunca habilita una tarea. */}
  return null;
 }
 return null;
}
function event(c,data,ready,user,at=Date.now()){
 const k=type(c);if(!isNoah(user)||k<0)throw Error('Preparación no autorizada');
 const v={of:c.of,tipo:c.type,ready:!!ready,data:normalize(data,k)};
 return {from:c.type,to:c.type,at,actor:'AGCH',actions:prefix+JSON.stringify(v)};
}
root.GestarkPreparacionOF={type,isNoah,read,event,normalize,replacementFields,recipientFields,packageFields,changeFields,prefix,isEvent:e=>typeof e?.actions==='string'&&e.actions.startsWith(prefix)};
})(typeof window!=='undefined'?window:globalThis);
