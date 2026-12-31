/* Gestark Analytics - lectura exclusivamente; no cifras de negocio en este archivo. */
(function(root){
'use strict';
const HIST='gestark_analytics_historico_v1',SALES='gestark_ventas_diarias_v1';
const num=v=>Number.isSafeInteger(v)&&v>=0;
const monthOk=m=>typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m);
function dayOk(d){if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const t=new Date(d+'T12:00:00Z');return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===d;}
const sum=(rows,key)=>rows.reduce((a,r)=>a+r[key],0);
// Excepción aprobada para el desglose de Mesón. El total oficial permanece en OFS.
function reviewDeskMargin(h){
 if(h?.month!=='2026-05'||h.closed!==true||h.cutoff||h.issues?.length!==1||
    h.issues[0]!=='Mesón supera OF totales en 20; se conserva OF total de columna I.'||
    !Array.isArray(h.daily)||h.daily.length!==24||h.conflicts?.length)return h;
 const rows=h.daily;
 if(new Set(rows.map(r=>r.day)).size!==rows.length||
    rows.some(r=>!dayOk(r.day)||!r.day.startsWith('2026-05-')||!num(r.orders)||!num(r.sale))||
    sum(rows,'orders')!==h.orders||sum(rows,'sale')!==h.sale)return h;
 const day=rows.find(r=>r.day==='2026-05-20');
 if(!day||!num(day.desk)||day.desk-day.orders!==20||
    rows.some(r=>r!==day&&r.desk>r.orders))return h;
 return {...h,issues:[],deskMargin:true};
}
function monthData(month,h,live=[],today){
 h=reviewDeskMargin(h);
 if(!monthOk(month))throw Error('Mes inválido');
 const original=h&&h.month===month?h:null, issues=[...(original?.issues||[])], merged=new Map(),conflicts=[];
 const valid=r=>dayOk(r.day)&&r.day.slice(0,7)===month&&r.day<=today&&num(r.sale)&&num(r.orders);
 for(const r of original?.daily||[]){if(!valid(r)||merged.has(r.day))throw Error('Histórico diario inválido');merged.set(r.day,{...r,origin:'Excel'});}
 for(const r of live){if(!valid(r)){issues.push('Registro Gestark inválido o futuro; no contabilizado.');continue;}const before=merged.get(r.day);
  if(before&&(before.sale!==r.sale||before.orders!==r.orders))conflicts.push({day:r.day,excel:{sale:before.sale,orders:before.orders},gestark:{sale:r.sale,orders:r.orders}});
  if(!before&&original?.closed)issues.push('Día Gestark no incluido en cierre Excel: '+r.day);
  merged.set(r.day,{day:r.day,sale:r.sale,orders:r.orders,deliveries:before?.deliveries??null,origin:before?'Gestark + Excel':'Gestark',excelSale:before?.sale??null,excelOrders:before?.orders??null});}
 const rows=[...merged.values()].sort((a,b)=>a.day.localeCompare(b.day)), monthlyOnly=original&&!original.daily?.length;
 if(monthlyOnly&&live.length)issues.push('Histórico mensual sin desglose: registros Gestark no se suman al total histórico.');
 const sale=monthlyOnly?original.sale:rows.length?sum(rows,'sale'):null,orders=monthlyOnly?original.orders:rows.length?sum(rows,'orders'):null;
 const deliveries=original?.deliveries??null,avg=sale!==null&&orders>0?sale/orders:null;
 const byWeek=new Map();for(const r of monthlyOnly?[]:rows){const day=new Date(r.day+'T12:00:00Z').getUTCDay();const x=byWeek.get(day)||{day,count:0,sale:0,orders:0};x.count++;x.sale+=r.sale;x.orders+=r.orders;byWeek.set(day,x);}
 return {month,sale,orders,avg,deliveries,rows,issues,conflicts,...(original?.deskMargin?{deskMargin:true}:{}),monthlyOnly:!!monthlyOnly,closed:(!issues.length&&!conflicts.length)&&!!original?.closed,days:monthlyOnly?null:rows.length||null,starken:original?.starken??null,greenbox:original?.greenbox??null,cutoff:original?.cutoff??null,deliveryCoverage:original?.cutoff|| (original?.closed?'mes completo según Excel':null),byWeek:[...byWeek.values()],best:(monthlyOnly?[]:rows).reduce((a,r)=>!a||r.sale>a.sale?r:a,null)};
}
// Cierre comercial autorizado. La huella verifica las 25 jornadas conciliadas
// sin publicar sus importes ni marcar como completas las entregas parciales.
async function reportMonth(month,h,live,t){
 const d=monthData(month,h,live,t);
 if(month!=='2026-12'||d.closed||!h||d.issues.length||d.conflicts.length||
    d.monthlyOnly||d.rows.length!==25||t<'2026-12-31'||!root.crypto?.subtle||
    new Set(live.map(r=>r.day)).size!==live.length)return d;
 const bytes=new TextEncoder().encode(JSON.stringify(d.rows.map(r=>[r.day,r.sale,r.orders])));
 const hash=await root.crypto.subtle.digest('SHA-256',bytes);
 const id=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
 if(id!=='83a2b825a72f2929f9e29e04bff1e5894afa5ba1b13020c62315e5d568d665a1')return d;
 return {...d,closed:true,commercialClose:true,deliveries:null};
}
function annualData(year,months,limit){const included=months.filter(m=>m.month.startsWith(year+'-')&&Number(m.month.slice(-2))<=limit);const coverage=key=>included.filter(m=>Number.isFinite(m[key])).length;const total=key=>coverage(key)===limit&&included.length===limit?sum(included,key):null;const sale=total('sale'),orders=total('orders');return {month:year+' · '+limit+' meses',sale,orders,avg:sale!==null&&orders>0?sale/orders:null,deliveries:total('deliveries'),starken:total('starken'),greenbox:total('greenbox'),days:total('days'),rows:included.flatMap(m=>m.rows),conflicts:included.flatMap(m=>m.conflicts),issues:included.flatMap(m=>m.issues),coverage:{sale:coverage('sale'),orders:coverage('orders'),expected:limit},closed:included.every(m=>m.closed)&&included.length===limit};}
// Calendario operativo de referencia L-S, excluye festivos: mismo calendario revisado de Mis Viajes, dic 2026–dic 2027. No extrapolar años sin validar.
const OPERATING_CALENDAR={"2026-11":["2","3","4","5","6","7","9","10","11","12","13","14","16","17","18","19","20","21","23","24","25","26","27","28","30"],"2026-12":["1","2","3","4","5","7","9","10","11","12","14","15","16","17","18","19","21","22","23","24","26","28","29","30","31"],"2027-01":["2","4","5","6","7","8","9","11","12","13","14","15","16","18","19","20","21","22","23","25","26","27","28","29","30"],"2027-02":["1","2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","26","27"],"2027-03":["1","2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","29","30","31"],"2027-04":["1","2","3","5","6","7","8","9","10","12","13","14","15","16","17","19","20","21","22","23","24","26","27","28","29","30"],"2027-05":["3","4","5","6","7","8","10","11","12","13","14","15","17","18","19","20","22","24","25","26","27","28","29","31"],"2027-06":["1","2","3","4","5","7","8","9","10","11","12","14","15","16","17","18","19","22","23","24","25","26","29","30"],"2027-07":["1","2","3","5","6","7","8","9","10","12","13","14","15","17","19","20","21","22","23","24","26","27","28","29","30","31"],"2027-08":["2","3","4","5","6","7","9","10","11","12","13","14","16","17","18","19","20","21","23","24","25","26","27","28","30","31"],"2027-09":["1","2","3","4","6","7","8","9","10","11","13","14","15","16","20","21","22","23","24","25","27","28","29","30"],"2027-10":["1","2","4","5","6","7","8","9","12","13","14","15","16","18","19","20","21","22","23","25","26","27","28","29","30"],"2027-11":["2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","26","27","29","30"],"2027-12":["1","2","3","4","6","7","9","10","11","13","14","15","16","17","18","20","21","22","23","24","27","28","29","30","31"]};
// Informe de avance y termómetro: jornadas completas L–V del calendario validado.
const ADVANCE_CALENDAR=Object.fromEntries(Object.entries(OPERATING_CALENDAR).map(([month,days])=>[month,days.filter(n=>{const day=new Date(month+'-'+String(n).padStart(2,'0')+'T12:00:00Z').getUTCDay();return day>=1&&day<=5;})]));
function dailyGoal(d,today,calendar=OPERATING_CALENDAR){
 const m=today.slice(0,7),days=calendar[m];if(d.month!==m||!dayOk(today)||!Array.isArray(days))return null;
 const expected=days.map(n=>m+'-'+String(n).padStart(2,'0'));
 const recorded=new Set(d.rows.map(r=>r.day));
 const remaining=expected.filter(x=>x>today||(x===today&&!recorded.has(x)));
 const missing=expected.filter(x=>x<today&&!recorded.has(x));
 const completed=expected.filter(x=>x<=today&&recorded.has(x)).length;
 const target=t=>{if(!num(d.sale)||!Number.isFinite(t)||t<=0)return {target:t??null,gap:null,perDay:null,surplus:null};const gap=Math.max(0,t-d.sale);return {target:t,gap,perDay:gap===0?0:remaining.length?Math.ceil(gap/remaining.length):null,surplus:Math.max(0,d.sale-t)};};
 return {remaining:remaining.length,missing,completed,total:expected.length,starken:target(d.starken),greenbox:target(d.greenbox),official:target(d.officialGoal)};
}
function forecast(d,t,reference=[],calendar=OPERATING_CALENDAR){const p=dailyGoal(d,t,calendar);if(!p||p.missing.length||d.conflicts.length||d.issues.length||d.monthlyOnly||p.completed<3||!Number.isFinite(d.sale)||!Number.isFinite(d.orders))return null;const dayOf=x=>new Date(x+'T12:00:00Z').getUTCDay();const remaining=calendar[d.month].map(n=>d.month+'-'+String(n).padStart(2,'0')).filter(x=>x>t||(x===t&&!d.rows.some(r=>r.day===x)));const observed=d.rows.filter(r=>calendar[d.month].includes(String(Number(r.day.slice(-2)))));if(observed.length!==p.completed)return null;const past=reference.filter(r=>r.day<t&&num(r.sale)&&num(r.orders));const useWeekday=past.length>=30&&[...remaining,...observed.map(r=>r.day)].every(x=>past.filter(r=>dayOf(r.day)===dayOf(x)).length>=4);const estimate=key=>{const base=sum(observed,key)/observed.length;if(!useWeekday)return Math.round(sum(observed,key)+base*remaining.length);const all=sum(past,key)/past.length;if(!all)return Math.round(sum(observed,key)+base*remaining.length);const avg=days=>days.reduce((s,x)=>{const subset=past.filter(r=>dayOf(r.day)===dayOf(x));return s+sum(subset,key)/subset.length/all;},0);const denom=avg(observed.map(r=>r.day));return Math.round(sum(observed,key)+(denom?sum(observed,key)/denom*avg(remaining):base*remaining.length));};const sale=estimate('sale'),orders=estimate('orders');return {sale,orders,avg:orders?sale/orders:null,method:useWeekday?'Ritmo actual ajustado por estacionalidad semanal':'Extrapolación del promedio diario',sample:past.length,completed:p.completed,total:p.total,remaining:p.remaining};}
// Solo para la vista de cierre. Los cierres contables y el modelo validado
// conservan sus requisitos de conciliación y cobertura completa.
function previewClose(d,t,prior=[]){
  if(d.month!==t.slice(0,7))return {reason:'Selecciona el mes en curso para estimar su cierre.'};
  const cal=dailyGoal(d,t);
  if(!cal)return {reason:'Falta el calendario operativo de este mes.'};
  if(d.monthlyOnly&&!d.rows.length)return {reason:'Solo existe el consolidado mensual. Se necesita el desglose diario de ventas y OF.'};
  const notes=[];
  if(d.monthlyOnly){
    d={...d,sale:sum(d.rows,'sale'),orders:sum(d.rows,'orders')};
    notes.push('Se utiliza el detalle diario de Gestark sin sumar el consolidado de Excel.');
  }
  if(cal.missing.length)notes.push('Sin registro el '+cal.missing.map(x=>x.slice(8)+'/'+x.slice(5,7)).join(', ')+'.');
  if(d.conflicts.length)notes.push('Hay diferencias con Excel el '+d.conflicts.map(x=>x.day).join(', ')+'. Se usa el registro de Gestark una sola vez.');
  if(d.issues.length)notes.push(...d.issues);
  if(cal.completed<3)return {reason:'Se necesitan tres jornadas operativas con ventas y OF. Hay '+cal.completed+' registradas. '+notes.join(' ')};
  if(!num(d.sale)||!num(d.orders)||d.rows.some(r=>!num(r.sale)||!num(r.orders)||r.day>t)||
     new Set(d.rows.map(r=>r.day)).size!==d.rows.length||sum(d.rows,'sale')!==d.sale||sum(d.rows,'orders')!==d.orders)
    return {reason:'El detalle diario no coincide con los totales. Revisa ventas y OF en Registros.'};
  const dates=OPERATING_CALENDAR[d.month].map(n=>d.month+'-'+n.padStart(2,'0'));
  const observed=d.rows.filter(r=>dates.includes(r.day));
  if(observed.length!==d.rows.length)notes.push('Las ventas fuera del calendario se incluyen solo en el acumulado.');
  if(!notes.length){
    const p=forecast(d,t,prior);
    return p?{p}:{reason:'No se pudo conciliar el detalle con las jornadas del calendario.'};
  }
  const pending=dates.filter(x=>!observed.some(r=>r.day===x));
  const weekday=x=>new Date(x+'T12:00:00Z').getUTCDay();
  const refs=prior.filter(r=>dayOk(r.day)&&r.day<d.month+'-01'&&num(r.sale)&&num(r.orders));
  function estimate(key){
    let total=d[key];
    for(const day of pending){
      const same=observed.filter(r=>weekday(r.day)===weekday(day));
      const comparable=observed.filter(r=>(weekday(r.day)===6)===(weekday(day)===6));
      const historical=refs.filter(r=>weekday(r.day)===weekday(day));
      const pool=same.length?same:comparable.length?comparable:historical.length?historical:observed;
      total+=sum(pool,key)/pool.length;
    }
    return Math.round(total);
  }
  const sale=estimate('sale'),orders=estimate('orders');
  if(!num(sale)||!num(orders))return {reason:'Los importes exceden el rango de cálculo. Revisa los registros.'};
  return {p:{sale,orders,avg:orders?sale/orders:null,completed:cal.completed,total:cal.total,remaining:cal.remaining,
    provisional:true,method:'Proyección provisional',notes,missing:cal.missing.length}};
}
function trend(values){if(values.length<2||values.some(v=>!Number.isFinite(v)||v<=0))return 'Sin comparación válida';const d=values.slice(1).map((v,i)=>v/values[i]-1),s=d.map(v=>Math.abs(v)<=.01?0:Math.sign(v));if(s.every(x=>x===0))return 'Estabilidad';if(s.every(x=>x>=0))return 'Crecimiento sostenido';if(s.every(x=>x<=0))return 'Disminución sostenida';return s.at(-1)>0?'Recuperación':'Comportamiento mixto';}
function shiftDay(date,n){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function lastWeek(today,offset=0){if(!dayOk(today)||!Number.isInteger(offset)||offset<0||offset>52)throw Error('Semana inválida');const day=new Date(today+'T12:00:00Z').getUTCDay(),monday=shiftDay(today,-((day+6)%7)-7*(offset+1));return {start:monday,end:shiftDay(monday,6),dates:Array.from({length:7},(_,i)=>shiftDay(monday,i))};}
function weeklyData(period,months){const expected=[],missing=[],rows=[],issues=[];for(const day of period.dates){const m=day.slice(0,7),cal=OPERATING_CALENDAR[m],d=months.find(x=>x.month===m);if(!cal){issues.push('Calendario no validado: '+m);continue;}if(!cal.includes(String(Number(day.slice(8)))))continue;expected.push(day);if(!d||d.monthlyOnly){missing.push(day);continue;}if(d.conflicts.some(x=>x.day===day)||d.issues.length){issues.push('Diferencias o incidencias pendientes: '+m);continue;}const row=d.rows.find(x=>x.day===day);if(row&&num(row.sale)&&num(row.orders))rows.push(row);else missing.push(day);}const complete=expected.length>0&&!missing.length&&!issues.length&&rows.length===expected.length;const sale=complete?sum(rows,'sale'):null,orders=complete?sum(rows,'orders'):null;return {...period,expected,missing,issues:[...new Set(issues)],rows,complete,sale,orders,avg:orders?sale/orders:null,days:complete?rows.length:null,best:complete?rows.reduce((a,b)=>!a||b.sale>a.sale?b:a,null):null};}
function advancePeriod(start,end,t){if(!dayOk(start)||!dayOk(end)||!dayOk(t)||start>end||end>t)throw Error('Selecciona fechas válidas hasta hoy.');const dates=[];for(let d=start;d<=end;d=shiftDay(d,1)){if(dates.length>=31)throw Error('Selecciona un máximo de 31 días.');dates.push(d);}return {start,end,dates};}
function advanceData(period,months,t,calendar=OPERATING_CALENDAR){const rows=[],missing=[],issues=[],unknown=[];for(const day of period.dates){if(day<period.start||day>period.end||day>t)continue;const m=day.slice(0,7),d=months.find(x=>x.month===m),cal=calendar[m],row=d?.monthlyOnly?null:d?.rows.find(x=>x.day===day);if(d?.conflicts.some(x=>x.day===day)){issues.push('Diferencia pendiente: '+day);continue;}if(d?.issues.length){issues.push('Incidencias del mes: '+m);continue;}if(row&&num(row.sale)&&num(row.orders)){rows.push(row);continue;}if(day===t)continue;if(!cal){unknown.push(day);continue;}if(cal.includes(String(Number(day.slice(8)))))missing.push(day);}const cutoff=rows.at(-1)?.day??null,sale=rows.length?sum(rows,'sale'):null,orders=rows.length?sum(rows,'orders'):null;return {...period,rows,missing,unknown,issues:[...new Set(issues)],cutoff,sale,orders,avg:orders?sale/orders:null,days:rows.length,complete:!!cutoff&&!missing.length&&!unknown.length&&!issues.length,exportable:!!cutoff&&!issues.length};}
// Visualización únicamente: no altera los acumulados ni el motor estadístico.
function dailyChartRows(rows,start,end){const groups={weekdays:[],saturdays:[],other:[]};for(const row of rows.filter(r=>dayOk(r.day)&&r.day>=start&&r.day<=end).sort((a,b)=>a.day.localeCompare(b.day))){const day=new Date(row.day+'T12:00:00Z').getUTCDay();groups[day===6?'saturdays':day===0?'other':'weekdays'].push(row);}return groups;}
// Report-only view models; existing goal and forecasting engines are unchanged.
function reportGoals(d,t,calendar=OPERATING_CALENDAR){const p=dailyGoal(d,t,calendar),cutoff=d.rows.at(-1)?.day??null,cal=calendar[d.month],expectedAtCutoff=Array.isArray(cal)&&cal.length&&dayOk(cutoff)&&cutoff.slice(0,7)===d.month?100*cal.filter(n=>d.month+'-'+String(n).padStart(2,'0')<=cutoff).length/cal.length:null,verified=!!p&&!p.missing.length&&!d.conflicts.length&&!d.issues.length;return {month:d.month,cutoff,sale:d.sale,expectedAtCutoff,remaining:p?.remaining??null,completed:p?.completed??null,total:p?.total??null,missing:p?.missing??[],verified,goals:[['Starken',d.starken,p?.starken],['Green Box',d.greenbox,p?.greenbox]].map(([label,target,pace])=>({label,target:Number.isFinite(target)&&target>0?target:null,achievement:Number.isFinite(d.sale)&&target>0&&!d.conflicts.length&&!d.issues.length?100*d.sale/target:null,gap:Number.isFinite(d.sale)&&target>0&&!d.conflicts.length&&!d.issues.length?Math.max(0,target-d.sale):null,perDay:verified?pace?.perDay??null:null}))};}
// Avance Green Box: calendario L–V propio; las cifras reales y otros informes no cambian.
function advanceReportGoals(d,t){
 const g=reportGoals(d,t,ADVANCE_CALENDAR);
 if(!g.verified&&g.missing.length&&!d.conflicts.length&&!d.issues.length){
   const pace=dailyGoal(d,t,ADVANCE_CALENDAR);
   g.goals.forEach(a=>{a.perDay=(a.label==='Green Box'?pace.greenbox:pace.starken).perDay;});
 }
 return g;
}
// Termómetro: solo cambia el calendario de referencia, nunca los acumulados.
function thermometerGoal(d,t){return dailyGoal(d,t,ADVANCE_CALENDAR);}
function advanceReportData(period,months,t){return advanceData(period,months,t,ADVANCE_CALENDAR);}
function greenBoxAdvance(d,g){const a=g?.goals?.find(x=>x.label==='Green Box')||{},cut=g?.cutoff,expected=g?.expectedAtCutoff??null;return {target:a.target??null,achievement:a.achievement??null,gap:a.gap??null,perDay:a.perDay??null,remaining:g?.remaining??null,expected,periodAverage:d.days>0&&Number.isFinite(d.sale)?d.sale/d.days:null,month:g?.month??null,cutoff:cut??null,monthSale:g?.sale??null,samePeriod:!!g&&d.start===g.month+'-01'&&d.cutoff===cut,verified:!!g?.verified};}
function emergencyModel(all,t){const current=all.find(m=>m.month===t.slice(0,7));if(!current)throw Error('Mes actual no disponible');const closed=all.filter(m=>m.month<current.month),validClosed=m=>m.closed&&!m.conflicts.length&&!m.issues.length&&Number.isFinite(m.sale)&&Number.isFinite(m.orders),years=[...new Set(all.map(m=>m.month.slice(0,4)))].sort(),limit=Number(t.slice(5,7))-1;const summaries=years.map(year=>{const ms=closed.filter(m=>m.month.startsWith(year+'-')),expected=year===t.slice(0,4)?limit:12,eligible=ms.filter(m=>m.closed&&!m.conflicts.length&&!m.issues.length),available=key=>eligible.filter(m=>Number.isFinite(m[key])),metric=key=>{const a=available(key),cmp=a.filter(m=>Number(m.month.slice(5))<=limit);return {value:a.length?sum(a,key):null,coverage:a.length,comparable:limit>0&&cmp.length===limit?sum(cmp,key):null};},s=metric('sale'),o=metric('orders'),e=metric('deliveries');return {year,expected,coverage:s.coverage,sale:s.value,orders:o.value,ordersCoverage:o.coverage,deliveries:e.value,deliveryCoverage:e.coverage,comparableSale:s.comparable,comparableOrders:o.comparable};});const priorRows=closed.filter(validClosed).flatMap(m=>m.rows).sort((a,b)=>a.day.localeCompare(b.day)),g=reportGoals(current,t),p=forecast(current,t,priorRows.slice(-90)),coverage=advanceData(advancePeriod(current.month+'-01',t,t),[current],t);const currentYear=closed.filter(m=>m.month.startsWith(t.slice(0,4))),okYear=currentYear.filter(validClosed);const ytd={sale:okYear.length===limit&&Number.isFinite(current.sale)&&!current.conflicts.length&&!current.issues.length?sum(okYear,'sale')+current.sale:null,orders:okYear.length===limit&&Number.isFinite(current.orders)&&!current.conflicts.length&&!current.issues.length?sum(okYear,'orders')+current.orders:null,closedMonths:okYear.length,expected:limit};return {current,goals:g,forecast:p,coverage,years:summaries,months:all,limit,ytd,generated:t,cutoff:coverage.cutoff,exportable:!!coverage.cutoff&&!current.conflicts.length&&!current.issues.length,priorRows:priorRows.length,invalidMonths:closed.filter(m=>!validClosed(m)).map(m=>m.month)};}
function dateLabel(d){return d?new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z')):'Sin registros';}
function delta(a,b){return typeof a==='number'&&typeof b==='number'&&a>0?(b/a-1)*100:null;}
root.GestarkAnalyticsCore={reportMonth,previewClose,OPERATING_CALENDAR,monthData,annualData,delta,dailyGoal,forecast,trend,lastWeek,weeklyData,advancePeriod,advanceData,dailyChartRows,reportGoals,advanceReportGoals,thermometerGoal,advanceReportData,greenBoxAdvance,emergencyModel,HIST,SALES};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),fmt=n=>n===null||n===undefined?'—':Math.round(n).toLocaleString('es-CL'),clp=n=>n===null||n===undefined?'—':'$'+fmt(n),pct=n=>n===null?'—':(n>0?'+':'')+n.toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const dayNames=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const monthLabel=m=>months[Number(m.slice(-2))-1]+' '+m.slice(0,4);
const today=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn)=>{const n=el('button',text);n.type='button';n.onclick=fn;if(/Compartir|Enviar resumen|Actualizar datos/.test(text))n.dataset.action='primary';else if(/Descargar|Imprimir|PDF|PNG|Resumen mensual|Informe mensual|Ventas anuales|Informe anual/.test(text))n.dataset.action='download';else n.dataset.action='secondary';return n;};
const allowed=()=>{const u=root.GestarkAuth?.getUser();return u?.provider==='firebase'&&u.role==='admin'&&u.username==='CIBC'&&u.uid?u:null;};
let stopMenu=null,dialog=null, generation=0, off=null, stopLive=null, stopGoal=null, clock=null;
function clear(){root.GestarkAnnual?.clear();stopMenu?.();stopMenu=null;generation++;off?.();off=null;stopLive?.();stopLive=null;stopGoal?.();stopGoal=null;if(clock!==null)clearInterval(clock);clock=null;if(dialog){dialog.replaceChildren();dialog.hidden=true;dialog=null;}}
function select(values,selected,change,label){const s=el('select');s.setAttribute('aria-label',label);for(const [v,t] of values){const o=el('option',t);o.value=v;s.append(o);}s.value=selected;s.onchange=()=>change(s.value);return s;}
function section(title){const s=el('section',undefined,'ga-card');s.append(el('h3',title));return s;}
function kpi(label,value,detail){const n=el('div',undefined,'ga-kpi');const v=el('strong',value);if(value==='Meta alcanzada')v.classList.add('ga-text-value');n.append(el('small',label),v);if(detail)n.append(el('small',detail));return n;}
function table(head,rows){const wrap=el('div',undefined,'ga-table');const t=el('table'),h=el('thead'),hr=el('tr');for(const c of head)hr.append(el('th',c));h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');for(const c of row)tr.append(el('td',String(c)));b.append(tr);}t.append(b);wrap.append(t);return wrap;}
function goalCard(label,actual,target){const n=el('div',undefined,'ga-goal');n.append(el('b',label),el('span',clp(target)+' · meta'));if(actual===null||!target){n.append(el('small','No disponible'));return n;}const gap=actual/target*100-100,bar=el('div',undefined,'ga-track'),fill=el('div');fill.style.width=Math.min(100,Math.max(0,actual/target*100))+'%';bar.append(fill);n.append(bar,el('strong',Math.abs(gap)<0.005?'Meta alcanzada':Math.abs(gap).toLocaleString('es-CL',{maximumFractionDigits:2})+'% '+(gap>0?'sobre la meta':'por debajo de la meta')),el('small',clp(Math.abs(actual-target))+(gap>0?' adicionales':' de diferencia')));return n;}
function notice(data){const n=el('div',undefined,'ga-note');const notes=[...data.issues];if(data.deskMargin)notes.push("20 de mayo · Margen aceptado de 20 OF en Mesón. Se conserva el total oficial de la columna OFS.");if(data.conflicts.length)notes.push(data.conflicts.length+' diferencia(s) Excel/Gestark: la vista muestra Gestark, conserva ambos valores y no constituye cierre conciliado.');if(data.monthlyOnly)notes.push('Solo consolidado mensual; no hay detalle diario histórico.');if(data.cutoff)notes.push('Entregas de Excel hasta el '+data.cutoff+'.');if(data.coverage)notes.push('Cobertura ventas '+data.coverage.sale+'/'+data.coverage.expected+' meses · OF '+data.coverage.orders+'/'+data.coverage.expected+'.');if(!notes.length)return null;for(const text of [...new Set(notes)])n.append(el('p',text));return n;}
function paceCard(d){
 const n=section('¿Cuánto debemos vender al día?'),p=dailyGoal(d,today(),ADVANCE_CALENDAR);n.classList.add('ga-pace');
 if(!p){n.append(el('p','Calendario no disponible para este período.','ga-note'));return n;}
 const count=el('div',undefined,'ga-days');count.append(el('strong',fmt(p.remaining)+' días'),el('span',' restantes'));n.append(count);
 const grid=el('div',undefined,'ga-two');const targets=[['Starken',p.starken],['Green Box',p.greenbox]];
 const separate=p.official.target!==null&&![p.starken.target,p.greenbox.target].some(t=>Number.isFinite(t)&&Math.round(t)===Math.round(p.official.target));if(separate)targets.push(['Meta configurada en Gestark',p.official]);
 for(const [label,g] of targets)grid.append(kpi(label,g.gap===0?'Meta alcanzada':clp(g.perDay)));n.append(grid,el('small','Lunes a viernes sin feriados. Las ventas de los sábados suman al acumulado.'));
 if(p.missing.length||d.conflicts.length||d.issues.length)n.append(el('p','Cálculo provisional con las ventas registradas.','ga-note'));
 return n;
}
function svgTrend(values,color='#548c70'){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 106');svg.setAttribute('role','img');svg.setAttribute('aria-label','Evolución histórica');const add=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));svg.append(e);};const good=values.filter(Number.isFinite);if(!good.length)return svg;const lo=Math.min(...good),hi=Math.max(...good),scale=hi-lo||Math.max(hi,1)*.1;const pts=values.map((v,i)=>Number.isFinite(v)?[20+i*280/Math.max(1,values.length-1),88-(v-lo)/scale*70]:null);for(const y of [18,53,88])add('line',{x1:20,x2:300,y1:y,y2:y,stroke:'#e1e7e2','stroke-dasharray':'3 4'});for(let i=1;i<pts.length;i++)if(pts[i-1]&&pts[i])add('line',{x1:pts[i-1][0],y1:pts[i-1][1],x2:pts[i][0],y2:pts[i][1],stroke:color,'stroke-width':2.8,'stroke-linecap':'round'});for(const p of pts)if(p)add('circle',{cx:p[0],cy:p[1],r:4,fill:color});return svg;}
function trends(ds,labels,comparable){const s=section('Evolución comercial');s.classList.add('ga-trends');const grid=el('div',undefined,'ga-trends-grid');for(const [key,label,format] of [['sale','Ventas por emisión',clp],['orders','OF emitidas',fmt],['avg','Valor promedio por OF',clp]]){const vs=ds.map(x=>x[key]),status=comparable?trend(vs):'Períodos no equivalentes',color=status.includes('Crecimiento')?'#548c70':status.includes('Disminución')?'#b36e6e':status==='Recuperación'?'#688ab3':'#667586',c=el('div',undefined,'ga-trend');c.append(el('b',label),el('strong',format(vs.at(-1))),el('small',status+(comparable&&delta(vs.at(-2),vs.at(-1))!==null?' · '+pct(delta(vs.at(-2),vs.at(-1)))+' vs. período anterior':'')));if(comparable)c.append(svgTrend(vs,color));const labelsBox=el('div',undefined,'ga-trend-labels');for(let i=0;i<vs.length;i++)labelsBox.append(kpi(labels[i],format(vs[i])));c.append(labelsBox);grid.append(c);}s.append(grid);return s;}
function recordList(d){const t=section('Registros diarios');t.classList.add('ga-register');if(d.monthlyOnly||!d.rows.length){t.append(el('p','Solo consolidado mensual o sin detalle disponible.'));return t;}const list=el('div',undefined,'ga-records');const sort=select([['recent','Más recientes'],['old','Más antiguas'],['sales','Mayor venta'],['orders','Mayor OF']],'recent',draw,'Orden');function draw(v){list.replaceChildren();const rows=[...d.rows].sort((a,b)=>v==='sales'?b.sale-a.sale:v==='orders'?b.orders-a.orders:v==='old'?a.day.localeCompare(b.day):b.day.localeCompare(a.day));for(const x of rows){const details=el('details'),summary=el('summary'),a=el('span'),b=el('span');a.append(el('b',x.day.slice(8)+' · '+dayNames[new Date(x.day+'T12:00Z').getUTCDay()]),el('small',fmt(x.orders)+' OF'));b.append(el('strong',clp(x.sale)),el('small',clp(x.orders?x.sale/x.orders:null)+' / OF'));summary.append(a,b);details.append(summary,el('p','Origen: '+x.origin+' · Fecha: '+x.day));if(x.excelSale!==null&&x.excelSale!==undefined&&x.excelSale!==x.sale)details.append(el('p','Excel: '+clp(x.excelSale)+' · Gestark: '+clp(x.sale)));list.append(details);}}t.append(el('small',d.rows.length+' jornadas registradas'),sort,list);draw('recent');return t;}
const names={base:'Ritmo actual',direct:'Regresión por calendario',separate:'Volumen y valor por OF',smooth:'Suavizado por día de semana',macro:'Ritmo con ajuste económico'};
const labels={imacec:'Imacec',ipc:'IPC',desempleo:'Desocupación',tpm:'TPM',dolar:'Dólar observado',brent:'Petróleo Brent',china:'Importaciones de China',vestuario:'Vestuario de China'};
let signalRequest=null, signalTime=0;
function indicators(){
  if(signalRequest && Date.now()-signalTime<900000)return signalRequest;
  signalTime=Date.now();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);
  signalRequest=fetch('https://raw.githubusercontent.com/nachorpn/checklist-chicureo/indicadores-publicos/economia.json',
    {credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,redirect:'error',cache:'no-store'})
    .then(r=>r.ok?r.json():[]).then(rows=>{if(!rows?.length)signalTime=0;return rows;}).catch(()=>{signalTime=0;return [];}).finally(()=>clearTimeout(timer));
  return signalRequest;
}
async function projection(d,history,valid){
  const t=today(), prior=[...history.values()].filter(h=>h.month<d.month);
  const prev=prior.flatMap(h=>h.daily||[]).filter(r=>r.day<d.month+'-01').sort((a,b)=>a.day.localeCompare(b.day)).slice(-90);
  const result=previewClose(d,t,prev),p=result.p;
  if(!p||p.provisional||!p.remaining)return result;
  try{
    const feed=await indicators();
    if(!valid())return {p};
    const analysis=await new Promise(resolve=>{
      const w=new Worker('./gestark-analytics-model.js?v=proy2b');
      const finish=r=>{clearTimeout(timer);w.terminate();resolve(r);};
      const timer=setTimeout(()=>finish(null),4000);
      w.onerror=e=>{e.preventDefault();finish(null);};
      w.onmessage=e=>finish(e.data);
      try{w.postMessage({today:t,feed,current:d,history:prior.map(({month,closed,issues,daily,sale,orders})=>
        ({month,closed,issues,sale,orders,daily:daily?.map(({day,sale,orders})=>({day,sale,orders}))}))});}
      catch{finish(null);}
    });
    if(!analysis)return {p};
    const {check,base,chosen}=analysis;
    if(check){
      if(base.sale!==p.sale||base.orders!==p.orders)return {p};
      if(check.selected!=='base'){
        if(!Number.isSafeInteger(chosen.sale)||chosen.sale<d.sale||!Number.isSafeInteger(chosen.orders)||chosen.orders<=0||chosen.orders<d.orders)return {p};
        return {p:{...p,...chosen,avg:chosen.sale/chosen.orders,method:names[check.selected]},analysis};
      }
    }
    return {p,analysis};
  }catch{return {p};}
}
const percentage=v=>(v*100).toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:2})+' %';
function indicatorCard(a){
  const details=el('details'), data=a?.signals?.data||{},count=Object.keys(data).length;
  details.append(el('summary','Entorno económico · '+count+' de 8 indicadores'));
  if(!count){
    details.append(el('p','Sin lectura reciente. Se mantiene la estimación con datos internos.'));
    return details;
  }
  const macro=a.check?.selected==='macro';
  details.append(el('p',macro?'Se aplicó un ajuste económico validado.':
    'Solo contexto. El ajuste económico necesita al menos 24 cierres con indicadores disponibles en la fecha de cada cálculo y superar la prueba histórica.'),
    el('p','Variación en doce meses. Las tasas se expresan en puntos porcentuales (pp).'));
  const grid=el('div',undefined,'ga-signals');
  for(const [k,label] of Object.entries(labels)){
    const pair=data[k], cell=el('div'), source=k==='brent'?'FRED':['china','vestuario'].includes(k)?'UN Comtrade':'Banco Central';
    cell.append(el('small',label));
    if(pair){
      const [m,v,date]=pair;
      cell.append(el('b',(v>0?'+':'')+v.toLocaleString('es-CL',{maximumFractionDigits:2})+(['tpm','desempleo'].includes(k)?' pp':' %')),
        el('small',monthLabel(m)+' · '+source),el('small','Consultado el '+dateLabel(date)));
    }else cell.append(el('span','Sin dato reciente'));
    grid.append(cell);
  }
  details.append(grid,el('p','Importaciones chilenas en USD desde China. Vestuario incluye los capítulos 61 y 62. El dólar y la TPM usan promedios mensuales.'));
  return details;
}
function switches(label,values,value,change){
  const row=el('div',undefined,'ga-switches');
  row.setAttribute('role','group');row.setAttribute('aria-label',label);
  for(const [id,name] of values){
    const b=button(name,()=>{if(value!==id)change(id);});
    b.setAttribute('aria-pressed',String(value===id));b.classList.toggle('active',value===id);row.append(b);
  }
  return row;
}
function planningCard(plan,state,analysis){
  const card=section('Proyecciones futuras');
  card.classList.add('ga-future','ga-projection');
  if(!plan){
    card.append(el('p','Sin histórico suficiente. Se requieren al menos 12 meses con totales positivos y conciliados, con un cierre en los últimos cuatro meses.','ga-note'));
    return card;
  }
  const engine=root.GestarkFuture;
  const years=[...new Set(plan.rows.map(r=>r.month.slice(0,4)))];
  if(!years.includes(state.year))state.year=years.find(y=>plan.rows.filter(r=>r.month.startsWith(y)).length===12)||years[0];
  const presets={low:['Pesimista',-5,-2],base:['Central',0,0],high:['Optimista',5,2],custom:['Personalizado',state.volume,state.ticket]};
  const fields=[['sale','Ventas',clp],['orders','Órdenes de flete',fmt]];
  const horizon=el('small',monthLabel(plan.rows[0].month)+' – '+monthLabel(plan.rows.at(-1).month));
  const yearSelect=select(years.map(y=>[y,y]),state.year,y=>{state.year=y;draw();},'Año proyectado');
  const scenarioSelect=select(Object.entries(presets).map(([k,v])=>[k,v[0]]),state.mode,k=>{state.mode=k;draw();},'Escenario');
  const selectors=el('div',undefined,'ga-future-fields');
  function label(name,input){
    const l=el('label');l.append(el('span',name),input);return l;
  }
  selectors.append(label('Año',yearSelect),label('Escenario',scenarioSelect));
  const inputs=el('div',undefined,'ga-future-fields');
  for(const [key,title] of [['volume','Variación de OF'],['ticket','Variación del valor por OF']]){
    const options=Array.from({length:61},(_,i)=>[String(i-30),pct(i-30)]);
    inputs.append(label(title,select(options,String(state[key]),v=>{state[key]=Number(v);draw();},title)));
  }
  const note=el('small'), result=el('div',undefined,'ga-planning'), toggle=el('div');
  const detail=el('details');
  detail.append(el('summary','Datos y método de cálculo'));
  for(const [k,name] of fields){
    const stat=plan.summary[k];
    detail.append(el('p',!stat?name+' sin cobertura suficiente.':name+' · '+stat.months+' meses cerrados hasta '+monthLabel(stat.last)+'. '+
      (stat.hasLive?'Incluye un ajuste temporal por el cierre en curso.':'Se utilizan solo meses cerrados.')));
  }
  const score=(key,h)=>{
    const item=plan.summary[key]?.scores.find(r=>r.h===h);
    return item?percentage(item.wape)+' ('+item.n+')':'—';
  };
  detail.append(el('h4','Error histórico por plazo'),
    el('p','Error absoluto ponderado (WAPE). Entre paréntesis figura el número de pruebas. Se omiten los plazos con menos de tres pruebas.'),
    table(['Plazo','Ventas','OF'],[1,3,6,12,24].map(h=>[h+(h===1?' mes':' meses'),score('sale',h),score('orders',h)])));
  detail.append(el('p','Se estima cada mes con su patrón estacional y una tendencia interanual que pierde fuerza con el tiempo. Cada prueba mide un mes futuro con los datos disponibles hasta el corte histórico y excluye el ajuste provisional. No mide el error del total anual.'),
    el('p','Los escenarios simulan cambios anuales de volumen y valor por orden respecto del central. Se aplican de forma compuesta y gradual. Son supuestos de planificación, sin atribuir efectos automáticos a los indicadores económicos.'),
    el('p','El rango orientativo usa el percentil 80 de los errores absolutos en escala logarítmica de al menos ocho pruebas. Se amplía con el horizonte. En trimestres y años se suman los extremos mensuales. No es una probabilidad de cumplimiento.'));
  card.append(horizon,selectors,inputs,note,result,toggle);
  const rowsBox=el('div',undefined,'ga-future-rows');
  card.append(rowsBox,detail);
  if(analysis?.signals)card.append(indicatorCard(analysis));
  function draw(){
    inputs.hidden=state.mode!=='custom';
    const [,v,t]=presets[state.mode];
    const volume=state.mode==='custom'?state.volume:v, ticket=state.mode==='custom'?state.ticket:t;
    note.textContent=state.mode==='base'?'Tendencia y estacionalidad de Chicureo · sin ajustes de escenario.':
      'Supuesto anual frente al escenario central · OF '+pct(volume)+' · valor por OF '+pct(ticket)+'.';
    const data=engine.scenario(plan,volume,ticket), year=state.year;
    const {totals,selected,quarters,growth,baseline}=engine.group(plan,data,year);
    const full=selected.length===12;
    const title=full?'Proyección anual · '+year:'Período parcial · '+monthLabel(selected[0].month)+' – '+monthLabel(selected.at(-1).month);
    result.replaceChildren(el('h3',title));
    const grid=el('div',undefined,'ga-future-grid');
    for(const [k,name,format] of fields){
      const b=baseline[k],value=totals[k];
      const tile=kpi(name,format(value),b?pct(growth[k])+' frente a '+(full?Number(year)-1:'igual período anterior'):'Sin comparación disponible');
      if(totals[k+'Low']!==null)tile.append(el('small','Rango orientativo '+format(totals[k+'Low'])+' – '+format(totals[k+'High'])));
      grid.append(tile);
    }
    result.append(grid);
    const bases=Object.values(baseline), estimates=[...new Set(bases.flatMap(b=>b.estimated))];
    if(bases.length){
      const suffix=[];
      if(bases.some(b=>b.future))suffix.push('proyecciones del mismo escenario');
      if(bases.some(b=>b.current))suffix.push('el cierre estimado del mes actual');
      if(estimates.length)suffix.push('una estimación para '+estimates.map(m=>monthLabel(m).toLowerCase()).join(', '));
      const comparison=fields.filter(([k])=>baseline[k]).map(([k,,format])=>format(baseline[k].total)+(k==='orders'?' OF':''));
      result.append(el('small','Base de comparación '+(Number(year)-1)+' · '+comparison.join(' y ')+'. '+(suffix.length?'Incluye '+suffix.join(' y ')+'.':'Cierres confirmados.')));
    }
    if(!bases.length)result.append(el('small','No hay una base comparable suficiente para el cálculo interanual.'));
    toggle.replaceChildren(switches('Desglose',[['months','Mensual'],['quarters','Trimestral']],state.view,value=>{
      state.view=value;draw();toggle.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }));
    const parts=state.view==='months'?selected.map(r=>({...r,label:months[Number(r.month.slice(5))-1]})):
      quarters.map(q=>({...q,label:'T'+q.quarter+' · '+q.rows.map(r=>months[+r.month.slice(5)-1].slice(0,3)).join(' / ')}));
    const metric=plan.summary.sale?'sale':'orders',max=Math.max(...parts.map(r=>r[metric]));
    rowsBox.replaceChildren(el('small','Barras según '+(metric==='sale'?'ventas':'órdenes')+' · abre un período para ver el detalle.'));
    for(const part of parts){
      const row=el('details'), header=el('summary'), bar=el('span',undefined,'ga-future-bar'), fill=el('i');
      fill.style.width=(100*part[metric]/max)+'%';bar.setAttribute('aria-hidden','true');bar.append(fill);
      header.append(el('span',part.label),el('strong',clp(part.sale)),el('small',part.orders?fmt(part.orders)+' OF':'OF sin datos'),bar);
      row.append(header);
      if(part.sale&&part.orders)row.append(el('p','Valor medio por OF · '+clp(part.sale/part.orders)));
      for(const [k,name,format] of fields)if(part[k+'Low']!=null){
        row.append(el('p',name+' · '+format(part[k+'Low'])+' – '+format(part[k+'High'])));
      }
      if(part[metric+'Low']==null)row.append(el('p','Sin suficientes pruebas históricas para estimar un rango.'));
      rowsBox.append(row);
    }
  }
  draw();
  return card;
}

function projectionCard(d,{p,analysis:a,reason}){
  const s=section('Proyecciones');s.classList.add('ga-projection');
  if(d.rows.length)s.append(el('small','Último registro de ventas y OF del '+dateLabel(d.rows.at(-1).day)+'.'));
  if(!p){s.append(el('p',reason||'Revisa el detalle diario en Registros.','ga-note'));return s;}
  const check=a?.check, active=check?.selected && check.selected!=='base';
  const banner=el('div',undefined,'ga-engine');
  banner.append(el('small','GESTARK ANALYTICS · '+p.completed+' DE '+p.total+' JORNADAS'),
    el('h3',p.provisional||p.remaining?p.method:'Jornadas completadas'),
    el('p',p.provisional?'Confianza reducida. '+p.notes.join(' '):!p.remaining?'El mes ya no tiene jornadas pendientes.':active?'Mejor resultado en la prueba histórica.':
      check?.candidate?'Se conserva la proyección habitual. La alternativa no superó todos los criterios.':
      'Se conserva la proyección habitual mientras se valida el nuevo cálculo.'));
  s.append(banner,el('h3','¿Cómo cerraremos el mes?'));
  const grid=el('div',undefined,'ga-forecast-grid');
  grid.append(kpi('Venta estimada al cierre',clp(p.sale)),kpi('OF estimadas',fmt(p.orders)),kpi('Valor promedio por OF',clp(p.avg)));
  s.append(grid,goalCard('Green Box · estimación',p.sale,d.greenbox));
  if(p.provisional){
    s.append(el('p','Estimación sobre '+p.completed+' jornadas registradas. Se estiman '+p.missing+' jornadas anteriores sin registro y '+p.remaining+' jornadas pendientes. El acumulado real se mantiene intacto.','ga-note'));
    const why=el('details');
    why.append(el('summary','Cómo se estimó el cierre'),el('p','A lo registrado se suma el promedio del mismo día de la semana para cada fecha sin datos. Si falta una referencia, se usa el promedio de jornadas similares del mes, luego el mismo día histórico y finalmente el promedio observado. Los sábados se estiman por separado cuando hay datos. Esta estimación no tiene precisión histórica validada.'));
    s.append(why);
    if(d.starken)s.append(goalCard('Starken · referencia',p.sale,d.starken));
    return s;
  }
  if(a?.range){
    const box=el('div',undefined,'ga-forecast-grid');
    ['Bajo · P10','Central · P50','Alto · P90'].forEach((label,i)=>box.append(kpi(label,clp(a.range.sale[i]),fmt(a.range.orders[i])+' OF')));
    s.append(el('h3','Escenarios de cierre'),box,el('small','Rangos orientativos a partir de '+a.range.size+' cierres. Cada columna muestra percentiles de ventas y de OF por separado. La mediana puede diferir de la estimación.'));
  }
  if(p.remaining){
    const validation=el('details');
    validation.append(el('summary','Precisión histórica'+(check?.candidate?' · últimos 6 cierres':'')));
    if(check?.candidate){
      const stats=check.selected==='base'?check.baseline:check.challenger;
      validation.append(el('p','Prueba de '+monthLabel(check.start)+' a '+monthLabel(check.end)+'. Se usaron '+check.months+' cierres comparables, con un corte de mes equivalente al actual.'),
        el('p','Error absoluto ponderado (WAPE). Un porcentaje menor indica más precisión.'),
        table(['Modelo','Ventas','OF'],[[names.base,percentage(check.baseline.sale.wape),percentage(check.baseline.orders.wape)],
          [names[check.candidate],percentage(check.challenger.sale.wape),percentage(check.challenger.orders.wape)]]),
        el('p','La alternativa fue más precisa en ventas en '+check.wins+' de 6 meses.'),
        el('p','Modelo activo · error absoluto medio de '+clp(stats.sale.mae)+' y '+fmt(stats.orders.mae)+' OF. Sesgo medio de ventas: '+clp(stats.sale.bias)+'.'),
        el('p','Estimación de referencia hoy: '+clp(a.base.sale)+' · '+fmt(a.base.orders)+' OF.'));
    }else validation.append(el('p',a?'Hay '+(check?.months??0)+' de 12 cierres comparables necesarios, después de reunir 60 jornadas de entrenamiento. Solo se usan meses cerrados, completos y conciliados.':'No se pudo completar la validación. Se usa el método habitual.'));
    if(!check?.candidate && check?.comparison.length){
      validation.append(el('h4','Comparación preliminar'),
        el('p','Error absoluto ponderado (WAPE) en los '+check.months+' cierres disponibles, a un avance equivalente al actual. Cuanto menor sea el porcentaje, mejor.'),
        table(['Modelo','Ventas','OF'],check.comparison.map(r=>[names[r.name],percentage(r.sale.wape),percentage(r.orders.wape)])),
        el('p','El método habitual tuvo un error absoluto medio de '+clp(check.comparison[0].sale.mae)+' y '+fmt(check.comparison[0].orders.mae)+' OF al cierre. Estas cifras aún no bastan para seleccionar otro modelo.'));
    }
    if(a?.coverage){
      const c=a.coverage;
      validation.append(el('p','Histórico útil: '+fmt(a.days)+' jornadas. Meses solo para entrenamiento: '+c.initial+'. Sin desglose diario: '+c.monthly+'. Sin cierre o con observaciones: '+c.open+'. Con diferencias de calendario o totales: '+c.partial+'.'));
      if(c.failed.length)validation.append(el('small','Revisar en Registros: '+c.failed.map(monthLabel).join(', ')+'.'));
    }
    s.append(validation,indicatorCard(a));
  }
  const details=el('details');
  details.append(el('summary','Consultar metodología'),
    el('p',p.method+' · '+p.completed+' de '+p.total+' jornadas registradas. La referencia utiliza hasta 90 jornadas anteriores y ajusta por día de semana cuando hay cobertura.'),
    el('p','Se comparan regresión de calendario, proyección por volumen y valor por OF y suavizado semanal. Los seis meses previos a la prueba eligen la alternativa. Los últimos seis evalúan su desempeño.'),
    el('p','Para cambiar se exige reducir al menos 5 % el error ponderado en ventas, ganar en cuatro de seis cierres y no empeorar el error de OF ni el error cuadrático medio de ventas.'),
    el('p','Los escenarios simulan 10.000 cierres a partir de errores conjuntos históricos. Son orientativos y no garantizan el resultado.'));
  s.append(details,svgTrend([0,d.sale,p.sale]));
  if(d.starken)s.append(goalCard('Starken · referencia',p.sale,d.starken));
  return s;
}

function block(label,...children){const n=el('section',undefined,'ga-block');n.append(el('h3',label,'ga-block-title'),...children);return n;}
function objectives(d){const p=dailyGoal(d,today(),ADVANCE_CALENDAR),s=el('div',undefined,'ga-objectives');if(p){const heading=el('div',undefined,'ga-objective-head');heading.append(el('b','¿Cuánto debemos vender al día?'),el('strong',fmt(p.remaining)+' días restantes','ga-days-label'));s.append(heading);}const grid=el('div',undefined,'ga-objective-grid');for(const [name,target,pace,cls] of [['Starken',d.starken,p?.starken,'starken'],['Green Box',d.greenbox,p?.greenbox,'greenbox']]){const c=section(name);c.classList.add('ga-objective',cls);c.append(kpi('Meta mensual',clp(target)));if(Number.isFinite(d.sale)&&target>0){const a=d.sale/target*100,bar=el('div',undefined,'ga-track'),fill=el('div');fill.style.width=Math.max(0,Math.min(100,a))+'%';bar.append(fill);c.append(bar,el('b',a>=100?(a-100<.005?'Meta alcanzada':(a-100).toLocaleString('es-CL',{maximumFractionDigits:2})+'% sobre la meta'):a.toLocaleString('es-CL',{maximumFractionDigits:2})+'% alcanzado'),kpi(a>=100?'Venta adicional':'Venta pendiente',clp(Math.abs(d.sale-target))));}else c.append(el('small','Meta o venta no disponible'));if(p){const k=kpi('Venta diaria necesaria',pace?.gap===0?'Meta alcanzada':clp(pace?.perDay));k.classList.add('ga-need');c.append(k);}grid.append(c);}s.append(grid);if(p){if(p.official.target!==null&&![p.starken.target,p.greenbox.target].some(t=>Number.isFinite(t)&&Math.round(t)===Math.round(p.official.target)))s.append(el('small','Meta oficial adicional configurada en Gestark: '+clp(p.official.target)+' · '+(clp(p.official.perDay)+' al día')));s.append(el('small','Lunes a viernes sin feriados. Las ventas de los sábados suman al acumulado.'));if(p.missing.length||d.conflicts.length||d.issues.length)s.append(el('p','Cálculo provisional con las ventas registradas. Hay jornadas pendientes o diferencias por revisar.','ga-note'));}return s;}
function dailyCharts(rows,start,end){const box=el('div',undefined,'ga-daily-charts'),rs=dailyChartRows(rows,start,end).weekdays,group=el('div',undefined,'ga-daily-chart');group.dataset.group='weekdays';group.append(el('b','Lunes a viernes · Jornada completa'));if(rs.length){const chart=svgTrend(rs.map(x=>x.sale),'#548c70');chart.setAttribute('aria-label','Lunes a viernes · '+rs.map(r=>r.day+': '+clp(r.sale)).join('; '));group.append(chart);const labels=el('div',undefined,'ga-chart-ends');labels.append(el('small',rs[0].day),el('small',rs.at(-1).day));group.append(labels);if(rs.length===1)group.append(el('small',clp(rs[0].sale)));}else group.append(el('small','Sin registros de lunes a viernes.'));box.append(group,el('small',"Los sábados no se contabilizan en este gráfico por tratarse de media jornada. Sus ventas y OF sí están incluidas en los acumulados.",'ga-chart-note'));return box;}
function performance(d){const s=section('Rendimiento diario'),grid=el('div',undefined,'ga-two');grid.append(kpi('Venta promedio diaria',clp(d.days?d.sale/d.days:null)),kpi('OF promedio diarias',fmt(d.days?d.orders/d.days:null)));s.append(grid);if(d.rows.length&&!d.monthlyOnly){s.append(el('b','Evolución diaria de ventas'),dailyCharts(d.rows,d.month+'-01',d.month+'-31'));const exact=el('details',undefined,'ga-chart-details');exact.append(el('summary','Consultar cifras por jornada'),table(['Fecha','Venta','OF'],d.rows.map(x=>[x.day,clp(x.sale),fmt(x.orders)])));s.append(exact);}return s;}
function thermCard(d,valid){const s=section('Termómetro comercial'),p=thermometerGoal(d,today()),grid=el('div',undefined,'ga-thermo-grid');s.append(el('p','Rumbo a la meta · mes en curso · impresión tamaño carta.'),el('small','Días operativos: lunes a viernes, sin feriados. Ventas y OF de sábados incluidas en los acumulados.'));for(const [label,target] of [['Green Box',d.greenbox],['Starken',d.starken]]){const c=section(label),enabled=!!(p&&Number.isFinite(d.sale)&&Number.isFinite(target)&&target>0&&!d.conflicts.length&&!d.issues.length);if(p?.missing.length)c.append(el('small','Avance provisional con las ventas registradas.'));const btn=button('Imprimir '+label+' · Carta',()=>{if(valid())Promise.resolve().then(()=>root.GestarkAnalyticsPrint.thermometer(d,p,label,target)).catch(()=>alert('No se pudo generar el archivo.'));});btn.disabled=!enabled;if(enabled){const img=el('img',undefined,'ga-thermo-preview');img.alt='Vista previa termómetro '+label;img.src=root.GestarkAnalyticsPrint.thermometerPreview(d,p,label,target);c.append(img);}else c.append(el('p','Vista previa no disponible: verifica metas, calendario y registros.','ga-note'));c.append(btn);grid.append(c);}s.append(grid);return s;}
function advanceGoalBlock(g){const s=el('div',undefined,'ga-advance-goals');s.append(el('b','Cumplimiento de metas · '+monthLabel(g.month)),el('small','Datos de metas hasta '+(g.cutoff?dateLabel(g.cutoff):'sin registros')));const days=kpi('Días operativos restantes',fmt(g.remaining));days.classList.add('ga-advance-days');s.append(days);const grid=el('div',undefined,'ga-objective-grid');for(const a of g.goals){const item=section(a.label),achievement=kpi('Cumplimiento',a.achievement===null?'—':pct(a.achievement).replace(/^\+/,'')),need=kpi('Venta diaria necesaria',clp(a.perDay));item.classList.add('ga-advance-target');item.append(achievement,need,el('small','Meta mensual: '+clp(a.target)));grid.append(item);}s.append(grid);if(!g.verified)s.append(el('small','Venta diaria necesaria no disponible: validar calendario y registros.'));return s;}
function greenBoxBlock(d,g){const a=greenBoxAdvance(d,g),s=el('div',undefined,'ga-green-advance'),head=el('div',undefined,'ga-green-head');head.append(el('b','Meta Green Box · '+monthLabel(g.month)),el('strong',clp(a.target)));s.append(head);if(!a.samePeriod)s.append(el('small','Ventas del mes: '+clp(a.monthSale)+' · Datos hasta '+(a.cutoff?dateLabel(a.cutoff):'sin registros')));const track=el('div',undefined,'ga-green-track'),bar=el('span');bar.style.width=(Number.isFinite(a.achievement)?Math.min(100,Math.max(0,a.achievement)):0)+'%';track.append(bar);if(Number.isFinite(a.expected)){const mark=el('i');mark.style.left=Math.min(100,Math.max(0,a.expected))+'%';mark.title='Avance esperado '+pct(a.expected);track.append(mark);}s.append(track);const progress=el('div',undefined,'ga-green-progress');progress.append(kpi('Cumplimiento',a.achievement===null?'—':pct(a.achievement).replace(/^\+/,'')),kpi('Avance esperado',a.expected===null?'—':pct(a.expected).replace(/^\+/,'')));s.append(progress);const grid=el('div',undefined,'ga-green-grid');for(const [label,value,cls] of [['Días operativos restantes',fmt(a.remaining),'days'],['Venta diaria necesaria',clp(a.perDay),'pace'],['Venta promedio diaria',clp(a.periodAverage),'average'],['Venta pendiente',clp(a.gap),'gap']]){const item=kpi(label,value);item.classList.add('ga-green-'+cls);grid.append(item);}s.append(grid);if(!a.verified)s.append(el('small',Number.isFinite(a.perDay)?'Venta diaria provisional con las ventas registradas. Revisa las jornadas pendientes.':'Revisa la meta, los registros y el calendario.'));return s;}
function advanceCard(d,valid,config,change,g){const s=section('Avance comercial');s.classList.add('ga-week');const pick=el('div',undefined,'ga-advance-controls');pick.append(select([['month','Mes en curso'],['week','Semana en curso'],['last','Semana anterior'],['custom','Período personalizado']],config.mode,v=>change({...config,mode:v}),'Período de avance'));if(config.mode==='custom'){for(const [key,label] of [['start','Desde'],['end','Hasta']]){const wrap=el('label',label),input=el('input');input.type='date';input.max=today();input.value=config[key];input.onchange=()=>change({...config,[key]:input.value});wrap.append(input);pick.append(wrap);}}s.append(pick,el('small','Período solicitado: '+d.start+' al '+d.end));const cutoff=el('div',undefined,'ga-cutoff');cutoff.append(el('small','CORTE DE INFORMACIÓN'),el('strong','Datos hasta '+(d.cutoff?'el '+dateLabel(d.cutoff):'—')),el('small',d.cutoff?d.days+' jornadas registradas · '+(d.complete?'Avance con cobertura verificada':'Avance parcial · no representa el total del período'):'No hay registros diarios disponibles.'));s.append(cutoff);if(d.missing.length)s.append(el('p','Jornadas anteriores sin registro: '+d.missing.join(', '),'ga-note'));if(d.unknown.length)s.append(el('p','Calendario no validado para parte del período. Solo se muestran registros existentes.','ga-note'));for(const x of d.issues)s.append(el('p',x,'ga-note'));if(d.cutoff){const k=el('div',undefined,'ga-kpis');const hero=kpi('Ventas acumuladas',clp(d.sale));hero.classList.add('ga-hero');k.append(hero,kpi('OF emitidas',fmt(d.orders)),kpi('Promedio por OF',clp(d.avg)));s.append(k,greenBoxBlock(d,g),dailyCharts(d.rows,d.start,d.end),table(['Día','Venta','OF'],d.rows.map(x=>[x.day,clp(x.sale),fmt(x.orders)])));}const actions=el('div',undefined,'ga-doc-actions');for(const [label,kind,share] of [['Descargar PNG','png',false],['Descargar PDF','pdf',false],['Compartir por WhatsApp','png',true]]){const btn=button(label,()=>{if(valid())void root.GestarkAnalyticsPrint.advance(d,kind,share,g).catch(()=>alert('No se pudo generar el avance.'));});btn.disabled=!d.exportable;actions.append(btn);}s.insertBefore(actions,cutoff.nextSibling);return s;}
function brandStars(){
 const n=el('span',undefined,'ga-stars');
 n.setAttribute('aria-hidden','true');
 n.innerHTML='<svg viewBox="0 0 154 48">'+[24,77,130].map(x=>'<path transform="translate('+x+' 24)" d="M0-24C3-11 11-3 24 0C11 3 3 11 0 24C-3 11-11 3-24 0C-11-3-3-11 0-24Z"/>').join('')+'</svg>';
 return n;
}
function quickReports(d,active,openReport,onEmergency){
 const t=today(),current=t.slice(0,7),live=d.month===current;
 const period=live&&!d.closed?shiftDay(current+'-01',-1).slice(0,7):d.month;
 const s=section('Compartir informes');s.classList.add('ga-hub');
 const actions=el('div',undefined,'ga-hub-actions');
 function action(label,hint,cls,fn,path){
   const b=button('',fn);b.className='ga-hub-btn '+cls;b.setAttribute('aria-label',label);
   const icon=el('span',undefined,'ga-hub-icon');
   icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
   const copy=el('span',undefined,'ga-hub-copy');copy.append(el('b',label),el('small',hint));
   const arrow=el('span','›');arrow.setAttribute('aria-hidden','true');
   b.append(icon,copy,arrow);actions.append(b);return b;
 }
 const advancePath='M22 2 9 15m13-13-7 20-4-9-9-4z';
 if(live){
   const data=advanceReportData(advancePeriod(current+'-01',t,t),[d],t);
   const g=advanceReportGoals(d,t);
   const available=data.exportable&&!!root.GestarkAnalyticsPrint;
   const hint=available?'PNG · '+(data.complete?'Hasta el ':'Parcial al ')+dateLabel(data.cutoff).replace(' de '+t.slice(0,4),''):'Verificar registros del mes';
   const send=action('Compartir avance',hint,'ga-send',()=>{
     if(!active()||!available)return;
     if(t!==today()){openReport('advance',period);return;}
     void root.GestarkAnalyticsPrint.advance(data,'png',true,g).catch(()=>alert('No se pudo compartir el avance.'));
   },advancePath);
   send.disabled=!available;
 }
 action('Informe mensual',monthLabel(period)+' · PNG y PDF','ga-month',()=>openReport('month',period),'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h3m2 0h3M8 17h3');
 action('Informe anual',period.slice(0,4)+' hasta '+months[+period.slice(5)-1].toLowerCase()+' · PNG y PDF','ga-year',()=>openReport('year',period),'M4 3v18h17M9 16v-4m5 4V8m5 8V4');
 const foot=el('div',undefined,'ga-hub-foot');
 const edit=button(live?'Configurar avance':'Avance del mes actual',()=>openReport('advance',period));
 const emergency=button('Resumen de emergencia',onEmergency);emergency.className='ga-quick-emergency';
 foot.append(edit,emergency);s.append(actions,foot);return s;
}

function emergencyCard(model,valid,onBack){const d=model.current,s=section('Piloto Chicureo');s.classList.add('ga-emergency');s.append(el('small','INFORME EJECUTIVO · GERENCIA Y SUPERVISIÓN ZONAL'),el('b','Datos hasta '+(model.cutoff?'el '+dateLabel(model.cutoff):'—')),el('p','Informe comercial integral. Incluye resultados, cumplimiento, histórico, proyección, desempeño y metodología. El documento identifica datos incompletos y no los sustituye por ceros.'));s.append(cards(d),advanceGoalBlock(model.goals));const a=el('div',undefined,'ga-doc-actions');for(const [label,share] of [['Descargar PDF',false],['Compartir por WhatsApp',true]]){const b=button(label,()=>{if(valid())void root.GestarkAnalyticsPrint.emergency(model,share).catch(()=>alert('No se pudo generar el informe.'));});b.disabled=!model.exportable;a.append(b);}a.append(button('Volver al resumen',onBack));s.append(a);if(!model.exportable)s.append(el('p','Informe no exportable: faltan registros o existen diferencias del mes actual.','ga-note'));if(model.invalidMonths.length)s.append(el('small','Meses históricos no conciliados o sin cobertura: '+model.invalidMonths.length+'; se identifican en el informe.'));return s;}
function cards(d){const n=el('div',undefined,'ga-kpis');const hero=kpi('Ventas por emisión',clp(d.sale));hero.classList.add('ga-hero');n.append(hero,kpi('OF emitidas',fmt(d.orders)),kpi('Valor promedio por OF',clp(d.avg)));return n;}
async function open(){
 const user=allowed();if(!user||dialog)return;const run=++generation;
 dialog=$('analytics-root');if(!dialog)return;dialog.hidden=false;const shell=el('div',undefined,'ga-shell'),head=el('header',undefined,'ga-head'),heading=el('div');heading.className='ga-brand';heading.append(brandStars(),el('h1','Gestark Analytics'),el('small','STGO. CHICUREO'));const back=el('a','← Gestark','ga-back');back.href='./gestark-app.html#home';head.append(heading,back);const content=el('main',undefined,'ga-content'),status=el('p','Preparando tus informes…','ga-note');content.append(status);shell.append(head,content);dialog.replaceChildren(shell);
 const valid=()=>generation===run&&allowed()?.uid===user.uid&&!!dialog;
 try{
 const sdk='https://www.gstatic.com/firebasejs/12.11.0/',[app,A,F]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]);if(!valid())return;
 const auth=A.getAuth(app.getApp()),db=F.getFirestore(app.getApp());if(auth.currentUser?.uid!==user.uid)throw Error('Sesión no confirmada');off=A.onAuthStateChanged(auth,u=>{if(u?.uid!==user.uid)clear();});
 const future={enabled:location.hash==='#futuro',year:null,view:'months',mode:'base',volume:0,ticket:0};
 let reportMode='advance';let advanceConfig={mode:'month',start:today().slice(0,7)+'-01',end:today()};let history=new Map(),cache=new Map(),tab=future.enabled?'Proyecciones':'Resumen',selected=today().slice(0,7),left=String(Number(selected.slice(0,4))-1)+selected.slice(4),right=selected,mode='Tres años',request=0,selectedByTab=new Map(),liveMonth=null,liveRows=null,liveGoal=null,liveSig=null,liveError=false,lastDay=today();
 async function readHistory(){try{const s=await F.getDocsFromServer(F.collection(db,HIST));if(!valid())throw Error('Sesión finalizada');history=new Map(s.docs.map(d=>[d.id,reviewDeskMargin(d.data())]));}catch(e){if(!valid()||e.code!=='permission-denied')throw e;history=new Map();}}
 async function readMonth(m){if(m===liveMonth&&liveRows!==null){const d=await reportMonth(m,history.get(m),liveRows,today());d.officialGoal=liveGoal;return d;}if(cache.has(m))return cache.get(m);const s=await F.getDocsFromServer(F.query(F.collection(db,SALES),F.where('month','==',m)));if(!valid())throw Error('Sesión finalizada');const d=await reportMonth(m,history.get(m),s.docs.map(x=>x.data()),today());if(m===today().slice(0,7)){const g=await F.getDocFromServer(F.doc(db,'gestark_metas_mensuales_v1',m));if(!valid())throw Error('Sesión finalizada');d.officialGoal=g.exists()?g.data().target:null;}if(m===liveMonth&&liveRows!==null){const latest=await reportMonth(m,history.get(m),liveRows,today());latest.officialGoal=liveGoal;return latest;}cache.set(m,d);return d;}
 async function readYear(y,limit){const keys=Array.from({length:limit},(_,i)=>y+'-'+String(i+1).padStart(2,'0'));const missing=keys.filter(m=>!cache.has(m));if(missing.length){const s=await F.getDocsFromServer(F.query(F.collection(db,SALES),F.where('month','>=',keys[0]),F.where('month','<=',keys.at(-1))));if(!valid())throw Error('Sesión finalizada');const rows=s.docs.map(x=>x.data());for(const m of missing)cache.set(m,await reportMonth(m,history.get(m),rows.filter(r=>r.month===m),today()));}return annualData(y,keys.map(m=>cache.get(m)),limit);}
 const years=()=>Array.from({length:Math.max(1,Number(today().slice(0,4))-2024+1)},(_,i)=>String(2024+i));
 const monthOptions=()=>years().flatMap(y=>months.map((t,i)=>[y+'-'+String(i+1).padStart(2,'0'),t+' '+y])).filter(([m])=>m<=today().slice(0,7));
 function monthControls(value,set){const box=el('div',undefined,'ga-selects'),year=value.slice(0,4);box.append(select(years().map(y=>[y,y]),year,y=>{let m=y+value.slice(4);if(m>today().slice(0,7))m=today().slice(0,7);set(m);},'Año'),select(monthOptions().filter(([m])=>m.startsWith(year)).map(([m,t])=>[m,t.split(' ')[0]]),value,set,'Mes'));return box;}
 async function readEmergency(){await readHistory();if(!valid())throw Error('Sesión finalizada');const t=today(),keys=monthOptions().map(([m])=>m),snap=await F.getDocsFromServer(F.query(F.collection(db,SALES),F.where('month','>=',keys[0]),F.where('month','<=',keys.at(-1))));if(!valid())throw Error('Sesión finalizada');const byMonth=new Map();for(const row of snap.docs.map(x=>x.data())){if(!byMonth.has(row.month))byMonth.set(row.month,[]);byMonth.get(row.month).push(row);}const all=keys.map(m=>monthData(m,history.get(m),byMonth.get(m)||[],t));const model=emergencyModel(all,t);if(model.forecast)model.forecast=(await projection(model.current,history,valid)).p;return model;}
 const nav=el('nav',undefined,'ga-tabs');nav.setAttribute('aria-label','Navegación Analytics');const body=el('div',undefined,'ga-body');const toolbar=el('div',undefined,'ga-toolbar');const title=el('h2','Resumen');toolbar.append(title);const workspace=el('div',undefined,'ga-workspace');workspace.append(toolbar,body);
 async function render(){const seq=++request;if(!valid())return;title.textContent=tab==='Comparar'?'Análisis histórico':tab;if(body.dataset.tab!==tab)body.replaceChildren();body.dataset.tab=tab;for(const b of nav.children)b.setAttribute('aria-pressed',String(b===more?extra.some(x=>x.dataset.tab===tab):b.dataset.tab===tab));if(!body.children.length)body.replaceChildren(el('p','Consultando…','ga-note'));body.setAttribute('aria-busy','true');try{const nodes=[];
 if(!history.size)nodes.push(el('p','Histórico privado no disponible. Solo se muestran registros Gestark confirmados.','ga-note'));
 if(tab==='Informes'){
   nodes.push(switches('Tipo de informe',[['advance','Avance'],['month','Mensual'],['year','Anual']],reportMode,v=>{reportMode=v;void render();}));
 }
 if(tab==='Proyecciones'){
   nodes.push(switches('Horizonte de proyección',[['current','Cierre mensual'],['future','Próximos 24 meses']],future.enabled?'future':'current',v=>{
     future.enabled=v==='future';
     if(future.enabled)selected=today().slice(0,7);
     void render();
   }));
 }
 if(tab==='Proyecciones'&&future.enabled){
   const current=today().slice(0,7);
   try{
     const [,d]=await Promise.all([import('./gestark-analytics-future.js?v=reports1'),readMonth(current)]);
     if(!valid()||seq!==request)return;
     const {p,analysis}=await projection(d,history,()=>valid()&&seq===request);
     if(!valid()||seq!==request)return;
     const safe=p&&!p.provisional&&p.sale>=d.sale&&p.orders>=d.orders&&d.rows.length===p.completed?p:null;
     const prior=[...history.values()].map(h=>{
       const m=cache.get(h.month);
       return m?.issues.length||m?.conflicts.length?{...h,closed:false}:h;
     });
     const plan=root.GestarkFuture.build(prior,current,safe);
     nodes.push(planningCard(plan,future,analysis));
   }catch{
     nodes.push(el('p','No se pudo preparar la planificación. Actualiza los datos o vuelve a Cierre mensual.','ga-note'));
   }
 }
 else if(tab==='Emergencia'){const model=await readEmergency();nodes.push(emergencyCard(model,()=>valid()&&seq===request,()=>{tab='Resumen';selected=selectedByTab.get('Resumen')||today().slice(0,7);void render();}));}
 else if(tab==='Informes'&&reportMode==='advance'){let range;const t=today(),c=advanceConfig,day=new Date(t+'T12:00:00Z').getUTCDay();try{range=c.mode==='last'?lastWeek(t):advancePeriod(c.mode==='month'?t.slice(0,7)+'-01':c.mode==='week'?shiftDay(t,-((day+6)%7)):c.start,c.mode==='custom'?c.end:t,t);}catch(e){const warn=section('Avance comercial');warn.append(el('p',e.message,'ga-note'),button('Restablecer período',()=>{advanceConfig={mode:'month',start:t.slice(0,7)+'-01',end:t};void render();}));nodes.push(block('Mes en curso',warn));}if(range){const keys=[...new Set(range.dates.map(x=>x.slice(0,7)))],wm=await Promise.all(keys.map(readMonth));const gm=await readMonth(t.slice(0,7));nodes.push(block('Compartir o descargar',advanceCard(advanceReportData(range,wm,t),()=>valid()&&seq===request,c,v=>{advanceConfig=v;void render();},advanceReportGoals(gm,t))));}}
 else if(tab==='Comparar'){const controls=section('Comparación de períodos');controls.append(select([['Tres años','Mismo mes · tres años'],['Mes','Mes vs. mes'],['Año','Año vs. año (meses cerrados equivalentes)']],mode,v=>{mode=v;void render();},'Tipo de comparación'));
 let a,b;
 if(mode==='Tres años'){controls.append(monthControls(selected,v=>{selected=v;void render();}));const ys=years().filter(y=>y<=selected.slice(0,4)).slice(-3),ds=await Promise.all(ys.map(y=>readMonth(y+selected.slice(4))));nodes.push(block('01 / Períodos',controls),block('02 / Tendencias',trends(ds,ys,ds.length>=2&&ds.every(d=>d.closed&&d.conflicts.length===0&&d.issues.length===0))));for(const d of ds){const n=notice(d);if(n)nodes.push(n);}}else{if(mode==='Mes'){controls.append(el('small','Referencia'),monthControls(left,v=>{left=v;void render();}),el('small','Comparado'),monthControls(right,v=>{right=v;void render();}));[a,b]=await Promise.all([readMonth(left),readMonth(right)]);}
 else{const y1=left.slice(0,4),y2=right.slice(0,4),cy=today().slice(0,4),limit=(y1===cy||y2===cy)?Number(today().slice(5,7))-1:12;controls.append(select(years().map(y=>[y,y]),y1,y=>{left=y+left.slice(4);void render();},'Año referencia'),select(years().map(y=>[y,y]),y2,y=>{right=y+right.slice(4);void render();},'Año comparado'));if(!limit){nodes.push(controls,el('p','Aún no hay meses cerrados equivalentes.','ga-note'));if(valid()&&seq===request){body.replaceChildren(...nodes);body.setAttribute('aria-busy','false');}return;}controls.append(el('small','Comparación de enero a '+months[limit-1]));[a,b]=await Promise.all([readYear(y1,limit),readYear(y2,limit)]);}
 nodes.push(block('01 / Períodos',controls));const c=section('Resultados');const incomplete=!a.closed||!b.closed||a.conflicts.length>0||b.conflicts.length>0||a.issues.length>0||b.issues.length>0;if(incomplete)c.append(el('p','Al menos un período no está cerrado. Se muestran montos, sin variación interanual engañosa.','ga-note'));c.append(table(['Indicador','Referencia','Comparado','Variación'],[['Ventas',clp(a.sale),clp(b.sale),incomplete?'—':pct(delta(a.sale,b.sale))],['OF',fmt(a.orders),fmt(b.orders),incomplete?'—':pct(delta(a.orders,b.orders))],['Promedio OF',clp(a.avg),clp(b.avg),incomplete?'—':pct(delta(a.avg,b.avg))]]));for(const d of [a,b]){const n=notice(d);if(n)c.append(n);}nodes.push(block('02 / Resultados comparativos',c));}
 }else if(tab==='Histórico'){const y=selected.slice(0,4),cy=today().slice(0,4),limit=y===cy?Number(today().slice(5,7)):12;const controls=section('Histórico por año');controls.append(select(years().map(y=>[y,y]),y,v=>{selected=v+'-01';void render();},'Año'));const d=await readYear(y,limit);nodes.push(controls,cards(d));const t=section('Evolución mensual');t.append(table(['Mes','Emisiones','OF','Promedio OF'],Array.from({length:limit},(_,i)=>{const m=cache.get(y+'-'+String(i+1).padStart(2,'0'));return [months[i],clp(m.sale),fmt(m.orders),clp(m.avg)];})));nodes.push(t);const n=notice(d);if(n)nodes.push(n);
 }else{const controls=section('Período');controls.classList.add('ga-period');if(tab==='Termómetro'){selected=today().slice(0,7);controls.classList.add('ga-current-period');}else controls.append(monthControls(selected,v=>{selected=v;void render();}));const d=await readMonth(selected);controls.append(el('small',monthLabel(selected)+(d.commercialClose?' · cierre comercial confirmado':d.closed?' · consolidado Excel':' · período sin cierre confirmado')));nodes.push(controls);if(tab==='Proyecciones'){/* La identidad del motor precede a los resultados. */}else if(tab==='Registros'){nodes.push(block('Consolidado del período',cards(d)));}const n=notice(d);if(n&&tab!=='Proyecciones'&&tab!=='Resumen'&&tab!=='Termómetro')nodes.push(n);
 if(tab==='Registros'){nodes.push(block('Detalle diario',recordList(d)));if(d.conflicts.length){const t=section('Diferencias pendientes');t.append(table(['Fecha','Excel · venta / OF','Gestark · venta / OF'],d.conflicts.map(r=>[r.day,clp(r.excel.sale)+' / '+fmt(r.excel.orders),clp(r.gestark.sale)+' / '+fmt(r.gestark.orders)])));nodes.push(t);}}
 else if(tab==='Proyecciones'){const result=await projection(d,history,()=>valid()&&seq===request);if(!valid()||seq!==request)return;nodes.push(block('01 / Estimación mensual',projectionCard(d,result)));if(n)nodes.push(n);if(selected===today().slice(0,7)&&selected.endsWith('-12')){const p=result.p,y=await readYear(selected.slice(0,4),11);if(p&&!p.provisional&&y.closed&&Number.isFinite(y.sale)&&!y.conflicts.length&&!y.issues.length){const a=section('¿Cómo cerraremos el año?');a.append(kpi('Venta anual estimada',clp(y.sale+p.sale)),kpi('OF estimadas',fmt(y.orders===null?null:y.orders+p.orders)),el('small','Enero a noviembre cerrado + diciembre estimado.'));nodes.push(block('02 / Estimación anual',a));}}}
 else if(tab==='Termómetro'){nodes.push(thermCard(d,valid));if(n)nodes.push(n);}
 else if(tab==='Informes'){const report=section(reportMode==='year'?'Acumulado anual hasta '+monthLabel(d.month):'Cierre de '+monthLabel(d.month));report.classList.add('ga-documents');
 if(reportMode==='year'&&selected==='2026-12'&&root.GestarkAnnual){
   try{await import('./gestark-analytics-future.js?v=reports1');}catch{/* Informe sin escenarios si el modelo está desconectado. */}
   if(!valid()||seq!==request)return;
   root.GestarkAnnual.mount(report,()=>{
     const source=new Map(history);
     for(const [key,value] of cache)source.set(key,value);
     source.set(d.month,d);
     return [...source.values()].filter(m=>m.month<=d.month);
   },()=>valid()&&report.isConnected);
 }
 const docGrid=el('div',undefined,'ga-doc-grid');
 if(reportMode==='year'&&selected==='2026-12'&&root.GestarkAnnual)report.append(el('h3','Ventas en PNG e informe anual en PDF'));
 report.append(el('p',d.closed?'Elige el formato para descargar o compartir.':'Cierre mensual pendiente de validación.','ga-note'));if(d.closed&&root.GestarkAnalyticsPrint){const prev=await readMonth(String(Number(selected.slice(0,4))-1)+selected.slice(4));const ds=await Promise.all(years().filter(y=>y<=selected.slice(0,4)).slice(-3).map(y=>readMonth(y+selected.slice(4))));const annual=await readYear(selected.slice(0,4),Number(selected.slice(-2)));const ay=selected.slice(0,4),limit=Number(selected.slice(-2)),annualMonths=Array.from({length:limit},(_,i)=>cache.get(ay+'-'+String(i+1).padStart(2,'0'))).filter(Boolean),annualComparison=await Promise.all(years().filter(y=>y<=ay).slice(-3).map(y=>readYear(y,limit))),annualPrevious=annualComparison.length>1?annualComparison.at(-2):null;
 if(!valid()||seq!==request)return;
 const period=d.month;
 let outlook;
 try{
   await import('./gestark-analytics-future.js?v=reports1');
   if(!valid()||seq!==request)return;
   const prior=[...history.values()].filter(h=>h.month<=period).map(h=>{
     const m=h.month===period?d:cache.get(h.month);
     if(m?.commercialClose)return {...h,closed:true,sale:m.sale,orders:m.orders,daily:m.rows,deliveries:null};
     return m?.issues.length||m?.conflicts.length?{...h,closed:false}:h;
   });
   outlook=root.GestarkFuture.reportOutlook(prior,period);
 }catch{outlook=null;}
 if(!valid()||seq!==request)return;
 if(reportMode==='year'&&!annual.closed){
   report.append(el('p','El informe anual requiere todos los meses conciliados desde enero.','ga-note'));
   if(outlook?.annual&&root.GestarkAnalyticsPrint.forecastOnly){
     report.append(button('Descargar solo proyección '+outlook.annual.year+' · PDF',()=>{
       if(valid()&&seq===request)root.GestarkAnalyticsPrint.forecastOnly(period,outlook.annual);
     }));
   }
 }
 for(const [label,data,kind] of [['Resumen mensual · PNG',d,'png'],['Informe mensual · PDF',d,'pdf'],['Ventas anuales · PNG',annual,'png'],['Informe anual · PDF',annual,'pdf']]){if(label.includes('anual')!==(reportMode==='year'))continue;const projection=label.includes('anual')?outlook?.annual:outlook?.monthly;const opt={label,projection,period,comparison:ds,previous:prev,annualMonths,annualComparison,annualPrevious};const btn=button(label,()=>{if(valid())void root.GestarkAnalyticsPrint.report(data,kind,opt).catch(()=>alert('No se pudo generar el archivo.'));});btn.disabled=!data.closed||!Number.isFinite(data.sale)||!Number.isFinite(data.orders)||data.conflicts.length>0||data.issues.length>0;const item=el('div',undefined,'ga-doc');const share=button('Compartir por WhatsApp',()=>{if(valid())void root.GestarkAnalyticsPrint.report(data,kind,{...opt,share:true}).catch(()=>alert('No se pudo compartir el archivo.'));});share.disabled=btn.disabled;item.append(el('span',kind.toUpperCase(),'ga-doc-type'),el('b',label.replace(' · '+kind.toUpperCase(),'')),el('small',btn.disabled?'Pendiente de conciliación':projection?'Incluye proyección para '+(projection.year||monthLabel(projection.month)):'Sin proyección disponible'),btn,share);btn.textContent=reportMode==='year'&&kind==='png'?'Descargar ventas · PNG':'Descargar '+kind.toUpperCase();docGrid.append(item);}}if(!docGrid.children.length){for(const [label,kind] of [['Resumen mensual','PNG'],['Informe mensual','PDF'],['Ventas anuales','PNG'],['Informe anual','PDF']]){if(label.includes('anual')!==(reportMode==='year'))continue;const item=el('div',undefined,'ga-doc'),btn=button('Pendiente de cierre',()=>{});btn.disabled=true;item.append(el('span',kind,'ga-doc-type'),el('b',label),el('small','Disponible tras validar el cierre'),btn);docGrid.append(item);}}report.append(docGrid);nodes.push(report);}


 else{
   const active=()=>valid()&&seq===request;
   function go(dest,period){
     if(!active())return;
     selectedByTab.set('Resumen',d.month);selected=period;tab=dest;
     void render();window.scrollTo({top:0,behavior:'instant'});
   }
   const hub=quickReports(d,active,(mode,period)=>{
     reportMode=mode;
     if(mode==='advance')advanceConfig={mode:'month',start:today().slice(0,7)+'-01',end:today()};
     go('Informes',period);
   },()=>go('Emergencia',today().slice(0,7)));
   const overview=el('div',undefined,'ga-overview');
   const stats=cards(d);stats.classList.add('ga-balance');
   overview.append(controls,stats,hub,objectives(d));
   nodes.push(overview);
   if(n)nodes.push(n);
   const results=performance(d);
   const extra=el('div',undefined,'ga-two');
   if(d.best)extra.append(kpi('Mayor venta diaria',clp(d.best.sale),d.best.day+' · '+fmt(d.best.orders)+' OF'));
   extra.append(kpi('Entregas',clp(d.deliveries),'Indicador separado de ventas por emisión'));
   results.append(extra);nodes.push(results);
 }
 }
 if(valid()&&seq===request){body.replaceChildren(...nodes);body.setAttribute('aria-busy','false');}
 }catch(e){if(valid()&&seq===request){body.replaceChildren(el('p','No fue posible obtener datos confirmados. Reintenta; no se muestran ceros por errores de conexión.','ga-note'));body.setAttribute('aria-busy','false');}}}
 function updateLive(){if(!valid()||liveError)return;cache.delete(liveMonth);if(tab==='Histórico'||tab==='Comparar'||tab==='Informes'||selected===liveMonth)void render();}
 function watch(){stopLive?.();stopGoal?.();liveMonth=today().slice(0,7);const key=liveMonth;liveRows=null;liveGoal=null;liveSig=null;liveError=false;
  const fail=()=>{if(!valid()||key!==liveMonth)return;liveError=true;liveRows=null;liveSig=null;cache.delete(key);if(tab==='Histórico'||tab==='Comparar'||tab==='Informes'||selected===key){request++;body.replaceChildren(el('p','Las ventas y metas aún no están confirmadas. Pulsa «Actualizar datos» para volver a consultar.','ga-note'));}};
  stopLive=F.onSnapshot(F.query(F.collection(db,SALES),F.where('month','==',key)),{includeMetadataChanges:true},s=>{if(!valid()||key!==liveMonth||s.metadata.hasPendingWrites)return;if(s.metadata.fromCache){if(liveRows!==null)fail();return;}liveError=false;const rows=s.docs.map(x=>x.data()),sig=JSON.stringify(rows.map(r=>[r.day,r.sale,r.orders,r.revision]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));if(sig!==liveSig){liveSig=sig;liveRows=rows;updateLive();}},fail);
  stopGoal=F.onSnapshot(F.doc(db,'gestark_metas_mensuales_v1',key),{includeMetadataChanges:true},s=>{if(!valid()||key!==liveMonth||s.metadata.fromCache||s.metadata.hasPendingWrites)return;const v=s.exists()?s.data().target:null;if(v!==liveGoal){liveGoal=v;updateLive();}},()=>{liveGoal=null;updateLive();});
 }
 await readHistory();if(!valid())return;const refresh=button('Actualizar datos',async()=>{
 if(refresh.disabled||!valid())return;
 refresh.disabled=true;refresh.setAttribute('aria-busy','true');refresh.textContent='Actualizando…';cache.clear();try{await readHistory();if(valid()){watch();await render();}}catch(e){if(valid())body.replaceChildren(el('p','No fue posible actualizar.','ga-note'));}
 finally{refresh.textContent='Actualizar datos';refresh.disabled=false;refresh.removeAttribute('aria-busy')}});const icons={Resumen:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',Comparar:'<path d="M3 19h18M5 15l5-5 4 3 6-8"/>',Registros:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',Proyecciones:'<path d="M3 18l6-6 4 4 8-9M15 7h6v6"/>',Informes:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6"/>',Termómetro:'<path d="M9 15V5a3 3 0 0 1 6 0v10a5 5 0 1 1-6 0zM12 9v9"/>'};for(const name of ['Resumen','Informes','Comparar','Proyecciones','Registros','Termómetro']){const b=button('',()=>{if(name!==tab){selectedByTab.set(tab,selected);const current=today().slice(0,7),dt=new Date(current+'-01T12:00:00Z');dt.setUTCMonth(dt.getUTCMonth()-1);selected=selectedByTab.get(name)||((name==='Comparar'||name==='Informes')?dt.toISOString().slice(0,7):current);tab=name;if(name==='Informes')reportMode='advance';}void render();window.scrollTo({top:0,behavior:'instant'});});b.dataset.tab=name;b.setAttribute('aria-label',name);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg><span>'+name+'</span>';nav.append(b);}
 const compact=matchMedia('(max-width: 900px)');
 const more=button('',()=>expand(!nav.classList.contains('ga-expanded')));
 more.className='ga-more';more.setAttribute('aria-controls','ga-register-nav ga-goal-nav');
 more.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Más</span>';
 const extra=[nav.querySelector('[data-tab="Registros"]'),nav.querySelector('[data-tab="Termómetro"]')];
 extra[0].id='ga-register-nav';extra[1].id='ga-goal-nav';
 extra[1].querySelector('span').textContent='Meta y termómetro';
 nav.insertBefore(more,extra[0]);
 function expand(show){
   nav.classList.toggle('ga-expanded',show&&compact.matches);
   more.setAttribute('aria-expanded',String(show&&compact.matches));
 }
 expand(false);
 const outside=e=>{if(!nav.contains(e.target))expand(false);};
 const resizeNav=()=>expand(false);
 document.addEventListener('pointerdown',outside);
 document.addEventListener('focusin',outside);
 compact.addEventListener('change',resizeNav);
 stopMenu=()=>{
   document.removeEventListener('pointerdown',outside);
   document.removeEventListener('focusin',outside);
   compact.removeEventListener('change',resizeNav);
 };
 nav.addEventListener('click',e=>{
   const item=e.target.closest('button[data-tab]');
   if(!item)return;
   expand(false);
   if(compact.matches&&extra.includes(item))more.focus({preventScroll:true});
 });
 nav.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('ga-expanded')){expand(false);more.focus();return;}
  if(e.target===more&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
    e.preventDefault();expand(true);extra[e.key==='ArrowUp'?1:0].focus();return;
  }

  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  const list=[...nav.children].filter(x=>x.getClientRects().length),i=list.indexOf(e.target);
  if(i<0)return;
  const to={ArrowRight:(i+1)%list.length,ArrowDown:(i+1)%list.length,ArrowLeft:(i+list.length-1)%list.length,ArrowUp:(i+list.length-1)%list.length,Home:0,End:list.length-1}[e.key];
  if(!Number.isInteger(to))return;
  e.preventDefault();list[to].focus();list[to].scrollIntoView({block:'nearest',inline:'nearest'});
 });
 const appearance=el('button','Apariencia');appearance.type='button';appearance.dataset.gsAppearance='';appearance.setAttribute('aria-haspopup','dialog');toolbar.append(appearance,refresh);content.replaceChildren(nav,workspace);await render();if(!valid())return;watch();clock=setInterval(()=>{if(!valid())return;const t=today();if(t===lastDay)return;const previous=lastDay.slice(0,7);lastDay=t;if(previous!==t.slice(0,7)){if(selected===previous)selected=t.slice(0,7);watch();}cache.clear();void render();},60000);
 }catch(e){if(valid())status.textContent='No pudimos abrir Analytics. Comprueba tu acceso de administrador y vuelve a intentarlo.';}
}
function ready(){const mount=$('analytics-root');if(!mount)return;if(allowed()){void open();}else if(root.GestarkAuth?.getUser()){clear();mount.hidden=false;const n=el('div',undefined,'ga-denied');n.append(el('h1','Acceso restringido'),el('p','Analytics es exclusivo del administrador autorizado.'));const a=el('a','Volver a Gestark');a.href='./gestark-app.html#home';n.append(a);mount.replaceChildren(n);}}
document.addEventListener('gestark:ready',ready);document.addEventListener('gestark:sessionlost',clear);root.addEventListener('pagehide',clear);root.addEventListener('pageshow',e=>{if(e.persisted)ready();});ready();
})(typeof window==='undefined'?globalThis:window);
