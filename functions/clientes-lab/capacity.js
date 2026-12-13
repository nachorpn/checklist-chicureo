'use strict';
const DAY_LIMIT=50, MONTH_LIMIT=1000, LEGACY_MONTH='2026-12';
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'});
function chileDay(date){const p=Object.fromEntries(fmt.formatToParts(date).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;}
module.exports={DAY_LIMIT,MONTH_LIMIT,LEGACY_MONTH,chileDay};
