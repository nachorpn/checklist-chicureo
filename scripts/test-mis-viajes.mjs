import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../mis-viajes/core.js',import.meta.url),'utf8');
const {CAL,START,RATE,LABELS,isoDay,todayCL,missing,nextMark}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

const m='2026-12', stamp={test:true}, uid='mock', tests=[];
function check(n,v){assert.ok(v,n);tests.push(n);console.log('OK '+n)}
function rejects(fn){try{fn();return false}catch{return true}}
const d=(old,day,trip,today='2026-12-31')=>nextMark(m,old,day,trip,uid,stamp,today);
check('start December 1',START==='2026-12-01');
check('December has 25 eligible days',CAL[m].length===25);
check('Saturday enabled',CAL[m].includes('5'));
check('Sunday excluded',!CAL[m].includes('6'));
check('December 8 and 25 excluded',!CAL[m].includes('8')&&!CAL[m].includes('25'));
check('pre-start month rejected',rejects(()=>nextMark('2026-11',null,'30',1,uid,stamp,'2026-12-31')));
check('future date rejected',rejects(()=>d(null,'2',1,'2026-12-01')));
check('holiday rejected',rejects(()=>d(null,'8',1)));
check('Sunday rejected',rejects(()=>d(null,'6',1)));
check('invalid choice rejected',rejects(()=>d(null,'1',4)));
let a=d(null,'1',1);check('one-way amount 1300',a.total===1300&&a.ida===1&&a.vuelta===0);
a=d(a,'2',2);check('return amount 1300',a.total===2600&&a.vuelta===1);
a=d(a,'3',3);check('round-trip amount 2600',a.total===5200&&a.ida===2&&a.vuelta===2);
a=d(a,'4',0);check('no trip stored at zero',a.total===5200&&a.marks['4'].trip===0);
check('duplicate entry no write',d(a,'4',0)===null);
a=d(a,'1',3);check('correction adjusts total',a.total===6500&&a.marks['1'].history.length===1&&a.marks['1'].history[0].trip===1);
check('history preserved on second correction',d(a,'1',0).marks['1'].history.length===2);
check('missing earlier day detected',missing(m,a,'2026-12-07').join(',')==='5');
check('today included only if requested',missing(m,a,'2026-12-07',true).join(',')==='5,7');
let doc=null;for(const day of CAL[m].filter(x=>x!=='1'))doc=d(doc,day,3);
check('last eligible day alone does not close missing month',!doc.closed&&doc.closedAt===null);
doc=d(doc,'1',0,'2027-01-03');check('late correction closes automatically',doc.closed&&doc.closedAt===stamp&&doc.total===24*2600);
check('closed month protected',rejects(()=>d(doc,'1',1)));
let all=null;for(const day of CAL[m])all=d(all,day,3);
check('all round trips total 65000',all.closed&&all.total===65000);
let none=null;for(const day of CAL[m])none=d(none,day,0);
check('zero travel month closes at zero',none.closed&&none.total===0);
check('all months have no Sundays',Object.entries(CAL).every(([mon,days])=>days.every(day=>new Date(isoDay(mon,day)+'T12:00:00Z').getUTCDay()!==0)));
check('Santiago midnight summer',todayCL(new Date('2026-12-01T02:59:59Z'))==='2026-11-30'&&todayCL(new Date('2026-12-01T03:00:00Z'))==='2026-12-01');
check('Santiago midnight winter',todayCL(new Date('2027-07-05T03:59:59Z'))==='2027-07-04'&&todayCL(new Date('2027-07-05T04:00:00Z'))==='2027-07-05');
console.log(tests.length+' offline trips checks passed.');

const ui=readFileSync(new URL('../mis-viajes/app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../mis-viajes/index.html',import.meta.url),'utf8');
check('pastel UI retains transaction and idempotent no-op',ui.includes('F.runTransaction(db')&&ui.includes('if(!n)return {changed:false}'));
check('last pending day warning before close',ui.includes('¿Confirmar cierre?')&&ui.includes('if(n.closed&&(!willClose||old?.revision!==preview?.revision))'));
check('concurrent correction requires review',ui.includes('current?.trip!==prev?.trip&&current?.trip!==trip'));
check('calendar reuses calendar and cached records',ui.includes('const state=!allowed')&&ui.includes('calendar(CAL[month]?month:currentMonth()'));
check('versioned visual assets and safe areas',html.includes('./app.js?v=71a')&&html.includes('safe-area-inset-bottom'));
