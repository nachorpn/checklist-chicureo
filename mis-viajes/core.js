export const CAL={"2026-11":["28","30"],"2026-12":["1","2","3","4","5","7","9","10","11","12","14","15","16","17","18","19","21","22","23","24","26","28","29","30","31"],"2027-01":["2","4","5","6","7","8","9","11","12","13","14","15","16","18","19","20","21","22","23","25","26","27","28","29","30"],"2027-02":["1","2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","26","27"],"2027-03":["1","2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","29","30","31"],"2027-04":["1","2","3","5","6","7","8","9","10","12","13","14","15","16","17","19","20","21","22","23","24","26","27","28","29","30"],"2027-05":["3","4","5","6","7","8","10","11","12","13","14","15","17","18","19","20","22","24","25","26","27","28","29","31"],"2027-06":["1","2","3","4","5","7","8","9","10","11","12","14","15","16","17","18","19","22","23","24","25","26","29","30"],"2027-07":["1","2","3","5","6","7","8","9","10","12","13","14","15","17","19","20","21","22","23","24","26","27","28","29","30","31"],"2027-08":["2","3","4","5","6","7","9","10","11","12","13","14","16","17","18","19","20","21","23","24","25","26","27","28","30","31"],"2027-09":["1","2","3","4","6","7","8","9","10","11","13","14","15","16","20","21","22","23","24","25","27","28","29","30"],"2027-10":["1","2","4","5","6","7","8","9","12","13","14","15","16","18","19","20","21","22","23","25","26","27","28","29","30"],"2027-11":["2","3","4","5","6","8","9","10","11","12","13","15","16","17","18","19","20","22","23","24","25","26","27","29","30"],"2027-12":["1","2","3","4","6","7","9","10","11","13","14","15","16","17","18","20","21","22","23","24","27","28","29","30","31"]};
export const START='2026-11-28';
export const RATE=1300;
export const LABELS=['No viajé','Solo ida','Solo vuelta','Ida y vuelta'];

export const isoDay=(m,d)=>m+'-'+String(d).padStart(2,'0');
export function todayCL(now=new Date()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const a=Object.fromEntries(parts.map(p=>[p.type,p.value]));return a.year+'-'+a.month+'-'+a.day}
export function missing(m,doc,today,includeToday=false){return (CAL[m]||[]).filter(d=>!Object.hasOwn(doc?.marks||{},d)&&(includeToday?isoDay(m,d)<=today:isoDay(m,d)<today));}
export function nextMark(m,old,day,trip,uid,stamp,today){
 if(!CAL[m]?.includes(day)||isoDay(m,day)>today||!Number.isInteger(trip)||trip<0||trip>3||old?.closed)throw Error('Fecha no habilitada o mes cerrado.');
 const marks={...(old?.marks||{})}, prev=marks[day];if(prev?.trip===trip)return null;
 const history=prev?[...prev.history,{trip:prev.trip,by:prev.by,at:prev.at}]:[];
 if(history.length>50)throw Error('Límite de correcciones alcanzado.');
 marks[day]={trip,by:uid,at:stamp,history};
 const ida=Object.values(marks).filter(x=>x.trip===1||x.trip===3).length,vuelta=Object.values(marks).filter(x=>x.trip===2||x.trip===3).length;
 const closed=CAL[m].every(d=>Object.hasOwn(marks,d));
 return {year:Number(m.slice(0,4)),month:Number(m.slice(5)),day:Number(day),marks,ida,vuelta,total:(ida+vuelta)*RATE,closed,closedAt:closed?stamp:null,paidAt:null,paidBy:null,revision:(old?.revision||0)+1,updatedAt:stamp,updatedBy:uid};
}
