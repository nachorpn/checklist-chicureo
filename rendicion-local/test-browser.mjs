/* Navegador real Chromium con cámara virtual. OCR y compartir no se simulan como validados. */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,extname,sep } from 'node:path';
import assert from 'node:assert/strict';
const base=resolve(new URL('..',import.meta.url).pathname),app=resolve(base,'rendicion-local');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer(async(req,res)=>{try{let path=resolve(base,'.'+new URL(req.url,'http://127.0.0.1').pathname);if(path===app)path=resolve(app,'index.html');if(!path.startsWith(app+sep)&&!path.startsWith(base+sep+'icon-'))throw Error('not allowed');res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream');res.end(await readFile(path));}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/rendicion-local/';
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});const ctx=await browser.newContext({permissions:['camera'],viewport:{width:390,height:844},acceptDownloads:true});
let page;const errors=[];try{
 page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());await page.goto(url);
 await page.locator('#capture').waitFor({state:'visible'});await page.waitForFunction(()=>!document.getElementById('capture').disabled);await page.waitForFunction(()=>!document.getElementById('save').disabled);
 const geom=await page.evaluate(()=>{const screen=document.getElementById('camera-screen'),v=document.getElementById('video'),r=v.getBoundingClientRect(),s=screen.getBoundingClientRect();return {width:r.width,screenWidth:s.width,screenHeight:s.height,windowWidth:innerWidth,windowHeight:innerHeight,fit:getComputedStyle(v).objectFit,locked:document.querySelector('main').inert,visibleButtons:[...document.querySelectorAll('#scan-box .go-actions button')].filter(b=>!b.hidden).length};});
 assert.equal(geom.fit,'cover');assert.ok(Math.abs(geom.width-geom.screenWidth)<2);assert.ok(Math.abs(geom.screenWidth-geom.windowWidth)<2);assert.ok(Math.abs(geom.screenHeight-geom.windowHeight)<2);assert.equal(geom.locked,true);assert.equal(geom.visibleButtons,0);
 await page.locator('#live-stop').click();assert.equal(await page.locator('#camera-screen').isVisible(),false);assert.equal(await page.evaluate(()=>document.querySelector('main').inert),false);
 await page.locator('#history-toggle').click();await page.locator('#goal').fill('2000000');await page.locator('#goal-save').click();await page.waitForFunction(()=>document.getElementById('history-status').textContent.includes('Meta guardada'));await page.locator('#history-close').click();
 await page.locator('#sale').fill('1000000');await page.locator('#orders').fill('40');await page.locator('#save').click();await page.waitForFunction(()=>document.getElementById('status').textContent==='Venta guardada.');
 assert.match(await page.locator('#progress').innerText(),/50%/);assert.equal(await page.locator('#total-of').innerText(),'40 OF');
 await page.locator('#save').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('no se duplicó'));
 await page.locator('#sale').fill('1500000');await page.locator('#orders').fill('50');await page.locator('#save').click();await page.waitForFunction(()=>document.getElementById('status').textContent==='Venta guardada.');
 assert.match(await page.locator('#progress').innerText(),/75%/);
 await page.locator('#history-toggle').click();await page.locator('#history').waitFor({state:'visible'});await page.locator('#rows .row').waitFor({state:'visible'});assert.equal(await page.locator('#rows .row').count(),1);assert.match(await page.locator('#rows details summary').innerText(),/1 correcciones/);
 const download=page.waitForEvent('download');await page.locator('#backup').click();const file=await download;assert.match(file.suggestedFilename(),/respaldo/);await page.locator('#history-close').click();
 await page.reload();await page.waitForFunction(()=>document.getElementById('progress').textContent==='75%');assert.equal(await page.locator('#total-of').innerText(),'50 OF');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);await page.reload();await page.waitForFunction(()=>document.getElementById('progress').textContent==='75%');assert.equal(await page.locator('#total-of').innerText(),'50 OF');

 // Documento ficticio construido en el navegador. Verifica OCR real y JPEG final.
 await ctx.setOffline(false);await page.locator('#live-stop').waitFor({state:'visible'});await page.locator('#live-stop').click();
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1500;c.height=1220;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#111';x.font='36px monospace';const lines=['INFORME RENDICION DIARIA','FECHA INFORME: 20/11/2026','CODIGO AGENCIA: 1781','RENDICION CORRESPONDIENTE AL: 20/11/2026','','Ordenes de Flete Emitidas','                         Valor    O/F','CONTADO                200.000     20','CTA CTE                 10.000      2','POR PAGAR              800.000    100','ANULACIONES AG         -10.000      1','TOTALES              1.000.000    123','','Ordenes de Flete Entregadas','TOTALES                 20.000      3'];for(let i=0;i<lines.length;i++)x.fillText(lines[i],60,70+i*65);return c.toDataURL('image/png').split(',')[1];});
 await page.locator('#scan-box input[type=file]').last().setInputFiles({name:'rendicion-ficticia.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await page.waitForFunction(()=>!document.getElementById('save').disabled,{},{timeout:120000});
 console.log('Resultado OCR ficticio:',await page.locator('#ocr-result').innerText());
 assert.equal(await page.locator('#sale').inputValue(),'1000000');assert.equal(await page.locator('#orders').inputValue(),'123');assert.equal(await page.locator('#day').inputValue(),'2026-11-20');
 await page.locator('#save').click();await page.getByRole('button',{name:'Compartir imagen'}).waitFor({state:'visible',timeout:30000});
 const jpg=page.waitForEvent('download');await page.getByRole('button',{name:'Guardar imagen',exact:true}).click();const jpgFile=await jpg;assert.match(jpgFile.suggestedFilename(),/Gestark-rendicion-2026-11-20\.jpg/);console.log('OK OCR real con documento ficticio y generación JPEG.');
 // Base inicial sintética: solo noviembre; los registros anteriores al corte permanecen en historial.
 await page.locator('#history-toggle').click();await page.locator('#history').waitFor({state:'visible'});await page.locator('#month').fill('2026-11');await page.locator('#base-sale').fill('11000000');await page.locator('#goal').fill('10000000');await page.locator('#base-save').click();await page.waitForFunction(()=>document.getElementById('history-status').textContent.includes('Acumulado y meta guardados'));assert.match(await page.locator('#history-percent').innerText(),/Sobrecumplimiento/);assert.equal(await page.locator('#rows .base-record').count(),1);assert.match(await page.locator('#rows').innerText(),/Incluida en acumulado inicial/);
 await page.locator('#goal').fill('12000000');await page.locator('#goal-save').click();await page.waitForFunction(()=>document.getElementById('history-status').textContent==='Meta guardada localmente.');assert.equal(await page.locator('#base-sale').inputValue(),'11000000');await page.locator('#history-close').click();
 assert.deepEqual(errors,[]);console.log('OK navegador: cámara virtual, meta, confirmación, duplicado, corrección, historial, exportación y reapertura sin conexión.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
