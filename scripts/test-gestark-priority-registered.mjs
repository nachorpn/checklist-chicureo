// Orden de bandeja: ejecuta renderList y completedState reales sin Firebase/DOM real.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
let passed=0;
const check=(actual,expected,description)=>{assert.deepEqual(actual,expected,description);passed++;};
function build(file){
 const html=readFileSync(new URL('../gestark-gestiones/'+file+'.html',import.meta.url),'utf8');
 const stateStart=html.indexOf('const completedState=');
 const stateEnd=html.indexOf('const openStage=',stateStart);
 const start=html.indexOf('function renderList(){');
 const end=html.indexOf('\nfunction selectCase(',start);
 assert.ok(stateStart>=0&&stateEnd>stateStart&&start>=0&&end>start,file+' código localizado');
 const logic=html.slice(stateStart,stateEnd)+html.slice(start,end);
 return new Function('input',`
 const cases=input;
 let selected=null,view='pending';
 const elements=new Map();
 const $=id=>{if(!elements.has(id))elements.set(id,{value:'',scrollTop:0,textContent:'',innerHTML:'',classList:{toggle(){}},setAttribute(){}});return elements.get(id);};
 const received=c=>c.source==='topdesk',replacement=c=>c.type==='Reemplazo de orden',validManaged=c=>c.invalid?'incompleta':'';
 const states=['Registrado','Gestionado','Por cerrar','Solucionado'].map(name=>({name,color:'',tint:''}));
 const stateName=c=>states[completedState(c)].name;
 const renderStats=()=>{},h=String,waitMarkup=()=>'',registeredDate=()=>'',ageText=()=>'',stateMarkup=()=>'',icon=()=>'';`+logic+`
 return {
   render:({mode='pending',filter='all',type='all',query='',selection=null,scroll=37}={})=>{
      view=mode;selected=selection;$('filter').value=filter;$('requirement-filter').value=type;$('query').value=query;$('list').scrollTop=scroll;renderList();
      const markup=$('list').innerHTML;
      return {ids:[...markup.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]),markup,scroll:$('list').scrollTop,counts:[$('pending-count').textContent,$('finished-count').textContent],label:$('list-count').textContent};
   }, state:completedState
 };
 `);
}
function item(id,state,extra={}){
 return {id,state,of:'70000000'+id.slice(-1),replacement:'',name:'Cliente '+id,type:'Rezago',note:'',managed:state>=1,notified:state>=2,createdAt:1,...extra};
}
for(const file of ['oficina','movil']){
 // Simula el orden cronológico descendente que entrega la sincronización.
 const cases=[item('g1',1,{createdAt:90}),item('r1',0,{createdAt:80}),item('c1',2,{createdAt:70}),item('f1',3,{createdAt:60}),item('r2',0,{createdAt:50}),item('g2',1,{createdAt:40}),item('i1',1,{createdAt:30,invalid:true}),item('f2',3,{createdAt:20}),item('t1',1,{createdAt:10,source:'topdesk',type:'Reemplazo de orden'})];
 const original=structuredClone(cases),app=build(file)(cases);
 const result=app.render({selection:'g1',scroll:25});
 check(result.ids,['r1','r2','i1','t1','g1','c1','g2'],file+': registrados primero y orden estable en cada grupo');
 check(app.state(cases[6]),0,file+': estado visible derivado registrado');
 check(app.state(cases[8]),0,file+': Topdesk incompleto registrado');
 check(result.counts,[7,2],file+': contadores intactos');
 check(result.label,'7 gestiones',file+': cantidad visible');
 check(result.scroll,25,file+': posición de scroll');
 check(result.markup.includes('class="case selected" data-id="g1"'),true,file+': selección conservada');
 check(cases,original,file+': no cambia datos ni orden original');
 check(app.render({filter:'0'}).ids,['r1','r2','i1','t1'],file+': filtro Registrado');
 check(app.render({filter:'1'}).ids,['g1','g2'],file+': filtro Gestionado');
 check(app.render({filter:'2'}).ids,['c1'],file+': filtro Por cerrar');
 check(app.render({type:'Reemplazo de orden'}).ids,['t1'],file+': filtro requerimiento');
 check(app.render({filter:'0',type:'Reemplazo de orden',query:'cliente t1'}).ids,['t1'],file+': filtro combinado');
 check(app.render({filter:'1',type:'Reemplazo de orden'}).ids,[],file+': filtro combinado sin coincidencia');
 check(app.render({mode:'finished',type:'Reemplazo de orden'}).ids,[],file+': filtro requerimiento en finalizadas');
 check(app.render({mode:'finished',filter:'0'}).ids,['f1','f2'],file+': finalizadas sin cambios');
 check(app.render({query:'CLIENTE R2'}).ids,['r2'],file+': búsqueda por cliente');
 check(app.render({query:'inexistente'}).ids,[],file+': búsqueda vacía');
 cases[1].state=1;cases[1].managed=true; // Un avance confirmado deja de tener prioridad.
 check(app.render().ids,['r2','i1','t1','g1','r1','c1','g2'],file+': reordenamiento después de gestionar');
 cases.unshift(item('r3',0,{createdAt:100}));
 check(app.render().ids,['r3','r2','i1','t1','g1','r1','c1','g2'],file+': nuevo registro primero');
 check(build(file)([item('g1',1),item('c1',2)]).render().ids,['g1','c1'],file+': sin registros');
 check(build(file)([item('r1',0),item('r2',0)]).render().ids,['r1','r2'],file+': todos registrados');
 check(build(file)([]).render().ids,[],file+': bandeja vacía');
}
console.log('OK: '+passed+' comprobaciones de prioridad, filtros, búsqueda y actualización en ambas interfaces.');
