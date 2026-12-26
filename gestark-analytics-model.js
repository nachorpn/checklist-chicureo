// Worker privado, sin persistencia. El único recurso importado es el cálculo de referencia.
'use strict';
if (typeof importScripts === 'function') importScripts('./gestark-analytics.js?v=proy2b');
const {forecast, OPERATING_CALENDAR} = globalThis.GestarkAnalyticsCore;
const variables = ['imacec','ipc','desempleo','tpm','dolar','brent','china','vestuario'];
const pad = n => String(n).padStart(2,'0');
const weekday = day => new Date(day+'T12:00:00Z').getUTCDay();
const sum = (a, f) => a.reduce((s,x)=>s+f(x),0);
const mean = a => sum(a,x=>x)/a.length;
const cap = (x,a,b) => Math.max(a,Math.min(x,b));
const dot = (a,b) => sum(a.map((v,i)=>v*b[i]),v=>v);
const fields = ['sale','orders'];
const monthIndex = m => Number(m.slice(0,4))*12+Number(m.slice(5,7));
const validDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0,10)===d;

// Calendario retrospectivo para pruebas. No cambia metas, termómetro ni gráficos.
function schedule(month) {
  if (OPERATING_CALENDAR[month]) return OPERATING_CALENDAR[month];
  const special = {
    2024:'03-29 03-30 06-20 09-20', 2025:'04-18 04-19 06-20', 2026:'04-03 04-04 06-21'
  }[month.slice(0,4)];
  if (!special) return [];
  const holidays = ('01-01 05-01 05-21 06-29 07-16 08-15 09-18 09-19 10-12 10-31 11-01 12-08 12-25 '+special).split(' ');
  const days=[];
  for(let n=1;n<=31;n++){
    const d=month+'-'+pad(n);
    if(validDay(d)&&weekday(d)!==0&&!holidays.includes(d.slice(5)))days.push(String(n));
  }
  return days;
}
function historyRows(h) {
  if (!h.closed || h.issues?.length || h.conflicts?.length || !Array.isArray(h.daily)) return null;
  const dates=schedule(h.month).map(n=>h.month+'-'+pad(n));
  const rows=[...h.daily].sort((a,b)=>a.day.localeCompare(b.day));
  if (!dates.length || rows.length!==dates.length || !rows.every((r,i)=>r.day===dates[i] &&
      fields.every(k=>Number.isSafeInteger(r[k])&&r[k]>=0))) return null;
  if (fields.some(k=>sum(rows,r=>r[k])<=0 || (h[k]!=null && sum(rows,r=>r[k])!==h[k])))return null;
  return rows;
}
function snapshot(feed,t) {
  if(!Array.isArray(feed))return null;
  const recent=feed.filter(s=>validDay(s?.day)&&s.day<=t&&Date.parse(t)-Date.parse(s.day)<=7*86400000)
    .sort((a,b)=>b.day.localeCompare(a.day));
  if(!recent.length)return null;
  const data={};
  for(const current of recent)for(const k of variables){
    const pair=current.data?.[k];
    if(data[k]||!Array.isArray(pair))continue;
    const [m,v]=pair, lag=monthIndex(t)-monthIndex(String(m));
    if(/^\d{4}-(0[1-9]|1[0-2])$/.test(m)&&m<current.day.slice(0,7)&&lag>=1&&
       lag<=(['china','vestuario'].includes(k)?6:3)&&Number.isFinite(v)&&Math.abs(v)<=1000)data[k]=[m,v,current.day];
  }
  return {day:recent[0].day,data};
}

// Regresión ridge, intercepto libre. Las regularizaciones positivas mantienen el sistema definido.
function ridge(x,y,weights,lambda) {
  const n=x[0].length, a=Array.from({length:n},()=>Array(n+1).fill(0));
  x.forEach((row,k)=>{
    for(let i=0;i<n;i++){
      const w=weights[k]*row[i];
      for(let j=0;j<n;j++)a[i][j]+=w*row[j];
      a[i][n]+=w*y[k];
    }
  });
  for(let i=1;i<n;i++)a[i][i]+=lambda;
  for(let i=0;i<n;i++){
    const pivot=a[i][i];
    for(let j=i;j<=n;j++)a[i][j]/=pivot;
    for(let k=0;k<n;k++)if(k!==i){
      const factor=a[k][i];
      for(let j=i;j<=n;j++)a[k][j]-=factor*a[i][j];
    }
  }
  return a.map(r=>r[n]);
}
function features(day) {
  const n=Number(day.slice(-2)), angle=monthIndex(day)*Math.PI/6;
  const last=new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),0)).getUTCDate();
  return [1,...[1,2,3,4,5,6].map(d=>+(weekday(day)===d)),+(n<=5),+(n>=14&&n<=16),
    +(last-n<5),Math.sin(angle),Math.cos(angle),+(day.slice(5,7)==='12'&&n>=18&&n<=24)];
}
function predict(rows,seen,remaining,base) {
  const train=rows.slice(-360).concat(seen);
  const x=train.map(r=>features(r.day)), weights=train.map((_,i)=>2**((i+1-train.length)/75));
  const design=remaining.map(features);
  function series(fn) {
    const y=train.map(fn), beta=ridge(x,y,weights,5);
    return design.map(v=>Math.max(0,dot(v,beta)));
  }
  const order=series(r=>r.orders), sales=series(r=>r.sale);
  // Una OF tiene el mismo peso al estimar su importe medio, incluso en días de bajo volumen.
  const recent=train.slice(-50), count=sum(recent,r=>r.orders);
  const ticket=count?sum(recent,r=>r.sale)/count:0;
  const observed=k=>sum(seen,r=>r[k]);
  const total=(k,more)=>Math.round(observed(k)+more);
  const orders=total('orders',sum(order,v=>v));
  const direct={sale:total('sale',sum(sales,v=>v)),orders};
  const separate={sale:total('sale',sum(order,v=>v)*ticket),orders};
  const smooth={};
  for(const key of fields){
    const estimates=remaining.map(day=>{
      const same=train.filter(r=>weekday(r.day)===weekday(day)).slice(-12);
      return same.reduce((a,r)=>0.25*r[key]+0.75*a,same[0]?.[key]??observed(key)/seen.length);
    });
    smooth[key]=total(key,sum(estimates,x=>x));
  }
  return {base,direct,separate,smooth};
}
// Cada fila económica se conoce a la fecha de su captura. El ajuste aprende sobre errores previos.
function economicAdjustment(trials,cur){
  const usable=trials.filter(b=>b.z).slice(-36);
  if(!cur.z || usable.length<12)return;
  const centers=variables.map((_,i)=>mean(usable.map(b=>b.z[i])));
  const sd=centers.map((m,i)=>Math.sqrt(mean(usable.map(b=>(b.z[i]-m)**2)))||1);
  const scale=b=>[1,...b.z.map((v,i)=>cap((v-centers[i])/sd[i],-3,3))];
  const x=usable.map(scale), result={};
  for(const k of fields){
    const y=usable.map(b=>cap((b.actual[k]-b.models.base[k])/Math.max(1,b.models.base[k]),-0.4,0.4));
    const coef=ridge(x,y,usable.map(()=>1),16);
    result[k]=Math.max(cur.observed[k],Math.round(cur.models.base[k]*(1+cap(dot(scale(cur),coef),-0.15,0.15))));
  }
  cur.models.macro=result;
}
function trial(month,seen,past,base,feed,day,actual=null){
  const future=schedule(month).slice(seen.length).map(n=>month+'-'+pad(n));
  const models=predict(past,seen,future,base);
  const data=snapshot(feed,day)?.data;
  const z=variables.every(k=>data?.[k])?variables.map(k=>data[k][1]):null;
  return {month,models,actual,z,observed:{sale:sum(seen,r=>r.sale),orders:sum(seen,r=>r.orders)}};
}
function metrics(sample,name,k) {
  const err=sample.map(b=>b.models[name][k]-b.actual[k]);
  const abs=err.map(Math.abs);
  return {wape:sum(abs,x=>x)/sum(sample,b=>b.actual[k]),mae:mean(abs),bias:mean(err),
    rmse:Math.sqrt(mean(err.map(e=>e*e)))};
}
function validate(trials,current){
  const enough=trials.length>=12;
  const testing=trials.slice(-6), tune=trials.slice(0,-6);
  const comparison=trials.length>=3 ? ['base','direct','separate','smooth'].filter(name=>trials.every(t=>t.models[name])).map(name=>({
    name,sale:metrics(trials,name,'sale'),orders:metrics(trials,name,'orders')
  })) : [];
  const result={months:trials.length,selected:'base',candidate:null,comparison};
  if(!enough)return result;
  // Selección independiente de los seis últimos cierres.
  const pool=Object.keys(current.models).filter(k=>k!=='base'&&trials.slice(-12).every(b=>b.models[k]));
  const score=k=>{
    const sample=tune.slice(-6);
    return metrics(sample,k,'sale').wape+metrics(sample,k,'orders').wape;
  };
  const best=pool.sort((a,b)=>score(a)-score(b))[0];
  if(!best)return result;
  const stats=k=>Object.fromEntries(fields.map(f=>[f,metrics(testing,k,f)]));
  const a=stats('base'), b=stats(best);
  const wins=testing.filter(t=>Math.abs(t.actual.sale-t.models[best].sale)<Math.abs(t.actual.sale-t.models.base.sale)).length;
  const passed=score(best)<score('base') && wins>=4 && a.sale.wape>0 &&
    b.sale.wape<=0.95*a.sale.wape && b.orders.wape<=a.orders.wape && b.sale.rmse<=a.sale.rmse;
  return {...result,candidate:best,selected:passed?best:'base',baseline:a,challenger:b,wins,
    start:testing[0].month,end:testing.at(-1).month};
}
// Errores conjuntos de venta y volumen, sin asumir independencia ni normalidad.
function scenarios(trials,cur,name) {
  const pool=trials.filter(b=>b.models[name]).slice(-36);
  if(pool.length<12)return null;
  let seed=2147483;
  const sales=[],orders=[];
  const draw=(b,k)=>Math.max(cur.observed[k],Math.round(cur.models[name][k]*
    (1+(b.actual[k]-b.models[name][k])/Math.max(1,b.models[name][k]))));
  for(let i=0;i<10000;i++){
    seed=(seed*16807)%2147483647;
    const b=pool[Math.floor(seed/2147483647*pool.length)];
    sales.push(draw(b,'sale'));
    orders.push(draw(b,'orders'));
  }
  const quantiles=a=>{
    a.sort((x,y)=>x-y);
    return [a[999],a[4999],a[8999]];
  };
  return {sale:quantiles(sales),orders:quantiles(orders),size:pool.length};
}
function run({history,current,today,feed}){
  const signals=snapshot(feed,today);
  const previous=history.filter(h=>h.month<current.month).sort((a,b)=>a.month.localeCompare(b.month));
  const raw=[],past=[],trials=[];
  const coverage={monthly:0,open:0,partial:0,initial:0,failed:[]};
  const baseFor=(d,t,cal)=>forecast(d,t,raw.slice(-90),cal);
  const dates=schedule(current.month).map(n=>current.month+'-'+pad(n));
  const k=current.rows.length;
  if(!dates.length||current.month!==today.slice(0,7)||k<3||k>=dates.length||
      current.rows.some((r,i)=>r.day!==dates[i]||r.day>today||fields.some(f=>!Number.isSafeInteger(r[f])||r[f]<0))||
      fields.some(f=>sum(current.rows,r=>r[f])!==current[f]))return {signals};
  for(const h of previous){
    const rows=historyRows(h);
    if(!rows){
      if(!h.daily?.length)coverage.monthly++;
      else if(!h.closed || h.issues?.length)coverage.open++;
      else{
        coverage.partial++;
        coverage.failed.push(h.month);
      }
    }
    if(rows){
      const count=cap(Math.round(k/dates.length*rows.length),3,rows.length-1);
      const seen=rows.slice(0,count), t=seen.at(-1).day;
      const d={month:h.month,rows:seen,sale:sum(seen,r=>r.sale),orders:sum(seen,r=>r.orders),conflicts:[],issues:[]};
      const base=baseFor(d,t,{[h.month]:schedule(h.month)});
      if(base && past.length>=60){
        const actual={sale:sum(rows,r=>r.sale),orders:sum(rows,r=>r.orders)};
        const b=trial(h.month,seen,past,base,feed,t,actual);
        economicAdjustment(trials,b);
        trials.push(b);
      }
      else coverage.initial++;
      past.push(...rows);
    }
    // Reproducir la referencia de la versión 1 con la misma ventana que en producción.
    raw.push(...(h.daily||[]).filter(r=>validDay(r.day)&&r.day.slice(0,7)===h.month).sort((a,b)=>a.day.localeCompare(b.day)));
  }
  const base=baseFor(current,today,OPERATING_CALENDAR);
  if(!base||!base.remaining||past.length<60)return {signals,coverage,days:past.length};
  const cur=trial(current.month,current.rows,past,base,feed,today);
  economicAdjustment(trials,cur);
  const check=validate(trials,cur);
  const chosen=cur.models[check.selected];
  return {signals,check,coverage,days:past.length,macroMonths:trials.filter(t=>t.z).length,
    base,chosen,alternative:cur.models[check.candidate],range:scenarios(trials,cur,check.selected)};
}
if(typeof module!=='undefined')module.exports={run,validate,schedule,snapshot,historyRows,scenarios,trial,economicAdjustment};
else self.onmessage=({data})=>self.postMessage(run(data));
