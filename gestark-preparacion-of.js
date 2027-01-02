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
const routeFields=[['origen','Destino original'],['destino','Nuevo destino'],['entrega','Modalidad de entrega'],['motivo','Motivo']];
const isRoute=c=>c?.type==='Redestinación'||c?.type==='Devolución a origen';
const routeLabel=c=>c.type==='Devolución a origen'?'Devolución al cliente':'Redestinación';
const routeAction=c=>c.type==='Devolución a origen'?'Confirmar devolución realizada':'Confirmar redestinación realizada';
const routeKey=c=>routeLabel(c)+' confirmada para la OF '+c.of;
const reset=e=>e.from!==e.to||String(e.actions||'').startsWith('Reapertura:');
function routeDone(c){
 if(!isRoute(c))return false;
 for(let i=(c.history||[]).length-1;i>=0;i--){
  const e=c.history[i];if(!e)continue;
  if(reset(e))break;
  if(e.to===c.type&&[routeKey(c)+' desde Inicio.',routeKey(c)+' desde Gestiones.'].includes(e.actions))return true;
 }
 return false;
}
// La ejecución operativa es independiente del ticket, DLS y cierre del caso.
function confirmRoute(c,user,via,at=Date.now()){
 if(type(c)!==2||!user?.username||isNoah(user)||!['Inicio','Gestiones'].includes(via))throw Error('changed');
 if((c.history||[]).length>=100)throw Error('history-full');
 c.history=[...(c.history||[]),{from:c.type,to:c.type,actor:user.username,at,actions:routeKey(c)+' desde '+via+'.'}];
}
const isNoah=u=>!!u&&u.username==='AGCH';
function type(c){
 if(!c||c.state!==0||c.managed||!/^\d{9}$/.test(c.of))return -1;
 if(isRoute(c))return routeDone(c)||c.ticketClosed?-1:2;
 if(c.type==='Reemplazo de orden')return c.newOfConfirmed||c.mail||c.ticketClosed||c.source!=='topdesk'&&c.ticketSaved&&c.replacement?-1:0;
 return !c.dls&&!c.ticketClosed&&dlsTypes.includes(c.type)?1:-1;
}
const s=v=>typeof v==='string'?v.trim():'';
const map=(fields,v)=>Object.fromEntries(fields.map(([k])=>[k,s(v?.[k])]));
const nonempty=o=>Object.values(o).some(Boolean);
// El RUT general del expediente puede ser del solicitante. Nunca se infiere el remitente.
function formatSenderRut(input){
 const raw=s(input).toUpperCase();
 if(!/^(?:\d{7,8}|\d{1,2}\.\d{3}\.\d{3})\s*-?\s*[0-9K]$/.test(raw))return '';
 const clean=raw.replace(/[.\s-]/g,''),body=clean.slice(0,-1);
 if(/^0+$/.test(body))return '';
 let sum=0;
 for(let i=0;i<body.length;i++)sum+=Number(body[body.length-1-i])*(2+i%6);
 const dv='0123456789K'[(11-sum%11)%11];
 return dv===clean.slice(-1)?body.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+dv:'';
}
function normalize(data,kind){
 const fields=map(kind===0?replacementFields:kind===2?[...routeFields,...recipientFields]:recipientFields,data);
 const sender=formatSenderRut(data?.rutRemitente);
 if(sender)fields.rutRemitente=sender;
 return {...fields,packages:kind===0&&Array.isArray(data?.packages)?data.packages.map(p=>map(packageFields,p)):[],
  changes:kind===1&&Array.isArray(data?.changes)?data.changes.map(p=>map(changeFields,p)).filter(nonempty):[]};
}
function read(c){
 if(!c||!Array.isArray(c.history))return null;
 for(let i=c.history.length-1;i>=0;i--){
  const e=c.history[i];if(!e)continue;
  // No reutilizar información preparada antes de un cambio de tipo.
  if(e.from!==e.to||isRoute(c)&&reset(e))break;
  if(e.actor!=='AGCH'||e.to!==c.type||typeof e.actions!=='string'||!e.actions.startsWith(prefix))continue;
  try{
   const v=JSON.parse(e.actions.slice(prefix.length));
   if(v.of===c.of&&v.tipo===c.type&&typeof v.ready==='boolean')return {ready:v.ready,data:normalize(v.data,isRoute(c)?2:c.type==='Reemplazo de orden'?0:1),at:e.at};
  }catch(_){/* Un evento no legible nunca habilita una tarea. */}
  return null;
 }
 return null;
}
function event(c,data,ready,user,at=Date.now()){
 const k=type(c);if(!isNoah(user)||k<0)throw Error('Preparación no autorizada');
 if(s(data?.rutRemitente)&&!formatSenderRut(data.rutRemitente))throw Error('RUT del remitente inválido.');
 const v={of:c.of,tipo:c.type,ready:!!ready,data:normalize(data,k)};
 return {from:c.type,to:c.type,at,actor:'AGCH',actions:prefix+JSON.stringify(v)};
}
function pendingNoah(c){
 if(!c||c.state>=3)return '';
 let label='';
 if(c.type==='Reemplazo de orden'&&/^\d{9}$/.test(c.replacement)&&c.replacement!==c.of&&(c.newOfConfirmed||c.managed||c.source!=='topdesk'&&c.ticketSaved))label='Reemplazo emitido';
 else if(dlsTypes.includes(c.type)&&c.dls)label='DLS modificado';
 else if(routeDone(c))label=c.type==='Devolución a origen'?'Devolución realizada':'Redestinación realizada';
 if(!label)return '';
 for(let i=(c.history||[]).length-1;i>=0;i--){
  const e=c.history[i];if(!e)continue;
  if(reset(e)||e.actions?.startsWith?.(prefix)||e.actions?.startsWith?.('Modificación en DLS confirmada desde Inicio.')||e.actions?.startsWith?.('Reemplazo '+c.of+' → '))break;
  if(e.actor==='AGCH'&&e.to===c.type&&e.actions===ackText(c,label))return '';
 }
 return label;
}
function ackText(c,label){
 return 'Seguimiento realizado por Noah · '+label+' · OF '+c.of+(c.type==='Reemplazo de orden'?' → '+c.replacement:'');
}
function acknowledge(c,user){
 const label=pendingNoah(c);
 if(!label||!isNoah(user)||c.history.length>=100)throw Error('changed');
 c.history=[...c.history,{from:c.type,to:c.type,at:Date.now(),actor:user.username,actions:ackText(c,label)}];
}
root.GestarkPreparacionOF={formatSenderRut,pendingNoah,acknowledge,type,isNoah,read,event,isRoute,routeFields,routeLabel,routeAction,routeDone,confirmRoute,normalize,replacementFields,recipientFields,packageFields,changeFields,prefix,isEvent:e=>typeof e?.actions==='string'&&e.actions.startsWith(prefix)};
})(typeof window!=='undefined'?window:globalThis);
