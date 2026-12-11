'use strict';
const KEYS=Object.freeze(["checklist","entregas","contingencias","pagos","cobranza","directorio","calendario","ventas","gestiones","repositorio","pagosCrear","pagosEditar","pagosEliminar","ventasCrear","ventasEditar","cobranzaMarcar"]);
const RESERVED=new Set(['CIBC','AGCH','SCMN']);
class Fault extends Error{constructor(code,message){super(message);this.status=code;}}
const bad=(msg)=>{throw new Fault(400,msg)};
function cleanName(v){if(typeof v!=='string'||!v.trim()||v.trim().length>80)bad('Nombre inválido');return v.trim().replace(/\s+/g,' ')}
function email(v){if(typeof v!=='string'||v.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(v)||v.split('@').length!==2)bad('Correo inválido');return v.trim().toLowerCase()}
function alias(v){if(typeof v!=='string'||!(/^[A-Z0-9_-]{2,30}$/.test(v))||RESERVED.has(v))bad('Usuario inválido o reservado');return v}
function profile(v){if(!['trabajador','practicante'].includes(v))bad('Perfil no permitido');return v}
function denies(v){if(!Array.isArray(v)||v.length>KEYS.length||v.some(x=>!KEYS.includes(x))||new Set(v).size!==v.length)bad('Permisos inválidos');return [...v].sort()}
function protectedUser(p){return !p||p.role!=='user'||RESERVED.has(p.username)}
function actorAllowed(uid,p,expected){return !!expected&&uid===expected&&p?.active===true&&p.role==='admin'&&p.username==='CIBC'}
function version(p){return Number.isSafeInteger(p.profileRevision)?p.profileRevision:0}
module.exports={KEYS,Fault,cleanName,email,alias,profile,denies,protectedUser,actorAllowed,version};
