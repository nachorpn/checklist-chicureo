// Solo loopback y un proyecto demo desechable. Ejecutar desde la raíz.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const projectId='demo-inbox',host='127.0.0.1';
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
Object.assign(process.env,{GCLOUD_PROJECT:projectId,FIRESTORE_EMULATOR_HOST:host+':8189',FIREBASE_AUTH_EMULATOR_HOST:host+':9198',NO_PROXY:'localhost,127.0.0.1'});
const admin=require('firebase-admin');admin.initializeApp({projectId});
const db=admin.firestore(),cases=db.collection('gestark_transfers_v1'),users=db.collection('authorized_users');
const cfg={projectId,apiKey:'demo-only',appId:'demo-inbox',authDomain:'localhost',enabled:true};
const password=crypto.randomUUID(),profiles={a:['AGCH','user'],b:['CIBC','admin'],c:['WORKER','user'],d:['AGCH','user'],e:['AGCH','admin']};
const binding=crypto.createHash('sha256').update('AGCH/inbox/v1/'+projectId+'/a').digest('hex');
async function seed(){
 const batch=db.batch();
 for(const [uid,[username,role]] of Object.entries(profiles)){
  const email=uid+'@demo.invalid';
  try{await admin.auth().createUser({uid,email,password})}catch(e){if(e.code!=='auth/uid-already-exists'&&e.code!=='auth/email-already-exists')throw e;await admin.auth().updateUser(uid,{password})}
  batch.set(users.doc(uid),{username,role,name:'Demo',active:true,email})
 }
 for(let i=1;i<=32;i++){
  const ts=admin.firestore.Timestamp.fromMillis(1700000000000+i*1000);
  const data={client:i<=4?'Demo Uno':'Demo '+i,amount:3000,status:i===3?'si':'no',source:'manual',sourceKey:'',of:'',date:i===4?'2027-01-01':'2027-01-02',createdBy:'a',createdByUsername:'AGCH',createdAt:ts,updatedAt:ts,updatedBy:'a',schemaVersion:1};
  if(i===6)data.client='=NO-COPIAR';
  if(i===1)data.parts='TR-'+('A'.repeat(24))+':1000,TR-'+('B'.repeat(24))+':2000';
  batch.set(cases.doc(String(i)),data)
 }
 await batch.commit()
}
let variant='new',requests=[];

const serve=http.createServer((req,res)=>{
 let path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^[\w./-]+$/.test(path)||path.includes('..')||path.includes('node_modules')||!/[.](js|html|svg|png|css|webmanifest)$/.test(path)){res.writeHead(404);return res.end()}
 const type=({js:'application/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'})[path.split('.').pop()];
 let body;
 if(path==='usuarios.js')body='/* sin alias */';else if(path==='fixture.html')body='<body>Demo</body>';
 else if(path==='gestark-firebase-config.js')body='window.GestarkFirebaseConfig='+JSON.stringify(cfg);
 else if(/^sdk\/firebase-(app|auth|firestore).js$/.test(path)){
  const mod=path.split('/')[1];
  body="export * from '/local/"+mod+"';";
  if(mod!=='firebase-app.js'){
   const name=mod==='firebase-auth.js'?'Auth':'Firestore';
   body+="import * as sdk from '/local/"+mod+"';const set=new WeakSet();export function get"+name+"(app){if(app.options.projectId!=='demo-inbox')throw Error('demo');const x=sdk.get"+name+"(app);if(!set.has(x)){sdk.connect"+name+"Emulator(x,"+(name==='Auth'?"'http://127.0.0.1:9198',{disableWarnings:true}":"'127.0.0.1',8189")+");set.add(x)}return x}"
  }
 }else{
  let file=path.replace(/^local\/firebase-/,'node_modules/firebase/firebase-');
  if(variant==='base'&&/^notas-transferencias\.(html|js)$/.test(path))file=process.env.AGCH_BASE+'/'+path;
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
async function run(b,key){
 const p=await b.newPage({viewport:{width:390,height:850},permissions:['clipboard-read','clipboard-write']});
 p.setDefaultTimeout(6500);
 const errors=[];p.on('pageerror',e=>{console.log(e.message.slice(0,140));errors.push(e.message)});
 await p.goto(origin+'fixture.html');await login(p,key);
 const start=performance.now();
 await p.goto(origin+'gestark-app.html#home');
 await p.locator('[data-tab=transfers]').first().click();
 const frame=p.frameLocator('#frame-transfers'),panel=frame.locator('#agch-review');
 await frame.locator('#entries li[data-payment]').first().waitFor();
 assert.ok(await p.evaluate(()=>!!navigator.serviceWorker.controller));
 if(key!=='a'){
  assert.equal(await panel.count(),0);assert.deepEqual(errors,[]);console.log('profile excluded',key);await p.close();return
 }
 await panel.waitFor();console.log('PWA ms',Math.round(performance.now()-start));
 const day=panel.locator('[type=date]'),client=panel.locator('[type=search]'),status=panel.locator('select').first(),choice=panel.locator('select').last();
 const verify=panel.getByText('Verificar en servidor',{exact:true}),send=panel.getByText('Copiar I/J/K',{exact:true});
 const timings=[];
 for(let i=0;i<4;i++){
  const t=performance.now();
  await day.fill('2027-01-02');await client.fill('Demo Uno');await status.selectOption('no');
  assert.equal(await choice.locator('option').count(),3);
  await choice.selectOption('1');
  assert.match(await panel.innerText(),/1\.000.*2\.000.*3\.000/);
  assert.ok(await send.isDisabled());
  await verify.click();await send.click();
  await panel.getByText(/Copiado para/).waitFor();
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'Demo Uno\t3000\tno');
  assert.ok(await send.isDisabled());
  timings.push(Math.round(performance.now()-t));
  await client.fill('');await day.fill('');await status.selectOption('')
 }
 console.log('through clipboard only',timings);
 await day.fill('2027-01-01');await client.fill('Demo Uno');await status.selectOption('no');
 assert.equal(await choice.locator('option').count(),2);
 await day.fill('2027-01-02');await status.selectOption('si');assert.equal(await choice.locator('option').count(),2);
 await status.selectOption('no');await choice.selectOption('1');await verify.click();await panel.getByText(/Servidor verificado/).waitFor();
 await cases.doc('2').update({client:'Demo Dos',updatedAt:admin.firestore.FieldValue.serverTimestamp()});
 await panel.getByText(/1 resultados/).waitFor();assert.equal(await choice.inputValue(),'1');
 await cases.doc('1').update({status:'si',updatedAt:admin.firestore.FieldValue.serverTimestamp()});
 await panel.getByText(/0 resultados/).waitFor();assert.equal(await choice.inputValue(),'');assert.ok(await send.isDisabled());
 await status.selectOption('si');await choice.selectOption('3');await verify.click();await panel.getByText(/Servidor verificado/).waitFor();
 await p.context().setOffline(true);await panel.getByText(/Sin conexión o/).waitFor();assert.ok(await send.isDisabled());
 await p.context().setOffline(false);
 await cases.doc('4').update({updatedAt:admin.firestore.FieldValue.serverTimestamp()});
 await panel.getByText(/Última lista confirmada/).waitFor({timeout:16000});assert.ok(await send.isDisabled());
 await client.fill('NO-COPIAR');await status.selectOption('no');await choice.selectOption('6');
 assert.ok(await verify.isDisabled());assert.ok(await send.isDisabled());
 await client.fill('Demo Uno');await status.selectOption('si');await choice.selectOption('3');
 await users.doc('a').update({deniedPermissions:['pagos']});
 if(await verify.isVisible()&&await verify.isEnabled())await verify.click();
 await p.waitForTimeout(250);
 assert.ok(await send.count()===0||await send.isDisabled());
 assert.equal((await cases.get()).size,32);assert.deepEqual(errors,[]);
 console.log('OK selection, status, date, concurrent edits, offline, reconnect, no removals');
 await p.close()
}
(async()=>{
 await new Promise(r=>serve.listen(0,host,r));origin='http://'+host+':'+serve.address().port+'/';
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 try{await seed();for(const k of ['b','c','d','e','a'])await run(b,k)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{serve.close();await admin.app().delete()})
