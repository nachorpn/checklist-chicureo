import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import {createRequire} from 'node:module';
try{
if(process.env.GESTARK_ENGINE==='chromium'){
execFileSync('npm',['install','--prefix','/tmp/lt88','--no-save','--ignore-scripts','chrome-aws-lambda@5.5.0','puppeteer-core@5.5.0'],{stdio:'inherit'});
const req=createRequire('/tmp/lt88/index.cjs');
writeFileSync('/tmp/browser88',brotliDecompressSync(readFileSync('/tmp/lt88/node_modules/chrome-aws-lambda/bin/chromium.br')),{mode:0o755});
const b=await req('puppeteer-core').launch({executablePath:'/tmp/browser88',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
console.log('::notice::'+await b.version());
if(!/Chrome\/88\./.test(await b.version()))throw Error(await b.version());
const pg=await b.newPage();const errors=[];
pg.on('pageerror',e=>errors.push(e.message));
await pg.setViewport({width:396,height:600});
await pg.setRequestInterception(true);
let simulate=false;
const fixture=readFileSync('scripts/test-gestark-lite.mjs','utf8').split('const sdk=`')[1].split('`;')[0];
pg.on('request',async r=>{
 try{
 const u=new URL(r.url());
 if(u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')){
 if(simulate)return r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:fixture});
 const response=await fetch(r.url()); if(!response.ok)throw Error('SDK '+response.status);
 return r.respond({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await response.text()});
 }
 if(u.origin!=='https://test.invalid')return r.abort();
 const p=u.pathname.slice(1);
 return r.respond({contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html; charset=utf-8':'image/svg+xml',body:readFileSync(p)});
 }catch(e){errors.push(e.message);return r.abort()}
});
await pg.goto('https://test.invalid/lite/notas-transferencias.html',{waitUntil:'networkidle0'});
const result=await pg.evaluate(async()=>{
 let sdk='';try{for(const m of ['app','auth','firestore']){await import('https://www.gstatic.com/firebasejs/12.11.0/firebase-'+m+'.js');sdk+=m+' '}}catch(e){sdk+=String(e)}
 return [sdk,document.body.innerText.slice(0,95)]
});
console.log('::notice::'+JSON.stringify([result,errors]));
if(errors.length||!result[0].includes('firestore')||!result[1].includes('Gestark'))throw Error(JSON.stringify([result,errors]));
simulate=true;pg.setDefaultTimeout(5500);
try{
await pg.reload({waitUntil:'networkidle0'});
await pg.waitForSelector('#quick-open',{visible:true});
await pg.type('#amount','4600');
await pg.click('#quick-open');
await pg.type('#quick-form [name=client]','Test');
await pg.type('#quick-form [name=of]','771111111');
await pg.select('#quick-form select','Redestinación');
await pg.click('#quick-form button[type=submit]');
await pg.waitForSelector('#quick-ok',{visible:true});
const verified=await pg.evaluate(()=>[window.saved.v.data.of,document.querySelector('#amount').value,document.documentElement.scrollWidth]);
console.log('::notice::'+JSON.stringify(verified));
if(verified[0]!=='771111111'||verified[1]!=='4600'||verified[2]>396)throw Error('form');
}catch(e){throw Error(JSON.stringify([String(e),errors,await pg.evaluate(()=>document.body.innerText.slice(0,300))]))}
}finally{await b.close()}
}
}catch(e){console.log('::error::'+String(e.stack).slice(0,700).replaceAll('\n',' '));throw e}
