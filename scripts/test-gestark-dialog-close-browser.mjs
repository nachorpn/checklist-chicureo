await import('./test-gestark-apariencia-browser.mjs');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,webkit} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('gestark-dialog-close.js');
const fixture='<dialog id="new-dialog"><form><h2>Nueva gestión</h2><input required><button type="button" id="cancel-new">Cancelar</button><button type="submit">Registrar</button></form></dialog><dialog class="go-dialog go-sales"><div class="sales-head"><h2>Ventas</h2><button class="go-btn">Cerrar</button></div></dialog><dialog id="clear-bank-dialog"><div class="clear-bank-dialog-body"><h2>Vaciar transferencias</h2><input id="clear-bank-ack" type="checkbox"><button id="clear-bank-cancel">Cancelar</button><button id="clear-bank-confirm" disabled>Vaciar</button></div></dialog><dialog id="unmapped"><button>Guardar</button></dialog>';
for(const [name,engine,widths] of [['chromium',chromium,[320,1440]],['webkit',webkit,[390]]]){
 const b=await engine.launch({headless:true});try{for(const width of widths){
 const p=await b.newPage({viewport:{width,height:820}});try{
 await p.setContent('<style>dialog{width:min(80vw,480px);padding:20px;border:1px solid #ddd}h2{margin-top:0;font-size:20px}.sales-head{display:flex;align-items:center;justify-content:space-between}</style>'+fixture);
 await p.evaluate(()=>{window.calls=0;document.querySelector('#cancel-new').onclick=()=>{window.calls++;document.querySelector('#new-dialog').close()};document.querySelector('.go-sales .go-btn').onclick=()=>{window.calls++;document.querySelector('.go-sales').close()};document.querySelector('#clear-bank-cancel').onclick=()=>{window.calls++;document.querySelector('#clear-bank-dialog').close()};});
 await p.addScriptTag({content:source});
 await p.evaluate(()=>document.querySelector('#new-dialog').showModal());
 const x=p.locator('#new-dialog .gs-dialog-x');await x.waitFor();assert.equal(await x.count(),1);
 const geometry=await x.boundingBox();assert.equal(geometry.width,44);assert.equal(geometry.height,44);
 await p.evaluate(()=>document.querySelector('#cancel-new').disabled=true);await p.waitForFunction(()=>document.querySelector('#new-dialog .gs-dialog-x').disabled);assert.equal(await p.evaluate(()=>window.calls),0);
 await p.evaluate(()=>document.querySelector('#cancel-new').disabled=false);await x.click();assert.equal(await p.evaluate(()=>document.querySelector('#new-dialog').open),false);assert.equal(await p.evaluate(()=>window.calls),1);
 await p.evaluate(()=>document.querySelector('#new-dialog').showModal());assert.equal(await x.count(),1);await x.click();
 await p.evaluate(()=>document.querySelector('.go-sales').showModal());assert.equal(await p.locator('.go-sales .gs-dialog-x').count(),1);await p.locator('.go-sales .gs-dialog-x').click();
 await p.evaluate(()=>{const d=document.querySelector('#clear-bank-dialog');d.querySelector('#clear-bank-ack').checked=true;d.showModal()});const clear=p.locator('#clear-bank-dialog .gs-dialog-x');await p.waitForFunction(()=>document.querySelector('#clear-bank-dialog .gs-dialog-x').disabled);assert.equal(await clear.isDisabled(),true);await p.evaluate(()=>document.querySelector('#clear-bank-confirm').disabled=false);await clear.click();
 await p.evaluate(()=>{const d=document.createElement('dialog');d.className='mc677-dialog';document.body.append(d);d.innerHTML='<h2>Clasificar solicitud</h2><form><button type="button">Cancelar</button></form>';d.querySelector('button').onclick=()=>{window.calls++;d.close()};d.showModal()});
 const dynamic=p.locator('.mc677-dialog .gs-dialog-x');await dynamic.waitFor();await dynamic.click();assert.equal(await p.evaluate(()=>document.querySelector('.mc677-dialog').open),false);
 assert.equal(await p.locator('#unmapped .gs-dialog-x').count(),0);
 assert.equal(await p.evaluate(()=>window.calls),5);console.log('OK cierres '+name+' '+width);
 }finally{await p.close();}}
 }finally{await b.close();}
}

// El mismo entorno ya incluye los dos navegadores y no requiere credenciales.
await import('./test-gestark-access-browser.mjs');
await import('./test-gestark-expediente-browser-v6917.mjs');
await import('./test-gestark-ux-browser.mjs');
await import('./test-gestark-daily-browser.mjs');
