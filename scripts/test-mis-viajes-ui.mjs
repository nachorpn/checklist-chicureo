
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../mis-viajes/'+p,import.meta.url),'utf8');
const core=await import('data:text/javascript;base64,'+Buffer.from(read('core.js')).toString('base64'));
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.dataset={};this.className='';this.classList={add:s=>this.className+=' '+s};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this.attrs[k]=v;}
 querySelectorAll(){return [];}
 get lastElementChild(){return this.children.at(-1);}
 insertBefore(a,b){this.children=this.children.filter(x=>x!==a);this.children.splice(this.children.indexOf(b),0,a);}
}
const nodes=new Map();
const document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id)},createElement:t=>new Element(t)};
let source=read('app.js').replace(/^\s*import[^\n]+\n/,'').split("\nfor(const b of $('tabs')")[0];
let current,preview,writes=0,prompts=[],answer=true;
const today='2026-12-31',m='2026-12',uid='mock';
const F={serverTimestamp:()=>({stamp:true}),doc:()=>({}),runTransaction:async(db,fn)=>fn({get:async()=>({exists:()=>!!current,data:()=>current}),set:(ref,value)=>{writes++;current=value}})};
const harness=new Function('core','document','confirm','console',`const {CAL,START,RATE,LABELS,isoDay,missing,nextMark}=core;const todayCL=()=>'${today}';`+source+`
return {setup:(doc,f)=>{F=f;actor={uid:'mock',admin:false};ready=true;busy=false;months=new Map(doc?[['2026-12',doc]]:[]);selected='2026-12';tab='mark';retro=false;pick='';editing='';},render,saveMark,choices,calendar};
`)(core,document,s=>{prompts.push(s);return answer},{error:()=>{}});
const d=(old,day,trip)=>core.nextMark(m,old,day,trip,uid,{stamp:true},today);
const check=(s,v)=>{assert.ok(v,s);console.log('OK '+s)};
const descendants=n=>[n,...n.children.flatMap(descendants)];
function setup(p,c=p){preview=p;current=c;writes=0;prompts=[];answer=true;harness.setup(p,F);}
setup(null);harness.render();let all=descendants(nodes.get('screen'));check('four pastel choices rendered',all.filter(x=>x.className.startsWith('choice trip-')).length===4);check('calendar includes 31 numbered days',all.filter(x=>x.className.startsWith('calendar-day ')&&!x.className.includes('blank')).length===31);
let p=d(null,'31',3);setup(p);harness.render();all=descendants(nodes.get('screen'));check('registered day displays correction action',all.some(x=>x.textContent==='Corregir marcaje')&&!all.some(x=>x.className.startsWith('choice trip-')));
await harness.saveMark(m+'-31',3);check('duplicate does not write',writes===0);
setup(p);await harness.saveMark(m+'-31',1);check('correction preserves history and recalculates',writes===1&&current.total===1300&&current.marks['31'].history.length===1);
let almost=null;for(const day of core.CAL[m].filter(x=>x!=='31'))almost=d(almost,day,0);
setup(almost);answer=false;await harness.saveMark(m+'-31',3);check('cancel last-day closure prevents write',writes===0&&prompts[0].includes('¿Confirmar cierre?'));
setup(almost);await harness.saveMark(m+'-31',3);check('confirmed closure writes once',writes===1&&current.closed&&current.total===2600);
let behind=null;for(const day of core.CAL[m].filter(x=>!['30','31'].includes(x)))behind=d(behind,day,0);
setup(behind,almost);await harness.saveMark(m+'-31',3);check('unexpected concurrent closure refused',writes===0&&!current.closed);
setup(almost,d(almost,'30',1));await harness.saveMark(m+'-31',3);check('changed revision requires renewed closure confirmation',writes===0);
setup(p,d(p,'31',2));await harness.saveMark(m+'-31',1);check('conflicting concurrent correction refused',writes===0&&current.marks['31'].trip===2);
