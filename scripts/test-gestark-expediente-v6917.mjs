import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const script=read('gestark-gestiones/expediente-v6917.js');const host={};new Function('window',script)(host);const m=host.GestarkExpedienteModels;
let checked=0;function equal(a,b,msg){assert.deepEqual(a,b,msg);checked++;}function ok(a,msg){assert.ok(a,msg);checked++;}function rejects(fn,rx,msg){assert.throws(fn,rx,msg);checked++;}
const c={id:1,state:2,type:'Reemplazo de orden',source:'normal',of:'700000001',replacement:'700000101',ticket:'TD-101',note:'Descripción anterior',history:[{from:'Otro requerimiento',to:'Reemplazo de orden',at:12,actor:'CIBC',actions:'Cambio previo'}],managed:true,mail:true,notified:true};
equal(m.neighbor([1,2,3],2,1),3,'siguiente');equal(m.neighbor([1,2,3],2,-1),1,'anterior');equal(m.neighbor([1,2,3],1,-1),null,'inicio');equal(m.neighbor([1,2,3],3,1),null,'fin');equal(m.neighbor([2,5],1,1),2,'fuera filtro adelante');equal(m.neighbor([2,5],1,-1),5,'fuera filtro atrás');equal(m.neighbor([],null,1),null,'vacío');equal(m.neighbor([1],null,1),1,'primero sin selección');equal(m.neighbor([1,2],1,0),null,'dirección inválida');
equal(m.candidateIds({querySelectorAll:s=>{equal(s,'button.case[data-id]','no incluye preingresos');return [{dataset:{id:'2'}},{dataset:{id:'bad'}},{dataset:{id:'3'}}]}}),[2,3],'ids DOM');
const original=structuredClone(c),patch=m.descriptionPatch(c,'  Nueva descripción  ','CIBC',123456);equal(patch.note,'Nueva descripción','normaliza descripción');equal(patch.history.length,2,'un evento');equal(patch.history[0],original.history[0],'historia anterior');equal(patch.history[1],{from:c.type,to:c.type,at:123456,actor:'CIBC',actions:'Descripción editada.\nAnterior: Descripción anterior\nNueva: Nueva descripción'},'auditoría completa');equal(c,original,'sin mutar original');equal(Object.keys(patch).sort(),['history','note'],'solo nota y auditoría');equal(m.descriptionPatch(c,c.note,'CIBC',1),null,'sin cambio');equal(m.descriptionPatch(c,'','CIBC',1).note,'','nota opcional');rejects(()=>m.descriptionPatch(c,'X'.repeat(1001),'CIBC',1),/1.000/,'límite');rejects(()=>m.descriptionPatch(c,'Nueva','',1),/identidad/,'actor válido');rejects(()=>m.descriptionPatch({...c,state:3},'Nueva','CIBC',1),/finalizada/,'finalizada');rejects(()=>m.descriptionPatch({...c,noahOmitted:true},'Nueva','CIBC',1),/Noah/,'protección Noah');rejects(()=>m.descriptionPatch({...c,history:Array(100).fill(c.history[0])},'Nueva','CIBC',1),/límite/,'límite historial');
const email=m.draft({...c,name:'NO_INCLUIR_NOMBRE',note:'NO_INCLUIR_NOTA',phone:'NO_INCLUIR_TELEFONO'});ok(email.subject.includes('Insistencia | Reemplazo de orden | OF 700000001 | Ticket TD-101'),'asunto');ok(email.body.includes('Nueva OF: 700000101'),'reemplazo');ok(email.body.includes('Ticket Topdesk: TD-101'),'ticket');ok(!email.full.includes('NO_INCLUIR'),'sin datos personales ni notas libres');ok(email.full.startsWith('Asunto: '),'correo copiable completo');equal(m.ticketFor({...c,contingency:true}),'','contingencia sin ticket');ok(!m.draft({...c,contingency:true}).full.includes('TD-101'),'no reutiliza ticket contingente');ok(m.draft({...c,contingency:true}).full.includes('sin ticket Topdesk'),'informa contingencia');ok(m.draft({...c,type:'Sacar a reparto',replacement:'',ticket:''}).body.includes('salida a reparto'),'plantilla correcta');ok(!m.draft({...c,type:'Redestinación',replacement:'',ticket:''}).body.includes('Nueva OF:'),'sin OF ficticia');equal(m.replacementFor({...c,replacement:c.of}),'','no copiar OF inválida');equal(m.replacementFor({...c,replacement:'12345678'}),'','OF parcial');
const event={key:'ArrowDown',target:{closest:()=>null}};equal(m.keyboardAllowed(event,false),true,'navegación');equal(m.keyboardAllowed({...event,key:'ArrowUp'},false),true,'arriba');equal(m.keyboardAllowed(event,true),false,'modal');equal(m.keyboardAllowed({...event,target:{closest:()=>({})}},false),false,'campo editable');equal(m.keyboardAllowed({...event,ctrlKey:true},false),false,'atajo del navegador');equal(m.keyboardAllowed({...event,repeat:true},false),false,'pulsación sostenida');equal(m.keyboardAllowed({...event,defaultPrevented:true},false),false,'evento consumido');equal(m.keyboardAllowed({...event,key:'ArrowLeft'},false),false,'no interferir paso');
for(const name of ['oficina','movil']){
 const html=read('gestark-gestiones/'+name+'.html');ok(html.includes('id="requirement-filter"'),'filtro '+name);ok(html.includes("(t==='all'||c.type===t)"),'filtro real '+name);ok(html.includes("$('requirement-filter').value='all'"),'reset '+name);ok(html.includes('expediente-v6917.js?v=20261225flujos1'),'script compartido '+name);ok(html.includes('expediente-v6917.css?v=20261217exp1'),'CSS '+name);ok(!html.includes('data-exp-dir='),'nav no introducida en cards');
}
const portal=read('gestark-gestiones/preingresos-v678-prod.js');ok(portal.includes("(type==='all'||r.status==='classified'&&r.type===type)"),'portal respeta requerimiento');
const sw=read('gestark-sw.js');ok(sw.includes('expediente-v6917.js?v=20261225flujos1'),'cache JS');ok(sw.includes('expediente-v6917.css?v=20261217exp1'),'cache CSS');ok(!/\b(?:fetch|onSnapshot|getDocs|setDoc|updateDoc|runTransaction)\s*\(/.test(script),'no nuevas consultas ni escrituras directas');
console.log('OK '+checked+' comprobaciones de expediente: navegación, edición auditada, copia, correo, integración y seguridad.');

// Flujos ampliados: ejecuta las funciones reales de ambas interfaces sin Firebase.
for(const file of ['oficina','movil']){
 const html=read('gestark-gestiones/'+file+'.html');
 const get=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const logic=get("const incorrectDeliveryType=","const received=")
  +get("const reparto=","const openStage=")
  +get("function ticketReady(","function defaultAccordion(")
  +get("function newFlowRequest(","function trackingOF(")
  +get("function validManaged(","function canNotifyAdvance(");
 const f=new Function("const received=c=>c.source==='topdesk',receivedData=()=>false,v69Flow=()=>false;"+logic+"return {catalog,subSteps,validManaged,completedState,mailOptional,mailReady,optionalMail,requestText,mailBody,mailSubject};")();
 const make=(type,extra={})=>({type,source:'normal',of:'700000001',state:0,managed:false,notified:false,dls:false,ticket:'',ticketSaved:false,mail:false,contingency:false,replacement:'',note:'Destino o detalle',...extra});
 for(const type of ['Redestinación','Corregir comuna dentro de Santiago','Devolución a origen','Encomienda mal entregada']){
  const c=make(type);
  equal(f.subSteps(c),['ticket','mail'],file+' '+type+' pasos');
  ok(f.mailOptional(c),file+' correo opcional '+type);
  ok(!f.optionalMail(c),file+' Noah no ampliado '+type);
  ok(f.validManaged(c),file+' exige ticket '+type);
  c.ticket='S-TEST';c.ticketSaved=true;
  if(type.includes('comuna')){ok(f.validManaged(c),file+' comuna exige DLS');c.dls=true;}
  equal(f.validManaged(c),'',file+' no exige correo '+type);
  ok(f.mailReady(c),file+' permite correo '+type);
  ok(f.mailSubject(c).includes(type)&&f.mailBody(c).includes('S-TEST')&&f.mailBody(c).includes('700000001'),file+' correo específico '+type);
  ok(!f.mailBody(c).includes('reemplazo'),file+' no inventa reemplazo '+type);
 }
 const other=make('Otro requerimiento');
 equal(f.subSteps(other),['ticket','mail'],file+' otro pasos');
 ok(f.mailReady(other),file+' otro correo sin ticket');
 ok(f.validManaged(other),file+' otro exige confirmación operativa');
 other.managed=true;equal(f.validManaged(other),'',file+' otro sin ticket ni correo');
 other.ticket='S-TEST';ok(f.validManaged(other),file+' confirma ticket ingresado');
 other.ticketSaved=true;equal(f.validManaged(other),'',file+' otro ticket confirmado');
 for(const type of ['Redestinación','Devolución a origen']){
  const old=make(type,{state:2,managed:true,notified:true});
  equal(f.completedState(old),2,file+' gestión antigua conserva estado '+type);
  equal(f.validManaged(old),'',file+' gestión antigua no bloquea cierre '+type);
 }
 for(const type of ['Sacar a reparto','Modificación de datos']){
  const c=make(type,{ticket:'S-TEST',ticketSaved:true});ok(f.validManaged(c),file+' DLS histórico obligatorio');c.dls=true;equal(f.validManaged(c),'',file+' correo histórico opcional');
 }
 const replacement=make('Reemplazo de orden',{ticket:'S-TEST',ticketSaved:true,replacement:'700000002'});
 ok(f.validManaged(replacement),file+' reemplazo exige correo');
 const colina=make('Traer de Colina',{dls:true});ok(f.validManaged(colina),file+' Colina exige correo');
 ok(!f.catalog.includes('Encomienda mal entregada'),file+' nuevo tipo no se muestra antes de habilitar Firestore');
}
console.log('OK nuevos flujos, correos, compatibilidad histórica y alcance Noah.');
