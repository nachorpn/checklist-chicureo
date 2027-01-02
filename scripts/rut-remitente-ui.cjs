const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
 try{
 for(const width of [320,390,1180]){
 const p=await b.newPage({viewport:{width,height:830}});p.setDefaultTimeout(2600);
 await p.route('**/*',r=>r.abort());
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const html=path=>fs.readFileSync(path,'utf8').replace(/<link[^>]*>/g,'').replace(/<script[^>]+src=[^>]+><\/script>/g,'');
 const model=()=>p.addScriptTag({path:'gestark-preparacion-of.js'});
 await p.setContent(html('gestark-gestiones/'+(width>700?'oficina':'movil')+'.html'));await model();
 await p.addScriptTag({content:`let ready=true,blocked=false,actor={username:'AGCH',role:'user',uid:'demo'},epoch=1,known=new Map([['1',{revision:1}]]),saves=0;
 async function saveCaseAdvance(c,fn,end){fn(c);saves++;known.get('1').revision++;end(c);return true}
 document.querySelector('.shell').inert=false;document.querySelector('.shell').style.visibility='visible';
 cases=[{id:1,of:'001234567',type:'Reemplazo de orden',state:0,source:'normal',name:'Demo',rut:'12345678-5',note:'',ticket:'',createdAt:1,history:[]}];`});
 await p.addScriptTag({path:'gestark-gestiones/preparacion-gestiones.js'});
 await p.evaluate(()=>selectCase(1));await p.locator('[data-agch-prepare]').click();
 const modal=p.locator('#gs-prepare-of'),input=modal.locator('[name=rutRemitente]'),save=modal.getByText('Guardar borrador');
 assert.equal(await input.inputValue(),'');await input.fill('11111111-2');await save.click();assert.equal(await p.evaluate(()=>saves),0);
 await input.fill('11111111-1');await modal.locator('[name=rut]').fill('12345678-5');await modal.locator('[name=pago]').fill('Pagado');await save.click();
 await p.locator('[data-agch-prepare]').click();assert.equal(await input.inputValue(),'11.111.111-1');
 const item=await p.evaluate(()=>{const c=cases[0],P=GestarkPreparacionOF;c.history.push(P.event(c,P.read(c).data,true,actor));return c});
 await p.goto('about:blank');await p.setContent(html('gestark-inicio.html').replace(/<script[\s\S]*?<\/script>/gi,''));
 await p.evaluate(()=>{document.documentElement.classList.add('gestark-unlocked','gestark-v37-home');document.getElementById('gs37-home').inert=false;
 Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}})});
 for(const path of ['gestark-apariencia.css','gestark-apertura.css','gestark-jornada.css','gestark-tareas-inicio.css'])await p.addStyleTag({path});
 await model();await p.addScriptTag({path:'gestark-escaner-inicio.js'});
 await p.addScriptTag({content:fs.readFileSync('gestark-tareas-inicio.js','utf8').replace('let generation=','window.mountTest=mount;let generation=')});
 await p.evaluate(c=>{const F={collection:()=>0,query:()=>0,where:()=>0,onSnapshot:(q,o,fn)=>{fn({metadata:{},docs:[{id:'1',data:()=>({revision:1,data:c})}]});return ()=>{}}};
 window.mountTest(F,new Map(),{role:'user',username:'DEMO',uid:'demo'},()=>true)},item);
 const root=p.locator('#gs-of-tasks');await root.locator('.block>.line').first().click();
 assert.equal(await root.locator('.sender-rut').count(),0);await root.locator('.order').first().click();
 const sender=root.locator('.sender-rut');await sender.waitFor();assert.ok((await sender.innerText()).includes('11.111.111-1'));
 await sender.getByRole('button',{name:'Copiar RUT del remitente'}).click();assert.equal(await p.evaluate(()=>window.copied),'11.111.111-1');
 assert.ok((await root.innerText()).includes('12345678-5'));assert.ok(await root.locator('.scan').isVisible());
 assert.ok(await sender.evaluate(n=>n.scrollWidth<=n.clientWidth));assert.deepEqual(errors,[]);console.log(width,'OK');await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
