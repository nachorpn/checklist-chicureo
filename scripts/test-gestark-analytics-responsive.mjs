import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const base=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'};
const dataDays=['01','02','03','04','05','07'];
const historic=[{id:'2026-12',data:{month:'2026-12',sale:72000000,orders:600,starken:120000000.25,greenbox:150000000.2,daily:dataDays.map(n=>({day:'2026-12-'+n,sale:12000000,orders:100})),closed:false,issues:[]}},...['2024','2025','2026'].map((y,i)=>({id:y+'-11',data:{month:y+'-11',sale:100000000+i*10000000,orders:3000+i*100,closed:true,issues:[],daily:[],starken:120000000,greenbox:130000000}}))];
const docs=JSON.stringify(historic);
const fakeAuth="window.GestarkAuth={getUser:()=>({provider:'firebase',role:'admin',username:'CIBC',uid:'synthetic'})};document.documentElement.classList.add('gestark-unlocked');const s=document.createElement('style');s.textContent='.ga-card{width:100%;max-width:390px;text-align:center;box-shadow:0 18px 45px #001f1a35;padding:30px 24px 27px}';document.head.append(s);";
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost'),file=resolve(base,'.'+url.pathname);if(!file.startsWith(base+'/'))throw Error('path');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');if(url.pathname.endsWith('/gestark-auth.js'))res.end(fakeAuth);else res.end(await readFile(file));}catch{res.statusCode=404;res.end('not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const address='http://127.0.0.1:'+server.address().port;
const sdk={
'firebase-app.js':'export const getApp=()=>({});',
'firebase-auth.js':"export const getAuth=()=>({currentUser:{uid:'synthetic'}});export const onAuthStateChanged=(a,fn)=>()=>{};",
'firebase-firestore.js':"const history="+docs+";const snap=(rows)=>({docs:rows.map(x=>({id:x.id,data:()=>x.data})),metadata:{fromCache:false,hasPendingWrites:false}});export const getFirestore=()=>({});export const collection=(db,n)=>({n});export const where=(...a)=>a;export const query=(q,...a)=>q;export const doc=(db,n,m)=>({n,m});export const getDocsFromServer=async q=>snap(q.n==='gestark_analytics_historico_v1'?history:[]);export const getDocFromServer=async()=>({exists:()=>true,data:()=>({target:150000000})});export const onSnapshot=(q,o,cb)=>{queueMicrotask(()=>cb(q.n==='gestark_metas_mensuales_v1'?{exists:()=>true,data:()=>({target:150000000}),metadata:{fromCache:false,hasPendingWrites:false}}:snap([])));return()=>{};};"
};
try{
for(const [name,engine,widths] of [['chromium',chromium,[320,390,768,1024,1440]],['webkit',webkit,[390,1440]]]){
 const browser=await engine.launch({headless:true});try{
 for(const width of widths){
  const context=await browser.newContext({viewport:{width,height:width<500?844:900},acceptDownloads:true});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{const NativeDate=Date;window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:['2026-12-08T20:00:00Z']));}static now(){return NativeDate.parse('2026-12-08T20:00:00Z');}};});
  await page.route('https://www.gstatic.com/firebasejs/12.11.0/*',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:sdk[r.request().url().split('/').at(-1)]||'export {};'}));
  await page.goto(address+'/gestark-analytics.html');await page.getByText('¿Cuánto debemos vender al día?').waitFor();await page.waitForFunction(()=>document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');
  const layout=()=>page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('.ga-kpi strong,.ga-trend>strong,.ga-records strong')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.textContent),nav:[...document.querySelectorAll('.ga-tabs button')].map(e=>({w:e.clientWidth,scroll:e.scrollWidth}))}));
  let l=await layout();assert.ok(l.scroll<=l.w+1,JSON.stringify({name,width,l}));assert.deepEqual(l.bad,[],JSON.stringify({name,width,l}));assert.ok(l.nav.every(n=>n.scroll<=n.w+1),JSON.stringify(l));assert.equal(await page.getByText('Meta configurada en Gestark',{exact:true}).count(),0);assert.equal(await page.locator('dialog').count(),0);assert.equal(await page.locator('.ga-hero').count(),1);
  if(width===390&&name==='chromium'){await page.getByRole('button',{name:'Termómetro',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.ga-body')?.dataset.tab==='Termómetro'&&document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Imprimir Green Box · Carta'}).click()]);assert.match(download.suggestedFilename(),/\.pdf$/);const path=await download.path(),pdf=await readFile(path);assert.ok(pdf.includes(Buffer.from('/MediaBox [0 0 612 792]')));assert.ok(pdf.includes(Buffer.from('/Width 2448 /Height 3168')));}
  for(const tab of ['Comparar','Registros','Proyecciones','Informes','Termómetro']){await page.getByRole('button',{name:tab,exact:true}).click();await page.waitForFunction(t=>{const b=document.querySelector('.ga-body');return b?.dataset.tab===t&&b.getAttribute('aria-busy')==='false';},tab);l=await layout();assert.ok(l.scroll<=l.w+1,JSON.stringify({name,width,tab,l}));assert.deepEqual(l.bad,[],JSON.stringify({name,width,tab,l}));assert.ok(!(await page.locator('.ga-body').innerText()).includes('No fue posible obtener datos confirmados'));}
  assert.deepEqual(errors,[],JSON.stringify({name,width,errors}));await context.close();console.log('OK',name,width);
 }
 }finally{await browser.close();}
}
}finally{server.close();}
