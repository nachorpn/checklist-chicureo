/* Gestark V65 · Motion Inicio. Presentación solamente; no modifica navegación, datos ni permisos. */
(function(root){
'use strict';
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function tilt(x,y,w,h){return {x:clamp((.5-y/Math.max(1,h))*3,-1.5,1.5),y:clamp((x/Math.max(1,w)-.5)*3,-1.5,1.5)}}
function attention(cancel,commercial){
 if(count(cancel)>0)return {id:'go-home-cancel',level:'priority',label:cancel+' OF por anular'};
 if(commercial?.state==='salePending')return {id:'go-home-sale',level:'attention',label:'Revisar jornadas comerciales sin registro'};
 if(['below','atRisk'].includes(commercial?.state))return {id:'go-sales-banner',level:'attention',label:'Revisar ritmo comercial'};
 return null;
}
function operationalContours(cancel,delivered){
 const result=[];
 if(count(cancel)>0)result.push({kind:'cancel',level:'priority',label:cancel+' OF por anular'});
 if(count(delivered)>0)result.push({kind:'delivery',level:'attention',label:delivered+' OF por entregar'});
 return result;
}
function change(before,after){return count(before)!==null&&count(after)!==null&&before!==after}
root.GestarkMotionModels={tilt,attention,change,operationalContours};
const doc=root.document,home=doc?.getElementById('gs37-home');
if(!home)return;
const SELECT='.gs37-summary,.gs37-tile,.gs37-tool';
const $=id=>doc.getElementById(id);
const reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
const low=Number(root.navigator.deviceMemory)>0&&root.navigator.deviceMemory<=3||Number(root.navigator.hardwareConcurrency)>0&&root.navigator.hardwareConcurrency<=4;
let uid=null,shown=false,welcomed=false,welcoming=false,welcomeTimer=0,gestureTimer=0,updateTimer=0,successTimer=0,press=null,frame=0,attentionKey='',marker=null,pendingPulse=false,cancelCount=null,salesModel=null,saleTotal=null,delivered=null,saved=false,lastSavedKey='',updated=null,successNode=null,observer=null,modalObserver=null;
const contours=new Map();
const cards=()=>Array.from(home.querySelectorAll(SELECT));
const visible=node=>{if(!node||node.hidden||node.disabled||!node.getClientRects().length)return false;const r=node.getBoundingClientRect();return r.bottom>0&&r.top<root.innerHeight&&r.right>0&&r.left<root.innerWidth};
function authorized(){try{const u=root.GestarkAuth?.getUser?.();return u?.provider==='firebase'&&u.uid===uid?u:null}catch(_){return null}}
function allowed(node){const u=authorized();if(!u||!node)return false;const k=node.dataset.homeAction||'';const map={'pending-roster':'entregas',directorio:'directorio',contingencias:'contingencias',repositorio:'repositorio',cobranza:'cobranza',calendario:'calendario',traslados:'traslados'};
 if(node.id==='go-home-sale'||node.id==='go-sales-banner')return !(u.deniedPermissions||[]).includes('ventas');
 if(node.id==='go-home-cancel'||node.getAttribute('aria-label')==='Gestiones')return u.accessProfile!=='practicante'&&!(u.deniedPermissions||[]).includes('gestiones');
 if(node.id==='ga-open')return u.role==='admin'&&u.username==='CIBC';
 if(k==='laboratorio')return u.role==='admin';
 if(k==='traslados')return u.username==='SCMN';
 if(k==='repositorio'&&u.accessProfile==='practicante')return false;
 return !(u.deniedPermissions||[]).includes(map[k]||'__none__');
}
function busy(){const a=doc.activeElement;return !!doc.querySelector('dialog[open],#cobro-fallback:not([hidden])')||!!a?.matches?.('input:not([type=button]):not([type=submit]),textarea,select,[contenteditable="true"]')}
function active(){return !!uid&&shown&&!doc.hidden&&!home.inert&&doc.documentElement.classList.contains('gestark-unlocked')&&!!authorized()}
function animate(){return active()&&!reduce.matches&&!busy()}
function online(){return root.navigator.onLine!==false}
function avatar(){return home.querySelector('.gn64-avatar')}
function relax(){clearTimeout(gestureTimer);gestureTimer=0;const a=avatar();if(a){a.classList.remove('gm65-react');for(const k of ['--gm65-lean','--gm65-look-x','--gm65-look-y'])a.style.removeProperty(k)}}
function release(){if(press){press.node.classList.remove('gm65-pressed');press.node.style.removeProperty('--gm65-rx');press.node.style.removeProperty('--gm65-ry');press=null}relax()}
function stopWelcome(){clearTimeout(welcomeTimer);welcomeTimer=0;welcoming=false;home.classList.remove('gm65-welcome');cards().forEach(c=>c.classList.remove('gm65-lit'))}
function stopUpdate(){clearTimeout(updateTimer);updateTimer=0;updated?.classList.remove('gm65-update');updated=null}
function stopSuccess(){clearTimeout(successTimer);successTimer=0;successNode?.classList.remove('gm65-success');successNode=null}
function removeMarker(){if(marker){const p=marker.parentElement;if(p){const ids=(p.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==marker.id);if(ids.length)p.setAttribute('aria-describedby',ids.join(' '));else p.removeAttribute('aria-describedby')}marker.remove()}marker=null;pendingPulse=false}
function removeContour(kind){
 const item=contours.get(kind);if(!item)return;
 const n=item.node,ids=(n.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==item.el.id);
 if(ids.length)n.setAttribute('aria-describedby',ids.join(' '));else n.removeAttribute('aria-describedby');
 item.el.remove();contours.delete(kind);
}
function stopContours(){for(const item of contours.values()){item.el.classList.remove('gm65-outline-pulse');item.pending=false}}
function clearContours(){for(const kind of [...contours.keys()])removeContour(kind)}
function syncContours(){
 const desired=authorized()&&online()?operationalContours(cancelCount,delivered):[];
 const keys=new Set();
 for(const m of desired){
  const n=m.kind==='cancel'?$('go-home-cancel'):home.querySelector('[data-home-action="pending-roster"]');
  if(!allowed(n)||n.hidden||n.disabled)continue;
  keys.add(m.kind);let item=contours.get(m.kind);
  if(item&&item.node!==n){removeContour(m.kind);item=null}
  if(!item){
   const el=doc.createElement('span');el.className='gm65-operational-outline';el.id='gm65-outline-'+m.kind;el.dataset.kind=m.kind;el.setAttribute('role','img');n.append(el);
   const ids=(n.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);n.setAttribute('aria-describedby',[...new Set([...ids,el.id])].join(' '));
   item={node:n,el,label:'',pending:animate()&&visible(n)};contours.set(m.kind,item);
  }
  if(item.label!==m.label){item.label=m.label;item.el.setAttribute('aria-label',m.label);item.el.title=m.label}
  if(item.pending&&!welcoming&&animate()){item.pending=false;if(visible(n))item.el.classList.add('gm65-outline-pulse')}
 }
 for(const kind of [...contours.keys()])if(!keys.has(kind))removeContour(kind);
}
function syncViewport(){
 if(!active())return;
 if(welcoming){for(const c of cards())if(!visible(c))c.classList.remove('gm65-lit')}
 if(marker){const node=marker.parentElement;if(!visible(node))marker.classList.remove('gm65-pulse')}
 for(const item of contours.values())if(!visible(item.node)){item.el.classList.remove('gm65-outline-pulse');item.pending=false}
}
function schedule(){if(!frame)frame=root.requestAnimationFrame(()=>{frame=0;refresh()})}
function refresh(){
 if(!animate()){release();stopWelcome();stopUpdate();stopSuccess();stopContours();if(marker)marker.classList.remove('gm65-pulse');if(reduce.matches)pendingPulse=false}
 syncContours();
 const m=authorized()&&online()&&!contours.size?attention(0,salesModel):null;
 const node=m&&$(m.id),key=m&&allowed(node)&&node&&!node.hidden?m.id+'|'+m.level+'|'+m.label:'';
 if(key!==attentionKey){removeMarker();attentionKey=key;
  if(key){marker=doc.createElement('span');marker.className='gm65-marker';marker.id='gm65-attention-description';marker.dataset.level=m.level;marker.setAttribute('role','img');marker.setAttribute('aria-label',m.label);marker.title=m.label;node.append(marker);const ids=(node.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);if(!ids.includes(marker.id))node.setAttribute('aria-describedby',[...ids,marker.id].join(' '));pendingPulse=active()&&!busy()&&!reduce.matches}
 }
 if(pendingPulse&&marker&&!welcoming&&animate()){pendingPulse=false;stopUpdate();if(visible(node))marker.classList.add('gm65-pulse')}
 if(saved&&animate()&&!welcoming){saved=false;const n=$('go-home-sale');if(allowed(n)&&visible(n)){marker?.classList.remove('gm65-pulse');stopSuccess();successNode=n;n.classList.add('gm65-success');successTimer=setTimeout(stopSuccess,650)}}
 syncViewport()
}
function activate(nextUid,on,allowWelcome){
 if(uid!==nextUid){clear();uid=nextUid}
 shown=!!on;home.classList.toggle('gm65-enabled',active());
 if(!active()){setVisible(false);return false}
 if(!welcomed&&allowWelcome){
  welcomed=true;
  if(animate()){welcoming=true;home.classList.add('gm65-welcome');for(const c of cards())if(allowed(c)&&visible(c))c.classList.add('gm65-lit');welcomeTimer=setTimeout(()=>{stopWelcome();refresh()},3000)}
 }
 refresh();return welcomed;
}
function setVisible(on){shown=!!on;home.classList.toggle('gm65-enabled',active());if(!shown){release();stopWelcome();stopUpdate();stopSuccess();stopContours();marker?.classList.remove('gm65-pulse');pendingPulse=false;saved=false}else refresh()}
function clear(){uid=null;shown=false;welcomed=false;cancelCount=saleTotal=delivered=null;salesModel=null;saved=false;lastSavedKey='';attentionKey='';release();stopWelcome();stopUpdate();stopSuccess();removeMarker();clearContours();home.classList.remove('gm65-enabled');if(frame)root.cancelAnimationFrame(frame);frame=0}
function update(node,before,after){if(!change(before,after)||!animate()||welcoming||marker||contours.size||!visible(node)||!allowed(node))return;stopUpdate();updated=node.querySelector('#go-home-count,#gs37-pending,#go-month-sale')||node;updated.classList.add('gm65-update');updateTimer=setTimeout(stopUpdate,320)}
function cancellations(d){if(!authorized()||d?.uid!==uid)return;const next=online()?count(d.count):null,prev=cancelCount;cancelCount=next;refresh();if(!marker)update($('go-home-cancel'),prev,next)}
function sales(d){if(!authorized()||d?.uid!==uid)return;const next=online()&&d.fresh?count(d.total):null,prev=saleTotal;saleTotal=next;salesModel=next===null?null:root.GestarkNovaModels?.saleModel(d,root.NOVA);refresh();if(!marker)update($('go-sales-banner'),prev,next)}
function pending(d){if(!authorized()||d?.uid!==uid)return;const node=home.querySelector('[data-home-action="pending-roster"]'),next=online()&&d.ready?count(d.count):null,prev=delivered;delivered=next;refresh();update(node,prev,next)}
function saleSaved(d){if(!authorized()||d?.uid!==uid||typeof d.key!=='string'||d.key===lastSavedKey)return;lastSavedKey=d.key;saved=active()&&online()&&!reduce.matches;refresh()}
function react(node){if(!animate()||low)return;const a=avatar();if(!visible(a))return;const r=node.getBoundingClientRect(),v=a.getBoundingClientRect(),dx=clamp((r.left+r.width/2-v.left-v.width/2)/65,-3,3);a.style.setProperty('--gm65-lean',dx+'deg');a.style.setProperty('--gm65-look-x',dx+'px');a.style.setProperty('--gm65-look-y','2px');a.classList.add('gm65-react')}
function target(e){const n=e.target?.closest?.(SELECT);return n&&home.contains(n)&&allowed(n)&&!n.disabled&&!n.hidden?n:null}
home.addEventListener('pointerdown',e=>{const n=target(e);if(!n||!animate()||!e.isPrimary||e.button!==0)return;release();const r=n.getBoundingClientRect(),t=tilt(e.clientX-r.left,e.clientY-r.top,r.width,r.height);press={node:n,id:e.pointerId,x:e.clientX,y:e.clientY};n.style.setProperty('--gm65-rx',(low?0:t.x)+'deg');n.style.setProperty('--gm65-ry',(low?0:t.y)+'deg');n.classList.add('gm65-pressed');react(n)},{capture:true,passive:true});
doc.addEventListener('pointermove',e=>{if(press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)release()},{capture:true,passive:true});
for(const name of ['pointerup','pointercancel','lostpointercapture'])doc.addEventListener(name,e=>{if(press?.id===e.pointerId)release()},{capture:true,passive:true});
home.addEventListener('click',e=>{const n=target(e);if(!n||!animate())return;release();react(n);gestureTimer=setTimeout(relax,280);schedule()},{capture:true,passive:true});
home.addEventListener('keydown',e=>{const n=target(e);if(n&&animate()&&!e.repeat&&(e.key==='Enter'||e.key===' ')){release();press={node:n,id:null};n.classList.add('gm65-pressed');react(n)}});
doc.addEventListener('keyup',()=>{if(press?.id===null)release()});
doc.addEventListener('focusout',e=>{if(press?.node===e.target)release();schedule()});
doc.addEventListener('focusin',schedule);doc.addEventListener('close',schedule,true);
doc.addEventListener('scroll',()=>{release();syncViewport()},{capture:true,passive:true});
root.addEventListener('blur',release);root.addEventListener('resize',syncViewport,{passive:true});
doc.addEventListener('visibilitychange',()=>{if(doc.hidden){release();stopWelcome();stopUpdate();stopSuccess();stopContours();marker?.classList.remove('gm65-pulse');pendingPulse=false;saved=false}else refresh()});
root.addEventListener('offline',()=>{cancelCount=saleTotal=delivered=null;salesModel=null;saved=false;refresh()});
root.addEventListener('online',refresh);
doc.addEventListener('gestark:sessionlost',clear);
root.addEventListener('pagehide',e=>{if(e.persisted){release();stopWelcome();stopUpdate();stopSuccess();stopContours();marker?.classList.remove('gm65-pulse');pendingPulse=false;saved=false}else{clear();observer?.disconnect();modalObserver?.disconnect()}});
root.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
if(reduce.addEventListener)reduce.addEventListener('change',refresh);else reduce.addListener?.(refresh);
if(root.IntersectionObserver){observer=new root.IntersectionObserver(syncViewport,{threshold:0});cards().forEach(c=>observer.observe(c))}
if(root.MutationObserver){modalObserver=new root.MutationObserver(schedule);modalObserver.observe(home,{subtree:true,attributes:true,attributeFilter:['open','hidden']});const fallback=$('cobro-fallback');if(fallback)modalObserver.observe(fallback,{attributes:true,attributeFilter:['hidden']})}
const style=doc.createElement('style');style.id='gestark-motion-v65-style';style.textContent=`
#gs37-home .gs37-summary,#gs37-home .gs37-tile,#gs37-home .gs37-tool{position:relative;isolation:isolate;touch-action:manipulation;transform-origin:center;transition:transform 240ms cubic-bezier(.18,.8,.2,1)}
#gs37-home.gm65-enabled .gm65-pressed{transform:perspective(650px) scale(.973) rotateX(var(--gm65-rx,0deg)) rotateY(var(--gm65-ry,0deg));transition-duration:100ms}
#gs37-home .gm65-lit::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;border:1.5px solid var(--gs-accent,var(--gs-fg,#73ad8e));opacity:0}
#gs37-home #go-sales-banner.gm65-lit::after{border-color:#b2e6c8}
#gs37-home.gm65-welcome .gm65-lit::after{animation:gm65-welcome 3s ease-in-out both}
@keyframes gm65-welcome{0%,100%{opacity:0}24%{opacity:.78}49%{opacity:.12}71%{opacity:.62}92%{opacity:.06}}
#gs37-home .gn64-avatar{transition:transform 240ms cubic-bezier(.18,.8,.2,1)}
#gs37-home .gn64-avatar.gm65-react{transform:translateY(-2px) rotate(var(--gm65-lean,0deg)) scale(1.025)}
#gs37-home .gm65-marker{position:absolute;top:8px;right:8px;width:7px;height:7px;border-radius:50%;background:#a87630;box-shadow:0 0 0 2px #ffffffb0;pointer-events:none}
#gs37-home .gm65-operational-outline{position:absolute;inset:0;border-radius:inherit;border:1.5px solid var(--gm65-outline,#b28542);pointer-events:none;opacity:.65}
#gs37-home .gm65-operational-outline[data-kind="cancel"]{--gm65-outline:#b45158}
#gs37-home .gm65-operational-outline[data-kind="delivery"]{--gm65-outline:#af843d}
#gs37-home.gm65-welcome .gm65-operational-outline{opacity:0}
#gs37-home:not(.gm65-welcome) .gm65-operational-outline.gm65-outline-pulse{animation:gm65-outline-alert 1.5s ease-in-out 2}
@keyframes gm65-outline-alert{0%,100%{opacity:.65}35%{opacity:1}72%{opacity:.25}}
#gs37-home #go-sales-banner .gm65-marker{background:#eac987;box-shadow:0 0 0 2px #245840}
#gs37-home .gm65-marker.gm65-pulse{animation:gm65-attention 1.5s ease-in-out 2}
@keyframes gm65-attention{0%,100%{opacity:1}50%{opacity:.35}}
#gs37-home .gm65-update{animation:gm65-update 320ms ease-out}
@keyframes gm65-update{35%{transform:scale(1.012)}}
#gs37-home .gm65-success::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;border:1.5px solid #379b68;animation:gm65-success 650ms ease-out both}
@keyframes gm65-success{0%,100%{opacity:0}40%{opacity:.9}}
@media(prefers-reduced-motion:reduce){#gs37-home .gs37-summary,#gs37-home .gs37-tile,#gs37-home .gs37-tool,#gs37-home .gn64-avatar{transition:none!important;transform:none!important;animation:none!important}#gs37-home .gm65-lit::after,#gs37-home .gm65-success::after,#gs37-home .gm65-marker{animation:none!important}#gs37-home .gm65-lit::after{opacity:0!important}#gs37-home .gm65-operational-outline{animation:none!important;opacity:.65!important}}
`;doc.head.append(style);
root.GestarkHomeMotion={activate,setVisible,clear,cancellations,sales,pending,saleSaved};
})(typeof window==='undefined'?globalThis:window);
