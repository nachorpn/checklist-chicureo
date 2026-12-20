// Interacción sin conexión. No hay credenciales, datos ni servicios reales.
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function part(source,start,end){
 const i=source.indexOf(start),j=source.indexOf(end,i+1);
 assert.ok(i>=0&&j>i,start);return source.slice(i,j)
}
const byId='const $=id=>document.getElementById(id);';
const mock="const localStorage={getItem:()=>null,setItem:()=>{}};";
const app=read('gestark-app.html');
const runShell=byId+part(app,'const available={','const core=')+part(app,'const permissionKey=','// V63 microzoom:')+
"let active='home',signingOut=false,frames={},profile={username:'USER',role:'user',deniedPermissions:['pagos']};function select(k){window.destination=k};$('native-header').classList.add('visible')";
const directory=read('directorio-clientes.js');
const matches=new Function('contacts','query',part(directory,'const FIELDS=', 'const $=')+part(directory,'const fold=',";\n")+';const $=()=>({value:query});'+part(directory,'function matched()','function el(')+'return matched()');
const demo=[{nombre:'Cliente de prueba',rut:'12.345.678-9',telefono:'+56 9 1111 2222'}];
for(const x of ['123456789','911112222','cliente prueba','+56911112222'])assert.equal(matches(demo,x).length,1,x);
assert.equal(matches(demo,'inexistente').length,0);
const cob=read('gestark-cobranza.js');
const conditions=part(cob,'const marked=marks[id]?.signature===sig;','const card=el(');
const applyFilter=new Function('scope',"let results=[];const marks={1:{signature:1},3:{signature:1}};for(let id=0;id<4;id++){const q={blocked:id>1},sig=1;"+conditions+"results.push(id)}return results");
for(const [filter,ids] of Object.entries({open:[0],marked:[1],review:[2,3],all:[0,1,2,3]}))assert.deepEqual(applyFilter(filter),ids);
const travel=read('mis-viajes/app.js');
const shortcut=part(travel,'const gaps=missing(m,doc,today,true);','if(closed){p.append').trim().slice(0,-1);
const go=new Function('days','closed',"let m='2026-12',doc={},today='2026-12-20',months=new Map([[m,{closed}]]),busy=false,tab='report',pick='',editing='',retro=false;const p={append:b=>b()},button=(_,fn)=>fn,missing=()=>days,isoDay=(m,d)=>m+'-'+d,dateName=String,render=()=>{};"+shortcut+"return [tab,pick]");
assert.deepEqual(go(['10','11'],false),['mark','2026-12-10']);assert.deepEqual(go([],false),['report','']);assert.deepEqual(go(['10'],true),['report','']);
for(const engine of [chromium,webkit]){
 const b=await engine.launch();
 async function test(file,src,check){
  const page=await b.newPage({viewport:{width:360,height:720}});page.setDefaultTimeout(4000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   const origin='https://gestark.invalid/';
   const html=read(file).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'');
   // El portal requiere scripts externos del mismo origen. Servir ambos recursos en memoria.
   await page.route('**/*',r=>{
    const url=r.request().url();
    if(url===origin+file)return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
    if(url===origin+'fixture.js')return r.fulfill({contentType:'text/javascript; charset=utf-8',body:'(()=>{'+src+'\n})()'});
    return r.abort()
   });
   if(file==='calendario.html')await page.clock.setFixedTime(new Date('2026-12-20T15:00:00Z'));
   await page.goto(origin+file);await page.evaluate(()=>document.documentElement.classList.add('gestark-unlocked'));
   await page.addScriptTag({url:origin+'fixture.js'});
   assert.deepEqual(errors,[]);await check(page);assert.deepEqual(errors,[]);
   console.log('OK jornada',engine.name(),file)
  }finally{await page.close()}
 }
 try{
  await test('gestark-app.html',runShell,async p=>{
   await p.keyboard.press('Control+k');assert.ok(await p.isVisible('#gs-quick'));
   assert.doesNotMatch(await p.innerText('#gs-tools'),/Administración|Pagos|Laboratorio|Mis viajes/);
   await p.fill('#gs-find','feriado');await p.press('#gs-find','Enter');assert.equal(await p.evaluate(()=>window.destination),'calendario');
   await p.click('#gs-launcher');await p.keyboard.press('Escape');assert.ok(await p.isHidden('#gs-quick'));
  });
  await test('checklist.html',mock+part(read('checklist.html'),'const tasks=[','</script>'),async p=>{
   const total=await p.locator('#groups li:visible').count();assert.equal(total,14);
   await p.click('#pending-only');const before=await p.locator('#groups li:visible').count();
   await p.locator('#groups button.task:visible').first().click();
   assert.equal(await p.locator('#groups li:visible').count(),before-1);
   await p.click('#pending-only');assert.equal(await p.locator('#groups li:visible').count(),total);
   assert.equal(await p.locator('#groups li.daily-complete').count(),total-before+1)
  });
  const calendar=read('calendario.html');
  await test('calendario.html',calendar.split('<script>').find(t=>t.includes('function chileNow()')).split('</script>')[0],async p=>{
   await p.evaluate(()=>{const f=document.querySelector('#jump-month');f.value='2027-02';f.dispatchEvent(new Event('change'))});
   assert.match(await p.innerText('#month-name'),/febrero 2027/i);await p.locator('#grid .day:not(:disabled)').last().press('ArrowRight');
   assert.equal(await p.inputValue('#jump-month'),'2027-03');
   await p.click('#jump-today');assert.ok(await p.isVisible('.day.selected'))
  });
  const portal=read('clientes/modachic/portal-v67.mjs');
  await test('clientes/modachic/portal.html',byId+"const form=$('request');"+part(portal,'function checkOrder()', "window.addEventListener('online'"),async p=>{
   await p.fill('#of','123.456.789');assert.equal(await p.inputValue('#of'),'123456789');
   await p.fill('#of','1234567890');assert.equal(await p.inputValue('#of'),'1234567890');assert.equal(await p.locator('#of').evaluate(e=>e.validity.valid),false);
  });
  const roster=read('gestark-clientes-ui.js');
  await test('entregas-clientes.html',"document.getElementById('workspace').hidden=false;document.getElementById('view-history').hidden=false;const localStorage={getItem:k=>JSON.stringify(k.includes('rosters')?[{id:'a',at:1800000000000,client:'Prueba',orders:[{of:'123456789'}]}]:{'a:123456789':true})};"+roster,async p=>{
   await p.fill('#gs-order-search','123.456.789');await p.getByText('Ver en Archivo (1)').click();
   assert.match(await p.innerText('#gs-orders-list'),/Prueba/);assert.equal(await p.inputValue('#gs-order-search'),'123.456.789')
  });
  const admin=read('gestark-admin-v61.js');
  await test('admin.html',byId+part(admin,'function findUsers()', 'function edit(u)')+"$('users').hidden=false;$('list').innerHTML='<button><strong>Prúeba</strong><small>demo</small></button>';findUsers()",async p=>{
   await p.fill('#user-search','prueba');assert.match(await p.innerText('#user-results'),/1 de 1/);
   await p.fill('#user-search','otro');assert.match(await p.innerText('#user-results'),/0 de 1/);
  });
 }finally{await b.close()}
}
