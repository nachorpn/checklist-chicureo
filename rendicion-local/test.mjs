import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const ctx={Date,Intl};vm.runInNewContext(read('local-store.js'),ctx);vm.runInNewContext(read('ocr.js'),ctx);
const S=ctx.GestarkLocalStore,R=ctx.GestarkRendicion;
const day=S.dayNow(),month=day.slice(0,7);assert.equal(S.validDay(day),true);assert.equal(S.validDay('2027-02-30'),false);assert.equal(S.validDay('2999-01-01'),false);
const a=S.change(null,{day,sale:1000000,orders:42},0);assert.equal(a.record.revision,1);
assert.equal(S.change(a.record,{day,sale:1000000,orders:42},1).changed,false);
const b=S.change(a.record,{day,sale:1500000,orders:50},1);assert.equal(b.record.history[0].sale,1000000);assert.equal(b.record.revision,2);
assert.throws(()=>S.change(b.record,{day,sale:2000000,orders:60},1));assert.throws(()=>S.change(null,{day,sale:-1,orders:1},0));
assert.equal(S.summary([b.record],[{month,target:2000000}],month).percent,75);assert.equal(S.summary([b.record],[],month).percent,null);assert.equal(S.summary([b.record],[],'2000-01').sale,0);
const ticket=['FECHA INFORME: 20/11/2026','CODIGO AGENCIA: 1781','RENDICION CORRESPONDIENTE AL: 20/11/2026','Ordenes de Flete Emitidas','CONTADO 200.000 20','CTA CTE 10.000 2','POR PAGAR 800.000 100','ANULACIONES AG -10.000 1','TOTALES 1.000.000 123','Ordenes de Flete Entregadas','TOTALES 20.000 3'].join('\n');
assert.equal(R.parse(ticket).verified,true);assert.equal(R.parse(ticket).sale,1000000);assert.equal(R.parse(ticket).orders,123);assert.equal(R.parse(ticket.replace('1.000.000','1.001.000')).verified,false);
for(const p of ['app.js','sw.js','ocr.js','local-store.js'])new Function(read(p));
assert.doesNotMatch(read('app.js'),/firebase|firestore|fetch\(/i);
assert.match(read('app.js'),/getUserMedia/);assert.match(read('app.js'),/scanner\.prepareShare/);assert.match(read('app.js'),/S\.save\(db/);
assert.match(read('sw.js'),/startsWith\(PREFIX\)/);
console.log('OK: fecha, duplicados, correcciones, meta, OCR sintético, sintaxis y aislamiento local.');

const cameraCode=read('app.js').match(/function visibleCrop\(sw,sh,vw,vh\)\{[^\n]+\}/)[0];const crop=vm.runInNewContext('('+cameraCode+')');const wide=crop(1920,1080,390,600);assert.equal(wide.h,1080);assert.ok(Math.abs(wide.w/wide.h-390/600)<1e-9);assert.ok(wide.x>0);const tall=crop(1080,1920,390,600);assert.equal(tall.w,1080);assert.ok(tall.y>0);assert.match(read('style.css'),/\.camera-screen\{position:fixed/);assert.match(read('index.html'),/id="camera-screen"/);console.log('OK recorte proporcional y pantalla completa.');

const nov=[{day:'2026-11-20',sale:2000000,orders:100},{day:'2026-11-30',sale:3000000,orders:120}],goals=[{month:'2026-11',target:10000000,base:{through:'2026-11-28',sale:11000000}}];const nv=S.summary(nov,goals,'2026-11');assert.equal(nv.sale,14000000);assert.equal(nv.percent,140);assert.equal(nv.rows.length,2);assert.equal(nv.orders,220);assert.equal(S.summary([{day:'2026-12-01',sale:200,orders:3}],goals,'2026-12').sale,200);assert.match(read('index.html'),/id="overachievement"/);assert.match(read('ocr.js'),/Sobrecumplimiento/);console.log('OK base noviembre sin doble conteo y sin arrastre diciembre.');
