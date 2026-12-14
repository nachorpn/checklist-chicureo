import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('gestark-dialog-close.js'),host={};new Function('window',src)(host);const m=host.GestarkDialogCloseModels;
assert.equal(m.rules.length,14);
const c={disabled:false,textContent:'Cancelar'},d={getAttribute:()=>null,querySelectorAll:()=>[{textContent:'Eliminar'},c],querySelector:()=>({checked:true})};
assert.equal(m.findControl(d,'button','Cancelar'),c);assert.equal(m.canClose(c,d,null),true);
assert.equal(m.canClose({...c,disabled:true},d,null),false);
assert.equal(m.canClose(c,{...d,getAttribute:()=> 'true'},null),false);
assert.equal(m.canClose(c,d,{id:'gestark-edit-submit',disabled:true}),false);
assert.equal(m.canClose(c,d,{id:'clear-bank-confirm',disabled:true}),false);
assert.equal(m.canClose(c,{...d,querySelector:()=>({checked:false})},{id:'clear-bank-confirm',disabled:true}),true);
assert.ok(src.includes('control.click()'));assert.ok(!src.includes('dialog.close()'));
const sync=read('gestark-gestiones/sync-v16-noah.js'),part=sync.slice(sync.indexOf('function startInbox()'),sync.indexOf('function pendingChanges()'));
const make=new Function('mode','allowed',part+`
let actor={uid:'test'},ready=allowed,blocked=false,finalizing=false,MOBILE=mode,stage=3,accordionOpen='mail',view='finished',selected=123,removed=[],calls=0;
const els={query:{value:'cliente'},list:{scrollTop:90}},$=id=>els[id],localStorage={removeItem:key=>removed.push(key)},showView=v=>{calls++;view=v;selected=null};
return {run:startInbox,state:()=>({stage,accordionOpen,view,selected,removed,calls,query:els.query.value,scroll:els.list.scrollTop})};
`);
for(const mode of [false,true]){const h=make(mode,true);h.run();assert.deepEqual(h.state(),{stage:0,accordionOpen:null,view:'pending',selected:null,removed:['gestark:gestiones:ui:test:'+(mode?'m':'o')],calls:1,query:'',scroll:0});}
const blocked=make(false,false);blocked.run();assert.equal(blocked.state().calls,0);
assert.ok(sync.includes("startInbox();if(quick){$('new-case').click()}"));assert.ok(!sync.includes("else restore()"));assert.ok(sync.includes('pageshow'));assert.ok(sync.includes('!pendingChanges().length'));
for(const p of ['gestark-gestiones/movil.html','gestark-gestiones/oficina.html','gestark-inicio.html','entregas-clientes.html','entregas-contingentes.html','notas-transferencias.html'])assert.ok(read(p).includes('gestark-dialog-close.js?v=20261214close1'),p);
assert.match(read('rendicion-local/index.html'),/id="history-close"[^>]*>×/);assert.match(read('admin.html'),/id="closeHistory"[^>]*>×/);
console.log('OK cierres seguros, navegación inicial, excepción del acceso rápido y referencias.');
