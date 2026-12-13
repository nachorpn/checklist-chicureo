/* V69.4 · Oficina: mini tarjeta luminosa de nueva OF; sin cambios de datos. */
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
const doc=root.document;if(!doc||!doc.getElementById('list')||!doc.getElementById('detail-title'))return;
const shell=doc.querySelector('.shell'),list=doc.getElementById('list'),detail=doc.getElementById('detail-title'),reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
let nodes=new Map(),observer=null,frame=0,enabled=false;
const labels={draft:'Nueva OF · estado sin confirmar',confirmed:'Nueva OF registrada',waiting:'Nueva OF · pendiente de verificación',verified:'Nueva OF · verificación confirmada',finished:'Nueva OF · gestión finalizada'};
function stop(){for(const el of nodes.keys())el.classList.remove('gm69-pulse')}
function allowed(){return enabled&&!doc.hidden&&!shell.inert&&root.navigator.onLine!==false&&!reduce.matches&&!doc.querySelector('dialog[open]')}
function apply(){
 if(frame){root.cancelAnimationFrame(frame);frame=0}
 const candidates=allowed()&&observer?[...nodes].map(([el,v])=>({el,visible:v.visible&&el.isConnected&&!el.closest?.('[inert]')&&el.getClientRects().length>0&&root.getComputedStyle(el).visibility!=='hidden',waiting:v.state==='waiting'||v.state==='confirmed',selected:v.selected})):[];
 const limit=root.location?.pathname?.endsWith('/movil.html')?1:2;
 const active=new Set(choose(candidates,limit).map(v=>v.el));
 for(const el of nodes.keys())el.classList.toggle('gm69-pulse',active.has(el));
}
function schedule(){if(!frame)frame=root.requestAnimationFrame(apply)}
function resetNode(el){el.classList.remove('gm69-pulse');delete el.dataset.gm66Of;delete el.dataset.gm66Stage;if(el.dataset.gm66Title==='1'){el.removeAttribute('title');delete el.dataset.gm66Title}}
function clear(){enabled=false;stop();for(const el of nodes.keys())resetNode(el);nodes.clear();observer?.disconnect();if(frame)root.cancelAnimationFrame(frame);frame=0}
if(root.IntersectionObserver)observer=new root.IntersectionObserver(entries=>{for(const e of entries){const v=nodes.get(e.target);if(v)v.visible=e.isIntersecting&&e.intersectionRatio>=.6}schedule()},{threshold:[0,.6,1]});
function update(d){
 if(!d?.authorized||root.navigator.onLine===false||!d.confirmed){clear();return}
 enabled=true;const current=new Map(d.local.map(x=>[String(x.id),x])),known=new Map(d.confirmed.map(x=>[String(x.id),x])),seen=new Set();
 function add(el,id,selected){
  if(!el)return;const local=current.get(String(id)),state=classify(local,known.get(String(id)));
  if(!state||el.textContent.trim().replace(/^↳\s*/,'')!==local.number)return;
  seen.add(el);let item=nodes.get(el);
  if(!item){item={visible:false,state,selected};nodes.set(el,item);observer?.observe(el)}
  item.state=state;item.selected=selected;el.dataset.gm66Of=state;const stage=stageOf(local,known.get(String(id)));if(stage)el.dataset.gm66Stage=stage;else delete el.dataset.gm66Stage;el.title=labels[state];el.dataset.gm66Title='1';
  if(state!=='waiting'&&state!=='confirmed')el.classList.remove('gm69-pulse');
 }
 for(const row of list.querySelectorAll('.case[data-id]'))add(row.querySelector('.ofwrap .subof'),row.dataset.id,false);
 if(d.selected!==null&&d.selected!==undefined)add(detail.querySelector('.subof'),d.selected,true);
 for(const el of [...nodes.keys()])if(!seen.has(el)){observer?.unobserve(el);resetNode(el);nodes.delete(el)}
 apply();
}
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();else schedule()});
doc.addEventListener('close',schedule,true);
root.addEventListener('offline',clear);
root.addEventListener('pagehide',stop);
root.addEventListener('pageshow',schedule);
if(reduce.addEventListener)reduce.addEventListener('change',schedule);else reduce.addListener?.(schedule);
if(root.MutationObserver){const guard=new root.MutationObserver(()=>{if(!allowed())stop();else schedule()});guard.observe(doc.body,{subtree:true,attributes:true,attributeFilter:['open','inert']});}
root.GestarkOfficeMotion={update,clear};
})(typeof window==='undefined'?globalThis:window);
