// Deterministic field mapping shared with the callable. No I/O.
(function(root){
'use strict';
const P=root.GestarkPreparacionOF;
class Invalid extends Error {}
const check=(v,msg)=>{if(!v)throw new Invalid(msg)};
function plan(c,revision,x){
 const k=P.type(c),prior=P.read(c);
 check(!c.newOfConfirmed&&!c.cancelled&&k>=0&&!prior?.ready&&!P.pendingNoah(c)&&c.history.length<97,'Caso cerrado, publicado o historial sin espacio');
 check(x?.of===c.of&&x.tipo===c.type&&x.revision===revision,'Revisar OF, tipo y revisión');
 const data=P.normalize(prior?.data,k),lines=[],errors=[],ignored=[];
 const recipientName=k===1&&c.source==='topdesk'?c.destination:'';
 const recipientPhone=k===1&&c.source==='topdesk'?c.destinationPhone:'';
 const allowed=new Set(Object.keys(data));
 const owner=new Map();
 const clean=v=>typeof v==='string'&&v.trim()&&!/^(sin datos|n\/a|null|-)$/i.test(v.trim())&&v.length<=160;
 for(const [source,s] of Object.entries(x)){
  if(['of','tipo','revision'].includes(source))continue;
  check(['matriz','expediente','DLS','Topdesk','WhatsApp'].includes(source)&&s?.of===c.of&&clean(s.ref)&&s.fields&&typeof s.fields==='object'&&!Array.isArray(s.fields),'Fuente, referencia u OF inválida');
  const map=source==='matriz'?(k===2?{'Comuna Destino':'origen'}:{'Destinatario':'nombre','Rut Destinatario':'rut','Comuna Destino':'comuna','Agencia Destino':'agencia',...(k===0?{'Tipo Pago':'pago','Tipo Entrega':'entrega'}:{})}):source==='expediente'?(k===1&&c.source==='topdesk'?{destination:'nombre',destinationPhone:'telefono'}:{}):null;
  for(const [field,value] of Object.entries(s.fields)){
   if(value===''||value==null)continue;
   const key=map?(Object.hasOwn(map,field)?map[field]:''):field;
   if((key==='agencia'||key==='direccion'||key==='telefono'||key==='rut'||key==='nombre')&&source==='matriz'&&k===2){ignored.push(field);continue}
   if(!allowed.has(key)||['Valor OF','Documento','phone','Remitente','rutRemitente'].includes(field)){
    ignored.push(source+' · '+field);continue
   }
   if(source==='expediente')check(c[field]===value,'El expediente no coincide');
   const row=(path,v)=>lines.push({campo:path,valor:v,fuente:source,ref:s.ref,columna:field});
   if(key==='packages'||key==='changes'){
    const pack=key==='packages';
    check((pack?k===0:k===1)&&Array.isArray(value)&&value.length>0&&value.length<=50,'Lista incompatible');
    if(data[key].length||owner.has(key)){errors.push(key+' ya registrado');continue}
    if(pack)check(s.fields.cantidad===String(value.length),'Cantidad distinta de los bultos');
    const keys=(pack?P.packageFields:P.changeFields).map(([name])=>name);
    const ids=new Set();
    data[key]=value.map((item,index)=>{
     check(item&&Object.keys(item).every(a=>keys.includes(a))&&keys.some(a=>clean(item[a])),'Fila vacía o no válida');
     if(!pack){check(clean(item.campo)&&clean(item.nuevo)&&!ids.has(item.campo.trim().toLowerCase()),'Cambio incompleto o repetido');ids.add(item.campo.trim().toLowerCase())}
     const out={};
     for(const a of keys){
      const v=item[a];if(v==null||v==='')continue;
      check(clean(v)&&(!pack||(/^\d+([.,]\d+)?$/.test(v)&&Number(v.replace(',','.'))>0)),'Revisa medidas en kg y cm o cambio');
      out[a]=v.trim();row(key+' '+(index+1)+' · '+a,out[a]);
     }
     return out;
    });owner.set(key,source);continue;
   }
   check(clean(value),'Usar texto verificable en '+key);
   const v=value.trim();
   if(key==='telefono')check(/^\+?\d{9,11}$/.test(v)&&v.replace(/\D/g,'').slice(-9)!==String(c.phone||'').replace(/\D/g,'').slice(-9),'Verificar teléfono del destinatario');
   if(key==='valor')check(/^\d{1,14}$/.test(v),'Valor declarado en pesos enteros');
   if(key==='cantidad')check(/^[1-9]\d?$/.test(v),'Cantidad inválida');
   const existing=key==='nombre'?recipientName:key==='telefono'?recipientPhone:'';
   if(existing&&existing.trim()!==v){errors.push(key+' no coincide con el destinatario del expediente · '+source+' '+s.ref);continue}
   if(data[key]){
    if(data[key]!==v)errors.push(key+' · protegido: '+data[key]+' / '+source+' '+s.ref+': '+v);
    continue;
   }
   data[key]=v;row(key,v);
  }
 }
 if(data.packages.length&&data.cantidad&&String(data.packages.length)!==data.cantidad)errors.push('Revisar número de bultos');
 return {data:P.normalize(data,k),lines,errors,ignored};
}

const review=lines=>JSON.stringify(lines.map(l=>[l.campo,l.valor,l.fuente,l.ref,l.columna]).sort());
root.GestarkPlanOF={plan,review,Invalid,check};
})(globalThis);
