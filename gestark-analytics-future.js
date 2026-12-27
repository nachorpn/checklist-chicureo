/* Proyección mensual de planificación. Sin red, almacenamiento ni dependencias. */
(function (root) {
'use strict';
const keys=['sale','orders'];
const index=m=>Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
const stamp=i=>Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0');
const valid=m=>typeof m==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(m);
const positive=x=>Number.isSafeInteger(x)&&x>0;
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const mean=arr=>sum(arr)/arr.length;
const median=arr=>{
  const a=[...arr].sort((x,y)=>x-y);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
};
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
function clean(history,origin){
  const months=new Map();
  for(const h of history){
    if(!valid(h?.month)||index(h.month)>=origin)continue;
    const t=index(h.month);
    if(months.has(t)||!h.closed||h.conflicts?.length||h.issues?.length){
      months.set(t,null);continue;
    }
    const rows=h.daily||[];
    if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.day!=='string'||!r.day.startsWith(h.month+'-')||
      !Number.isFinite(Date.parse(r.day))||new Date(r.day).toISOString().slice(0,10)!==r.day)||
      new Set(rows.map(r=>r.day)).size!==rows.length){months.set(t,null);continue;}
    const item={t};
    for(const k of keys){
      if(rows.length && rows.every(r=>Number.isSafeInteger(r[k])&&r[k]>=0)){
        const total=sum(rows.map(r=>r[k]));
        if(positive(total)&&(h[k]==null||total===h[k]))item[k]=total;
      }else if(!rows.length&&positive(h[k]))item[k]=h[k];
    }
    months.set(t,item);
  }
  return [...months.values()].filter(Boolean).sort((a,b)=>a.t-b.t);
}

// Nivel y patrón estacional en logaritmos. La pendiente procede solo de parejas interanuales.
function fit(points,cut){
  const rows=points.filter(r=>r.t<cut&&r.t>=cut-48);
  if(rows.length<12||cut-rows.at(-1).t>4)return null;
  const values=new Map(rows.map(r=>[r.t,Math.log(r.value)]));
  const pairs=rows.filter(r=>r.t>=cut-18&&values.has(r.t-12)).map(r=>values.get(r.t)-values.get(r.t-12));
  const slope=pairs.length>=4?clamp(median(pairs),-Math.log(1.4),Math.log(1.4))/12:0;
  const level=rows.map(r=>({t:r.t,v:values.get(r.t)+slope*(cut-1-r.t)}));
  const center=median(level.map(r=>r.v));
  const seasons=Array.from({length:12},(_,m)=>{
    const past=level.filter(r=>r.t%12===m);
    if(!past.length)return center;
    const weight=r=>Math.pow(.5,(cut-1-r.t)/24);
    return sum(past.map(r=>weight(r)*r.v))/sum(past.map(weight));
  });
  return t=>Math.exp(seasons[t%12]+slope*(1-Math.pow(.94,t-cut+1))/.06);
}
function train(history,key,origin,now){
  const points=history.filter(r=>positive(r[key])).map(r=>({t:r.t,value:r[key]}));
  const predict=fit(points,origin);
  if(!predict)return null;
  const errors=[],scores=[];
  // Para h meses, el último dato permitido es el de t-h. La ventana se expande por fecha.
  for(const h of [1,3,6,12,24]){
    const sample=[];
    for(const p of points){
      const past=fit(points,p.t-h+1);
      if(past)sample.push({actual:p.value,estimate:past(p.t)});
    }
    if(h===1)errors.push(...sample);
    if(sample.length>=3)scores.push({h,n:sample.length,
      wape:sum(sample.map(e=>Math.abs(e.actual-e.estimate)))/sum(sample.map(e=>e.actual))});
  }
  const logErrors=errors.map(e=>Math.abs(Math.log(e.actual/e.estimate))).sort((a,b)=>a-b);
  const radius=errors.length>=8?logErrors[Math.ceil(.8*errors.length)-1]:null;
  const wape=scores[0]?.wape??null;
  // La estimación en curso no se registra como cierre ni participa en la prueba retrospectiva.
  const hasLive=positive(now?.[key])&&positive(now.total)&&now.completed>=3&&now.completed<=now.total;
  const shift=hasLive?clamp(Math.log(now[key]/predict(origin)),-.25,.25)*now.completed/now.total:0;
  function value(t){
    const h=t-origin;
    const n=predict(t)*Math.exp(h>0?shift*Math.pow(.5,h/4):0);
    return Math.max(1,Math.round(n));
  }
  return {points,value,radius,wape,count:errors.length,hasLive,scores};
}

function build(history,month,now=null,includeCutoff=false){
  if(!valid(month))throw Error('Período inválido');
  const origin=index(month), cut=origin+(includeCutoff?1:0), closed=clean(history,cut);
  const models=Object.fromEntries(keys.map(k=>[k,train(closed,k,cut,includeCutoff?null:now)]));
  if(!models.sale&&!models.orders)return null;
  const summary={};
  const reference=new Map();
  for(const key of keys){
    const model=models[key];
    if(!model)continue;
    const {count,wape,points,radius,hasLive}=model;
    summary[key]={count,wape,months:points.length,last:stamp(points.at(-1).t),radius,hasLive,scores:model.scores};
    for(let t=origin-11;t<=origin;t++){
      let v=points.find(p=>p.t===t)?.value,kind='closed';
      if(t===origin&&hasLive){v=now[key];kind='current';}
      if(v==null){
        const estimate=fit(points,t);
        if(!estimate)continue;
        v=Math.round(estimate(t));kind='estimated';
      }
      const row=reference.get(t)||{month:stamp(t),kinds:{}};
      row[key]=v;row.kinds[key]=kind;reference.set(t,row);
    }
  }
  const rows=Array.from({length:24},(_,i)=>{
    const h=i+1, row={month:stamp(origin+h),h};
    for(const key of keys)if(models[key])row[key]=models[key].value(origin+h);
    return row;
  });
  return {rows,summary,reference:[...reference.values()]};
}

// Variaciones anuales respecto del escenario central. Los intervalos se calculan por separado.
function scenario(plan,demand=0,ticket=0){
  if(![demand,ticket].every(v=>Number.isFinite(v)&&Math.abs(v)<=30))throw Error('Supuesto fuera de rango');
  return plan.rows.map(r=>{
    const row={month:r.month,h:r.h};
    const volume=(1+demand/100)**(r.h/12);
    for(const k of keys){
      if(!positive(r[k]))continue;
      const v=Math.max(1,Math.round(r[k]*volume*(k==='sale'?(1+ticket/100)**(r.h/12):1)));
      const radius=plan.summary[k].radius;
      row[k]=v;
      // Escala creciente con el horizonte. Los extremos agregados son envolventes, no cuantiles conjuntos.
      if(radius!==null){
        const spread=radius*Math.sqrt(1+(r.h-1)/12);
        row[k+'Low']=Math.max(0,Math.floor(v*Math.exp(-spread)));
        row[k+'High']=Math.ceil(v*Math.exp(spread));
      }
    }
    return row;
  });
}
function summarize(rows){
  const result={};
  for(const k of keys)for(const suffix of ['','Low','High']){
    const field=k+suffix;
    result[field]=rows.length&&rows.every(r=>Number.isSafeInteger(r[field]))?sum(rows.map(r=>r[field])):null;
  }
  return result;
}
function group(plan,rows,year){
  const selected=rows.filter(r=>r.month.slice(0,4)===year);
  const quarters=[];
  for(let i=0;i<4;i++){
    const part=selected.filter(r=>Math.floor((+r.month.slice(5)-1)/3)===i);
    if(part.length)quarters.push({quarter:i+1,rows:part,...summarize(part)});
  }
  const before=new Map([...plan.reference,...rows].map(r=>[r.month,r]));
  const previous=selected.map(r=>before.get(stamp(index(r.month)-12)));
  const growth={},baseline={};
  const totals=summarize(selected);
  for(const k of keys){
    if(!positive(totals[k])||!previous.every(r=>positive(r?.[k])))continue;
    const estimated=previous.filter(r=>r.kinds?.[k]==='estimated');
    if(estimated.length>1)continue;
    baseline[k]={total:sum(previous.map(r=>r[k])),estimated:estimated.map(r=>r.month),
      current:previous.some(r=>r.kinds?.[k]==='current'),future:previous.some(r=>r.h>0)};
    growth[k]=100*(totals[k]/baseline[k].total-1);
  }
  return {selected,quarters,growth,baseline,totals};
}
// El corte del informe ya está cerrado. Nunca usar meses posteriores ni señales en vivo.
function reportOutlook(history,period){
  const plan=build(history,period,null,true);
  if(!plan)return null;
  const year=String(+period.slice(0,4)+1);
  function view(demand,ticket){
    const rows=scenario(plan,demand,ticket);
    const annual=group(plan,rows,year);
    return {monthly:rows[0],annual:{...annual.totals,year,months:annual.selected}};
  }
  const base=view(0,0),low=view(-5,-2),high=view(5,2);
  for(const key of ['monthly','annual']){
    const b=base[key];
    if(!positive(b.sale)&&!positive(b.orders)){base[key]=null;continue;}
    b.scenarios=[low[key],{sale:b.sale,orders:b.orders},high[key]];
  }
  return base;
}
root.GestarkFuture={reportOutlook,build,scenario,summarize,group};
})(globalThis);
