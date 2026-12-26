import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {sdk} from './test-gestark-lite.mjs';
if(process.env.GESTARK_ENGINE==='chromium'){
 execFileSync('npm',['install','--prefix','/tmp/lt88','--no-save','--ignore-scripts','chrome-aws-lambda@5.5.0','puppeteer-core@5.5.0'],{stdio:'inherit'});
 const req=createRequire('/tmp/lt88/index.cjs');
 writeFileSync('/tmp/browser88',brotliDecompressSync(readFileSync('/tmp/lt88/node_modules/chrome-aws-lambda/bin/chromium.br')),{mode:0o755});
 const browser=await req('puppeteer-core').launch({executablePath:'/tmp/browser88',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 const errors=[];
 try{
  console.log('::notice::'+await browser.version());
  assert.match(await browser.version(),/Chrome\/88\./);
  const page=await browser.newPage();page.setDefaultTimeout(7000);page.on('pageerror',e=>errors.push(e.message));
  await page.setViewport({width:396,height:610});
  await page.setRequestInterception(true);
  page.on('request',async r=>{
   try{
    const u=new URL(r.url());
    if(u.hostname==='www.gstatic.com'&&u.pathname.includes('/firebasejs/'))return r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:sdk});
    if(u.origin!=='https://test.invalid')return r.abort();
    const p=u.pathname.slice(1);
    return r.respond({contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html; charset=utf-8':'image/svg+xml',body:readFileSync(p)});
   }catch(e){errors.push(e.message);return r.abort()}
  });
  await page.goto('https://test.invalid/lite/notas-transferencias.html',{waitUntil:'networkidle0'});
  await page.waitForSelector('#entries .entry');
  await page.type('#client','MODA');
  await page.waitForSelector('#lite-suggestions-payment [role=option]');
  await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
  assert.equal(await page.$eval('#client',e=>e.value),'Modá Chic');
  await page.type('#amount','7600');
  await page.click('#quick-open');await page.type('#quick-form [name=client]','elegante');
  await page.waitForSelector('#lite-suggestions-case [role=option]');
  await page.click('#lite-suggestions-case [role=option]');
  assert.equal(await page.$eval('#quick-form [name=phone]',e=>e.value),'+56 9 12345678');
  assert.deepEqual(await page.evaluate(()=>[document.querySelector('#amount').value,window.directoryReads,document.documentElement.scrollWidth]),['7600',1,396]);
  assert.deepEqual(errors,[]);
  console.log('::notice::Predictor de ambos formularios verificado en Chromium 88, 396px.');
 }catch(e){console.log('::error::'+String(e.stack).slice(0,500).replaceAll('\n',' ')+' '+JSON.stringify(errors));throw e}
 finally{await browser.close()}
}
