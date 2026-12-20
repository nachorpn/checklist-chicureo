import {shot} from './test-gestark-apariencia-browser.mjs';
// Pruebas aisladas. No abrir Firebase, páginas externas ni datos de un usuario.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,webkit} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const markup=p=>read(p).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'').replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi,'');
for(const engine of [chromium,webkit]){
 const browser=await engine.launch({headless:true});
 try{
  for(const width of [320,390,768,1366]){
   const page=await browser.newPage({viewport:{width,height:width===320?420:800}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
   await page.route('**/*',r=>r.abort());
   try{
    for(const mode of ['oficina','movil']){
     await page.setContent(markup('gestark-gestiones/'+mode+'.html'));
     await page.addStyleTag({content:read('gestark-apertura.css')});
     const access=read('gestark-gestiones/sync-v16-noah.js').split('const syncLabel=')[0];
     await page.addScriptTag({content:"(()=>{const $=id=>document.getElementById(id);let ready=false;let run;const setTimeout=fn=>{run=fn;return 1};"+access+"run();})()"});
     assert.ok(await page.getByText('Reintentar conexión',{exact:true}).isVisible());
     await page.evaluate(()=>{document.querySelector('.gs-access').classList.add('gs-entry');document.getElementById('gs-login-fields').hidden=false;document.querySelector('.gs-access button[type=button]').hidden=true;});
     const box=page.locator('.gs-access');
     assert.ok(await box.evaluate(e=>e.scrollWidth<=e.clientWidth+1),mode+' acceso '+width);
     const submit=box.locator('[type=submit]');await submit.scrollIntoViewIfNeeded();
     assert.ok(await submit.evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
    }
    await page.setContent(markup('gestark-app.html'));
    await page.locator('#native-tabs').evaluate(e=>e.classList.add('visible'));
    assert.equal(await page.locator('#native-tabs button').count(),5);
    assert.ok(await page.locator('#native-tabs button').evaluateAll(els=>els.every(e=>{const b=e.getBoundingClientRect();return b.x>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&b.height>=44})), 'menú '+width);
    await page.setContent(markup('notas-transferencias.html'));
    const script=read('notas-transferencias.js').replace(/initEvents\(\);\s*\}\)\(\);\s*$/, `initEvents();
     document.documentElement.classList.add('gestark-unlocked');state.profile={deniedPermissions:[]};state.online=true;
     state.items=[{id:'a',client:'Prueba de nombre largo',amount:123456789,status:'no',source:'manual',date:'2026-12-20'}];
     $('workspace').hidden=false;$('manual-panel').hidden=false;render();
     window.testRender=render;
     window.pendingDemo=()=>{state.queue=[{method:'transfer',of:'123456789'}];state.profile.deniedPermissions=['pagosCrear','pagosEditar','pagosEliminar'];render()};
    })();`);
    await page.addStyleTag({content:read('gestark-apariencia.css')});
    await page.evaluate(t=>document.documentElement.dataset.gsTheme=t,(width===320||width===1366)?'dark':'light');
    await page.addScriptTag({content:script});
    if(engine===chromium&&width===320)await shot(page,'pagos');
    await page.getByText('+ Sumar monto',{exact:true}).click();
    const add=page.locator('.add-form input');await add.fill('8300');await page.evaluate(()=>window.testRender());assert.equal(await add.inputValue(),'8300');
    await page.locator('#clear-bank').click();assert.ok(await page.locator('#clear-bank-dialog').isVisible());
    assert.ok(await page.locator('#clear-bank-confirm').isDisabled());
    await page.locator('#clear-bank-cancel').click();assert.ok(!await page.locator('#clear-bank-dialog').isVisible());
    await page.evaluate(()=>window.pendingDemo());
    assert.ok(await page.locator('#pending-sync').isVisible());
    assert.ok(await page.locator('#manual-panel').isHidden());
    assert.ok(await page.locator('#clear-bank').isHidden());
    assert.ok(await page.locator('.bank-confirm-select').isDisabled());
    assert.deepEqual(errors,[]);console.log('OK acceso, menú, pagos',engine.name(),width);
   }finally{await page.close()}
  }
 }finally{await browser.close()}
}
