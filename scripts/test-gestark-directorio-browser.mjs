// Chromium y WebKit: contactos inventados, sin acceso a Firestore ni aplicaciones de comunicación.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('directorio-clientes.js');
const anchor="if(document.readyState==='loading')";
assert.ok(source.includes(anchor));
const fixture=source.replace(anchor,`window.directoryFixture={set(list){contacts=list.map((c,i)=>normalizeContact(c,String(i)));user={uid:'fixture',provider:'firebase',role:'user'};loaded=true;serverReady=true;render()},destination:contactDestination};
`+anchor);
const synthetic=[{nombre:'Cliente ficticio A',telefono:'+56 9 1234 5678',rut:'00.000.000-0'},{nombre:'Cliente ficticio B',telefono:'9 8765 4321',facturacion:{razonSocial:'Prueba factura',giro:'Prueba'}},{nombre:'Teléfono incompleto',telefono:'12345678'},{nombre:'Teléfono inválido',telefono:'https://example.invalid/912345678'}];
const origin='https://directorio.invalid/';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:390,height:820},colorScheme:'light'});page.setDefaultTimeout(4500);
  const errors=[],outside=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),name=url.pathname.slice(1);
   if(url.origin+'/'!==origin){outside.push(url.origin);return r.abort()}
   if(name==='directorio-clientes.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:read(name).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<script[^>]*\/>/gi,'')});
   if(name==='gestark-apariencia.css')return r.fulfill({contentType:'text/css',body:read(name)});
   return r.abort()
  });
  await page.goto(origin+'directorio-clientes.html');
  await page.evaluate(()=>{document.documentElement.classList.add('gestark-unlocked');document.documentElement.dataset.gsTheme='light';window.openedDestinations=[];document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a&&(/^(tel:|https:\/\/wa\.me\/)/.test(a.href))){e.preventDefault();window.openedDestinations.push({href:a.href,target:a.target,rel:a.rel})}},true)});
  await page.addScriptTag({content:fixture});
  await page.evaluate(data=>window.directoryFixture.set(data),synthetic);
  const dialog=page.locator('#communication-dialog'),confirm=page.locator('#communication-confirm'),cancel=page.locator('#communication-cancel');
  const opened=()=>page.evaluate(()=>window.openedDestinations);
  assert.equal(await page.locator('#list a[href]').count(),0);
  assert.equal(await page.locator('[data-communicate]').count(),4);
  for(const value of ['', '12345678','09 12345678','123456789','+56 9 12345678 ext 1','+56 9 123456789','+56 2 12345678','https://example.invalid/912345678']){
   assert.equal(await page.evaluate(v=>window.directoryFixture.destination(v),value),null,value);
  }
  for(const value of ['+56 9 1234 5678','56912345678','0056912345678','912345678']){
   assert.equal((await page.evaluate(v=>window.directoryFixture.destination(v),value)).digits,'56912345678');
  }
  const whatsapp=page.getByRole('button',{name:'WhatsApp · Cliente ficticio A',exact:true}),call=page.getByRole('button',{name:'Llamar · Cliente ficticio A',exact:true});
  await whatsapp.click();await dialog.waitFor();assert.equal(await page.locator('#communication-name').innerText(),'Cliente ficticio A');assert.equal(await page.locator('#communication-phone').innerText(),'+56 9 1234 5678');assert.equal(await page.evaluate(()=>document.activeElement.id),'communication-cancel');assert.deepEqual(await opened(),[]);
  await cancel.click();assert.equal(await dialog.isVisible(),false);assert.deepEqual(await opened(),[]);
  await call.click();await page.keyboard.press('Escape');assert.equal(await dialog.isVisible(),false);assert.deepEqual(await opened(),[]);
  await whatsapp.click();await confirm.click();
  assert.deepEqual(await opened(),[{href:'https://wa.me/56912345678',target:'_blank',rel:'noopener noreferrer'}]);
  assert.equal(await dialog.isVisible(),false);
  await call.click();await confirm.click();
  assert.equal((await opened())[1].href,'tel:+56912345678');
  // Si cambia el número mientras el diálogo está abierto, se exige volver a seleccionar.
  await whatsapp.click();await page.evaluate(data=>window.directoryFixture.set(data),[{...synthetic[0],telefono:'+56 9 1111 2222'},...synthetic.slice(1)]);
  await confirm.click();assert.match(await page.locator('#communication-error').innerText(),/contacto cambió/);assert.equal((await opened()).length,2);
  await cancel.click();await page.evaluate(data=>window.directoryFixture.set(data),synthetic);
  for(const width of [320,390,650,760,820,1280]){
   await page.setViewportSize({width,height:820});
   for(const theme of ['light','dark']){
    await page.evaluate(t=>document.documentElement.dataset.gsTheme=t,theme);
    const layout=await page.evaluate(()=>({fits:document.documentElement.scrollWidth<=innerWidth,buttons:[...document.querySelectorAll('.communication-button')].every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44&&r.right<=innerWidth+1}),entries:[...document.querySelectorAll('.entry')].every(row=>row.scrollWidth<=row.clientWidth+1)}));
    assert.deepEqual(layout,{fits:true,buttons:true,entries:true},JSON.stringify([width,theme,layout]));
   }
  }
  await page.setViewportSize({width:390,height:820});
  await page.locator('.invoice-toggle').click();assert.ok(await page.locator('.invoice-details').isVisible());
  await page.locator('.invoice-toggle').click();
  await page.fill('#filter','incompleto');await page.waitForFunction(()=>document.querySelectorAll('#list .entry').length===1);assert.equal(await page.locator('.entry').count(),1);assert.equal(await page.locator('[data-communicate]').count(),0);
  await page.fill('#filter','');await whatsapp.click();
  await page.evaluate(()=>document.dispatchEvent(new Event('gestark:sessionlost')));
  assert.equal(await dialog.isVisible(),false);assert.deepEqual(await outside,[]);assert.deepEqual(errors,[]);
  console.log('OK Directorio',engine.name(),'confirmación, cancelación, formato, cambios, sesión, tamaños y temas');
 }finally{await browser.close()}
}
