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
 await page.locator('#capture').waitFor({state:'visible'});await page.waitForFunction(()=>!document.getElementById('save').disabled);await page.locator('#live-stop').click();
 await page.locator('#history-toggle').click();await page.locator('#goal').fill('2000000');await page.locator('#goal-save').click();await page.waitForFunction(()=>document.getElementById('history-status').textContent.includes('Meta guardada'));await page.locator('#history-close').click();
 await page.locator('#sale').fill('1000000');await page.locator('#orders').fill('40');await page.locator('#save').click();await page.waitForFunction(()=>document.getElementById('status').textContent==='Venta guardada.');
 assert.match(await page.locator('#progress').innerText(),/50%/);assert.equal(await page.locator('#total-of').innerText(),'40 OF');
 await page.locator('#save').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('no se duplicó'));
 await page.locator('#sale').fill('1500000');await page.locator('#orders').fill('50');await page.locator('#save').click();await page.waitForFunction(()=>document.getElementById('status').textContent==='Venta guardada.');
 assert.match(await page.locator('#progress').innerText(),/75%/);
 await page.locator('#history-toggle').click();assert.equal(await page.locator('#rows .row').count(),1);assert.match(await page.locator('#rows details summary').innerText(),/1 correcciones/);
 const download=page.waitForEvent('download');await page.locator('#backup').click();const file=await download;assert.match(file.suggestedFilename(),/respaldo/);await page.locator('#history-close').click();
 await page.reload();await page.waitForFunction(()=>document.getElementById('progress').textContent==='75%');assert.equal(await page.locator('#total-of').innerText(),'50 OF');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);await page.reload();await page.waitForFunction(()=>document.getElementById('progress').textContent==='75%');assert.equal(await page.locator('#total-of').innerText(),'50 OF');
 assert.deepEqual(errors,[]);console.log('OK navegador: cámara virtual, meta, confirmación, duplicado, corrección, historial, exportación y reapertura sin conexión.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
