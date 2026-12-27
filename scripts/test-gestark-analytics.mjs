import assert from 'node:assert/strict';
import '../gestark-analytics.js';
const {monthData,annualData,delta,dailyGoal,forecast,trend,lastWeek,weeklyData,advancePeriod,advanceData,dailyChartRows,reportGoals,advanceReportGoals,thermometerGoal,advanceReportData,greenBoxAdvance,emergencyModel}=globalThis.GestarkAnalyticsCore;
const month='2026-12',today='2026-12-08';
const hist={month,sale:100,orders:10,deliveries:20,closed:false,cutoff:'2026-12-07',daily:[{day:'2026-12-07',sale:100,orders:10,deliveries:20}]};
let d=monthData(month,hist,[{day:'2026-12-07',sale:100,orders:10}],today);assert.equal(d.sale,100);assert.equal(d.orders,10);assert.equal(d.conflicts.length,0);
d=monthData(month,hist,[{day:'2026-12-07',sale:120,orders:12},{day:'2026-12-08',sale:200,orders:10}],today);assert.equal(d.sale,320);assert.equal(d.orders,22);assert.equal(d.conflicts.length,1);assert.equal(d.conflicts[0].excel.sale,100);assert.equal(d.deliveries,20);assert.equal(d.avg,320/22);
d=monthData('2024-08',{month:'2024-08',sale:null,orders:20,closed:true,daily:[]},[],today);assert.equal(d.sale,null);assert.equal(d.orders,20);assert.equal(d.avg,null);assert.equal(d.days,null);
d=monthData(month,null,[],today);assert.equal(d.sale,null);assert.equal(d.orders,null);assert.equal(d.avg,null);
assert.equal(monthData(month,hist,[{day:'2026-12-09',sale:20,orders:2}],today).sale,100);
assert.throws(()=>monthData(month,{month,daily:[{day:'2026-12-07',sale:100,orders:10},{day:'2026-12-07',sale:100,orders:10}]},[],today));
const y=annualData('2024',[{month:'2024-01',sale:100,orders:10,avg:10,deliveries:0,days:null,rows:[],conflicts:[],issues:[],closed:true},{month:'2024-02',sale:300,orders:15,avg:20,deliveries:0,days:null,rows:[],conflicts:[],issues:[],closed:true}],2);assert.equal(y.avg,16);assert.equal(y.sale,400);assert.equal(y.days,null);assert.equal(annualData('2024',[],2).sale,null);
assert.equal(delta(0,100),null);assert.equal(delta(100,120),19.999999999999996);
console.log('Analytics: pruebas de reconciliación, cobertura y promedios aprobadas');

const sample={month:'2026-12',sale:1000,rows:['01','02','03','04','05','07'].map(n=>({day:'2026-12-'+n})),starken:2000,greenbox:3100};
let p=dailyGoal(sample,'2026-12-08');assert.equal(p.remaining,19);assert.equal(p.completed,6);assert.equal(p.total,25);assert.equal(p.missing.length,0);assert.equal(p.starken.perDay,53);assert.equal(p.greenbox.perDay,111);
p=dailyGoal(sample,'2026-12-09');assert.equal(p.remaining,19);assert.equal(p.starken.perDay,53);
p=dailyGoal({...sample,sale:1300,rows:[...sample.rows,{day:'2026-12-09'}]},'2026-12-09');assert.equal(p.remaining,18);assert.equal(p.starken.perDay,39);
p=dailyGoal(sample,'2026-12-10');assert.equal(p.remaining,18);assert.deepEqual(p.missing,['2026-12-09']);
assert.equal(dailyGoal({...sample,sale:4000},'2026-12-08').greenbox.perDay,0);
assert.equal(dailyGoal({...sample,sale:null},'2026-12-08').greenbox.perDay,null);
assert.equal(dailyGoal(sample,'2026-12-31').remaining,1);
assert.equal(dailyGoal({...sample,rows:[...sample.rows,{day:'2026-12-31'}]},'2026-12-31').starken.perDay,null);
assert.equal(dailyGoal({...sample,month:'2028-01'},'2028-01-01'),null);
assert.equal(dailyGoal(sample,'2027-01-01'),null);
console.log('OK: ritmo diario, festivos, hoy pendiente/registrado, faltantes, meta alcanzada, cierre y calendario no validado');

assert.equal(dailyGoal({...sample,starken:2000.5},'2026-12-08').starken.perDay,53);
assert.equal(trend([100,110,120]),'Crecimiento sostenido');assert.equal(trend([100,80,100]),'Recuperación');assert.equal(trend([100,100.5,100.9]),'Estabilidad');
const fs={...sample,sale:600,orders:60,rows:sample.rows.map(r=>({...r,sale:100,orders:10})),issues:[],conflicts:[]};assert.equal(forecast(fs,'2026-12-08').sale,2500);assert.equal(forecast(fs,'2026-12-10'),null);assert.equal(forecast({...fs,conflicts:[{}]},'2026-12-08'),null);

const week=lastWeek('2026-12-08');assert.equal(week.start,'2026-11-30');assert.equal(week.end,'2026-12-06');assert.equal(lastWeek('2026-12-07').start,week.start);const wm=[{month:'2026-11',rows:[{day:'2026-11-30',sale:100,orders:10}],issues:[],conflicts:[]},{month:'2026-12',rows:['01','02','03','04','05'].map(day=>({day:'2026-12-'+day,sale:100,orders:10})),issues:[],conflicts:[]}];assert.equal(weeklyData(week,wm).sale,600);assert.equal(weeklyData(week,[wm[1]]).complete,false);assert.equal(weeklyData(week,[wm[0],{...wm[1],conflicts:[{day:'2026-12-03'}]}]).complete,false);console.log('OK semana anterior, cambio de mes, faltantes y diferencias');

const ap=advancePeriod('2026-12-01','2026-12-08','2026-12-08'),ad=advanceData(ap,wm,'2026-12-08');assert.equal(ad.cutoff,'2026-12-05');assert.equal(ad.sale,500);assert.equal(ad.exportable,true);assert.deepEqual(ad.missing,['2026-12-07']);assert.equal(ad.complete,false);assert.equal(advanceData(advancePeriod('2026-12-01','2026-12-05','2026-12-08'),wm,'2026-12-08').complete,true);assert.equal(advanceData(ap,[{...wm[1],conflicts:[{day:'2026-12-03'}]}],'2026-12-08').exportable,false);assert.throws(()=>advancePeriod('2026-12-01','2026-12-09','2026-12-08'));console.log('OK avance libre y fecha real de corte');

const chartRows=[{day:'2026-11-30',sale:999,orders:9},{day:'2026-12-01',sale:100,orders:1},{day:'2026-12-05',sale:50,orders:1},{day:'2026-12-07',sale:200,orders:2}];const g=dailyChartRows(chartRows,'2026-12-01','2026-12-08');assert.deepEqual(g.weekdays.map(x=>x.day),['2026-12-01','2026-12-07']);assert.deepEqual(g.saturdays.map(x=>x.day),['2026-12-05']);assert.equal(chartRows.length,4);const dec=advanceData({...ap,dates:['2026-11-30',...ap.dates]},wm,'2026-12-08');assert.equal(dec.sale,500);assert.ok(dec.rows.every(x=>x.day.startsWith('2026-12')));assert.equal(weeklyData(week,wm).sale,600);console.log('OK gráficos separados, diciembre sin noviembre y totales conservados');

const gr=reportGoals({...sample,rows:sample.rows.map(r=>({...r,sale:100,orders:10})),issues:[],conflicts:[]},'2026-12-08');assert.equal(gr.remaining,19);assert.equal(gr.goals[0].achievement,50);assert.equal(gr.goals[0].perDay,53);const em=emergencyModel([{...fs,month:'2026-12',days:6,monthlyOnly:false,byWeek:[],best:fs.rows[0]}],'2026-12-08');assert.equal(em.cutoff,'2026-12-07');assert.equal(em.exportable,true);assert.equal(em.ytd.sale,null);assert.equal(em.goals.remaining,19);console.log('OK metas del informe, corte, cobertura y emergencia sin inventar datos');

const ga=greenBoxAdvance({start:'2026-12-01',cutoff:'2026-12-07',sale:1000,days:6},gr);assert.equal(ga.target,3100);assert.equal(ga.achievement,100000/3100);assert.equal(ga.expected,24);assert.equal(ga.remaining,19);assert.equal(ga.gap,2100);assert.equal(ga.perDay,111);assert.equal(ga.samePeriod,true);assert.equal(ga.periodAverage,1000/6);assert.equal(greenBoxAdvance({start:'2026-12-07',cutoff:'2026-12-07',sale:100,days:1},gr).samePeriod,false);assert.equal(gr.goals.length,2);console.log('OK avance Green Box, ritmo esperado al corte y meta Starken intacta');

const lv=advanceReportGoals({...sample,issues:[],conflicts:[]},'2026-12-08');
assert.equal(lv.remaining,16);assert.equal(lv.completed,5);assert.equal(lv.total,21);assert.equal(lv.missing.length,0);assert.equal(lv.sale,1000);assert.equal(lv.goals[1].perDay,132);
const lvView=greenBoxAdvance({start:'2026-12-01',cutoff:'2026-12-07',sale:1000,days:6},lv);
assert.equal(lvView.expected,500/21);assert.equal(lvView.remaining,16);assert.equal(lvView.periodAverage,1000/6);assert.equal(lvView.gap,2100);assert.equal(lvView.perDay,132);
assert.equal(advanceReportGoals({...sample,issues:[],conflicts:[]},'2026-12-09').remaining,16);
assert.equal(advanceReportGoals({...sample,issues:[],conflicts:[],rows:[...sample.rows,{day:'2026-12-09'}]},'2026-12-09').remaining,15);
const noSat={...sample,rows:sample.rows.filter(r=>r.day!=='2026-12-05'),issues:[],conflicts:[]};
assert.equal(advanceReportGoals(noSat,'2026-12-08').verified,true);assert.deepEqual(reportGoals(noSat,'2026-12-08').missing,['2026-12-05']);
assert.equal(advanceReportGoals({...noSat,rows:noSat.rows.filter(r=>r.day!=='2026-12-04')},'2026-12-08').verified,false);
const lvData=advanceReportData(advancePeriod('2026-12-01','2026-12-05','2026-12-08'),wm,'2026-12-08');assert.equal(lvData.sale,500);assert.equal(lvData.orders,50);
const wmNoSat=[wm[0],{...wm[1],rows:wm[1].rows.filter(r=>r.day!=='2026-12-05')}];assert.equal(advanceReportData(advancePeriod('2026-12-01','2026-12-05','2026-12-08'),wmNoSat,'2026-12-08').complete,true);
assert.equal(advanceReportGoals({...sample,month:'2028-01',issues:[],conflicts:[]},'2028-01-01').remaining,null);assert.equal(reportGoals({...sample,issues:[],conflicts:[]},'2026-12-08').remaining,19);
console.log('OK avance L–V: 16 jornadas restantes al 7 dic, feriados, cobertura, ritmo, avance esperado y totales intactos; otros módulos sin cambios');

// V60 · Termómetro L–V: mismo calendario del avance, sin filtrar montos.
const th=thermometerGoal({...sample,orders:60},'2026-12-08');
assert.equal(th.remaining,16);assert.equal(th.completed,5);assert.equal(th.total,21);assert.equal(th.missing.length,0);
assert.equal(th.greenbox.target,3100);assert.equal(th.greenbox.gap,2100);assert.equal(th.greenbox.perDay,132);assert.equal(th.starken.target,2000);assert.equal(th.starken.gap,1000);assert.equal(th.starken.perDay,63);
assert.equal((th.total-th.remaining)/th.total*100,5/21*100);
assert.deepEqual(thermometerGoal(noSat,'2026-12-08').missing,[]);
assert.deepEqual(thermometerGoal({...noSat,rows:noSat.rows.filter(r=>r.day!=='2026-12-04')},'2026-12-08').missing,['2026-12-04']);
assert.equal(thermometerGoal(sample,'2026-12-09').remaining,16);
assert.equal(thermometerGoal({...sample,rows:[...sample.rows,{day:'2026-12-09'}]},'2026-12-09').remaining,15);
assert.equal(thermometerGoal({...sample,month:'2028-01'},'2028-01-01'),null);
const thBefore=JSON.stringify(sample);thermometerGoal(sample,'2026-12-08');assert.equal(JSON.stringify(sample),thBefore);
const thRows=sample.rows.map(r=>({...r,sale:100,orders:10}));const thMonth=monthData(month,{month,daily:thRows,sale:600,orders:60,greenbox:3100,starken:2000,closed:false},[],'2026-12-08');assert.equal(thMonth.sale,600);assert.equal(thMonth.orders,60);assert.equal(thermometerGoal(thMonth,'2026-12-08').greenbox.gap,2500);
assert.equal(dailyGoal(sample,'2026-12-08').remaining,19);assert.equal(forecast(fs,'2026-12-08').sale,2500);assert.equal(weeklyData(week,wm).sale,600);
console.log('OK termómetro L–V, avance esperado, importes, sábado, feriado y aislamiento');
await import('./test-gestark-projection.cjs');
await import('./test-gestark-future.cjs');

{
 const rows=[{day:'2026-12-24',sale:1000,orders:2},{day:'2026-12-26',sale:200,orders:1}];
 const d=monthData('2026-12',{month:'2026-12',greenbox:3100,starken:2000,daily:rows},[],'2026-12-27');
 const g=advanceReportGoals(d,'2026-12-27');
 assert.equal(g.sale,1200);
 assert.equal(g.remaining,4);
 assert.equal(g.verified,false);
 assert.equal(g.goals[1].perDay,475);
 assert.equal(g.goals[0].perDay,200);
 assert.equal(advanceReportGoals({...d,rows:rows.slice(0,1),sale:1000},'2026-12-24').remaining,4);
 assert.equal(advanceReportGoals({...d,conflicts:[{}]},'2026-12-27').goals[1].perDay,null);
 assert.equal(advanceReportGoals({...d,sale:3100},'2026-12-27').goals[1].perDay,0);
 assert.equal(advanceReportGoals({...d,rows:[...rows,{day:'2026-12-31'}]},'2026-12-31').goals[1].perDay,null);
 assert.equal(forecast(d,'2026-12-27'),null);
}

{
 const {previewClose}=globalThis.GestarkAnalyticsCore;
 const day=n=>({day:'2026-12-'+n,sale:100,orders:2});
 const t='2026-12-27',all=globalThis.GestarkAnalyticsCore.OPERATING_CALENDAR['2026-12'].filter(n=>+n<=26).map(n=>day(n.padStart(2,'0')));
 const h={month:'2026-12',cutoff:'2026-12-07',daily:all.slice(0,6)};
 const full=monthData(h.month,h,all.slice(6),t);
 assert.deepEqual(previewClose(full,t).p,forecast(full,t));
 const partial=monthData(h.month,h,all.slice(6,-1),t);
 const copy=JSON.stringify(partial),out=previewClose(partial,t).p;
 assert.ok(out.provisional&&out.notes.join(' ').includes('26/12'));
 assert.equal(out.sale,2500);assert.equal(out.orders,50);
 assert.equal(JSON.stringify(partial),copy);
 const diff=monthData(h.month,h,[{...day('01'),sale:200},...all.slice(6)],t);
 assert.ok(previewClose(diff,t).p.provisional);
 assert.equal(previewClose(diff,t).p.completed,21);
 assert.equal(forecast(diff,t),null);
 assert.ok(previewClose(monthData(h.month,{...h,daily:[],sale:888888},all,t),t).p.sale===2500);
 assert.match(previewClose(monthData(h.month,null,all.slice(0,2),t),t).reason,/tres jornadas/);
 assert.match(previewClose(full,'2027-01-01').reason,/mes en curso/);
 console.log('OK: cierre provisional, diferencias, sábados y corte de Excel independiente');
}
