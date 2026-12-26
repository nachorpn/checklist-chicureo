const assert=require('node:assert/strict');
require('../gestark-analytics.js');
const {monthData,forecast}=global.GestarkAnalyticsCore;
const {run,schedule,snapshot,validate,historyRows}=require('../gestark-analytics-model.js');
const today='2026-12-26', month='2026-12';
const total=(rows,k)=>rows.reduce((s,r)=>s+r[k],0);
function make(month){
  const daily=schedule(month).map(n=>{
    const day=month+'-'+n.padStart(2,'0');
    const orders=100+(new Date(day).getUTCDay()*3)+(+n<6?15:0);
    return {day,sale:orders*8000,orders};
  });
  return {month,daily,closed:true,sale:total(daily,'sale'),orders:total(daily,'orders')};
}
const history=Array.from({length:35},(_,i)=>make(new Date(Date.UTC(2024,i,1)).toISOString().slice(0,7)));
const seen=make(month).daily.slice(0,20),current=monthData(month,null,seen,today);
const prev=history.flatMap(h=>h.daily).slice(-90);
const d={history,current,today,feed:[]};
const r=run(d);
assert.deepEqual(r.base,forecast(current,today,prev));
assert.equal(r.check.months,32);
assert.equal(r.check.start,'2026-06');
assert.equal(r.check.end,'2026-11');
assert.ok(r.range.sale[0]>=current.sale && r.range.sale[2]>=r.range.sale[1]);
assert.deepEqual(run(d),r);
assert.deepEqual(run({...d,history:[...history,make('2027-01')]}),r);
assert.equal(run({...d,current:{...current,issues:['error']}}).chosen,undefined);
assert.equal(run({...d,current:{...current,conflicts:[{}]}}).chosen,undefined);
assert.equal(run({...d,current:monthData(month,null,seen.slice(1),today)}).chosen,undefined);
assert.equal(run({...d,current:monthData(month,null,seen.slice(0,2),today)}).chosen,undefined);
assert.equal(run({...d,history:history.slice(-6)}).check.selected,'base');
for(const h of [{...history[0],closed:false},{...history[0],sale:1},{...history[0],issues:['x']},{...history[0],daily:[]}]){
  assert.equal(historyRows(h),null);
}
const feed=[{day:'2026-12-25',data:{ipc:['2026-11',1],china:['2025-11',2]}},
 {day:today,data:{brent:['2026-11',3],ipc:['2026-11',4]}}];
assert.equal(snapshot(feed,'2026-12-25').data.ipc[1],1);
assert.equal(snapshot(feed,'2026-12-24'),null);
assert.equal(snapshot(feed,'2027-01-06'),null);
assert.equal(snapshot(feed,today).data.china,undefined);
assert.equal(snapshot(feed,today).data.ipc[1],4);
assert.equal(run({...d,feed}).macroMonths,0);
const series=[...history,make(month)].map((h,i)=>({day:h.daily[19].day,data:Object.fromEntries(
  ['imacec','ipc','desempleo','tpm','dolar','brent','china','vestuario'].map(k=>[k,[new Date(Date.UTC(2024,i-1,1)).toISOString().slice(0,7),i%5]]))}));
assert.ok(run({...d,feed:series}).macroMonths>=12);
const sample=Array.from({length:12},(_,i)=>({month:String(i),actual:{sale:100,orders:30},
 models:{base:{sale:110,orders:34},direct:{sale:101,orders:31},smooth:{sale:120,orders:31}}}));
assert.equal(validate(sample,sample[0]).selected,'direct');
sample[11].models.direct.orders=90;
assert.equal(validate(sample,sample[0]).selected,'base');
assert.equal(validate(sample.slice(0,11),sample[0]).candidate,null);
console.log('OK: referencia, datos incompletos, cortes cronológicos, señales, escenarios y reversión.');
const preview=run({...d,history:history.slice(-10)});
assert.equal(preview.check.months,7);
assert.equal(preview.coverage.initial,3);
assert.equal(preview.check.comparison.length,4);
assert.ok(preview.check.comparison.every(x=>x.sale.wape>=0&&x.orders.wape>=0));
assert.equal(preview.check.selected,'base');
const invalid=run({...d,history:[{...history[0],closed:false},{...history[1],sale:3},{...history[2],daily:[]},...history.slice(-10)]});
assert.deepEqual(invalid.coverage,{monthly:1,open:1,partial:1,initial:3,failed:['2024-02']});
console.log('OK: diagnóstico de exclusiones y comparación provisional sin cambio de modelo.');
