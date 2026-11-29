import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../mis-viajes/sw.js',import.meta.url),'utf8');
const handlers=new Map(),shown=[],opened=[];
const self={registration:{scope:'https://offline.invalid/mis-viajes/',showNotification:async(title,options)=>shown.push({title,options})},addEventListener:(type,handler)=>handlers.set(type,handler),clients:{matchAll:async()=>[],openWindow:async url=>opened.push(url)}};
new Function('self','URL',source)(self,URL);
async function emit(type,extra){let p;handlers.get(type)({...extra,waitUntil:x=>{p=x}});await p;}
for(const kind of ['trips_reminder','trips_closed','trips_missing','trips_mark_created','trips_mark_corrected'])await emit('push',{data:{json:()=>({kind,title:'Mis viajes',body:'Aviso',tag:kind})}});
assert.equal(shown.length,5);
assert.equal(shown[3].options.data.target,'index.html');
await emit('push',{data:{json:()=>({kind:'orders_1000'})}});assert.equal(shown.length,5);
await emit('notificationclick',{notification:{close:()=>{}}});assert.equal(opened[0],'https://offline.invalid/mis-viajes/index.html');
console.log('OK: cinco tipos de aviso Mis viajes, aislamiento y apertura de aplicación');
