const assert=require('node:assert/strict');
require('../gestark-preparacion-of.js');
const P=globalThis.GestarkPreparacionOF;
const noah={username:'AGCH'};
const caseOf=()=>({id:1,of:'111111111',type:'Reemplazo de orden',state:0,source:'normal',name:'solicitante',phone:'solicitante',history:[]});
const c=caseOf();
assert.equal(P.read(c),null);
assert.throws(()=>P.event(c,{},true,{username:'CIBC'}));
const draft=P.event(c,{},false,noah,1);
c.history.push(draft);
assert.equal(P.read(c).ready,false);
assert(P.read(c).data.nombre==='');
assert.deepEqual(P.read(c).data.packages,[]);
const original={pago:'Por pagar',entrega:'Agencia',nombre:'Destinatario',documento:'0000123',valor:'35000',contenido:'No debe existir',packages:[{peso:'2,5',largo:'30',alto:'15',ancho:'20',volumetrico:'No debe existir'},{peso:'1'}]};
c.history.push(P.event(c,original,true,noah,2));
const d=P.read(c);
assert(d.ready);
assert.equal(d.data.documento,'0000123');
assert(!('contenido' in d.data));
assert(!('volumetrico' in d.data.packages[0]));
assert.equal(d.data.packages[1].ancho,'');
assert.equal(d.data.rut,'');
assert.equal(P.type({...c,newOfConfirmed:true}),-1);
assert.equal(P.type({...c,state:3}),-1);
const inherited={...caseOf(),history:c.history};
assert.equal(P.read({...inherited,of:'222222222'}),null);
const forged={...caseOf(),history:[{...c.history.at(-1),actor:'CIBC'}]};
assert.equal(P.read(forged),null);
c.history.push({from:c.type,to:'Modificación de datos',actor:'AGCH',at:3,actions:'Cambio de tipo'});
c.type='Modificación de datos';assert.equal(P.read(c),null);
assert.equal(P.type(c),1);
c.history.push(P.event(c,{changes:[{campo:'Dirección',nuevo:'Calle A'}]},true,noah,4));
assert.equal(P.read(c).data.changes[0].actual,'');
assert.equal(P.type({...c,dls:true}),-1);
c.history.push(P.event(c,{},false,noah,5));assert.equal(P.read(c).ready,false);
console.log('Preparación de OF: pruebas superadas.');
for(const type of ['Redestinación','Devolución a origen']){
 const request={...caseOf(),type,dls:false,managed:false,mail:false,ticketSaved:true,ticket:'T123',replacement:'',newOfConfirmed:false};
 const worker={username:'OPERADOR'};
 assert.equal(P.type(request),2);
 request.history.push(P.event(request,{},false,noah));
 assert(!P.read(request).ready);
 request.history.push(P.event(request,{origen:'Colina',destino:'Los Andes',entrega:'Agencia',nombre:'Destinatario',motivo:'Solicitud',pago:'No aplica',packages:[{peso:'1'}]},true,noah));
 const prep=P.read(request);
 assert(prep.ready);assert.equal(prep.data.destino,'Los Andes');assert.equal(prep.data.motivo,'Solicitud');
 assert(!('pago' in prep.data));assert.deepEqual(prep.data.packages,[]);
 assert.throws(()=>P.confirmRoute(request,noah,'Inicio'));
 assert.throws(()=>P.confirmRoute({...request,history:Array(100).fill(request.history[0])},worker,'Inicio'),/history-full/);
 for(const via of ['Gestiones','Inicio']){
  const copy=structuredClone(request);
  P.confirmRoute(copy,worker,via,12);
  assert(P.routeDone(copy));assert.equal(P.type(copy),-1);
  assert.equal(copy.history.at(-1).actor,worker.username);
  assert.equal(copy.history.at(-1).at,12);
  assert.deepEqual({...copy,history:copy.history.slice(0,-1)},request);
  assert.throws(()=>P.confirmRoute(copy,worker,via));
  assert.throws(()=>P.event(copy,{},true,noah));
  copy.history.push({from:type,to:type,actions:'Reapertura: revisión'});
  assert(!P.routeDone(copy));assert.equal(P.read(copy),null);
 }
}
console.log('Redestinaciones y devoluciones: pruebas superadas.');
for(const type of ['Reemplazo de orden','Modificación de datos','Redestinación','Devolución a origen']){
 const item={...caseOf(),type};
 assert(!P.pendingNoah(item));
 if(P.isRoute(item))P.confirmRoute(item,{username:'OP'},'Gestiones');
 else if(type==='Reemplazo de orden'){item.replacement='222222222';assert(!P.pendingNoah(item));item.newOfConfirmed=true}
 else item.dls=true;
 assert(P.pendingNoah(item));assert(!P.pendingNoah({...item,state:3}));
 assert.throws(()=>P.acknowledge(item,{username:'OP'}));
 P.acknowledge(item,noah);
 assert(!P.pendingNoah(item));assert.equal(item.state,0);
 if(item.replacement)assert(P.pendingNoah({...item,replacement:'333333333'}));
}
for(const type of ['Reemplazo de orden','Modificación de datos','Redestinación','Devolución a origen']){
 const item={...caseOf(),type,rut:'12345678-5'};
 const recipient={rut:'12.345.678-5'};
 item.history.push(P.event(item,recipient,true,noah));
 assert.equal(P.read(item).data.rutRemitente,undefined);
 assert.throws(()=>P.event(item,{rutRemitente:'11111111-2'},false,noah));
 for(const ready of [false,true]){
  item.history.push(P.event(item,{...recipient,rutRemitente:'111111111'},ready,noah));
  assert.equal(P.read(item).data.rutRemitente,'11.111.111-1');
  assert.equal(P.read(item).data.rut,recipient.rut);
 }
 item.history.push(P.event(item,{...recipient,rutRemitente:''},true,noah));
 assert.equal(P.read(item).data.rutRemitente,undefined);
}
assert.equal(P.formatSenderRut('6.000.000-k'),'6.000.000-K');
console.log('RUT remitente independiente y opcional OK');
