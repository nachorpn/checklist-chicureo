const assert=require('node:assert/strict');const c=require('../gestark-cobranza-core.js');
const month='2026-12',h='fila\tfecha\tcliente\tmonto\tpagado\n',obs=x=>c.parse(month,h+x,466),re=(p,x)=>c.reconcile(month,p,obs(x));
const a='5\t01/12/26\tPrueba A\t3.230\tNo',b='9\t01/12/26\tPrueba A\t3.230\tNo',d='10\t04y05/12\tPrueba A\t5.000\tNo',first=re(null,a+'\n'+d),summary=l=>c.summarize({[month]:l},[month]).groups[0];
assert.equal(summary(first).total,8230);assert.deepEqual(re(first,a+'\n'+d),first);assert.equal(summary(re(first,a.replace('No','Sí')+'\n'+d)).total,5000);assert.equal(re(null,a+'\n'+b).issues.length,2);assert(summary(re(first,d)).blocked);assert(!summary(re(first,a.replace(/^5/,'6')+'\n'+d)).blocked);assert(re(first,a.replace('No','')+'\n'+d).issues.length);assert.deepEqual(c.months(new Date('2027-01-10T12:00:00Z')),['2027-01','2026-12']);assert(c.summarize({[month]:first},['2027-01','2027-02']).groups[0].blocked);assert.equal(c.phoneFor([{nombre:'Prueba A',telefono:'+56 9 12345678'}],'Prueba A').phone,'56912345678');assert(c.phoneFor([{nombre:'Prueba A'},{nombreAlternativo:'Prueba A'}],'Prueba A').ambiguous);assert.notEqual(summary(first).signature,summary(re(first,a.replace('No','Sí')+'\n'+d)).signature);assert.equal(c.parseAmount('3.230,5'),null);assert.equal(c.dateKey('04y05/12',month),'2026-12-04..05');const paid=re(first,a.replace('No','Sí')+'\n'+d),reactivated=re(paid,a+'\n'+d);assert.notEqual(summary(reactivated).signature,summary(first).signature);
const collision=re(null,a+'\n'+b);assert(summary(re(collision,a)).blocked);assert(re(first,a.replace('No','')).issues.length);assert.throws(()=>c.parse(month,h,466));assert(summary(re(first,'SIN REGISTROS')).blocked);
const nov='2026-11',old=c.reconcile(nov,null,c.parse(nov,h+'4\t30/11/26\tPrueba A\t7000\tNo',30));assert.equal(c.summarize({[month]:first,[nov]:old},[month,nov]).groups[0].total,15230);
console.log('20/20 Cobranza OK');

const negative=obs('7\t01/12/26\tPrueba A\t-500\tSí');assert.equal(negative.issues.length,1);assert.equal(negative.evidence[0].monto,'-500');assert(summary(c.reconcile(month,first,obs(a+'\n'+d+'\n7\t01/12/26\tPrueba A\t-500\tSí'))).blocked);assert.equal(c.reconcile(month,null,obs(a+'\n'+b)).evidence.length,2);
const moved=re({...first,evidence:[]},a.replace(/^5/,'6')+'\n'+d);assert(summary(moved).blocked);const resolved=c.resolve(month,moved,obs(a.replace(/^5/,'6')+'\n'+d),'Identidad comprobada en Excel');assert(!summary(resolved).blocked);assert.equal(summary(resolved).total,8230);assert.throws(()=>c.resolve(month,first,obs(d),'Identidad comprobada en Excel'));assert.throws(()=>c.resolve(month,collision,obs(a),'Identidad comprobada en Excel'));assert.throws(()=>c.resolve(month,first,negative,'Identidad comprobada en Excel'));console.log('10 verificaciones adicionales de seguridad OK');

const negLedger=c.reconcile(month,first,obs(a+'\n'+d+'\n7\t01/12/26\tPrueba A\t-500\tSí'));const checked=c.resolve(month,negLedger,obs(a+'\n'+d+'\n7\t01/12/26\tPrueba A\t-500\tSí'),'Ajuste pagado verificado sin compensación',true);assert.equal(summary(checked).total,8230);assert(!summary(checked).blocked);assert(!summary(re(checked,a+'\n'+d+'\n7\t01/12/26\tPrueba A\t-500\tSí')).blocked);assert(summary(re(checked,a+'\n'+d+'\n7\t01/12/26\tPrueba A\t-500\tNo')).blocked);assert.throws(()=>c.resolve(month,negLedger,obs(a+'\n'+d+'\n7\t01/12/26\tPrueba A\t-500\tNo'),'Ajuste verificado sin compensación',true));console.log('5 verificaciones de ajustes OK');

const fixed=new Date('2026-12-07T21:00:00-03:00'),parseFixed=x=>c.parse(month,h+x,466,fixed);
const futureDates=['09/12/26','10/12/26','11y12/12','14/12/26','15/12/26','16/12/26','17/12/26','18y19/12','21/12/26','22/12/26','23/12/26','24y26/12','28/12/26','29/12/26','30/12/26','31/12y2/1'];
const templateRows=[132,153,178,199,220,241,262,287,308,329,350,373,394,415,436,459];
const templateText=futureDates.map((d,i)=>[templateRows[i],d,'Cliente plantilla','$-',i===15?'':'Si'].join('\t')).join('\n');
const templates=parseFixed(templateText);assert.equal(templates.templates.length,16);assert.equal(templates.issues.length,0);assert.equal(templates.rows.length,0);assert.equal(templates.evidence.length,16);assert.equal(templates.evidence[15].pagado,'');assert.equal(c.reconcile(month,null,templates).templates.length,16);
assert.equal(parseFixed('132\t09/12/26\tCliente plantilla\t$-\tNo').issues.length,1);
assert.equal(parseFixed('132\t09/12/26\tCliente plantilla\t\tSi').issues.length,1);
assert.equal(parseFixed('132\t07/12/26\tCliente plantilla\t$-\tSi').issues.length,1);
assert.equal(parseFixed('132\t31/12y31/1\tCliente plantilla\t$-\tSi').templates.length,1);
assert.equal(parseFixed('132\t31/12y32/1\tCliente plantilla\t$-\tSi').issues.length,1);
assert.equal(c.parse(month,h+templateText,466,new Date('2027-01-03T12:00:00Z')).issues.length,16);
assert.equal(c.parseAmount('$3,230'),3230);assert.equal(c.parseAmount('$25,220'),25220);assert.equal(c.parseAmount('1,23'),null);assert.equal(c.parseAmount('1.234,567'),null);
const negCases=[['2026-11','02/11/26','9,120'],['2026-11','11/11/26','4,270'],['2026-11','12/11/26','5,450'],['2026-11','19/11/26','530'],['2026-11','25/11/26','6,720'],['2026-12','02/12/26','20,700'],['2026-12','07/12/26','487,550']];
for(const [mo,dt,amt] of negCases){const o=c.parse(mo,h+['17',dt,'Cliente ajustes','$-'+amt,'Si'].join('\t'),466,fixed);assert.equal(o.issues[0].reason,'Monto negativo: ajuste sin aplicación automática');assert.equal(o.evidence[0].monto,'$-'+amt);}
const pairs=['5\t01/12/26\tcliente uno\t$3,230\tSi','9\t01/12/26\tCliente Uno\t$3,230\tSi','27\t02/12/26\tcliente dos\t$25,220\tSi','31\t02/12/26\tCliente Dos\t$25,220\tSi'];
const ledger=c.reconcile(month,null,parseFixed(pairs.join('\n')));assert.equal(ledger.paidDuplicates.length,2);assert.equal(ledger.evidence.length,4);assert.equal(ledger.issues.length,0);assert.equal(c.summarize({[month]:ledger},[month]).groups.length,0);
const changed=c.reconcile(month,ledger,parseFixed(pairs[0].replace('Si','No')+'\n'+pairs.slice(2).join('\n')));assert(summary(changed).blocked);
assert.throws(()=>c.resolve(month,changed,parseFixed(pairs[0].replace('Si','No')),'Identidad verificada en Excel'));
assert.equal(parseFixed('7\t01/12/26\t  Cliente A  \t$3,230\tSi').evidence[0].cliente,'  Cliente A  ');
console.log('37 verificaciones de formatos reales y duplicados OK');

const internalNov=[['17','02/11/26','9,120'],['172','11/11/26','4,270'],['194','12/11/26','5,450'],['301','19/11/26','530'],['387','25/11/26','6,720']];
const internalDec=[['39','02/12/26','20,700'],['111','07/12/26','487,550']];
for(const [mo,data] of [[nov,internalNov],[month,internalDec]]){
 const txt=data.map(([row,dt,amt])=>[row,dt,'Jose Miguel','$-'+amt,'Si'].join('\t')).join('\n');
 const o=c.parse(mo,h+txt,466,fixed);
 assert.equal(o.internalAdjustments.length,data.length);assert.equal(o.issues.length,0);assert.equal(o.evidence.length,data.length);assert.equal(o.rows.length,0);
 const prior={records:[],issues:o.internalAdjustments.map(i=>({...i,reason:'Monto negativo: ajuste sin aplicación automática'}))};
 const next=c.reconcile(mo,prior,o);assert.equal(next.issues.length,0);assert.equal(next.internalAdjustments.length,data.length);
 assert.deepEqual(c.reconcile(mo,next,o),next);
 assert.equal(c.summarize({[mo]:next},[mo]).groups.length,0);
}
const mix=parseFixed('39\t02/12/26\tJOSE MIGUEL\t$-20,700\tSi\n40\t02/12/26\tJose Miguel\t$20,700\tNo');
assert.equal(mix.internalAdjustments.length,1);assert.equal(summary(c.reconcile(month,null,mix)).total,20700);assert(!summary(c.reconcile(month,null,mix)).blocked);
assert.equal(parseFixed('39\t02/12/26\tJose Miguel\t$-20,700\tNo').issues.length,1);
assert.equal(parseFixed('39\t02/12/26\tOtro Cliente\t$-20,700\tSi').issues.length,1);
assert.equal(parseFixed('39\t99/12/26\tJose Miguel\t$-20,700\tSi').issues.length,1);
console.log('22 verificaciones de ajustes internos OK');

const finalMessage=c.message({total:15000,items:[{date:'2026-12-07',amount:15000}]});
assert.ok(finalMessage.endsWith('\n\n*Si ya realizó la transferencia, por favor no considere este mensaje.*'));
assert.ok(finalMessage.includes('*Total a pagar: '+c.money(15000)+'*'));
console.log('2 verificaciones del mensaje de cobranza OK');

 // V59.1: simulación sintética del desplazamiento de siete filas comunicado el 8/12.
 // Los nombres e importes de los otros nueve cargos son ficticios.
 const movedRows=[97,99,100,103,105,107,109];
 const rows=movedRows.map((r,i)=>[r,'07/12/26','Cliente '+i,i===6?37150:20000,'No']);
 rows.push([12,'01/12/26','Cliente 7',30000,'No'],[14,'02/12/26','Cliente 7',40000,'No'],[20,'03/12/26','Cliente 8',36990,'No']);
 const renderRows=rs=>rs.map(r=>r.join('\t')).join('\n');
 const baseline=re(null,renderRows(rows)),shifted=rows.map((r,i)=>i<7?[r[0]-4,r[1],r[2],r[3],i===6?'Sí':'No']:r);
 const totals=l=>{const x=c.summarize({[month]:l},[month]);return [x.groups.reduce((a,g)=>a+g.total,0),x.groups.length,x.groups.reduce((a,g)=>a+g.items.length,0),x.issues.length];};
 assert.deepEqual(totals(baseline),[264140,9,10,0]);
 const shiftedLedger=re(baseline,renderRows(shifted));
 assert.deepEqual(totals(shiftedLedger),[226990,8,9,0]);
 assert.equal(shiftedLedger.records.find(r=>r.amount===37150).row,105);
 assert.equal(shiftedLedger.records.find(r=>r.amount===37150).status,'si');
 assert.equal(shiftedLedger.records.find(r=>r.amount===37150).cycle,0);
 assert.deepEqual(re(shiftedLedger,renderRows(shifted)),shiftedLedger);
 assert.equal(shiftedLedger.evidence.length,10);
 assert.deepEqual(totals(re(shiftedLedger,renderRows(rows))),[264140,9,10,0]);
 assert.equal(re(shiftedLedger,renderRows(rows)).records.find(r=>r.amount===37150).cycle,1);
 const uniqueShift=a.replace(/^5/,'6');
 assert(!summary(re(first,uniqueShift+'\n'+d)).blocked);
 assert.equal(summary(re(first,uniqueShift+'\n'+d)).total,8230);
 assert.equal(summary(re(first,uniqueShift.replace('No','Sí')+'\n'+d)).total,5000);
 assert(summary(re({...first,evidence:[]},uniqueShift.replace('No','Sí')+'\n'+d)).blocked);
 assert.equal(summary(re({...first,evidence:[]},uniqueShift.replace('No','Sí')+'\n'+d)).total,8230);
 assert(summary(re({...first,evidence:[...first.evidence,{...first.evidence[0],row:8}]},uniqueShift+'\n'+d)).blocked);
 assert(summary(re({...first,evidence:first.evidence.map(e=>({...e,pagado:'Sí'}))},uniqueShift+'\n'+d)).blocked);
 assert(summary(re(first,uniqueShift+'\n'+b+'\n'+d)).blocked);
 assert(summary(re(first,d)).blocked);
 assert(summary(re(first,uniqueShift.replace('3.230','3.231')+'\n'+d)).blocked);
 assert(summary(re(first,uniqueShift.replace('01/12/26','02/12/26')+'\n'+d)).blocked);
 assert(summary(re(first,a+'\n'+d.replace(/^10/,'11'))).blocked);
 assert(summary(re({...first,duplicateHistory:[first.records.find(r=>r.amount===3230).id]},uniqueShift+'\n'+d)).blocked);
 assert(summary(re({...first,records:first.records.map(r=>({...r,uncertain:true}))},uniqueShift+'\n'+d)).blocked);
 assert(summary(re(first,uniqueShift+'\n'+d+'\n12\t07/12/26\tPrueba A\t-500\tNo')).blocked);
 assert(!summary(re(first,uniqueShift+'\n'+d+'\n12\t07/12/26\tPrueba A\t7000\tNo')).blocked);
 assert.notEqual(summary(first).signature,summary(re(first,uniqueShift+'\n'+d)).signature);
 console.log('26 verificaciones V59.1 de continuidad y protecciones OK');

 // V59.2: evidencia de ajuste cero, sin inferir fórmulas ni omitir deuda.
 const zday=new Date('2026-12-09T12:00:00-03:00'),zh=h.trimEnd()+'\tformula\n';
 const zparse=(row,client='Jose Miguel',amount='$-',status='Si',formula='=+M127',date='09/12/26')=>c.parse(month,zh+[row,date,client,amount,status,formula].join('\t'),466,zday);
 for(const amount of ['$-','$ -','0','$0']){
  const o=zparse(128,'Jose Miguel',amount,'Si','=+M127');assert.equal(o.internalAdjustments.length,1);assert.equal(o.issues.length,0);assert.equal(o.evidence[0].formula,'=+M127');assert.equal(o.rows.length,0);
 }
 assert.equal(zparse(129,'Jose Miguel','0','Sí','=$M$128').internalAdjustments.length,1);
 for(const o of [zparse(128,'Otro Cliente'),zparse(128,'Jose Miguel','$-','No'),zparse(128,'Jose Miguel','0','Si',''),zparse(128,'Jose Miguel','0','Si','=M126'),zparse(128,'Jose Miguel','0','Si','=0'),zparse(128,'Jose Miguel','0','Si','=M127','99/12/26'),zparse(128,'Jose Miguel','','Si'),zparse(128,'Jose Miguel','0','')]){assert.equal(o.issues.length,1);assert.equal(o.internalAdjustments.length,0);}
 assert.equal(c.parse(month,h+'128\t09/12/26\tJose Miguel\t$-\tSi',466,zday).issues.length,1);
 const pos=zparse(128,'Jose Miguel','4480','No');assert.equal(pos.rows[0].amount,4480);assert.equal(pos.internalAdjustments.length,0);
 const oldDebt=c.reconcile(month,null,c.parse(month,h+'128\t09/12/26\tJose Miguel\t4480\tNo',466,zday));
 assert.equal(c.reconcile(month,oldDebt,zparse(128)).issues.length,1);assert.equal(c.summarize({[month]:c.reconcile(month,oldDebt,zparse(128))},[month]).groups[0].total,4480);
 const mixedZ=c.parse(month,zh+'128\t09/12/26\tJose Miguel\t$-\tSi\t=+M127\n130\t09/12/26\tCliente ficticio\t3230\tNo\t',466,zday);
 const savedZ=c.reconcile(month,null,mixedZ);assert.equal(c.summarize({[month]:savedZ},[month]).groups[0].total,3230);assert.equal(savedZ.issues.length,0);assert.deepEqual(c.reconcile(month,savedZ,mixedZ),savedZ);
 console.log('OK V59.2 ajuste cero con evidencia, formatos, deuda conservada y compatibilidad TSV');
