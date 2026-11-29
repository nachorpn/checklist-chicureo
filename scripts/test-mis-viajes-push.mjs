import assert from 'node:assert/strict';
import {planTrips,eligibleRecipients,slotFromTime} from './mis-viajes-push-plan.mjs';

const cal={'2026-12':['1','2','5','7'],'2027-01':['2','4']};
const events=(today,slot,months=new Map())=>planTrips({cal,months,today,slot});let checks=0;
function ck(n,v){assert.ok(v,n);checks++;console.log('OK '+n)}
ck('no start before December',!events('2026-11-30','evening').length);
ck('reminder when eligible',events('2026-12-01','evening')[0]?.kind==='trips_reminder');
ck('no reminder when no travel already marked',!events('2026-12-01','evening',new Map([['2026-12',{marks:{'1':{trip:0}}}]])).length);
ck('no Sunday reminder',!events('2026-12-06','evening').length);
ck('no holiday reminder',!events('2026-12-08','evening').length);
ck('forgotten mark morning',events('2026-12-05','morning')[0]?.kind==='trips_missing');
ck('no missing if prior marked',!events('2026-12-02','morning',new Map([['2026-12',{marks:{'1':{trip:0}}}]])).length);
const closed=events('2027-01-02','morning',new Map([['2026-12',{closed:true}]]));
ck('late closure of previous month notified',closed[0]?.key==='closed:2026-12'&&closed[0].roles.length===2);
ck('only worker gets reminder',events('2026-12-01','evening')[0].roles.join()==='SCMN');
ck('closure hides amount on lock screen',!closed[0].body.includes('$'));
ck('time windows enforced',slotFromTime(9,0)==='morning'&&slotFromTime(18,30)==='evening'&&slotFromTime(12,0)===null&&slotFromTime(18,29)===null);
const s=role=>({username:role,uid:'test-'+role,endpoint:'https://example.invalid',p256dh:'key',auth:'auth'});
ck('closure only both authorized profile names',eligibleRecipients(closed[0],[s('SCMN'),s('CIBC'),s('RXJB')]).length===2);
ck('worker only for missing',eligibleRecipients(events('2026-12-05','morning')[0],[s('SCMN'),s('CIBC')]).length===1);
ck('malformed subscription rejected',eligibleRecipients(closed[0],[null,{username:'SCMN'},s('CIBC')]).length===1);
ck('closure can be detected on Sunday',events('2026-12-06','evening',new Map([['2026-12',{closed:true}]]))[0]?.kind==='trips_closed');
ck('out of approved calendar no send',events('2028-01-01','morning',new Map()).length===0);
console.log(checks+' offline notification checks passed.');
