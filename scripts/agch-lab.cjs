const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const root='gestark-gestiones/',base='https://demo.invalid/'+root;
const header='OF;Tipo Pago;Tipo Entrega;Valor OF;Destinatario;Teléfono;Kgs Totales';
const row=i=>'00123456'+i+';Contado;Agencia;9999;NO USAR;00001111;8';
const csv=[header,...[1,2,3,4].map(row)].join('\n');
async function lab(b,file,mode,user='AGCH',role='user'){
 const p=await b.newPage({viewport:{width:file==='movil'?390:1200,height:850},serviceWorkers:'block'});
 p.setDefaultTimeout(2200);
 const errors=[],blocked=[];let assets=0;
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const original=!mode&&process.env.AGCH_BASE;
 const ui=original?original+'/'+root:root;
 const html=fs.readFileSync(ui+file+'.html','utf8').replace(/<script [^>]*src=[^>]*><\/script>/g,'').replace(/<link[^>]*>/g,'');
 await p.route('**/*',r=>{const u=r.request().url();
 if(u===base+file+'.html')return r.fulfill({body:html,contentType:'text/html'});
 if(u.startsWith(base+'agch-compact.js?')){assets++;return r.fulfill({body:mode?fs.readFileSync(root+'agch-compact.js','utf8'):'',contentType:'application/javascript'})}
 if(['fetch','xhr'].includes(r.request().resourceType()))blocked.push(u);
 return r.abort()});
 await p.goto(base+file+'.html');
 for(const path of ['gestark-apariencia.css',root+'expediente-v6917.css','gestark-apertura.css'])await p.addStyleTag({path});
 await p.addScriptTag({path:'gestark-preparacion-of.js'});
 await p.addScriptTag({content:`let ready=true,blocked=false,actor={uid:'demo',username:'${user}',role:'${role}'},epoch=1,known=new Map(),writes=0;
 async function flush(){} async function saveCaseAdvance(c,fn,end){fn(c);known.get(String(c.id)).revision++;writes++;end(c);return true}
 document.getElementById('gs-intro')?.remove();document.querySelector('.shell').inert=false;document.querySelector('.shell').style.visibility='visible';
 cases=Array.from({length:120},(_,j)=>({id:j+1,of:String(1234561+j).padStart(9,'0'),type:j>=4?'Modificación de datos':'Reemplazo de orden',dls:j===4,source:'normal',name:'Demo',state:0,createdAt:1700000000000+j,note:'',ticket:'',history:[]}));
 cases.forEach(c=>known.set(String(c.id),{revision:1}));`});
 for(const f of ['expediente-v6917.js','preparacion-gestiones.js'])await p.addScriptTag({path:(f.startsWith('expediente')?root:ui)+f});
 const strip=p.locator('#agch-strip'),q=p.locator('#query'),items=p.locator('#list button.case'),modal=p.locator('#gs-prepare-of');
 const check=async()=>{assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);await p.close()};
 if(user!=='AGCH'||role!=='user'){
 await p.keyboard.press('Alt+n');assert.equal(await strip.count(),0);assert.equal(assets,0);await q.fill('001234561');assert.equal(await items.count(),1);await check();return}
 if(mode)await strip.waitFor();
 const fileSelect=async data=>{await strip.locator('input').setInputFiles({name:'demo.csv',mimeType:'text/csv',buffer:Buffer.from(data)});await strip.getByText(/^CSV ·/).waitFor()};
 const button=t=>p.getByRole('button',{name:t,exact:true});
 async function open(i){await q.fill('00123456'+i);if(file==='movil')await items.first().click();else await q.press('Enter');await p.getByRole('button',{name:/Preparar datos|Editar preparación/}).waitFor()}
 const close=()=>p.locator('#close-panel').click();
 const prepare=async()=>{await p.getByRole('button',{name:/Preparar datos|Editar preparación/}).click();await modal.waitFor()};
 const measure=async fn=>{const t=performance.now();await fn();return Math.round(performance.now()-t)};
 const filter=[],batch=[],prep=[];
 for(let n=0;n<4;n++){
 await p.evaluate(()=>document.activeElement.blur());
 filter.push(await measure(async()=>{
 if(mode){if(file==='oficina')await p.keyboard.press('Alt+n');else await button('Pendientes de Noah').click()}else if(file==='movil'){await p.click('#mobile-filters');await p.selectOption('#mf-type','pending-noah');await button('Aplicar filtros').click()}else await p.selectOption('#requirement-filter','pending-noah');
 assert.equal(await items.count(),1);assert.equal(await items.first().getAttribute('data-id'),'5')}));
 await p.evaluate(()=>{showView('pending');document.activeElement.blur()});
 batch.push(await measure(async()=>{
 const ids=[];
 if(mode){
 await q.fill('001234561,001234563,001234564');assert.equal(await items.count(),3);
 if(file==='movil')await items.first().click();else{await q.press('Enter');await p.keyboard.press('Enter')}
 for(let i=0;i<3;i++){if(i){if(file==='movil')await p.click('[data-exp-dir="1"]');else await p.keyboard.press('ArrowDown')}ids.push(await p.evaluate(()=>getCase().of))}
 await close()
 }else for(const i of [1,3,4]){await open(i);ids.push(await p.evaluate(()=>getCase().of));await close()}
 assert.deepEqual(ids.sort(),['001234561','001234563','001234564'])}));
 await q.fill('');
 prep.push(await measure(async()=>{
 if(mode&&!n)await fileSelect(csv);
 if(mode){await q.fill('=00123456'+(n+1));if(file==='movil')await button('Preparar OF').click();else await p.keyboard.press('Alt+p');await modal.waitFor()}else{await open(n+1);await prepare()}
 if(mode){await button('Aplicar valores revisados').click()}
 else{
 const [,payment,delivery]=csv.split('\n').find(r=>r.startsWith('00123456'+(n+1)+';')).split(';');
 await modal.locator('[name=pago]').fill(payment);await modal.locator('[name=entrega]').fill(delivery)}
 for(const k of ['pago','entrega','valor','nombre','telefono','peso'])assert.equal(await modal.locator('[name='+k+']').inputValue(),({pago:'Contado',entrega:'Agencia'})[k]||'');
 await button('Guardar borrador').click();await modal.waitFor({state:'hidden'});
 const saved=await p.evaluate(()=>GestarkPreparacionOF.read(getCase()));assert.equal(saved.data.pago,'Contado');assert.equal(saved.data.entrega,'Agencia');assert.equal(saved.ready,false);await close()
 }));await q.fill('');
 }
 console.log(file,mode,{filter,batch,prep});
 if(mode){
 assert.equal(assets,1);await q.fill('001234561,001234562,000000000');assert.match(await strip.textContent(),/2\/3/);
 await q.fill('=001234561,00');assert.equal(await items.count(),0);
 assert.ok(await strip.evaluate(n=>n.scrollWidth<=n.clientWidth));
 const large=[header,...Array.from({length:50000},(_,i)=>(800000000+i)+';Pagado;Agencia;500;Demo;000;1')].join('\n');
 console.log('50k ms',await measure(()=>fileSelect(large)));
 await fileSelect(csv+'\n'+row(1));await open(1);await prepare();await modal.getByText(/OF duplicada/).waitFor();await modal.getByText('Cerrar',{exact:true}).click();
 await close();
 await fileSelect(csv.replaceAll('Contado','Por pagar'));await open(1);await prepare();
 await modal.getByText(/Conservado el actual/).waitFor();await button('Aplicar valores revisados').click();
 assert.equal(await modal.locator('[name=pago]').inputValue(),'Contado');
 const dismiss=async()=>{await modal.getByText('Cerrar',{exact:true}).click();await close()};
 await dismiss();
 await p.evaluate(()=>{cases[3].history=[];renderList()});
 await open(4);await prepare();await button('Aplicar valores revisados').waitFor();
 await p.evaluate(()=>known.get('4').revision++);
 await button('Aplicar valores revisados').click();assert.equal(await modal.locator('[name=pago]').inputValue(),'');
 await button('Guardar borrador').click();await modal.getByText(/ficha cambió/).waitFor();await dismiss();
 await open(4);await prepare();await modal.locator('[name=pago]').fill('Corregido');await button('Aplicar valores revisados').click();
 assert.equal(await modal.locator('[name=pago]').inputValue(),'Corregido');await dismiss();
 const parcel=header+';Cantidad de bultos;Largo;Ancho;Alto\n'+row(4)+';1;11;12;13';
 await fileSelect(parcel);await open(4);await prepare();await button('Aplicar valores revisados').click();
 assert.equal(await modal.locator('[name=peso]').inputValue(),'8');assert.equal(await modal.locator('[name=largo]').inputValue(),'11');await dismiss();
 await open(4);await prepare();await button('+ Agregar bulto').click();await button('Aplicar valores revisados').click();
 assert.deepEqual(await modal.locator('[name=peso]').evaluateAll(nodes=>nodes.map(n=>n.value)),['','']);await dismiss();
 await open(4);await prepare();await button('Descartar').click();assert.equal(await modal.locator('[name=pago]').inputValue(),'');await dismiss();
 await strip.getByText('Quitar',{exact:true}).click();
 await p.evaluate(()=>{Object.assign(cases[3],{type:'Redestinación'});renderList()});
 await open(4);await prepare();assert.equal(await modal.locator('[data-agch-preview] input').count(),0);await dismiss();
 await p.evaluate(()=>{Object.assign(cases[3],{type:'Cambio de datos destinatario / Sacar a reparto',source:'topdesk',destination:'Demo receptor',destinationPhone:'+56 900000001',phone:'900000001'});renderList()});
 await open(4);await prepare();await button('Aplicar valores revisados').click();
 assert.equal(await modal.locator('[name=nombre]').inputValue(),'Demo receptor');assert.equal(await modal.locator('[name=telefono]').inputValue(),'');await dismiss();
 await q.fill('001234561,001234562');await p.evaluate(()=>{cases[1].state=3;renderList()});assert.equal(await items.count(),1);
 await p.evaluate(()=>{epoch++;actor={uid:'b',username:'CIBC',role:'admin'};renderList()});assert.equal(await strip.count(),0);
 assert.equal(await p.evaluate(()=>writes),4);
 }
 await check()
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const f of ['movil','oficina']){
 for(const [u,r] of [['CIBC','admin'],['OP','user'],['AGCH','admin']])await lab(b,f,true,u,r);
 for(const mode of [true,false])await lab(b,f,mode)}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
