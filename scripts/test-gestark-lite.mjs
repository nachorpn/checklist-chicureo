import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const origin='https://nachorpn.github.io/checklist-chicureo/';
export const sdk=`
const user={uid:'lite-test',email:'test@example.invalid'};
const profile={active:true,username:'LITE',role:'user',name:'Prueba',deniedPermissions:window.denied||[]};
export function getApps(){return [{name:'[DEFAULT]'}]}
export function getAuth(){return {currentUser:user}}
export function getFirestore(){return {}}
export const doc=(_,name,id)=>({name,id}),collection=doc,query=x=>x,where=()=>0,orderBy=()=>0,limit=()=>0;
export function onAuthStateChanged(a,cb){queueMicrotask(()=>cb(user));return ()=>{}}
const metadata={fromCache:false,hasPendingWrites:false};
const member={metadata,data:()=>profile,exists:()=>true};
export async function getDocFromServer(){return member}
export async function getDocsFromServer(ref){
 if(ref.name==='gestark_directorio_clientes_v1'){
  window.directoryReads=(window.directoryReads||0)+1;
  if(window.denied?.includes('directorio'))throw Error('permission-denied');
  return {docs:[
   {data:()=>({nombre:'Modá Chic',nombreAlternativo:'Boutique elegante',telefono:'+56 9 12345678',rut:'12.345.678-5'})},
   {data:()=>({nombre:'Moda Sur',nombreAlternativo:'',telefono:'+56 9 11111111',rut:'11.111.111-1'})}
  ],metadata};
 }
 return {docs:window.repeatOF?[{data:()=>({data:{source:'normal',state:0}})}]:[],metadata}}
export const serverTimestamp=()=>1;
export const runTransaction=async(db,cb)=>cb({get:async()=>({exists:()=>false}),set:(ref,v)=>{window.saved={ref,v}}});
export function onSnapshot(ref,opts,cb){
 const docs=[];
 if(ref.name==='gestark_gestiones_v1')for(let n=1;n<=54;n++){
  const data={id:n,state:n===54?3:0,type:n===53?'Redestinación':'Sacar a reparto',name:'Prueba '+n,of:String(700000000+n),createdAt:Date.now()-n*600000};
  docs.push({id:String(n),data:()=>({revision:1,data})});
 }
 if(ref.name==='gestark_transfers_v1')for(const amount of [1200,3000])docs.push({id:String(amount),data:()=>({source:'manual',client:'Cliente prueba',amount,status:'no',date:'2026-12-01',createdAt:{seconds:1700000000,nanoseconds:amount},updatedAt:{seconds:1700000000,nanoseconds:amount}})});
 queueMicrotask(()=>cb(ref.name==='authorized_users'?member:{metadata,docs}));
 return ()=>{}
}`;
export async function testLite(browser){
 const page=await browser.newPage({viewport:{width:1024,height:768}});
 page.setDefaultTimeout(4500);
 const errors=[],loads=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  loads.push(url.pathname);
  if(url.hostname==='www.gstatic.com'&&url.pathname.includes('/firebasejs/'))return route.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:sdk});
  if(!url.href.startsWith(origin))return route.abort();
  let path=url.pathname.slice('/checklist-chicureo/'.length);
  if(path.endsWith('/'))path+='index.html';
  try{return route.fulfill({body:readFileSync(new URL('../'+path,import.meta.url)),contentType:path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':path.endsWith('.html')?'text/html; charset=utf-8':'image/svg+xml'})}catch{errors.push('Falta '+path);return route.abort()}
 });
 let step='inicio';
 try {
  await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.clip=v}}})});
  await page.goto(origin+'lite/');
  assert.ok(!loads.some(x=>x.includes('firebase')));
  const popupWait=page.waitForEvent('popup');
  await page.click('#float');
  const pop=await popupWait;
  await pop.waitForURL('**/notas-transferencias.html?panel=1');
  await pop.close();
  loads.length=0;
  await page.goto(origin+'lite/oficina.html');
  step='bandeja';
  await page.waitForSelector('#list .case');
  assert.equal(await page.locator('#list .case').count(),25);
  assert.ok(!loads.some(x=>/nova-|jade-pulse|notas-transferencias|gestark-apertura/.test(x)));
  const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await fit();
  await page.click('.lt-pages button:last-child');
  assert.equal(await page.locator('.case').first().getAttribute('data-id'),'26');
  await page.click('.lt-pages button:first-child');
  step='teclado';
  await page.click('.case[data-id="25"]');
  await page.waitForSelector('.gs-exp-nav');
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(()=>selected===26);
  await page.waitForSelector('.case[data-id="26"]',{state:'attached'});
  await fit();
  await page.click('.gs-drawer-toggle');
  await page.waitForSelector('.gs-drawer-open .inbox');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>closePanel());
  step='filtros';
  await page.selectOption('#requirement-filter','Redestinación');
  assert.equal(await page.locator('.case').count(),1);
  await page.click('#finished');
  await page.waitForSelector('.case[data-id="54"]');
  await page.click('#pending');
  await page.fill('#query','700000053');
  await page.waitForSelector('.case[data-id="53"]');
  await page.click('#new-case');
  await page.waitForSelector('#new-dialog[open]');
  assert.ok((await page.locator('#new-type').textContent()).includes('Encomienda mal entregada'));
  await page.click('#cancel-new');
  step='transferencias';
  await page.setViewportSize({width:396,height:610});
  await page.click('.lt-nav a');
  await page.waitForSelector('#entries .entry');
  await fit();
  assert.equal(await page.locator('#entries .entry').count(),2);
  await page.click('#copy-excel');
  await page.waitForFunction(()=>window.clip?.includes('TR-L'));
  const copied=await page.evaluate(()=>window.clip.split('\t'));
  assert.equal(copied.length,3);
  assert.equal(copied[0],'Cliente prueba');
  assert.equal(copied[2],'no');
  assert.match(copied[1],/^=1200\+N\("TR-L[A-F0-9]{24}"\)\+3000\+N\("TR-L[A-F0-9]{24}"\)$/);
  assert.equal(new Set(copied[1].match(/TR-L[A-F0-9]{24}/g)).size,2);
  assert.equal([...copied[1].matchAll(/(?:=|\+)([0-9]+)\+N/g)].reduce((sum,m)=>sum+Number(m[1]),0),4200);
  await page.locator('#entries summary').first().click();
  await page.getByText('Copiar fórmula J',{exact:true}).first().waitFor();
  assert.equal(await page.getByText('Verificar y retirar').count(),0);
  await fit();
  await page.locator('#entries summary').first().click();
  assert.ok(await page.isVisible('#manual-panel'));
  assert.deepEqual(errors,[]);
  step='predictor';
  await page.fill('#client','M');
  assert.equal(await page.evaluate(()=>window.directoryReads||0),0);
  await page.fill('#client','MODA');
  await page.locator('#lite-suggestions-payment [role=option]').first().waitFor();
  assert.equal(await page.locator('#lite-suggestions-payment [role=option]').count(),2);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#client'),'Modá Chic');
  assert.equal(await page.locator('#lite-suggestions-payment').isVisible(),false);
  await page.fill('#client','elegante');
  await page.locator('#lite-suggestions-payment [role=option]').click();
  assert.equal(await page.inputValue('#client'),'Modá Chic');
  await fit();
  step='alta';
  await page.fill('#client','Borrador');
  await page.fill('#amount','7600');
  await page.click('#quick-open');
  await page.fill('#quick-form [name=client]','elegante');
  await page.locator('#lite-suggestions-case [role=option]').click();
  assert.equal(await page.inputValue('#quick-form [name=client]'),'Modá Chic');
  assert.equal(await page.inputValue('#quick-form [name=phone]'),'+56 9 12345678');
  assert.equal(await page.inputValue('#quick-form [name=rut]'),'12.345.678-5');
  assert.equal(await page.evaluate(()=>window.directoryReads),1);
  await page.fill('#quick-form [name=client]','Cliente nuevo');
  assert.equal(await page.inputValue('#quick-form [name=phone]'),'');
  assert.equal(await page.inputValue('#quick-form [name=rut]'),'');
  await page.fill('#quick-form [name=of]','770000001');
  await page.fill('#quick-form [name=phone]','912345678');
  await page.selectOption('#quick-form select','Redestinación');
  await page.evaluate(()=>window.repeatOF=true);
  await page.click('#quick-form button[type=submit]');
  await page.getByText('Esta OF ya tiene una gestión pendiente.').waitFor();
  assert.equal(await page.evaluate(()=>window.saved),undefined);
  await page.evaluate(()=>window.repeatOF=false);
  await page.click('#quick-form button[type=submit]');
  await page.waitForSelector('#quick-ok');
  const written=await page.evaluate(()=>window.saved);
  assert.equal(written.ref.name,'gestark_gestiones_v1');
  assert.equal(written.v.data.state,0);
  assert.equal(written.v.data.phone,'+56912345678');
  assert.equal(await page.inputValue('#amount'),'7600');
  assert.equal(await page.inputValue('#client'),'Borrador');
  step='directorio restringido';
  await page.evaluate(()=>sessionStorage.setItem('lite-test-denied','directorio'));
  await page.addInitScript(()=>{window.denied=(sessionStorage.getItem('lite-test-denied')||'').split(',').filter(Boolean)});
  await page.reload();
  await page.waitForSelector('#entries .entry');
  await page.fill('#client','Moda');
  await page.getByText(/Directorio no autorizado/).waitFor();
  assert.equal(await page.evaluate(()=>window.directoryReads||0),0);
  assert.equal(await page.inputValue('#client'),'Moda');
  step='permisos';
  await page.evaluate(()=>sessionStorage.setItem('lite-test-denied','gestiones,pagos'));
  await page.reload();
  await page.getByText(/No tienes permiso para esta sección/).waitFor();
  await page.goto(origin+'lite/oficina.html');
  await page.getByText(/Cuenta no autorizada/).waitFor();
  assert.equal(await page.isVisible('.shell'),false);
  assert.deepEqual(errors,[]);
  step='navegador limitado';
  await page.addInitScript(()=>{window.ResizeObserver=undefined});
  loads.length=0;
  for(const path of ['oficina.html','notas-transferencias.html']){
   await page.goto(origin+'lite/'+path,{waitUntil:'commit'}).catch(()=>{});
   await page.waitForSelector('#preview');
   await page.click('#add');assert.equal(await page.textContent('#sum'),'$6.000');
   assert.ok(!loads.some(x=>x.includes('/firebasejs/')));
  }
  console.log('Gestark Lite OK');
 }catch(e){
  const info=await page.evaluate(()=>document.body.innerText.slice(0,160)).catch(()=>'');
  console.log('::error::Lite '+step+' '+JSON.stringify([errors,info,e.message.slice(0,300)]).replaceAll('%','%25'));
  throw e;
 }finally{await page.close()}
}
