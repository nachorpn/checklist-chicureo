import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const host={};
new Function('window',read('nova/nova-v111.js'))(host);
new Function('window',read('nova/gestark-nova-v64.js'))(host);
const M=host.GestarkNovaModels,N=host.NOVA;
const d={fresh:true,month:'2026-12',today:'2026-12-07',goal:1000,total:400,rows:[1,2,3,4].map(i=>({day:'2026-12-0'+i,sale:100}))};
const checks=[
 M.saleModel(null,N).state==='idle',
 M.saleModel({...d,rows:d.rows.filter(x=>x.day!=='2026-12-02'),total:300},N).state==='salePending',
 M.saleModel(d,N).text.includes('jornada L–V'),
 M.saleModel({...d,goal:400},N).state==='salesGoal',
 M.saleModel({...d,goal:null},N).text.includes('meta mensual'),
 M.saleModel({...d,total:401},N).state==='idle',
 M.saleModel({...d,rows:[...d.rows,d.rows[0]]},N).state==='uncertain',
 M.saleModel({...d,month:'2028-01',today:'2028-01-07',rows:d.rows.map(x=>({...x,day:x.day.replace('2026-12','2028-01')}))},N).state==='idle',
 M.caseModel([{id:1,state:0,savedAt:1,type:'Redestinación'}],1,100000000).text.includes('no implica inactividad'),
 M.caseModel([{id:1,state:2,savedAt:1,type:'Reemplazo de orden'}],1,100000000).text.includes('respuesta pendiente'),
 M.caseModel([{id:1,state:2,savedAt:1,type:'Reemplazo de orden',waiting:true}],1,100000000).level==='normal',
 M.caseModel([{id:1,state:2,savedAt:1,type:'Reemplazo de orden',waiting:true}],null,100000000).aged===0,
 M.caseModel([],null,100000000,2).level==='priority',
 M.caseModel([{id:1,state:3,savedAt:1,type:'Redestinación'}],null,100000000).text.startsWith('No hay'),
 M.caseModel([{id:1,state:1,savedAt:null,type:'Redestinación'}],1,100000000).text.includes('sin hora'),
 M.caseModel(null,null,100000000).text.includes('Esperando'),
];
checks.forEach((v,i)=>assert.ok(v,'Regla NOVA '+(i+1)));
for(const file of ['gestark-app.html','gestark-inicio.html','gestark-gestiones/oficina.html']){
 for(const m of read(file).matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new Function(m[1]);
}
for(const file of ['gestark-gestiones/sync-v16-noah.js','gestark-operations-v38-noah.js','gestark-sw.js'])new Function(read(file));
assert.ok(read('gestark-sw.js').includes("nova64a-motion65b'"));
assert.ok(read('gestark-sw.js').includes('./nova/nova-v111.js?v=20261212v64a'));
assert.ok(read('gestark-inicio.html').includes('./nova/gestark-nova-v64.js?v=20261212v65a'));
assert.ok(read('gestark-gestiones/oficina.html').includes('../nova/gestark-nova-v64.js?v=20261212v64a'));
assert.ok(read('gestark-app.html').includes("GestarkNova?.setVisible(key==='home')"));
assert.ok(!read('nova/gestark-nova-v64.js').match(/\b(fetch|onSnapshot|setDoc|updateDoc|localStorage)\s*\(/));
console.log('PASS NOVA V64 · modelos, fuentes, integración y sintaxis');
