import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {patchRules} from './patch-firestore-v34.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx={Intl,Date};vm.runInNewContext(read('gestark-operations-v38.js'),ctx);const G=ctx.GestarkOperations;
const actor={uid:'user',username:'CIBC'},stamp='server';
assert.equal(G.chileDay(new Date('2026-12-01T02:59:00Z')),'2026-11-30');
assert.equal(G.chileDay(new Date('2026-12-01T03:00:00Z')),'2026-12-01');
for(const pair of [[-1,1],[1,-1],[1.2,2],[1000000001,5],[1,100001]])assert.equal(G.validSale(...pair),false);
assert.equal(G.validSale(0,0),true);
const v=G.saleChange(null,2000,10,actor,stamp,'2026-12-01',0);
const edit=G.saleChange(v,3000,12,actor,'next','2026-12-01',1);
assert.equal(edit.revision,2);assert.equal(edit.history[0].sale,2000);assert.equal(edit.sale,3000);assert.equal(edit.createdAt,stamp);assert.equal(edit.history[0].updatedBy,'user');
assert.throws(()=>G.saleChange(v,3000,12,actor,stamp,'2026-12-01',0));assert.throws(()=>G.saleChange(v,2000,10,actor,stamp,'2026-12-01',1));
assert.equal(G.totals([edit]).sale,3000);assert.equal(G.totals([edit]).orders,12);
const c={id:12,type:'Reemplazo de orden',state:3,cancelled:false,verified:true,of:'123456789',replacement:'123456790',name:'Cliente ficticio'};
assert.equal(G.queueNeeded(c,{state:2}),true);assert.equal(G.queueNeeded({...c,cancelled:true},{state:2}),false);assert.equal(G.queueNeeded({...c,type:'Otro requerimiento'},{state:2}),false);
assert.equal(G.cancelRecord(c,actor,stamp).of,c.of);assert.equal(G.cancelRecord(c,actor,stamp).status,'pendiente');assert.throws(()=>G.cancelRecord({...c,verified:false},actor,stamp));assert.throws(()=>G.cancelRecord({...c,replacement:c.of},actor,stamp));
const s=read('gestark-gestiones/sync-v16-noah.js');new Function(s);assert.match(s,/tx\.set\(q,GestarkOperations\.cancelRecord/);assert.match(s,/tx\.set\(ref,data\);return revision/);
for(const p of ['oficina','movil']){const html=read('gestark-gestiones/'+p+'.html');assert.match(html,/sync-v16-noah\.js/);assert.doesNotMatch(html,/\|\|!c\.verified\|\|!c\.cancelled/);assert.doesNotMatch(html,/replacement\(c\)&&!c\.cancelled/);for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new Function(m[1]);}
const home=read('gestark-inicio.html');for(const id of ['go-home-cancel','go-home-sale','go-month-sale','go-month-pct','gs37-pending'])assert.ok(home.includes('id="'+id+'"'));assert.equal((home.match(/id="gs37-pending"/g)||[]).length,1);
assert.match(home,/<strong>Por anular<\/strong><small class="gs37-tilesub">Gestiones<\/small>/);assert.match(home,/<strong>OF por entregar<\/strong><small class="gs37-tilesub">Entregas<\/small>/);assert.doesNotMatch(home,/#go-home-cancel\[data-empty="true"\]/);assert.match(read('gestark-operations-v38.js'),/\.go-count,\.go-count\[data-empty="true"\]\{background:#FCE3E3/);assert.match(s,/go-count-sub">Gestiones/);
const fake='      function validCase(d) {\n d.newOfConfirmed && d.mail && d.verified && d.cancelled\n (d.mail && d.cancelled)\n    match /{document=**} {';
const patched=patchRules(fake);assert.ok(patched.includes("of.matches('^[0-9]{9}$')"));assert.equal((patched.match(/match \/\{document=\*\*\}/g)||[]).length,1);assert.match(patched,/getAfter\(cancellationPath/);assert.match(patched,/match \/gestark_ventas_diarias_v1/);assert.throws(()=>patchRules(patched));assert.throws(()=>patchRules('incompatible'));
console.log('OK · pruebas offline de fecha Chile, validación, corrección, duplicados, cola, interfaces y parche conservador de reglas. No equivalen a emulador Firebase.');

const base={through:'2026-11-28',sale:11000000},nov=[{day:'2026-11-20',sale:2000000,orders:100},{day:'2026-11-30',sale:3000000,orders:120}];assert.equal(G.monthTotals(nov,'2026-11',base).sale,14000000);assert.equal(G.monthTotals([{day:'2026-12-01',sale:200,orders:1}],'2026-12',base).sale,200);assert.equal(G.monthTotals(nov,'2026-11',null).sale,5000000);assert.match(home,/id="go-overachievement"/);const shell=read('gestark-app.html');assert.doesNotMatch(shell,/id="refresh-section"|id="open-app-menu"/);for(const id of ['reload-app','classic-link','install-help','exit-account','person-label','pull-status'])assert.equal((shell.match(new RegExp('id="'+id+'"','g'))||[]).length,1);assert.match(shell,/Agencia Chicureo/);assert.match(shell,/touchstart/);assert.match(shell,/hasOpenWork/);for(const m of shell.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new Function(m[1]);console.log('OK V35 acumulado, diciembre independiente, menú único y sintaxis del gesto.');


 // V60 · comunicación independiente de reemplazos, sin renumerar los estados persistidos.
 for(const page of ['oficina','movil']){
   const html=read('gestark-gestiones/'+page+'.html');
   const row=html.split('\n').find(l=>l.includes('const replacementReopened='));
   assert.ok(row);
   const helpers=row.slice(row.indexOf('const reparto='),row.indexOf('let accordionOpen='));
   const extract=name=>html.split('\n').find(l=>l.startsWith('function '+name+'('));
   const catalogLine=html.split('\n').find(l=>l.includes('const catalog='));
   const catalog=catalogLine.match(/const catalog=(\[[^\]]+\])/)[1];
   const api=new Function('let cases=[],selected=null;const catalog='+catalog+';const received=c=>c.source==="topdesk";const states=[{name:"Registrado"},{name:"Gestionado"},{name:"Por cerrar"},{name:"Solucionado"},{name:"Comunicación"}];'+helpers+'\n'+['ticketReady','validManaged','canNotifyAdvance','waitingReplacement'].map(extract).join('\n')+'\nreturn {completedState,displayState,stateName,openStage,stepComplete,replacementMayFollow,waitingReplacement,phaseCount};')();
   const normal={of:'123456789',replacement:'123456790',type:'Reemplazo de orden',source:'normal',ticket:'TD-1',ticketSaved:true,managed:true,mail:true,notified:false,state:1,verified:false};
   const incoming={...normal,source:'topdesk',newOfConfirmed:true,ticketClosed:true};
   for(const data of [normal,incoming]){
     assert.equal(api.displayState({...data,state:0,ticketSaved:false,newOfConfirmed:false}),0);
     assert.equal(api.displayState({...data,state:0,mail:false}),1);
     assert.equal(api.displayState(data),4);
     assert.equal(api.stateName(data),'Comunicación');
     assert.equal(api.openStage(data),2);
     assert.equal(api.phaseCount(data),4);
     assert.equal(api.replacementMayFollow(data),false);
     assert.equal(api.replacementMayFollow({...data,notified:true}),false);
     assert.equal(api.displayState({...data,state:1,notified:true}),4);
     assert.equal(api.displayState({...data,state:2,notified:false}),4);
     assert.equal(api.replacementMayFollow({...data,state:2,noahOmitted:true}),false);
     assert.equal(api.displayState({...data,state:2,notified:true}),2);
     assert.equal(api.openStage({...data,state:2,notified:true}),3);
     assert.equal(api.waitingReplacement({...data,state:2,notified:true}),true);
     assert.equal(api.replacementMayFollow({...data,state:2,notified:true,mail:false}),false);
     assert.equal(api.replacementMayFollow({...data,state:2,notified:true,replacement:data.of}),false);
     assert.equal(api.displayState({...data,state:3}),3);
     assert.equal(api.replacementMayFollow({...data,state:2,history:[{from:data.type,to:data.type,actions:'Reapertura: corrección histórica'}]}),true);
   }
   const other={...normal,type:'Sacar a reparto',dls:true,state:2,noahOmitted:true,notified:false};
   assert.equal(api.displayState(other),2);
   assert.equal(api.displayState({...other,state:1}),1);
   assert.equal(api.replacementMayFollow({...other,notified:true}),false);
   assert.equal(api.replacementMayFollow({...incoming,state:2,notified:true,ticketClosed:false}),false);
   assert.match(html,/<option value="4">Comunicación<\/option>/);
   assert.match(html,/displayState\(c\)/);
   assert.match(html,/Noah no debe notificar|Confirmo que informé al cliente/);
 }
 assert.match(s,/if\(!replacementMayFollow\(c\)\|\|!c\.verified\)/);
 console.log('OK · V60 Comunicación: filtros, estados compatibles, reemplazos normales y Topdesk, reaperturas, confirmación y protección de cierre.');
