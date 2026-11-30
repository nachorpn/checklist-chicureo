import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx={Date,Intl};vm.runInNewContext(read('gestark-rendicion.js'),ctx);const R=ctx.GestarkRendicion;
// Casos sintéticos, sin cifras reales de la sucursal.
const samples=Array.from({length:9},(_,i)=>{
 const d=10+i,cash=201000+i*2711,credit=11000+i*101,collect=801000+i*5003,ann=-(3000+i*103),ca=20+i,cr=3+i,co=100+i,an=1+(i%3);
 const format=n=>String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.').replace(/^/,n<0?'-':'');
 const total=cash+credit+collect+ann,orders=ca+cr+co+an,bank=format(31000+i*121);
 return [d,bank+' '+format(cash)+' '+ca+' 4 6',format(credit)+' '+cr,format(collect)+' '+co,format(ann)+' '+an,bank+' '+format(total)+' '+orders+' 4 6',total,orders];
});
const ticket=([d,a,b,c,e,total])=>['INFORME RENDICION DIARIA','FECHA INFORME : '+d+'/11/2026','CODIGO AGENCIA : 1781','RENDICION CORRESPONDIENTE AL : '+d+'/11/2026','Ordenes de Flete Emitidas','Banco Valor O/F Bol Fac','CONTADO '+a,'CTA CTE '+b,'POR PAGAR '+c,'ANULACIONES AG '+e,'TOTALES '+total,'Ordenes de Flete Entregadas','TOTALES 12.560 94.220 13 9 2'].join('\n');
for(const x of samples){const p=R.parse(ticket(x));assert.equal(p.sale,x[6],String(x[0]));assert.equal(p.orders,x[7]);assert.equal(p.verified,true,JSON.stringify(p));}
const good=ticket(samples.at(-1)),last=samples.at(-1),amount=last[5].split(' ')[1],of=String(last[7]);
for(const bad of [good.replace(amount,'9.999.999'),good.replace(' '+of+' 4 6',' 999 4 6'),good.replace('1781','1782'),good.replace('AL : 18','AL : 16'),good.replace('POR PAGAR '+last[3],'POR PAGAR 9.000 1'),good.replace('Ordenes de Flete Emitidas','Ventas Fedex')])assert.equal(R.parse(bad).verified,false);
const noBank=good.replace(last[1],last[1].split(' ').slice(1).join(' ')).replace(last[5],last[5].split(' ').slice(1).join(' '));assert.equal(R.parse(noBank).verified,true);
const blank=ticket([20,'220.000 35 4 6','','780.000 110','','1.000.000 145 4 6',1000000,145]);assert.equal(R.parse(blank).verified,true);
assert.equal(R.metric(45900000,50000000),91.8);assert.equal(R.metric(123,null),null);assert.equal(R.metric(60000000,50000000),120);
const ui=read('gestark-operations-v38.js');new Function(ui);assert.match(ui,/scan\?\.openCamera\(\)/);assert.match(ui,/preparePhoto\(day,v,n,expected\)/);assert.match(ui,/getDocsFromServer/);assert.match(ui,/record\.revision!==revision/);assert.match(ui,/saleChange\(old,v,n,actor/);assert.match(ui,/Este registro ya existe/);
assert.match(read('gestark-app.html'),/allow="camera; clipboard-write; web-share"/);
assert.match(read('gestark-inicio.html'),/gestark-rendicion\.js/);assert.match(read('gestark-sw.js'),/gestark-rendicion\.js/);
console.log('OK · 9 informes sintéticos, alteraciones de fecha, agencia y totales, permisos de compartir e integración. No son pruebas OCR de fotos ni de cámara.');
