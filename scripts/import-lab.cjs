'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {run,plan}=require('../functions/import-of/service');
const P=global.GestarkPreparacionOF;
const ids={CIBC:'owner',AGCH:'agency'};
const profile={username:'AGCH',role:'user',active:true};
const c={id:1,of:'123456781',type:'Reemplazo de orden',source:'normal',name:'Solicitante',state:0,createdAt:1,note:'',ticket:'',phone:'999999999',history:[]};
const input={of:c.of,tipo:c.type,revision:1,matriz:{of:c.of,ref:'CSV 4',fields:{Destinatario:'Ejemplo',Remitente:'Prohibido','Valor OF':'999',Documento:'123',phone:c.phone}},DLS:{of:c.of,ref:'DLS 1',fields:{cantidad:'2',documento:'00012',packages:[{peso:'1',alto:'2'},{peso:'2'}]}}};
function database(person){
 const envelope={data:structuredClone(c),revision:1},audit=[];
 return {envelope,audit,doc:x=>x,runTransaction:fn=>fn({
 get:async path=>({data:()=>path.startsWith('authorized_users/')?person:structuredClone(envelope)}),
 create:(path,row)=>audit.push(row),
 update:(path,patch)=>{assert.deepEqual(Object.keys(patch),['data.history','updatedAt','updatedBy','revision']);envelope.data.history=patch['data.history'];envelope.revision=patch.revision}
 })};
}
(async()=>{
for(const [uid,p] of [['other',profile],['agency',{...profile,active:false}],['agency',{...profile,accessProfile:'practicante'}],['agency',{...profile,deniedPermissions:['gestiones']}],['owner',profile],['agency',{...profile,role:'admin'}],[null,profile]]){
 await assert.rejects(run(database(p),uid,{mode:'draft',id:'1',input},ids,1),/access/)}
await assert.rejects(run(database(profile),'agency',{mode:'probe'},{},1),/access/);
for(const bad of [{of:'000000000'},{revision:4},{tipo:'DLS'},{DLS:{...input.DLS,fields:{telefono:c.phone}}},{DLS:{...input.DLS,fields:{cantidad:'3',packages:[{peso:'1'}]}}},{DLS:{...input.DLS,fields:{documento:12}}}])assert.throws(()=>plan(c,1,{...input,...bad}));
for(const type of ['Modificación de datos','Redestinación','Devolución a origen']){
 const data=plan({...c,type},1,{...input,tipo:type,DLS:{...input.DLS,fields:type==='Modificación de datos'?{changes:[{campo:'Nombre',nuevo:'Nuevo'}]}:{destino:'Destino B'}}}).data;
 assert(data.destino==='Destino B'||data.changes[0].nuevo==='Nuevo')
}
console.log('Controles y tipos OK');
const b=await chromium.launch({executablePath:process.env.CHROMIUM||chromium.executablePath(),args:['--no-sandbox']});
try{
for(const file of ['movil','oficina'])for(const username of ['AGCH','CIBC','OTHER']){
 const actor={username,role:username==='CIBC'?'admin':'user',uid:ids[username]||'other',active:true};
 const db=database(actor);
 const p=await b.newPage({viewport:{width:file==='movil'?390:1100,height:850}});
 p.setDefaultTimeout(3200);await p.route('**/*',r=>r.abort());
 p.on('pageerror',e=>console.error(e.message));
 await p.exposeFunction('labCall',q=>run(db,actor.uid,q,ids,123));
 const html=fs.readFileSync('gestark-gestiones/'+file+'.html','utf8').replace(/<script [^>]*src=[^>]*><\/script>/g,'').replace(/<link[^>]*>/g,'');
 await p.route('https://demo.invalid/',r=>r.fulfill({contentType:'text/html',body:html}));await p.goto('https://demo.invalid/');
 await p.addScriptTag({path:'gestark-preparacion-of.js'});
 const sync=fs.readFileSync('gestark-gestiones/sync-v16-noah.js','utf8').split('\n').filter(l=>/^(const fields=|const bools=|function cleanCase\()/.test(l)).join('\n');
 await p.addScriptTag({content:sync+`
 let ready=true,blocked=false,actor=${JSON.stringify(actor)},epoch=1,known=new Map([['1',{revision:1}]]);
 function pendingChanges(){return []}
 async function saveCaseAdvance(c,fn,end){fn(c);end(c);return true}
 document.querySelector('.shell').inert=false;document.querySelector('.shell').style.visibility='visible';cases=[${JSON.stringify(c)}];`});
 await p.addScriptTag({path:'gestark-gestiones/plan-of.js'});await p.evaluate(()=>window.GESTARK_IMPORT_LAB=true);
 await p.addScriptTag({content:fs.readFileSync('gestark-gestiones/importar-of.js','utf8').replace(/async function call[\s\S]*?\n}/,'const call=window.labCall;')});
 await p.addScriptTag({path:'gestark-gestiones/preparacion-gestiones.js'});
 await p.evaluate(()=>{renderList();selectCase(1)});
 if(username==='OTHER'){console.log(file,'worker excluded');assert.equal(await p.locator('.of-import-open').count(),0);await p.close();continue}
 await p.click('.of-import-open');
 const button=name=>p.locator('#of-import').getByRole('button',{name,exact:true}).click();
 const fill=async x=>{await p.fill('#of-import textarea',JSON.stringify(x));await button('Revisar')};
 await fill({...input,DLS:{...input.DLS,fields:{nombre:'Otro'}}});await p.locator('#of-import p').filter({hasText:'protegido'}).waitFor();
 assert(await p.isDisabled('#of-import button:last-child'));await button('Limpiar');await button('Descartar');assert.equal(db.audit.length,0);
 await p.click('.of-import-open');await fill(input);await p.locator('#of-import section').first().waitFor();
 assert.equal(db.audit.length,0);await button('Guardar borrador');await p.locator('#of-import').waitFor({state:'detached'});
 assert.equal(db.audit.length,1);assert.equal(db.audit[0].uid,actor.uid);
 const stored=await p.evaluate(v=>{cases=[v];known.get('1').revision++;renderDetail();return GestarkPreparacionOF.read(cleanCase(getCase()))},db.envelope.data);
 assert(!stored.ready&&stored.importId==='1_2');assert.equal(stored.data.documento,'00012');assert.equal(stored.data.valor,'');assert.equal(stored.data.telefono,'');assert.equal(stored.data.packages.length,2);
 assert(plan(db.envelope.data,2,{...input,revision:2,matriz:{...input.matriz,fields:{Destinatario:'Conflicto'}}}).errors.length);
 await assert.rejects(run(db,actor.uid,{mode:'draft',input,id:'1',requestId:'test-123456789'},ids,2),/revisión/);
 if(username==='AGCH'){
  await p.click('.gs-prep-access button');assert.equal(await p.inputValue('[name=documento]'),'00012');
  await p.fill('[name=servicio]','Prueba');await p.getByRole('button',{name:'Guardar borrador',exact:true}).click();
  assert.equal(await p.evaluate(()=>GestarkPreparacionOF.read(getCase()).data.servicio),'Prueba');
 }
 for(const type of ['Modificación de datos','Redestinación','Devolución a origen']){
 const next={...c,type,history:[]};db.envelope.data=next;db.envelope.revision=1;
 await p.evaluate(next=>{cases=[next];known.get('1').revision=1;renderList();selectCase(1)},next);
 await p.click('.of-import-open');
 await fill({...input,tipo:type,DLS:{...input.DLS,fields:type==='Modificación de datos'?{changes:[{campo:'Comuna',nuevo:'Ficticia'}]}:{destino:'B',origen:'A'}}});
 await p.locator('#of-import section').first().waitFor();
 await button('Guardar borrador');await p.locator('#of-import').waitFor({state:'detached'});
 assert.equal(P.read(db.envelope.data).ready,false);
 assert.equal(db.envelope.data.state,0);
}
console.log(file,username,'4 flujos OK');await p.close()
}
}finally{await b.close()}
})()
