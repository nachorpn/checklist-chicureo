'use strict';
const TYPES=['Reemplazo de orden','Redestinación','Traer de Colina','Corregir comuna (RM)','Corrección solo dirección','Sacar a reparto','Rezago'];
class Fault extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,msg)=>{throw new Fault(status,msg)};
function obj(b,keys){if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!keys.includes(k)))fail(400,'Campos inválidos');}
function str(v,min,max){if(typeof v!=='string'||v.trim().length<min||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))fail(400,'Texto inválido');return v.trim();}
function id(v){if(typeof v!=='string'||!/^[0-9a-f]{32}$/.test(v))fail(400,'Identificador inválido');return v;}
function receive(b){obj(b,['requestId','of','recipient','description','urgent','reason']);const of=str(b.of,9,9);if(!/^[0-9]{9}$/.test(of)||typeof b.urgent!=='boolean')fail(400,'Orden o urgencia inválida');return {id:id(b.requestId),client:'Moda Chic',of,recipient:str(b.recipient,2,100),description:str(b.description,1,1500),urgent:b.urgent,reason:b.urgent?str(b.reason,1,500):str(b.reason??'',0,0)};}
function decide(b){obj(b,['id','action','type','priority','reason']);const key=id(b.id);if(b.action==='reject'){if(b.type!==undefined||b.priority!==undefined)fail(400,'Campos incompatibles');return {id:key,status:'rejected',rejection:str(b.reason,1,400)};}if(b.action!=='classify'||!TYPES.includes(b.type)||!['normal','urgent'].includes(b.priority)||b.reason!==undefined)fail(400,'Clasificación inválida');return {id:key,status:'classified',type:b.type,priority:b.priority};}
function allowed(p){return !!p&&p.active===true&&['admin','user'].includes(p.role)&&p.accessProfile!=='practicante'&&(p.deniedPermissions===undefined||(Array.isArray(p.deniedPermissions)&&!p.deniedPermissions.includes('gestiones')));}
function signature(p,normalize=false){const n=v=>normalize?v.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('es-CL'):v;return JSON.stringify([p.client,p.of,n(p.recipient),n(p.description),p.urgent,n(p.reason)]);}
function count(v,max){if(v===undefined)return 0;if(!Number.isSafeInteger(v)||v<0||v>max)fail(503,'Control de capacidad inválido');return v;}
module.exports={TYPES,Fault,fail,obj,receive,decide,allowed,signature,count};
