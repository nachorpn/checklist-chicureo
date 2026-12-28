import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const origin='https://jornada.invalid/';
const pages=['gestark-app','gestark-inicio','checklist','calendario','directorio-clientes','cobranza','entregas-clientes','entregas-contingentes','admin','repositorio','escaner','clientes/modachic/portal','mis-viajes/index','gestark-analytics','gestark-gestiones/oficina','gestark-gestiones/movil','index','notas-transferencias','traslados','gestark-rapido'];
const assets=['gestark-apariencia.js','gestark-apariencia.css','gestark-apertura.css','gestark-jornada.css','gestark-jornada.js','icon-192.png','identidad/v73/compacto.svg','identidad/v73/compacto-oscuro.svg','identidad/v73/oscuro.svg','identidad/v73/apertura-oscura.svg','identidad/v73/oficina.svg','identidad/v73/micro-oscuro.svg','identidad/v73/micro.svg','identidad/v73/apertura.svg','identidad/v73/gestark.svg','nova-arkon/firma-vector-v62b.svg'];
function fixture(file){
 const raw=read(file);
 let html=raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,s=>s.startsWith('<script id="gs-tab-motion">')||/^<script src="(?:\.\.\/|\.\/)+(gestark-apariencia|gestark-jornada)\.js/.test(s)?s:'');
 html=html.replace(/\sinert(?=[ >])/g,'').replace('<html ','<html class="gestark-unlocked" ').replace('class="gestark-v37-home"','');
 if(file==='gestark-app.html'){
  html=html.replace('data-src="./gestark-inicio.html','src="./gestark-inicio.html').replace('id="native-header"','id="native-header" class="visible"').replace('id="native-tabs"','id="native-tabs" class="visible"').replace('id="person-label">','id="person-label">Equipo Chicureo');
 }
 if(file==='gestark-inicio.html'){
  html=html.replace('class="gestark-unlocked"','class="gestark-unlocked gestark-v37-home"');
  html=html.replace('<div class="day-layout">','<aside class="gn64-card"><span class="gn64-message">Hay dos órdenes por anular antes de las 17:00.</span></aside><div class="day-layout">');
  html=html.replace('id="ga-open" hidden','id="ga-open"');
 }
 return html
}
function ratio(a,b){
 const l=x=>x.match(/[\d.]+/g).slice(0,3).map(t=>Number(t)/255).map(t=>t<=.04045?t/12.92:((t+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 return (Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05)
}
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
 const p=await browser.newPage({viewport:{width:390,height:820},colorScheme:'light'});
 p.setDefaultTimeout(4500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.context().route('**/*',r=>{
  const url=new URL(r.request().url()),file=url.pathname.slice(1);
  if(url.origin+'/'!==origin)return r.abort();
  if(pages.some(x=>x+'.html'===file))return r.fulfill({contentType:'text/html; charset=utf-8',body:fixture(file)});
  if(assets.includes(file))return r.fulfill({contentType:({'js':'text/javascript','css':'text/css','png':'image/png','svg':'image/svg+xml'})[file.split('.').pop()],body:readFileSync(new URL('../'+file,import.meta.url))});
  return r.abort()
 });
 await p.goto(origin+'gestark-app.html');
 const selectTab=key=>p.locator('#native-tabs').evaluate((bar,key)=>{
   for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-selected',String(b.dataset.tab===key));
 },key);
 const aligned=()=>p.waitForFunction(()=>{
   const b=document.querySelector('#native-tabs');
   const a=b.querySelector('[aria-selected=true] svg').getBoundingClientRect(),t=b.querySelector('.tab-glide').getBoundingClientRect();
   return Math.abs(a.left+a.width/2-t.left-t.width/2)<1&&Math.abs(a.top+a.height/2-t.top-t.height/2)<1;
 });
 await aligned();
 await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-gs-quiet'));
 await selectTab('checklist');
 await p.waitForFunction(()=>document.querySelector('.tab-glide').getAnimations().some(a=>a.transitionProperty==='transform'));
 await selectTab('clients');await aligned();
 await selectTab('more');await selectTab('transfers');await aligned();
 assert.equal(await p.locator('#native-tabs').getAttribute('data-tone'),'gold');
 await p.emulateMedia({reducedMotion:'reduce'});
 await selectTab('more');await aligned();
 assert.equal(await p.locator('#native-tabs').getAttribute('data-tone'),'blue');
 assert.equal(await p.locator('.tab-glide').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 await p.setViewportSize({width:320,height:740});await aligned();
 await p.setViewportSize({width:390,height:820});await selectTab('home');await aligned();
 await p.emulateMedia({reducedMotion:'no-preference'});
 const home=p.frameLocator('#frame-home'),heading=home.locator('h1');
 await heading.waitFor();
 assert.deepEqual(await home.locator('.gs37-ops > :is(a,button)').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))),['Nueva gestión','Directorio','Gestiones']);
 assert.equal(await home.locator('.day-side .gs37-tools #go-home-sale').count(),1);
 assert.equal(await home.locator('.day-side [data-home-action=directorio]').count(),0);

 // Simular detección de iOS instalado sin contactar Firebase ni recargar registros.
 const header=p.locator('#native-header');
 const oldTop=await header.locator('.header-brand').evaluate(n=>n.getBoundingClientRect().top);
 await p.locator('html').evaluate(root=>root.classList.add('gs-ios-installed'));
 assert.equal(await header.evaluate(n=>getComputedStyle(n).paddingTop),'26px');
 assert.ok(await header.locator('.header-brand').evaluate(n=>n.getBoundingClientRect().top)>=oldTop+20);
 assert.ok(await header.evaluate(n=>getComputedStyle(n).filter==='none'&&n.getBoundingClientRect().bottom<=document.getElementById('app-body').getBoundingClientRect().top+1));
 await p.setViewportSize({width:820,height:390});
 assert.equal(await header.evaluate(n=>getComputedStyle(n).paddingTop),'0px');
 await p.setViewportSize({width:390,height:820});
 await p.locator('html').evaluate(root=>root.classList.remove('gs-ios-installed'));
 const iconWiring=read('gestark-app.html').split("const iconDialog=$('gs-icon-update')")[1].split("$('install-help').addEventListener")[0];
 await p.addScriptTag({content:"(()=>{const $=id=>document.getElementById(id);const refreshApp=manual=>{window.iconRefreshManual=manual};const iconDialog=$('gs-icon-update')"+iconWiring+"})()"});
 await p.locator('#update-icon').evaluate(n=>n.click());
 await p.locator('#gs-icon-update[open]').waitFor();
 assert.ok(await p.locator('#gs-icon-guide').innerText());
 await p.locator('#gs-icon-refresh').click();
 assert.ok(await p.evaluate(()=>window.iconRefreshManual===true));
 assert.equal(await p.locator('#gs-icon-update[open]').count(),0);
 await p.locator('#native-header img').evaluate(img=>img.decode());
 assert.ok(await p.locator('#native-header img').evaluate(img=>img.naturalWidth>0&&img.src.endsWith('/identidad/v73/compacto.svg?v=73a')));
 const load=async()=>home.locator('#gs37-home').evaluate(h=>{
  const d=h.ownerDocument;
  for(const [id,value] of Object.entries({'gs37-date':'20 de diciembre','gs37-month':'diciembre','go-home-count':'2','gs37-pending':'16','go-month-sale':'$ 38.192.500','go-month-goal':'Meta $ 60.000.000','go-month-pct':'63,7%'}))d.getElementById(id).textContent=value;
  d.getElementById('go-progress-bar').style.width='63.7%';
 });
 const authRules=read('gestark-auth.js').split('style.textContent = `')[1].split('`;document.head.append(style)')[0];
 await home.locator('html').evaluate((root,css)=>{
  const d=root.ownerDocument,style=d.createElement('style');style.textContent=css;d.head.append(style);
  root.classList.add('gs-deny-ventas','gs-deny-gestiones','gs-deny-entregas','gs-deny-directorio');
 },authRules);
 for(const selector of ['#go-sales-banner','#go-home-sale','.new-operation','#go-home-cancel','[data-home-action=pending-roster]','[data-home-action=directorio]']){
  assert.ok(await home.locator(selector).isHidden(),selector)
 }
 await home.locator('html').evaluate(root=>{
  root.classList.remove('gs-deny-ventas','gs-deny-gestiones','gs-deny-entregas','gs-deny-directorio');root.classList.add('gestark-practicante')
 });
 assert.ok(await home.locator('.new-operation').isHidden());
 await home.locator('html').evaluate(root=>root.classList.remove('gestark-practicante'));
 assert.equal(await home.locator('#go-home-cancel').getAttribute('data-queue'),'waiting');
 await home.locator('#go-home-count').evaluate(el=>el.textContent='0');
 assert.equal(await home.locator('#go-home-cancel').getAttribute('data-queue'),'empty');
 await load();
 assert.equal(await home.locator('#go-home-cancel').getAttribute('data-queue'),'pending');
 assert.equal(await p.locator('html').getAttribute('data-gs-theme'),'light');
 assert.equal(await home.locator('.new-operation').getAttribute('href'),'./gestark-gestiones/movil.html?nueva=1');
 const trigger=p.locator('#native-header [data-gs-appearance]');
 await trigger.click();
 await p.getByLabel('Oscuro',{exact:true}).check();
 await p.getByLabel('Reducir movimiento').check();
 await home.locator('html[data-gs-theme=dark][data-gs-quiet]').waitFor({state:'attached'});
 await p.locator('#native-header img').evaluate(i=>i.decode());
 assert.ok(await p.locator('#native-header img').evaluate(i=>i.naturalWidth>0&&i.src.endsWith('compacto-oscuro.svg?v=73a')));
 assert.equal(await p.locator('meta[name=theme-color]').getAttribute('content'),'#000000');
 assert.equal(await p.locator('link[data-gs-mark=micro]').getAttribute('href'),'./identidad/v73/micro-oscuro.svg?v=73a');
 for(const selector of ['body','#app-body','#native-header','#native-tabs']){
  assert.equal(await p.locator(selector).evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(0, 0, 0)',selector)
 }
 const colors=await home.locator('#gs37-home').evaluate(h=>{
  const css=q=>h.ownerDocument.defaultView.getComputedStyle(h.querySelector(q));
  return [css('#go-sales-banner').backgroundColor,css('#go-month-pct').color,css('.new-operation').backgroundColor,css('#go-home-count').color,css('#gs37-pending').color];
 });
 assert.deepEqual(colors,['rgb(18, 19, 21)','rgb(55, 239, 177)','rgb(33, 233, 168)','rgb(255, 189, 73)','rgb(55, 239, 177)']);
 await p.getByRole('button',{name:'Listo',exact:true}).click();
 assert.ok(await trigger.evaluate(b=>b===document.activeElement));
 await p.reload();await heading.waitFor();await load();
 assert.ok(await p.locator('html[data-gs-theme=dark][data-gs-quiet]').count());
 // Incluir los marcos que NOVA añade después de recibir los recuentos.
 const motionCSS=read('nova/gestark-motion-v65.js').split('style.textContent=`')[1].split('`;doc.head.append(style)')[0];
 await home.locator('.day-queue').evaluate((queue,css)=>{
  const d=queue.ownerDocument,style=d.createElement('style');style.textContent=css;d.head.append(style);
  for(const button of queue.querySelectorAll('button')){
   const hint=d.createElement('span');hint.className='gm65-operational-outline';hint.dataset.kind=button.id?'cancel':'delivery';button.append(hint);
  }
 },motionCSS);
 for(const width of [320,360,390,640,768,1280]){
  await p.setViewportSize({width,height:width<500?740:820});
  for(const mode of ['dark','light']){
   await trigger.click();await p.getByLabel(mode==='dark'?'Oscuro':'Claro',{exact:true}).check();await p.keyboard.press('Escape');
   await home.locator('html[data-gs-theme='+mode+']').waitFor({state:'attached'});
   const metrics=await home.locator('#gs37-home').evaluate(h=>{
    const d=h.ownerDocument,style=n=>d.defaultView.getComputedStyle(n);
    return [d.documentElement.scrollWidth<=d.defaultView.innerWidth+1,[...h.querySelectorAll('button,a,summary')].filter(n=>n.offsetHeight).every(n=>n.getBoundingClientRect().height>=44),
     ...['.day-queue strong','.gs37-date','.gs37-ops a','.gs37-tool','.gs37-tilesub'].map(q=>{
      const el=h.querySelector(q);let parent=el;while(parent.parentElement&&style(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement;
      return [style(el).color,style(parent).backgroundColor]
     })]
   });
   const rows=await home.locator('.day-queue button').evaluateAll(buttons=>buttons.map(button=>{
    const hint=button.querySelector('.gm65-operational-outline'),label=button.querySelector('strong'),counter=button.querySelector('[aria-live]');
    const css=node=>node.ownerDocument.defaultView.getComputedStyle(node);
    return {y:button.getBoundingClientRect().top,frame:css(hint).borderTopWidth,
     fits:[button,label,counter].every(el=>el.scrollWidth<=el.clientWidth+1),ink:css(counter).color};
   }));
   assert.equal(rows.length,2);
   assert.equal(rows[0].y===rows[1].y,width>=360,JSON.stringify([width,rows]));
   assert.ok(rows.every(r=>r.frame==='0px'&&r.fits),JSON.stringify([width,rows]));
   assert.notEqual(rows[0].ink,rows[1].ink);
   assert.ok(metrics[0]&&metrics[1],JSON.stringify([width,mode,metrics]));
   for(const pair of metrics.slice(2))assert.ok(ratio(...pair)>=4.5,JSON.stringify(pair));
  }
 }
 await home.locator('summary').click();assert.ok(await home.locator('[data-home-action=calendario]').isVisible());
 await home.locator('summary').press('Escape');assert.ok(await home.locator('[data-home-action=calendario]').isHidden());
 await trigger.click();await p.getByLabel('Automático').check();await p.getByLabel('Reducir movimiento').uncheck();await p.keyboard.press('Escape');
 await p.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
 await home.locator('html[data-gs-theme=dark][data-gs-quiet]').waitFor({state:'attached'});
 await p.setViewportSize({width:360,height:780});
 for(const name of pages.slice(2)){
  await p.goto(origin+name+'.html');
  assert.equal(await p.locator('html').getAttribute('data-gs-theme'),'dark',name);
  assert.ok(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme==='dark'),name);
  assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(0, 0, 0)',name);
  const logos=p.locator('img[data-gs-mark]');
  if(await logos.count()){
   const checkLogos=async dark=>logos.evaluateAll(async (images,dark)=>{
    await Promise.all(images.map(img=>img.decode()));
    return images.every(img=>img.naturalWidth>0&&img.src.includes('identidad/v73/')&&img.src.includes('oscur')===dark)
   },dark);
   assert.ok(await checkLogos(true),name+' nocturno');
   await p.emulateMedia({colorScheme:'light'});
   await p.locator('html[data-gs-theme=light]').waitFor({state:'attached'});
   assert.ok(await checkLogos(false),name+' claro');
   await p.emulateMedia({colorScheme:'dark'});
   await p.locator('html[data-gs-theme=dark]').waitFor({state:'attached'});
  }
  if(name==='checklist'||name==='calendario'){
   const js=read(name+'.html').split('<script>').find(s=>s.includes(name==='checklist'?'const tasks=[':'function chileNow()')).split('</script>')[0];
   await p.addScriptTag({content:js});
  }
  await p.emulateMedia({colorScheme:'light'});
  await p.locator('html[data-gs-theme=light]').waitFor({state:'attached'});
  await p.emulateMedia({colorScheme:'dark'});
 }
 assert.deepEqual(errors,[]);
 console.log('OK V73',engine.name(),'preferencias, persistencia, marcos, movimiento, contraste, tamaños y temas');
 }finally{await browser.close()}
}
