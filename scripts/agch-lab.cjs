// Solo loopback y un proyecto demo desechable. Ejecutar desde la raíz.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const projectId='demo-inbox',host='127.0.0.1';
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
Object.assign(process.env,{GCLOUD_PROJECT:projectId,FIRESTORE_EMULATOR_HOST:host+':8189',FIREBASE_AUTH_EMULATOR_HOST:host+':9198',NO_PROXY:'localhost,127.0.0.1'});
const admin=require('firebase-admin');admin.initializeApp({projectId});
const db=admin.firestore(),cases=db.collection('gestark_gestiones_v1'),users=db.collection('authorized_users');
const cfg={projectId,apiKey:'demo-only',appId:'demo-inbox',authDomain:'localhost',enabled:true};
const password=crypto.randomUUID(),profiles={a:['AGCH','user'],b:['CIBC','admin'],c:['WORKER','user'],d:['AGCH','user'],e:['AGCH','admin']};
const binding=crypto.createHash('sha256').update('AGCH/inbox/v1/'+projectId+'/a').digest('hex');
const of=i=>String(1234560+i).padStart(9,'0');
async function seed(){
 const batch=db.batch();
 for(const [uid,[username,role]] of Object.entries(profiles)){
  const email=uid+'@demo.invalid';
  try{await admin.auth().createUser({uid,email,password})}catch(e){if(e.code!=='auth/uid-already-exists'&&e.code!=='auth/email-already-exists')throw e;await admin.auth().updateUser(uid,{password})}
  batch.set(users.doc(uid),{username,role,name:'Demo',active:true,email})
 }
 for(let id=1;id<=120;id++){
  const data={id,of:of(id),name:'Demo',type:id===5?'Modificación de datos':'Reemplazo de orden',source:'normal',note:'',phone:'',rut:'',ticket:'',replacement:id===6?'000999111':id===7?of(3):'',destination:'',destinationPhone:'',result:'',state:0,createdAt:1700000000000-id,history:[]};
  for(const k of 'dls mail managed notified verified cancelled contingency ticketSaved dataRequested ticketClosed newOfConfirmed responseInitialized initialSent'.split(' '))data[k]=k==='dls'&&id===5;
  batch.set(cases.doc(String(id)),{data,revision:1,createdBy:'a',updatedBy:'a',updatedAt:admin.firestore.FieldValue.serverTimestamp()})
 }
 await batch.commit()
}
let variant='new',requests=[];
const dir='gestark-gestiones/';
const serve=http.createServer((req,res)=>{
 let path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^[\w./-]+$/.test(path)||path.includes('..')||path.includes('node_modules')||!/[.](js|html|svg|png|css|webmanifest)$/.test(path)){res.writeHead(404);return res.end()}
 const type=({js:'application/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'})[path.split('.').pop()];
 let body;
 if(path==='fixture.html')body='<body>Demo</body>';
 else if(path==='gestark-firebase-config.js')body='window.GestarkFirebaseConfig='+JSON.stringify(cfg);
 else if(/^sdk\/firebase-(app|auth|firestore).js$/.test(path)){
  const mod=path.split('/')[1];
  body="export * from '/local/"+mod+"';";
  if(mod!=='firebase-app.js'){
   const name=mod==='firebase-auth.js'?'Auth':'Firestore';
   body+="import * as sdk from '/local/"+mod+"';const set=new WeakSet();export function get"+name+"(app){if(app.options.projectId!=='demo-inbox')throw Error('demo');const x=sdk.get"+name+"(app);if(!set.has(x)){sdk.connect"+name+"Emulator(x,"+(name==='Auth'?"'http://127.0.0.1:9198'":"'127.0.0.1',8189")+");set.add(x)}return x}"
  }
 }else{
  let file=path.replace(/^local\/firebase-/,'node_modules/firebase/firebase-');
  if(variant==='base'&&/^gestark-gestiones\/(movil.html|oficina.html|preparacion-gestiones.js)$/.test(path))file=process.env.AGCH_BASE+'/'+path;
  if(!fs.existsSync(file)){res.writeHead(404);return res.end()}
  body=fs.readFileSync(file);
  if(type==='application/javascript'||type==='text/html')body=body.toString().replace(/https:\/\/www.gstatic.com\/firebasejs\/[\d.]+\//g,path.startsWith('local/')?'/local/':'/sdk/').replace(/const inboxBinding='[a-f0-9]{64}'/,"const inboxBinding='"+binding+"'");
 }
 requests.push([path,Buffer.byteLength(body)]);
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self' data: blob: 'unsafe-inline' 'unsafe-eval';connect-src 'self' http://127.0.0.1:8189 http://127.0.0.1:9198"});res.end(body)
});
let origin;
async function login(p,key){
 await p.evaluate(async({key,cfg,password})=>{
  const m=await import('/sdk/firebase-app.js'),a=await import('/sdk/firebase-auth.js');
  const auth=a.getAuth(m.getApps()[0]||m.initializeApp(cfg));
  await a.signInWithEmailAndPassword(auth,key+'@demo.invalid',password)
 },{key,cfg,password})
}
async function run(b,file,mode){
 variant=mode;requests=[];
 const p=await b.newPage({viewport:{width:file==='movil'?390:1200,height:850}});
 p.setDefaultTimeout(7000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message.slice(0,100))});
 p.on('console',m=>{if(m.type()==='error'&&!/404|Content Security Policy/.test(m.text()))console.log(m.text().slice(0,110))});
 await p.goto(origin+'fixture.html');await login(p,'a');
 let t=performance.now();
 if(file==='movil'){
  await p.goto(origin+'gestark-app.html#home');
  const a=p.frameLocator('#frame-home').getByRole('link',{name:'Gestiones',exact:true});
  await a.first().click();
 }else await p.goto(origin+dir+file+'.html');
 const strip=p.locator('#agch-strip'),q=p.locator('#query'),items=p.locator('#list button.case'),btn=name=>p.getByRole('button',{name,exact:true});
 await items.first().waitFor();if(mode==='new')await strip.waitFor();
 const elapsed=()=>Math.round(performance.now()-t);
 console.log(file,mode,'cold',elapsed(),await items.count(),p.url().split('?')[0]);
 console.log('sw',await p.evaluate(async()=>[!!navigator.serviceWorker.controller,(await navigator.serviceWorker.getRegistrations()).map(x=>x.active?.state)]));
 const mobile=file==='movil',fresh=mode==='new';
 const controller=()=>p.evaluate(()=>!!navigator.serviceWorker.controller);
 if(mobile)assert.ok(await controller());
 const ready=async()=>{await items.first().waitFor();if(fresh)await strip.waitFor()};
 const cold=elapsed();
 t=performance.now();await p.reload();await ready();
 const hot=elapsed();
 const time=async fn=>{const start=performance.now();await fn();return Math.round(performance.now()-start)};
 const choose=async v=>{
  if(!mobile)return p.selectOption('#requirement-filter',v);
  await p.click('#mobile-filters');await p.selectOption('#mf-type',v);await btn('Aplicar filtros').click()
 };
 const toggle=async()=>{if(mobile)await btn('Pendientes de Noah').click();else await p.keyboard.press('Alt+n')};
 const close=()=>p.click('#close-panel');
 const label=async i=>{await p.locator('#detail-title').getByText(of(i),{exact:true}).first().waitFor()};
 const samples=[];
 for(let i=0;i<4;i++){
  await p.evaluate(()=>document.activeElement.blur());
  const filter=await time(async()=>{
   if(fresh)await toggle();else await choose('pending-noah');
   assert.equal(await items.count(),1);assert.equal(await items.first().getAttribute('data-id'),'5')
  });
  if(fresh)await toggle();else await choose('all');
  const batch=await time(async()=>{
   const ids=[1,2,4];
   if(fresh){
    await q.fill(ids.map(of).join(', '));assert.equal(await items.count(),3);
    if(mobile)await items.first().click();else{await q.press('Enter');await p.keyboard.press('Enter')}
    for(const id of ids){
     if(id!==1){if(mobile)await p.click('[data-exp-dir="1"]');else await p.keyboard.press('ArrowDown')}
     await label(id)
    }
    await close()
   }else for(const id of ids){
    await q.fill(of(id));if(mobile)await items.first().click();else await q.press('Enter');
    await label(id);await close()
   }
   await q.fill('')
  });
  samples.push([filter,batch])
 }
 console.log('timing',file,mode,{cold,hot,samples},'asset',requests.filter(x=>x[0].endsWith('agch-compact.js')));
 assert.deepEqual(errors,[]);
 if(fresh){
  await q.evaluate(n=>{const clipboardData=new DataTransfer();clipboardData.setData('text/plain','001234561\n000999111\n001234561');n.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}))});
  assert.equal(await items.count(),2);assert.match(await strip.innerText(),/2\/2/);
  await q.fill('=001.234.561; 001-234-562 001 234 564,000999111');assert.equal(await items.count(),4);
  await items.getByText('Nueva 000999111',{exact:true}).waitFor();assert.match(await strip.innerText(),/4\/4/);
  await q.fill('='+of(3));assert.equal(await items.count(),2);assert.equal(await btn('Preparar OF original').count(),0);
  await q.fill('=000999111');assert.equal(await items.count(),1);assert.equal(await btn('Preparar OF original').count(),0);
  await q.fill('=000999111,000000000');assert.match(await strip.innerText(),/1\/2/);
  await q.fill('=001234561,123');assert.equal(await items.count(),0);
  await q.fill('='+Array(201).fill(of(1)).join(','));assert.equal(await items.count(),0);
  await q.fill('');await choose('Reemplazo de orden');await toggle();await toggle();
  assert.equal(await p.locator('#requirement-filter').inputValue(),'Reemplazo de orden');await choose('all');
  await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('Alt+b');assert.equal(await q.inputValue(),'=');
  await q.fill('='+of(1));
  if(mobile)await btn('Preparar OF original').click();else await p.keyboard.press('Alt+p');
  await p.locator('#gs-prepare-of[open]').waitFor();assert.equal(await p.locator('[data-agch-preview],#agch-strip input').count(),0);
  await p.locator('#gs-prepare-of [name=documento]').fill('00017');
  await btn('Guardar borrador').click();await p.locator('#gs-prepare-of').waitFor({state:'hidden'});
  await close();await p.reload();await ready();await q.fill('='+of(1));await btn('Preparar OF original').click();
  await p.locator('#gs-prepare-of[open]').waitFor();assert.equal(await p.locator('#gs-prepare-of [name=documento]').inputValue(),'00017');
  await p.locator('#gs-prepare-of').getByText('Cerrar',{exact:true}).click();await close();
  await q.fill('='+of(8));const ref=cases.doc('8');
  await ref.update({'data.note':'Cambio visible',revision:admin.firestore.FieldValue.increment(1)});
  await items.getByText('Cambio visible',{exact:true}).waitFor();
  await p.context().setOffline(true);await q.fill('='+of(1));assert.equal(await items.count(),1);
  await p.context().setOffline(false);await q.fill('='+of(8));
  await ref.update({'data.note':'Recuperado',revision:admin.firestore.FieldValue.increment(1)});
  await items.getByText('Recuperado',{exact:true}).waitFor({timeout:15000});
  await items.first().click();await label(8);
  for(const key of ['b','c','d','e']){
   await login(p,key);await p.waitForFunction(key=>ready&&actor?.uid===key,key);await strip.waitFor({state:'detached'});
   await items.first().waitFor();
   assert.equal(await q.inputValue(),'');assert.equal(await p.locator('#workspace.open').count(),0);
   await p.keyboard.press('Alt+n');assert.equal(await strip.count(),0);assert.equal(await items.count(),120)
  }
  await login(p,'a');await strip.waitFor();await q.fill('='+of(3));
  await users.doc('a').update({active:false});await strip.waitFor({state:'detached'});await users.doc('a').update({active:true});
  await p.reload();await ready();assert.equal(await q.inputValue(),'');
  assert.deepEqual(errors,[]);
  console.log('OK',file,'draft sync sessions revoke');
  if(mobile){
   variant='base';await p.reload();await items.first().waitFor();assert.equal(await strip.count(),0);
   assert.ok(await controller());await q.fill(of(1));assert.equal(await items.count(),1);
   console.log('OK rollback with warm cache')
  }
 }
 await p.close()
}
(async()=>{
 await new Promise(r=>serve.listen(0,host,r));origin='http://'+host+':'+serve.address().port+'/';
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 try{for(const f of ['movil','oficina'])for(const m of ['base','new']){await seed();await run(b,f,m)}}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{serve.close();await admin.app().delete()})
