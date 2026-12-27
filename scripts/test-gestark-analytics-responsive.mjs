import './test-gestark-identidad-v72.mjs';
import './test-gestark-oficina-icon.mjs';
import './test-gestark-apariencia-browser.mjs';
import "./test-gestark-directorio-browser.mjs";

import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const base=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'};
const dataDays=['01','02','03','04','05','07'];
const historic=[{id:'2026-12',data:{month:'2026-12',sale:72000000,orders:600,starken:120000000.25,greenbox:150000000.2,daily:dataDays.map(n=>({day:'2026-12-'+n,sale:12000000,orders:100})),closed:false,issues:[]}},...['2024','2025','2026'].map((y,i)=>({id:y+'-11',data:{month:y+'-11',sale:100000000+i*10000000,orders:3000+i*100,closed:true,issues:[],daily:y==='2026'?[{day:'2026-11-30',sale:10000000,orders:100}]:[],starken:120000000,greenbox:130000000}}))];
for(let i=0;i<35;i++){
  const id=new Date(Date.UTC(2024,i,1)).toISOString().slice(0,7);
  if(!historic.some(h=>h.id===id))historic.push({id,data:{month:id,closed:true,orders:4200+i,sale:150000000+i*20000}});
}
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
  const dark=width===320||width===1440;const context=await browser.newContext({viewport:{width,height:width<500?844:900},colorScheme:dark?'dark':'light',acceptDownloads:true});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.__canvasText=[];const original=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...args){window.__canvasText.push(String(t));return original.call(this,t,...args);};const NativeDate=Date;Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__shared={text:data.text,name:data.files[0].name,size:data.files[0].size};}});Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:['2026-12-08T20:00:00Z']));}static now(){return NativeDate.parse('2026-12-08T20:00:00Z');}};});
  await page.route('https://www.gstatic.com/firebasejs/12.11.0/*',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:sdk[r.request().url().split('/').at(-1)]||'export {};'}));
  await page.route('https://raw.githubusercontent.com/**',r=>width===320?r.abort():r.fulfill({
    contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},
    body:JSON.stringify([{day:'2026-12-07',data:{ipc:['2026-11',3.5]}}])
  }));
  await page.goto(address+'/gestark-analytics.html');await page.getByText('¿Cuánto debemos vender al día?').waitFor();await page.waitForFunction(()=>document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');
  const firstNav=page.locator('.ga-tabs button').first();
  await firstNav.focus();await firstNav.press('ArrowRight');
  assert.ok(await page.locator('.ga-tabs button').nth(1).evaluate(e=>document.activeElement===e));
  await page.keyboard.press('Home');assert.ok(await firstNav.evaluate(e=>document.activeElement===e));
  await page.getByRole('button',{name:'Actualizar datos'}).click();
  await page.waitForFunction(()=>document.querySelector('.ga-toolbar button[data-action=primary]')?.disabled===false);
  const layout=()=>page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('.ga-kpi strong,.ga-trend>strong,.ga-records strong')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.textContent),nav:[...document.querySelectorAll('.ga-tabs button')].map(e=>({w:e.clientWidth,scroll:e.scrollWidth}))}));
  let l=await layout();assert.ok(l.scroll<=l.w+1,JSON.stringify({name,width,l}));assert.deepEqual(l.bad,[],JSON.stringify({name,width,l}));assert.ok(l.nav.every(n=>n.scroll<=n.w+1),JSON.stringify(l));assert.equal(await page.getByText('Meta configurada en Gestark',{exact:true}).count(),0);assert.equal(await page.locator('dialog').count(),0);assert.equal(await page.locator('.ga-hero').count(),1);assert.equal(await page.getByRole('button',{name:'Compartir avance'}).count(),1);assert.equal(await page.getByRole('button',{name:'Resumen de emergencia'}).count(),1);assert.equal(await page.getByRole('button',{name:'Actualizar datos'}).evaluate(e=>getComputedStyle(e).backgroundColor),dark?'rgb(33, 233, 168)':'rgb(207, 229, 213)');assert.equal(await page.getByRole('button',{name:'Resumen de emergencia'}).evaluate(e=>getComputedStyle(e).backgroundColor),dark?'rgb(58, 20, 30)':'rgb(255, 240, 238)');assert.equal(await page.getByRole('button',{name:'Resumen',exact:true}).evaluate(e=>getComputedStyle(e).backgroundColor),dark?'rgb(33, 233, 168)':'rgb(12, 73, 61)');if(width===390&&name==='chromium'){await page.getByRole('button',{name:'Resumen de emergencia'}).click();await page.waitForFunction(()=>document.querySelector('.ga-body')?.dataset.tab==='Emergencia'&&document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');const [edl]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Descargar PDF',exact:true}).click()]);const eb=await readFile(await edl.path());assert.ok(eb.includes(Buffer.from('/Count 7')));assert.ok(edl.suggestedFilename().includes('Piloto-Chicureo'));assert.ok((await page.evaluate(()=>window.__canvasText)).includes('PILOTO CHICUREO'));assert.ok((await page.evaluate(()=>window.__canvasText)).includes('Meta Green Box'));await page.getByRole('button',{name:'Volver al resumen'}).click();await page.waitForFunction(()=>document.querySelector('.ga-body')?.dataset.tab==='Resumen'&&document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');await page.getByRole('button',{name:'Compartir avance'}).click();
  await page.waitForFunction(()=>window.__shared?.name?.includes('Avance')&&window.__shared.name.endsWith('.png'));
  assert.equal(await page.locator('.ga-body').getAttribute('data-tab'),'Resumen');
  assert.ok((await page.locator('.ga-hub').boundingBox()).y<600);
  for(const mode of ['mensual','anual']){
    await page.getByRole('button',{name:'Informe '+mode,exact:true}).click();
    await page.locator('.ga-doc').first().waitFor();
    assert.equal(await page.locator('.ga-doc').count(),2);
    assert.ok((await page.locator('.ga-doc').first().innerText()).includes(mode));
    await page.getByRole('button',{name:'Resumen',exact:true}).click();
    await page.locator('.ga-hub').waitFor();
  }
  await page.getByRole('button',{name:'Configurar avance'}).click();await page.waitForFunction(()=>document.querySelector('.ga-body')?.dataset.tab==='Informes'&&document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');const quick=page.locator('.ga-week');assert.ok((await quick.innerText()).includes('Datos hasta el 7 de diciembre de 2026'));const [pd]=await Promise.all([page.waitForEvent('download'),quick.getByRole('button',{name:'Descargar PNG',exact:true}).click()]);const png=await readFile(await pd.path());assert.equal(png.readUInt32BE(16),1080);assert.equal(png.readUInt32BE(20),1350);await page.getByRole('button',{name:'Resumen',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.ga-body')?.dataset.tab==='Resumen'&&document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');}
  const more=page.getByRole('button',{name:'Más',exact:true});
  assert.equal(await page.locator('.ga-tabs button:visible').count(),width<=900?5:6);
  if(width<=900){
    await more.click();
    assert.ok(await page.locator('#ga-goal-nav').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await more.getAttribute('aria-expanded'),'false');
  }
  if(width===390&&name==='chromium'){await more.click();await page.getByRole('button',{name:'Termómetro',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.ga-body')?.dataset.tab==='Termómetro'&&document.querySelector('.ga-body')?.getAttribute('aria-busy')==='false');const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Imprimir Green Box · Carta'}).click()]);assert.match(download.suggestedFilename(),/\.pdf$/);const path=await download.path(),pdf=await readFile(path);assert.ok(pdf.includes(Buffer.from('/MediaBox [0 0 612 792]')));assert.ok(pdf.includes(Buffer.from('/Width 2448 /Height 3168')));const text=await page.evaluate(()=>window.__canvasText);assert.ok(text.includes('16 días hábiles restantes'));assert.ok(text.some(t=>t.includes('Ventas y OF de sábados incluidas')));}
  for(const tab of ['Comparar','Registros','Proyecciones','Informes','Termómetro']){
    if(width<=900&&['Registros','Termómetro'].includes(tab))await more.click();
    await page.getByRole('button',{name:tab,exact:true}).click();
    if(width<=900)assert.equal(await more.getAttribute('aria-expanded'),'false');await page.waitForFunction(t=>{const b=document.querySelector('.ga-body');return b?.dataset.tab===t&&b.getAttribute('aria-busy')==='false';},tab);
  if(tab==='Proyecciones'){
    const summary=page.locator('summary').filter({hasText:'Entorno económico'});
    assert.ok((await summary.innerText()).includes((width===320?'0':'1')+' de 8'));
    await summary.click();
    assert.ok((await page.locator('.ga-projection').innerText()).includes(width===320?'Sin lectura reciente':'Banco Central'));
    await page.getByRole('button',{name:'Próximos 24 meses'}).click();
    const future=page.locator('.ga-future');
    await future.waitFor({timeout:8000});
    assert.equal(await future.locator('.ga-future-rows details').count(),12);
    assert.ok((await future.innerText()).includes('Proyección anual · 2027'));
    const base=await future.locator('.ga-kpi strong').first().innerText();
    await future.getByLabel('Escenario',{exact:true}).selectOption('high');
    assert.notEqual(await future.locator('.ga-kpi strong').first().innerText(),base);
    await future.getByLabel('Año proyectado').selectOption('2028');
    await future.getByRole('button',{name:'Trimestral'}).click();
    assert.equal(await future.locator('.ga-future-rows details').count(),4);
    await future.getByLabel('Escenario',{exact:true}).selectOption('custom');
    await future.getByLabel('Variación de OF',{exact:true}).selectOption('-10');
    await future.locator('.ga-future-rows details summary').first().click();
    assert.ok((await future.innerText()).includes('Valor medio por OF'));
    const lf=await layout();
    assert.ok(lf.scroll<=lf.w+1 && !lf.bad.length,JSON.stringify({name,width,lf}));
    await page.getByRole('button',{name:'Cierre mensual',exact:true}).click();
    await page.locator('.ga-engine').waitFor({timeout:8000});

  }
  l=await layout();assert.ok(l.scroll<=l.w+1,JSON.stringify({name,width,tab,l}));assert.deepEqual(l.bad,[],JSON.stringify({name,width,tab,l}));assert.ok(!(await page.locator('.ga-body').innerText()).includes('No fue posible obtener datos confirmados'));if(tab==='Informes'&&width===390&&name==='chromium'){
    for(const [i,title] of [[1,'Proyección para diciembre de 2026'],[3,'Proyección para 2027']]){
      await page.evaluate(()=>{window.__canvasText=[];});
      await page.getByRole('button',{name:i===1?'Mensual':'Anual',exact:true}).click();
      await page.waitForFunction(()=>document.querySelector('.ga-body').getAttribute('aria-busy')==='false');
      const doc=page.locator('.ga-doc').nth(1);
      assert.ok(await doc.locator('button').first().isEnabled(),await doc.innerText());
      const [file]=await Promise.all([page.waitForEvent('download'),doc.locator('button').first().click()]);
      assert.ok((await readFile(await file.path())).includes(Buffer.from('/Count 5')));
      assert.ok(await page.evaluate(t=>window.__canvasText.filter(s=>s===t).length===2,title));
      await page.locator('.ga-doc').first().locator('button').last().click();
      await page.waitForFunction(t=>window.__shared?.text.includes(t)&&window.__shared?.name.endsWith('.png'),title.slice(16));
    }
    await page.getByRole('button',{name:'Avance',exact:true}).click();
    const weekly=page.locator('.ga-week');assert.ok((await weekly.innerText()).includes('Datos hasta el 7 de diciembre de 2026'));assert.ok((await weekly.innerText()).includes('$72.000.000'));assert.ok((await weekly.innerText()).includes('Período solicitado: 2026-12-01 al 2026-12-08'));assert.equal(await weekly.getByText('2026-11-30',{exact:true}).count(),0);const fullChart=weekly.locator('[data-group=weekdays] svg');assert.equal(await fullChart.locator('circle').count(),5);assert.equal(await weekly.locator('[data-group=saturdays]').count(),0);assert.ok(!(await fullChart.getAttribute('aria-label')).includes('2026-12-05'));assert.equal(await weekly.getByText('2026-12-05',{exact:true}).count(),1);assert.ok((await weekly.innerText()).includes('$72.000.000'));assert.ok((await weekly.locator('.ga-chart-note').innerText()).includes('Sus ventas y OF sí están incluidas en los acumulados.'));await weekly.getByRole('button',{name:'Compartir por WhatsApp'}).click();await page.waitForFunction(()=>window.__shared?.name?.includes('Avance'));const shared=await page.evaluate(()=>window.__shared);assert.ok(shared.text.includes('Hola! Les comparto'));assert.ok(shared.text.includes('Datos hasta el 7 de diciembre de 2026'));assert.ok(shared.size>1000);assert.ok((await weekly.innerText()).includes('Días operativos restantes'));assert.ok((await weekly.innerText()).includes('Venta diaria necesaria'));assert.ok(!(await weekly.innerText()).includes('Starken'));assert.ok((await weekly.innerText()).includes('Meta Green Box'));assert.ok((await weekly.innerText()).includes('Avance esperado'));assert.ok((await weekly.innerText()).includes('Venta pendiente'));assert.ok((await weekly.innerText()).includes('Venta promedio diaria'));assert.ok((await weekly.innerText()).includes('$150.000.000'));await page.evaluate(()=>{window.__canvasText=[];});const [dl]=await Promise.all([page.waitForEvent('download'),weekly.getByRole('button',{name:'Descargar PDF'}).click()]);const bytes=await readFile(await dl.path());assert.ok(bytes.includes(Buffer.from('/Count 1')));assert.ok(bytes.includes(Buffer.from('/Width 1080 /Height 1350')));const rendered=await page.evaluate(()=>window.__canvasText);assert.ok(rendered.some(t=>t.includes('Días operativos del avance: lunes a viernes, sin feriados.')));assert.ok(rendered.some(t=>t.includes('acumulados.')));assert.ok(rendered.includes('$72.000.000'));assert.ok(rendered.includes('$150.000.000'));assert.ok(rendered.includes('23,81% esperado al corte'));assert.ok(rendered.includes('16'));assert.equal((await weekly.locator('.ga-green-days strong').innerText()).trim(),'16');assert.ok(rendered.some(t=>t.includes('Meta Green Box')));assert.ok(!rendered.some(t=>t.includes('Starken')));await page.getByRole('button',{name:'Mensual',exact:true}).click();await page.locator('.ga-doc').first().getByRole('button',{name:'Compartir por WhatsApp'}).click();await page.waitForFunction(()=>window.__shared?.name?.includes('Mensual'));assert.ok((await page.evaluate(()=>window.__shared.text)).includes('informe mensual'));}}
  assert.deepEqual(errors,[],JSON.stringify({name,width,errors}));await context.close();console.log('OK',name,width);
 }
 }finally{await browser.close();}
}
}finally{server.close();}
