// Prueba aislada: no requiere Firebase ni navegador.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../gestark-app.html',import.meta.url),'utf8');
const logic=html.slice(html.indexOf('let menuMotion=null'),html.indexOf('function select(key,push=true)'));
assert.ok(logic.includes('function finishMenuTransition'));
const make=new Function(`
let profile={uid:'test'},signingOut=false,active='home',reduced=false;
const bar={hidden:true},calls=[],timers=new Map();let next=0;
const $=()=>bar,window={matchMedia:()=>({matches:reduced})},core=new Set(['home','clients','transfers']);
const panes=Object.fromEntries(['home','clients','transfers','more','extra'].map(k=>[k,{animate:(frames,opts)=>{calls.push([k,opts.duration]);return {cancel:()=>calls.push(['cancel'])}}}]));
const frames={home:{dataset:{ready:'1'}},clients:{dataset:{}},transfers:{dataset:{ready:'1'}}};
const setTimeout=(fn,ms)=>{const id=++next;timers.set(id,{fn,ms});return id},clearTimeout=id=>timers.delete(id),showToast=()=>calls.push(['slow']);
`+logic+`
return {bar,calls,frames,timers,begin:k=>{active=k;beginMenuTransition(k)},finish:finishMenuTransition,clear:clearMenuTransition,reduce:v=>reduced=v,run:ms=>{for(const [id,t] of [...timers])if(t.ms===ms){timers.delete(id);t.fn()}}}
`);
const t=make();t.begin('transfers');assert.deepEqual(t.calls,[['transfers',220]]);assert.equal(t.bar.hidden,true);
t.begin('clients');assert.equal(t.bar.hidden,true);t.run(120);assert.equal(t.bar.hidden,false);t.finish('clients',t.frames.clients);assert.equal(t.bar.hidden,true);assert.deepEqual(t.calls.at(-1),['clients',220]);assert.equal(t.timers.size,0);
t.begin('clients');t.run(120);t.begin('home');t.finish('clients',t.frames.clients);assert.equal(t.bar.hidden,true);assert.deepEqual(t.calls.at(-1),['home',220]);assert.equal(t.timers.size,0);
t.reduce(true);t.begin('transfers');assert.deepEqual(t.calls.at(-1),['cancel']);assert.equal(t.bar.hidden,true);
t.begin('clients');t.run(10000);assert.deepEqual(t.calls.at(-1),['slow']);t.clear();assert.equal(t.timers.size,0);assert.equal(t.bar.hidden,true);
console.log('OK: microzoom, espera real, carga rápida, cambios rápidos, reducción de movimiento y limpieza');
