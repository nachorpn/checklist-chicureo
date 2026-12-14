import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const s=read('gestark-gestiones/sync-v16-noah.js');
const part=s.slice(s.indexOf('async function saveCaseAdvance('),s.indexOf('finishCase=function(c)'));
const make=new Function(part+`
let epoch=1,ready=true,blocked=false,selected=1,finalizing=false,c={id:1,state:0},known=new Map(),completed=0,release,reject,alerts=[];
const root={inert:false,setAttribute(){},removeAttribute(){}},$=()=>root,getCase=()=>c,cleanCase=x=>({...x}),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),toast=x=>alerts.push(x),setTimeout=()=>1,clearTimeout=()=>{};
const flush=()=>new Promise((res,rej)=>{release=(confirm=true)=>{if(confirm)known.set('1',{data:{...c}});res()};reject=rej});
return {run:()=>saveCaseAdvance(c,x=>{x.state=1},()=>completed++),release:flag=>release(flag),reject:()=>reject(Error('red')),switchUser:()=>{epoch++;selected=2;finalizing=false;root.inert=false},state:()=>({completed,finalizing,inert:root.inert,alerts})};
`);
let h=make();let p=h.run();assert.equal(h.state().completed,0);assert.equal(h.state().inert,true);assert.equal(await h.run(),false);h.release();assert.equal(await p,true);assert.equal(h.state().completed,1);assert.equal(h.state().inert,false);
h=make();p=h.run();h.reject();assert.equal(await p,false);assert.equal(h.state().completed,0);assert.equal(h.state().finalizing,false);
h=make();p=h.run();h.release(false);assert.equal(await p,false);assert.equal(h.state().completed,0);
h=make();p=h.run();h.switchUser();h.release();assert.equal(await p,false);assert.equal(h.state().completed,0);
for(const file of ['oficina','movil']){const html=read('gestark-gestiones/'+file+'.html');assert.ok(html.includes("void saveCaseAdvance(c,x=>{x.state=2;x.verified=false}"));assert.ok(html.includes("case'r-save':void saveCaseAdvance"));assert.ok(html.includes("void saveCaseAdvance(c,x=>{x.ticketClosed=true}"));}
console.log('OK avance y cierre confirmados, rechazo, doble pulsación, sesión y ambas interfaces.');

const profileSource=s.slice(s.indexOf('function allowedGestionesProfile('),s.indexOf('let novaOfficeConfirmed='));
const {allowedGestionesProfile:allowed,sameGestionesProfile:same}=new Function(profileSource+'return {allowedGestionesProfile,sameGestionesProfile}')();
const profile={active:true,username:'TEST',role:'user'};assert.equal(allowed(profile),true);assert.equal(allowed({...profile,active:false}),false);assert.equal(allowed({...profile,accessProfile:'practicante'}),false);assert.equal(allowed({...profile,deniedPermissions:['gestiones']}),false);assert.equal(allowed({...profile,role:'invalid'}),false);assert.equal(same({...profile,role:'admin'},profile),false);assert.equal(same(profile,profile),true);
for(const file of ['oficina','movil']){const html=read('gestark-gestiones/'+file+'.html');assert.ok(html.includes("void saveCaseAdvance(c,x=>{x.ticketSaved=!x.contingency}"));assert.ok(html.includes("void saveCaseAdvance(c,()=>{},()=>toast('Solicitud registrada.'))"));}
console.log('OK registro, ticket y revocación de perfiles.');
