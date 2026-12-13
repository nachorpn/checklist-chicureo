/* V66 · Oficina: presentación de la OF de reemplazo, sin cambios de datos. */
(function(root){
'use strict';
function classify(local,confirmed){
 if(!local||!/^\d{9}$/.test(local.number)||local.number===local.original)return '';
 if(!confirmed||local.id!==confirmed.id||local.number!==confirmed.number||local.original!==confirmed.original||local.phase!==confirmed.phase||local.stage!==confirmed.stage||!Number.isInteger(local.stage)||local.stage<0||local.stage>3)return 'draft';
 return ['waiting','verified','finished','confirmed'].includes(confirmed.phase)?confirmed.phase:'draft';
}
function stageOf(local,confirmed){const state=classify(local,confirmed);return state&&state!=='draft'?String(confirmed.stage):''}
function choose(items,limit=2){return items.filter(x=>x.visible&&x.waiting).sort((a,b)=>Number(b.selected)-Number(a.selected)).slice(0,limit)}
root.GestarkOfficeMotionModels={classify,choose,stageOf};
// V69.3 · solo Oficina: un pulso por OF confirmada visible, sin bucles.
const doc=root.document;if(!doc||!doc.getElementById('list')||!doc.getElementById('detail-title'))return;
const shell=doc.querySelector('.shell'),list=doc.getElementById('list'),detail=doc.getElementById('detail-title'),reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
let nodes=new Map(),played=new Set(),active=new Map(),owner='',observer=null,frame=0,enabled=false;
const labels={draft:'Nueva OF · estado sin confirmar',confirmed:'Nueva OF registrada',waiting:'Nueva OF · pendiente de verificación',verified:'Nueva OF · verificación confirmada',finished:'Nueva OF · gestión finalizada'};
function stopOne(el){const timer=active.get(el);if(timer!==undefined)root.clearTimeout(timer);active.delete(el);el.classList.remove('gm69-pulse')}
function stop(){for(const el of [...active.keys()])stopOne(el)}
function allowed(){return enabled&&!doc.hidden&&!shell.inert&&root.navigator.onLine!==false&&!reduce.matches&&!doc.querySelector('dialog[open]')}
function resetNode(el,item){stopOne(item.target);delete el.dataset.gm66Of;delete el.dataset.gm66Stage;if(el.dataset.gm66Title==='1'){el.removeAttribute('title');delete el.dataset.gm66Title}}
function clear(reset=false){enabled=false;stop();for(const [el,v] of nodes)resetNode(el,v);nodes.clear();observer?.disconnect();if(frame)root.cancelAnimationFrame(frame);frame=0;if(reset){played.clear();owner=''}}
function apply(){
 if(frame){root.cancelAnimationFrame(frame);frame=0}
 if(!allowed()||!observer){stop();return}
 for(const el of [...active.keys()])if(!el.isConnected||![...nodes.values()].some(v=>v.target===el&&v.visible&&v.eligible))stopOne(el);
 const candidates=[...nodes.values()].filter(v=>v.visible&&v.eligible&&v.target.isConnected&&!v.target.closest?.('[inert]')&&v.target.getClientRects().length>0&&root.getComputedStyle(v.target).visibility!=='hidden'&&!played.has(v.key)).sort((a,b)=>Number(b.selected)-Number(a.selected));
 for(const v of candidates){if(active.size>=2)break;if(played.has(v.key)||active.has(v.target))continue;played.add(v.key);v.target.classList.add('gm69-pulse');active.set(v.target,root.setTimeout(()=>stopOne(v.target),2850));}
}
function schedule(){if(!frame)frame=root.requestAnimationFrame(apply)}
if(root.IntersectionObserver)observer=new root.IntersectionObserver(entries=>{for(const e of entries){const v=nodes.get(e.target);if(v)v.visible=e.isIntersecting&&e.intersectionRatio>=.6}schedule()},{threshold:[0,.6,1]});
function update(d){
 if(!d?.authorized||!d.identity||root.navigator.onLine===false||!d.confirmed){clear();return}
 if(owner!==d.identity){clear(true);owner=d.identity}
 enabled=true;const current=new Map(d.local.map(x=>[String(x.id),x])),known=new Map(d.confirmed.map(x=>[String(x.id),x])),seen=new Set();
 function add(el,id,selected,target){
  if(!el||!target)return;const local=current.get(String(id)),state=classify(local,known.get(String(id)));
  if(!state||el.textContent.trim().replace(/^↳\s*/,'')!==local.number)return;
  seen.add(el);let item=nodes.get(el);
  if(!item){item={visible:false,target};nodes.set(el,item);observer?.observe(el)}
  const key=String(id)+':'+local.number;
  if(item.key&&item.key!==key)stopOne(item.target);
  item.key=key;item.state=state;item.selected=selected;item.eligible=state==='confirmed'||state==='waiting';
  el.dataset.gm66Of=state;const stage=stageOf(local,known.get(String(id)));if(stage)el.dataset.gm66Stage=stage;else delete el.dataset.gm66Stage;el.title=labels[state];el.dataset.gm66Title='1';
  if(!item.eligible)stopOne(item.target);
 }
 for(const row of list.querySelectorAll('.case[data-id]'))add(row.querySelector('.ofwrap .subof'),row.dataset.id,false,row);
 if(d.selected!==null&&d.selected!==undefined)add(detail.querySelector('.subof'),d.selected,true,detail);
 for(const [el,v] of [...nodes])if(!seen.has(el)){observer?.unobserve(el);resetNode(el,v);nodes.delete(el)}
 apply();
}
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();else schedule()});
doc.addEventListener('close',schedule,true);
root.addEventListener('offline',()=>clear());
root.addEventListener('pagehide',stop);
root.addEventListener('pageshow',schedule);
if(reduce.addEventListener)reduce.addEventListener('change',schedule);else reduce.addListener?.(schedule);
if(root.MutationObserver){const guard=new root.MutationObserver(()=>{if(!allowed())stop();else schedule()});guard.observe(doc.body,{subtree:true,attributes:true,attributeFilter:['open','inert']});}
root.GestarkOfficeMotion={update,clear};
})(typeof window==='undefined'?globalThis:window);
