import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,webkit} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const clean=p=>read(p).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'');
const auth=read('gestark-auth.js').replace(/async function firebaseClient\(\) [\s\S]*?function errorMessage\(/,`
async function firebaseClient(){
 return {auth:{},authSDK:{onAuthStateChanged:(_,cb)=>{window.notifyAuth=cb;return ()=>{}},setPersistence:async()=>{},signInWithEmailAndPassword:async()=>{throw Error('Prueba')}},
 dbSDK:{doc:()=>1,getDocFromServer:async()=>new Promise(r=>window.allowProfile=()=>r({exists:()=>true,data:()=>({active:true,role:'user',username:'DEMO'})})),onSnapshot:()=>()=>{}}}
}
function errorMessage(`);
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
 for(const mode of ['fresh','restore','offline']){
  const p=await browser.newPage({viewport:{width:mode==='restore'?1366:320,height:mode==='restore'?800:470},reducedMotion:mode==='offline'?'reduce':'no-preference'});
  p.setDefaultTimeout(4000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
   await p.route('**/*',r=>r.abort());
   await p.setContent(clean(mode==='restore'?'gestark-analytics.html':'gestark-inicio.html'));
   await p.addStyleTag({content:read('gestark-apertura.css')});
   await p.evaluate(()=>{document.documentElement.classList.add('gs-start');window.seen=false;});
   await p.addScriptTag({content:auth});
   assert.deepEqual(errors,[]);
   assert.equal(await p.locator('#gs-intro').count(),0);
   assert.ok(await p.locator('#ga-form').isHidden());
   assert.ok(await p.locator('.gs-crest').isVisible());
   if(mode==='fresh'){
    await p.evaluate(()=>window.notifyAuth(null));
    assert.ok(await p.locator('#ga-form').isVisible());
    assert.ok(await p.locator('#gestark-login').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await p.fill('#ga-email','demo@example.invalid');await p.fill('#ga-pass','synthetic');
    await p.click('#ga-submit');await p.locator('#ga-error').waitFor({state:'visible'});
    assert.equal(await p.inputValue('#ga-pass'),'');assert.ok(await p.isEnabled('#ga-submit'));
   }else if(mode==='restore'){
    await p.evaluate(()=>{document.addEventListener('gestark:ready',()=>window.seen=true);window.notifyAuth({uid:'test'})});
    assert.match(await p.innerText('#ga-loading'),/permisos/);assert.ok(await p.locator('#ga-form').isHidden());
    assert.equal(await p.evaluate(()=>window.seen),false);
    await p.evaluate(()=>window.allowProfile());await p.waitForFunction(()=>window.seen);
    assert.equal(await p.locator('#gestark-login').count(),0);
   }else{
    await p.context().setOffline(true);await p.waitForFunction(()=>document.getElementById('ga-loading').textContent.includes('Sin conexión'));
    assert.equal(await p.locator('.gs-wave').evaluate(x=>getComputedStyle(x).animationName),'none');
    await p.context().setOffline(false);await p.waitForFunction(()=>document.getElementById('ga-loading').textContent.includes('sesión'));
   }
   assert.deepEqual(errors,[]);console.log('OK apertura',engine.name(),mode);
  }finally{await p.close()}
 }
 }finally{await browser.close()}
}
