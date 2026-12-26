import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,webkit} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const js=read('gestark-gestiones/expediente-v6917.js'),css=read('gestark-gestiones/expediente-v6917.css'),sync=read('gestark-gestiones/sync-v16-noah.js');
const advance=sync.slice(sync.indexOf('async function saveCaseAdvance('),sync.indexOf('finishCase=function(c)'));
const tests=[['chromium',chromium],['webkit',webkit]].filter(([name])=>process.env.GESTARK_ENGINE?name===process.env.GESTARK_ENGINE:(!process.env.GESTARK_CHROMIUM_ONLY||name==='chromium'));
const cases=[{id:11,state:1,type:'Seguimiento de encomienda',name:'Cliente gestionado',of:'700000011',managed:true},{id:12,state:0,type:'Redestinación',name:'Cliente registrado',of:'700000012'},{id:13,state:2,type:'Reemplazo de orden',name:'Cliente reemplazo',of:'700000013',replacement:'700000113',ticket:'TD-13',newOfConfirmed:true,ticketSaved:true,mail:true,managed:true,notified:true},{id:14,state:0,type:'Reemplazo de orden',name:'Cliente nuevo',of:'700000014'},{id:15,state:3,type:'Seguimiento de encomienda',name:'Cliente finalizado',of:'700000015',managed:true,notified:true,verified:true},{id:16,state:2,type:'Sacar a reparto',name:'Cliente Noah',of:'700000016',ticket:'T16',managed:true,dls:true,ticketSaved:true,noahOmitted:true}].map((x,i)=>({source:'normal',note:'Descripción '+x.id,phone:'',rut:'',replacement:'',ticket:'',result:'',destination:'',destinationPhone:'',history:[],createdAt:Date.now()-i*100000,...x}));
let checks=0;const check=(v,d)=>{assert.ok(v,d);checks++;},eq=(a,b,d)=>{assert.deepEqual(a,b,d);checks++;};
for(const [engineName,engine] of tests){const browser=await engine.launch({headless:true,...(engineName==='chromium'&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN,args:['--no-sandbox']}:{})});try{
 for(const [mode,width] of [['oficina',1440],['oficina',360],['movil',320],['movil',390]]){
 const page=await browser.newPage({viewport:{width,height:820}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.abort());
 try{
 // Playwright redimensiona la pantalla emulada junto con la ventana. Simular monitor fijo.
 if(mode==='oficina'&&width===1440)await page.evaluate(()=>Object.defineProperty(screen,'availWidth',{configurable:true,get:()=>1440}));
 let html=read('gestark-gestiones/'+mode+'.html').replace(/<script\s+src=[^>]+><\/script>/gi,'').replace(/<link\b[^>]*>/gi,'');
 if(mode==='movil'){
  // Controles insertados por sync antes del último script móvil, sin conectar a Firebase.
  html=html.replace('<div class="top-right">','<div class="top-right"><a class="gs-home">← Inicio</a><span class="gs-sync">Guardado</span>')
   .replace('</h1>','</h1><button class="go-count"><span class="go-count-label">Por anular<small class="go-count-sub">Gestiones</small></span><b>6</b></button>')
   .replace('<div class="toolbar">','<div class="toolbar"><button class="gs-trash-open">Papelera (16)</button>')
   .replace('<button class="close" id="close-panel"','<button class="gs-trash-delete">Eliminar</button><button class="close" id="close-panel"');
 }
 if(mode==='movil'){
  await page.route('https://gestark.test/movil.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await page.goto('https://gestark.test/movil.html');
 }
 await page.setContent(html,{waitUntil:'domcontentloaded'});await page.addStyleTag({content:css});
 await page.addStyleTag({content:read('gestark-apariencia.css')});
 await page.evaluate(t=>document.documentElement.dataset.gsTheme=t,(width===320||width===1440)?'dark':'light');
 if(width===320||width===1440){
  check(await page.locator('.top .brand').evaluate(el=>getComputedStyle(el).color===getComputedStyle(el.closest('header')).color),'contraste de cabecera');
 }
 await page.addScriptTag({content:advance+`\nlet ready=true,blocked=false,epoch=1,actor={uid:'test',username:'CIBC'},known=new Map();const MOBILE=${mode==='movil'};\nconst cleanCase=x=>structuredClone(x),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);\nwindow.testClipboard=[];window.testFlushes=0;window.failFlush=false;window.deferFlush=false;window.resolveFlush=null;copy=async v=>window.testClipboard.push(v);\nasync function flush(){window.testFlushes++;if(window.deferFlush){await new Promise(r=>window.resolveFlush=r);window.deferFlush=false;}if(window.failFlush)throw Error('fallo prueba');for(const c of cases)known.set(String(c.id),{data:cleanCase(c)});}\ncases=${JSON.stringify(cases)};known=new Map(cases.map(c=>[String(c.id),{data:cleanCase(c)}]));document.querySelector('.shell').inert=false;document.querySelector('.shell').style.visibility='visible';renderList();`});
 await page.addScriptTag({content:js});
 if(mode==='oficina'||mode==='movil'){
  await page.addStyleTag({content:read('gestark-apertura.css')});
  await page.evaluate(()=>document.documentElement.classList.add('gestark-unlocked'));
 }
 const ids=()=>page.locator('#list button.case').evaluateAll(els=>els.map(el=>Number(el.dataset.id)));
 eq(await ids(),[12,14,11,13,16],mode+' priority');
 await page.locator('#query').fill('redestinacion 700.000.012');
 eq(await ids(),[12],mode+' búsqueda compuesta sin tildes');
 await page.locator('#query').press('Enter');eq(await page.evaluate(()=>selected),12,mode+' entrada directa');
 await page.evaluate(()=>{closePanel();$('query').value='';renderList()});
 if(mode==='movil'){
  const filters=page.locator('#mobile-filters'),apply=page.locator('#mobile-sheet .primary');
  const layout=await page.evaluate(()=>({
   overflow:['.heading','.tools','#statbar','#list','.top'].filter(s=>{const el=document.querySelector(s);return el.scrollWidth>el.clientWidth+2}),
   cards:[...$('list').querySelectorAll('.case')].filter(el=>el.getBoundingClientRect().bottom<=$('list').getBoundingClientRect().bottom+1).length,
   search:$('query').clientWidth, start:$('list').getBoundingClientRect().top
  }));
  console.log('Móvil '+width+' '+JSON.stringify(layout));
  eq(layout.overflow,[],'bandeja sin desbordes');
  check(layout.cards>=4&&layout.search>=175,'espacio útil');
  eq(await page.locator('#dock75 button').count(),5,'cinco accesos');
  check(await page.locator('#dock75 button').evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1&&n.clientWidth>=44)),'barra sin recortes');
  await page.locator('#m-more').click();check(await page.locator('.gs-trash-open').isVisible(),'papelera accesible');
  check(await page.locator('#cancel75').isVisible(),'por anular');
  await page.locator('#more75 header button').click();
  await page.locator('#m-track').click();
  eq(await page.locator('#orders75 a').count(),6,'pendientes y reemplazo');
  const newer=page.locator('#orders75 a').filter({hasText:'Nueva'});
  eq(await newer.getAttribute('href'),'https://starken.cl/seguimiento?codigo=700000113','seguimiento nueva OF');
  eq(await newer.getAttribute('target'),'_blank','apertura externa');
  await page.evaluate(()=>{
   window.originalOpen=window.open;window.open=url=>window.lastTracking=url;
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia(){}}});
   window.Html5Qrcode=class{async start(a,b,decode){setTimeout(()=>decode('700000012'),50)}async stop(){}clear(){}};
  });
  await page.locator('#of75').fill('123');await page.locator('#lookup75 .primary').click();
  eq(await page.evaluate(()=>window.lastTracking),undefined,'OF inválida bloqueada');
  await page.locator('[data-scan-of="of75"]').click();
  await page.locator('#of-scan-use').click({timeout:4500});
  eq(await page.locator('#of75').inputValue(),'700000012','escáner simulado');
  await page.locator('#lookup75 .primary').click();
  eq(await page.evaluate(()=>window.lastTracking),'https://starken.cl/seguimiento?codigo=700000012','consulta manual');
  await page.evaluate(()=>window.open=window.originalOpen);
  await page.locator('#track75 header button').click();await page.locator('#m-track').click();
  eq(await page.locator('#recent75 a').count(),1,'recientes');
  await page.locator('#track75 header button').click();
  eq(await ids(),[12,14,11,13,16],'bandeja conservada');

  await filters.click();await page.locator('#mf-client').fill('REEMPLÁZO');await page.locator('#mf-ticket').selectOption('yes');
  await page.locator('#mf-age').selectOption('recent');await apply.click();eq(await ids(),[13],'cliente + ticket + antigüedad');
  await filters.click();await page.locator('#mf-clear').click();await page.locator('#mobile-sheet-close').click();eq(await ids(),[13],'descarta cambios');
  await filters.click();await page.locator('#mf-clear').click();await page.locator('#mf-type').selectOption('Reemplazo de orden');await apply.click();
  eq(await page.locator('#statbar .stat b').allTextContents(),['2','1','0','1'],'contadores filtrados');
 }else await page.locator('#requirement-filter').selectOption('Reemplazo de orden');
 eq(await ids(),[14,13],mode+' filtro tipo');
 await page.evaluate(()=>{$('filter').value='0';renderList()});eq(await ids(),[14],mode+' filtro combinado');
 await page.evaluate(()=>{$('filter').value='all';renderList()});
 await page.locator('#list button[data-id="14"]').click();eq(await page.evaluate(()=>selected),14,mode+' selección');
 if(mode==='oficina'&&width===1440){
  await page.locator('#stepper [data-step="1"]').click();
  const ticket=page.locator('#ticket');
  await ticket.fill('BORRADOR-42');
  await page.evaluate(()=>{window.ticketBeforeResize=$('ticket')});
  for(const w of [512,1440]){
   await page.setViewportSize({width:w,height:820});
   await page.waitForFunction(w=>document.querySelector('.shell').classList.contains('gs-split')===(w===512),w);
   eq(await page.evaluate(()=>[selected,stage,$('ticket')===window.ticketBeforeResize,$('ticket').value,$('requirement-filter').value]),[14,1,true,'BORRADOR-42','Reemplazo de orden'],'mantiene borrador y filtro '+w);
  }
  await ticket.fill('');
  await page.locator('#stepper [data-step="0"]').click();
 }
 const next=page.locator('[data-exp-dir="1"]'),prev=page.locator('[data-exp-dir="-1"]');check(await prev.isDisabled(),'anterior inicio');check(await next.isEnabled(),'siguiente disponible');
 if(mode==='movil'){
  const inbox=()=>page.waitForFunction(()=>selected===null&&!$('workspace').classList.contains('open'),null,{timeout:4000});
  const open14=()=>page.locator('#list button[data-id="14"]').click();
  const depth=await page.evaluate(()=>history.length);
  await next.click();await page.waitForFunction(()=>selected===13);
  eq(await page.evaluate(()=>history.length),depth,'sin pasos entre expedientes');
  await page.goBack();await inbox();
  eq(await ids(),[14,13],'volver nativo conserva filtro y bandeja');
  await open14();await page.evaluate(()=>window.failFlush=true);
  await page.goBack();await page.waitForFunction(()=>history.state?.gsMobileDetail,null,{timeout:4000});
  eq(await page.evaluate(()=>selected),14,'volver con error conserva expediente');
  await page.evaluate(()=>window.failFlush=false);
  await page.goBack();await inbox();await open14();
  await page.locator('#close-panel').click();await inbox();
  await page.waitForFunction(()=>!history.state?.gsMobileDetail,null,{timeout:4000});
  await open14();eq(await page.evaluate(()=>history.length),depth,'cerrar y reabrir no acumula pasos');
  const swipe=(target,x,y)=>page.evaluate(([target,x,y])=>{
   const node=document.querySelector(target);
   for(const [event,clientX,clientY] of [['touchstart',150,250],['touchend',x,y]]){
    const point={clientX,clientY},ev=new Event(event,{bubbles:true});
    Object.assign(ev,{touches:event==='touchstart'?[point]:[],changedTouches:[point]});node.dispatchEvent(ev);
   }
  },[target,x,y]);
  await swipe('#detail-title p',45,460);await swipe('#close-panel',45,250);eq(await page.evaluate(()=>selected),14,'ignora vertical y controles');
  await swipe('#detail-title p',40,250);await page.waitForFunction(()=>selected===13,null,{timeout:3000});
  const size=await page.locator('#detail-scroll').evaluate(el=>({
   width:el.clientWidth,scroll:el.scrollWidth,
   outside:[...el.querySelectorAll('*')].filter(n=>n.getBoundingClientRect().right>el.getBoundingClientRect().right+2).slice(0,6).map(n=>[n.tagName,n.className,n.offsetWidth])
  }));
  check(size.scroll<=size.width+2,'expediente sin desborde '+JSON.stringify(size));
  await swipe('#detail-title p',260,250);await page.waitForFunction(()=>selected===14,null,{timeout:3000});
 }
 // No cambia hasta que termine guardado confirmado; luego respeta solo filas visibles.
 await page.evaluate(()=>window.deferFlush=true);await next.click();await page.waitForFunction(()=>typeof window.resolveFlush==='function');eq(await page.evaluate(()=>selected),14,'espera guardado');await page.evaluate(()=>window.resolveFlush());await page.waitForFunction(()=>selected===13);eq(await page.locator('.gs-exp-position').textContent(),'2 / 2','posición');check(await next.isDisabled(),'fin');
 if(mode==='oficina'&&width===1440){
  // Simula los controles que incorporan sincronización y NOVA tras el acceso.
  await page.evaluate(()=>{
   const heading=document.querySelector('.heading');
   heading.firstElementChild.insertAdjacentHTML('beforeend','<button class="go-count">Por anular <b>6</b></button>');
   heading.insertAdjacentHTML('afterend','<aside class="gn64-card gn64-office"><div class="gn64-avatar">✦</div><div class="gn64-copy">Consejo de prueba</div></aside>');
   document.querySelector('.top-right').insertAdjacentHTML('afterbegin','<a class="gs-home">Móvil</a><a class="gs-home">← Inicio</a><span class="gs-sync">Guardado</span>');
   $('close-panel').before(Object.assign(document.createElement('button'),{className:'gs-trash-delete',textContent:'Eliminar'}));
   $('close-panel').textContent='×';$('close-panel').style.cssText='min-height:44px;min-width:44px';
   window.originalDetail=$('stage-root').firstElementChild;
  });
  await page.addStyleTag({content:'.gn64-card{display:flex;align-items:center;min-height:44px;padding:5px 10px}.gn64-avatar{width:47px;height:43px;flex:none}.gn64-copy{display:flex}.go-count{display:flex;gap:6px}.gs-trash-delete{padding:6px 10px}'});
  await page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await Promise.all(document.getAnimations().filter(a=>a.constructor.name==='CSSTransition').map(a=>a.finished.catch(()=>{})))});
  const wide=await page.locator('#detail-scroll').evaluate(e=>e.clientHeight);
  const state=await page.evaluate(()=>[selected,stage,window.testFlushes]);
  for(const [w,h] of [[1024,870],[850,760],[720,820],[640,730],[512,540],[390,780],[360,740]]){
   await page.setViewportSize({width:w,height:h});
   await page.waitForFunction(()=>document.querySelector('.shell.gs-split'));
   await page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await Promise.all(document.getAnimations().filter(a=>a.constructor.name==='CSSTransition').map(a=>a.finished.catch(()=>{})))});
   const m=await page.evaluate(()=>{
    const rect=e=>e.getBoundingClientRect(),detail=rect($('detail')),scroll=rect($('detail-scroll'));
    const bad=[...document.querySelectorAll('.detail-head button:not([hidden]),.stepper .step,.go-count,#new-case,.gs-nova-disclosure,.gs-drawer-toggle')].filter(e=>{
     const r=rect(e);return !r.width||r.x<0||r.right>innerWidth+1||r.bottom>innerHeight||e.scrollWidth>e.clientWidth+2||e.closest('.detail')&&(r.x<detail.left-1||r.right>detail.right+1);
    }).map(e=>e.className);
    return {bad,height:Math.round(scroll.height),top:Math.round(scroll.top),same:window.originalDetail===$('stage-root').firstElementChild,overflow:document.documentElement.scrollWidth-innerWidth};
   });
   console.log('Oficina dividida',w,h,JSON.stringify(m));
   eq(m.bad,[],'controles dentro de la ventana '+w);check(m.overflow<=1&&m.same,'sin redibujar '+w);check(m.top+m.height<=h+1&&m.height>h*.45,'espacio para etapa '+w);
   eq(await page.evaluate(()=>[selected,stage,window.testFlushes]),state,'conserva etapa sin guardar '+w);
   if(w===1024||w===640||w===360){
    const toggle=page.locator('.gs-drawer-toggle'),inbox=page.locator('#office-inbox');
    const before=await page.locator('#detail-scroll').boundingBox();
    await toggle.click();await page.waitForFunction(()=>document.querySelector('.shell.gs-drawer-open'));
    eq(await toggle.getAttribute('aria-expanded'),'true','bandeja abierta');
    eq(await page.locator('#office-inbox').evaluate(e=>[e.inert,$('detail').inert]),[false,true],'foco del panel');
    await page.locator('#query').waitFor({state:'visible',timeout:3500});await page.locator('#statbar').waitFor({state:'visible',timeout:3500});
    await page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await Promise.all(document.getAnimations().filter(a=>a.constructor.name==='CSSTransition').map(a=>a.finished.catch(()=>{})))});
    eq(await ids(),[14,13],'lista filtrada real');
    eq(await page.locator('#detail-scroll').boundingBox(),before,'expediente no cambia de tamaño');
    check(await inbox.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.width>=250&&$('list').clientHeight>100}),'bandeja cabe y lista útil');
    await page.locator('#query').fill('700000014');eq(await ids(),[14],'búsqueda dentro de bandeja');
    await page.keyboard.press('Escape');eq(await toggle.getAttribute('aria-expanded'),'false','Escape cierra');
    eq(await page.evaluate(()=>[selected,stage,window.testFlushes]),state,'cerrar no guarda ni pierde etapa');
    await toggle.click();await page.locator('#query').fill('');
    await page.evaluate(()=>window.failFlush=true);
    await page.locator('#list [data-id="14"]').click();await page.waitForFunction(()=>!finalizing);
    eq(await page.evaluate(()=>selected),13,'error de guardado no cambia expediente');
    eq(await toggle.getAttribute('aria-expanded'),'true','error deja bandeja abierta');
    await page.evaluate(()=>window.failFlush=false);state[2]++;
    await page.locator('.gs-drawer-head button').click();
    eq(await page.locator('#office-inbox').evaluate(e=>[e.inert,$('detail').inert]),[true,false],'foco devuelto');
   }
   if(w===640){
    const toggle=page.locator('.gs-nova-disclosure');await toggle.click();eq(await toggle.getAttribute('aria-expanded'),'true','abre NOVA');check(await page.locator('.gn64-copy').evaluate(e=>e.clientWidth>100),'consejo legible');await toggle.click();
    await page.locator('#detail-title .gs-exp-copy').first().click();eq(await page.evaluate(()=>testClipboard.at(-1)),'700000013','copiar en compacto');
   }
  }
  await page.setViewportSize({width:850,height:760});
  await page.locator('.gs-drawer-toggle').click();
  await page.evaluate(()=>{window.deferFlush=true;window.resolveFlush=null});
  await page.locator('#list [data-id="14"]').click();await page.waitForFunction(()=>typeof window.resolveFlush==='function');
  eq(await page.evaluate(()=>selected),13,'selección desde bandeja espera guardado');
  await page.evaluate(()=>window.resolveFlush());await page.waitForFunction(()=>selected===14);
  eq(await page.locator('.gs-drawer-toggle').getAttribute('aria-expanded'),'false','selección confirmada oculta bandeja');
  await page.locator('[data-exp-dir="1"]').click();await page.waitForFunction(()=>selected===13);
  await page.locator('.gs-drawer-toggle').click();
  await page.setViewportSize({width:1440,height:820});await page.waitForFunction(()=>!document.querySelector('.shell.gs-split'));
  check(!await page.locator('.gs-drawer-toggle').isVisible(),'botón oculto en pantalla completa');
  eq(await page.locator('#office-inbox').evaluate(e=>[e.inert,$('detail').inert]),[false,false],'bandeja completa restaurada');

  await page.waitForFunction(expected=>Math.abs(document.getElementById('detail-scroll').clientHeight-expected)<=1,wide,{timeout:4000});
  check(await page.locator('#detail-scroll').evaluate((e,expected)=>Math.abs(e.clientHeight-expected)<=1,wide),'regresa al tamaño normal');
  check(await page.locator('#page-title').isVisible(),'título restaurado');
  await page.evaluate(()=>{document.querySelector('.gn64-office').remove();document.querySelector('.gs-trash-delete').remove()});
 }
 const header=page.locator('#detail-title');eq(await header.locator('.gs-exp-copy').count(),2,'dos OF copiables en expediente');eq(await page.locator('#list .gs-exp-copy').count(),0,'sin copia en bandeja');check(await header.locator('.subof').isVisible(),'mini tarjeta original conservada');
 await header.getByRole('button',{name:'Copiar OF original',exact:true}).click();await header.getByRole('button',{name:'Copiar nueva OF',exact:true}).click();eq(await page.evaluate(()=>window.testClipboard.slice(-2)),['700000013','700000113'],'solo número');
 const summary=page.locator('.gs-exp-followup');check(await summary.isVisible(),'resumen Por cerrar');check((await summary.textContent()).includes('TD-13'),'ticket real');await summary.getByRole('button',{name:'Copiar ticket',exact:true}).click();eq(await page.evaluate(()=>window.testClipboard.at(-1)),'TD-13','copia ticket');await summary.getByRole('button',{name:'Copiar correo de insistencia',exact:true}).click();check((await page.evaluate(()=>window.testClipboard.at(-1))).includes('Nueva OF: 700000113'),'copia insistencia');check((await page.evaluate(()=>window.testClipboard.at(-1))).includes('Ticket Topdesk: TD-13'),'copia ticket correo');
 // El teclado no captura flechas en un modal o selector; sí en el expediente.
 await header.getByRole('button',{name:'Editar descripción',exact:true}).click();const dialog=page.locator('#gs-exp-description-dialog');check(await dialog.isVisible(),'edición accesible');const area=dialog.locator('textarea');await area.fill('Descripción corregida');await area.press('ArrowUp');eq(await page.evaluate(()=>selected),13,'flecha en textarea no navega');await dialog.getByRole('button',{name:'Guardar cambios',exact:true}).click();await dialog.waitFor({state:'hidden'});const updated=await page.evaluate(()=>structuredClone(cases.find(c=>c.id===13)));eq(updated.note,'Descripción corregida','guardado nota');eq(updated.history.length,1,'auditoría');eq(updated.history[0].actor,'CIBC','actor');check(updated.history[0].actions.includes('Descripción 13'),'nota anterior');eq(updated.state,2,'estado intacto');eq(updated.replacement,'700000113','OF intacta');
 await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('ArrowUp');await page.waitForFunction(()=>selected===14);eq(await page.locator('.gs-exp-followup').count(),0,'sin resumen en Registrado');
 await page.evaluate(()=>window.failFlush=true);await next.click();await page.waitForFunction(()=>!finalizing);eq(await page.evaluate(()=>selected),14,'no cambia con error de guardado');await page.evaluate(()=>window.failFlush=false);
 // Modal cancelado no escribe ni modifica datos.
 await header.getByRole('button',{name:'Editar descripción',exact:true}).click();await area.fill('Descartada');await dialog.getByRole('button',{name:'Cerrar ventana',exact:true}).click();eq(await page.evaluate(()=>cases.find(c=>c.id===14).note),'Descripción 14','cancelar sin modificación');
 await page.evaluate(()=>{closePanel();$('requirement-filter').value='all';renderList();selectCase(16);});check(await header.getByRole('button',{name:/Editar descripción/}).isDisabled(),'Noah protegido');
 // En pantallas estrechas se mantienen visibles y sin desbordes los nuevos controles.
 const fit=await page.evaluate(()=>{const h=document.querySelector('html[data-gs-page=movil] .detail-head')||document.getElementById('detail-title');return {width:h.clientWidth,scroll:h.scrollWidth,viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth};});check(fit.scroll<=fit.width+2,mode+' título sin desbordar '+JSON.stringify(fit));check(fit.document<=fit.viewport+2,mode+' viewport sin desbordar');
 if(process.env.GESTARK_SCREENSHOTS)await page.screenshot({path:process.env.GESTARK_SCREENSHOTS+'/'+mode+'-'+width+'.png'});
 await page.evaluate(()=>showView('finished'));eq(await page.locator('#requirement-filter').inputValue(),'all','reset filtro en vista');await page.locator('#list button[data-id="15"]').click();eq(await header.getByRole('button',{name:/Editar descripción/}).count(),0,'historial protegido');eq(await page.locator('.gs-exp-followup').count(),0,'historial sin insistencia');eq(errors,[],mode+' sin errores JS');console.log('OK '+engineName+' '+mode+' '+width+'px');
 }finally{await page.close();}
 }
 await (await import("./test-gestark-lite.mjs")).testLite(browser);
 }finally{await browser.close();}}
console.log('OK '+checks+' comprobaciones visuales y de interacción sin Firebase real.');
