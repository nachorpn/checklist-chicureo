const {session,sessions,seed,block,read,db}=require('./verify.cjs');
const F=require('firebase/firestore'),{chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const P=global.GestarkPreparacionOF;
const source=[
 ['Reemplazo de orden',{pago:'Pagado',entrega:'Agencia',servicio:'Ficticio',nombre:'Ejemplo',rut:'00000000-0',telefono:'000000001',agencia:'A',comuna:'B',cantidad:'1',packages:[{peso:'2',alto:'4',ancho:'3',largo:'5'}],valor:'5000',documento:'00005'}],
 ['Modificación de datos',{nombre:'Ejemplo',rut:'00000000-0',telefono:'000000001',comuna:'B',direccion:'Prueba',changes:[{campo:'Comuna',actual:'B',nuevo:'C'}]}],
 ...['Redestinación','Devolución a origen'].map(t=>[t,{nombre:'Ejemplo',rut:'00000000-0',telefono:'000000001',comuna:'B',agencia:'A',origen:'C',destino:'B',entrega:'Agencia',motivo:'Prueba'}])
];
function flatten(fields){return Object.entries(fields).flatMap(([k,v])=>Array.isArray(v)?Object.entries(v[0]):[[k,v]])}
async function main(){
 await session('noah');await db.doc('gestark_import_policy_v1/operators').set({noah:'lab-noah'});
 const {call,f}=sessions.noah;
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||chromium.executablePath(),args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:1100,height:900}});p.setDefaultTimeout(5000);
 await p.route('**/*',r=>r.abort());
 let html=fs.readFileSync('../gestark-gestiones/oficina.html','utf8').replace(/<script [^>]*src=[^>]*><\/script>/g,'').replace(/<link[^>]*>/g,'');
 await p.route('https://demo.invalid/',r=>r.fulfill({contentType:'text/html',body:html}));await p.goto('https://demo.invalid/');
 await p.exposeFunction('labCall',call);
 await p.exposeFunction('manualWrite',async c=>F.runTransaction(f,async tx=>{
 const ref=F.doc(f,'gestark_gestiones_v1/'+c.id),current=await tx.get(ref);
 assert.equal(current.data().revision,1);tx.update(ref,{'data.history':c.history,updatedBy:'lab-noah',updatedAt:F.serverTimestamp(),revision:2})}));
 await p.addScriptTag({path:'../gestark-preparacion-of.js'});
 await p.addScriptTag({content:`let ready=true,blocked=false,actor={username:'AGCH',uid:'lab-noah',role:'user'},epoch=1,known=new Map();function pendingChanges(){return []}
 async function saveCaseAdvance(c,fn,end){fn(c);await manualWrite(c);end(c);return true}
 document.querySelector('.shell').inert=false;document.querySelector('.shell').style.visibility='visible';`});
 await p.addScriptTag({path:'../gestark-gestiones/plan-of.js'});await p.evaluate(()=>window.GESTARK_IMPORT_LAB=true);
 await p.addScriptTag({content:fs.readFileSync('../gestark-gestiones/importar-of.js','utf8').replace(/async function call[\s\S]*?\n}/,'const call=window.labCall;')});
 await p.addScriptTag({path:'../gestark-gestiones/preparacion-gestiones.js'});
 const times=[];let id=20;
 for(let round=0;round<5;round++)for(const [type,fields] of source)for(const bulk of round%2?[true,false]:[false,true]){
 const c=await seed(++id,type);
 await p.evaluate(c=>{known.set(String(c.id),{revision:1});cases=[c];renderList();selectCase(c.id)},c);
 await p.waitForSelector('.of-import-open');
 const start=performance.now();
 const data=JSON.parse(JSON.stringify(fields)),entries=flatten(data);
 let build=0;
 if(bulk){
 const raw=JSON.stringify(block(c,data).input);build=performance.now()-start;
 await p.click('.of-import-open');await p.fill('#of-import textarea',raw);await p.getByRole('button',{name:'Revisar',exact:true}).click();
 await p.waitForSelector('#of-import section');
 const values=await p.locator('#of-import section strong').allTextContents();
 assert.equal(values.length,entries.length);
 for(const [key,value] of entries)assert(values.some(v=>v.endsWith(key+' · '+value)));
 await p.getByRole('button',{name:'Guardar borrador',exact:true}).click();await p.waitForSelector('#of-import',{state:'detached'});
 }else{
 await p.click('.gs-prep-access button');
 for(const [key,value] of entries)await p.fill('#gs-prepare-of input[name="'+key+'"]',value);
 const actual=await p.locator('#gs-prepare-of input').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.name,n.value])));
 for(const [key,value] of entries)assert.equal(actual[key],value);
 await p.getByRole('button',{name:'Guardar borrador',exact:true}).click();await p.waitForSelector('#gs-prepare-of[open]',{state:'detached'});
 }
 const saved=P.read((await read(id)).data);
 assert(!saved.ready);assert.deepEqual(saved.data,P.normalize(data,P.type(c)));
 times.push({round,type,bulk,ms:Math.round(performance.now()-start),build});
 }
 console.log(JSON.stringify(times));await b.close();
}
main().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)});
