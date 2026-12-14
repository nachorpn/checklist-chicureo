/* V69.8 · Oficina. Indicadores visuales únicamente; usa el guardado existente. */
(()=>{
'use strict';
const root=document.getElementById('stage-root'),detail=document.getElementById('detail'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
if(!root||!detail)return;
const selectors={replacement:'#replacement,#td-new-of',ticket:'#ticket',result:'#td-result,#td-v5-response,#result'};
function fieldFor(key){return root.querySelector(selectors[key])?.closest('.of-luminous-field')}
function pendingFor(c,id){
 if(!c||c.state===3)return false;
 switch(id){case'replacement':return !(v69Flow(c)?v69OfReady(c):c.ticketSaved||c.newOfConfirmed);case'td-new-of':return !c.newOfConfirmed;case'ticket':return !ticketReady(c)&&!c.contingency;case'td-result':case'td-v5-response':return !c.ticketClosed||!String(c.result||'').trim();case'result':return c.state!==3;default:return false;}
}
function refresh(){const c=getCase();for(const wrapper of root.querySelectorAll('.of-luminous-field')){const input=wrapper.querySelector('input,textarea');const p=!!input&&!input.disabled&&!input.readOnly&&pendingFor(c,input.id);wrapper.dataset.lumPending=String(p)}}
function visible(el){return !!el&&el.isConnected&&!detail.inert&&!document.hidden&&el.getClientRects().length>0&&!el.closest('.acc-fold[inert]')}
function flash(el){
 if(!el||!el.isConnected||reduce.matches||document.hidden)return Promise.resolve();
 el.classList.remove('lum-saved');void el.offsetWidth;el.classList.add('lum-saved');
 return new Promise(resolve=>setTimeout(()=>{el.classList.remove('lum-saved');resolve()},710));
}
function confirmed(id,key,value){const stored=known.get(String(id))?.data;return !!stored&&stored[key]===value}
async function beforeAdvance(id,key){const c=getCase();if(!ready||blocked||c?.id!==id||!confirmed(id,key,String(c[key]||'')))return;const target=fieldFor(key);if(visible(target))await flash(target)}
function afterAdvance(id,key){if(!ready||blocked||getCase()?.id!==id)return;const savedKey=key==='ticket'?'new-of':key==='mail'?'ticket':null;const header=savedKey&&root.querySelector('[data-acc="'+savedKey+'"] .acc-head');void flash(header&&header.getClientRects().length?header:document.getElementById('toast'));}
window.GestarkFieldFeedback={beforeAdvance,afterAdvance};
function actionSpec(b,c){
 const a=b.dataset.action,v=b.dataset.v4;
 if(v69Flow(c)&&(a==='v69-confirm-of'||a==='save-ticket'))return null;
 if(a==='save-ticket'&&stage===1&&!c.contingency)return {key:'ticket',acc:'ticket',flag:'ticketSaved'};
 if(v==='v5-new-of'&&stage===1)return {key:'replacement',acc:'new-of',flag:'newOfConfirmed'};
 if(v==='v5-ticket'&&stage===1)return {key:'result',acc:'td-close',flag:'ticketClosed'};
 if((v==='r-next'||v==='r-save')&&stage===1&&receivedData(c))return {key:'result',acc:'td-close',close:v==='r-save',flag:v==='r-next'?'finished':null};
 if(a==='next'&&stage===3&&!received(c))return {key:'result',flag:'finished'};
 return null;
}
// Listen before existing actions; only show a success pulse after actual validated state and save.
root.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action],button[data-v4]'),c=getCase();if(!b||b.disabled||!c||!ready||blocked||finalizing||c.state===3)return;
 const spec=actionSpec(b,c);if(!spec)return;const id=c.id,token=epoch,was=spec.flag==='finished'?c.state===3:spec.flag?!!c[spec.flag]:false,source=fieldFor(spec.key);
 queueMicrotask(async()=>{
  const now=cases.find(x=>x.id===id);if(!now||epoch!==token||!ready||blocked)return;
  if(spec.flag){const done=spec.flag==='finished'?now.state===3:!!now[spec.flag];if(!done||was)return;}
  else if(!spec.close||selected===id)return;
  const value=String(now[spec.key]||'');if(!value.trim())return;
  try{await flush()}catch(_){return}
  if(epoch!==token||!ready||blocked||!confirmed(id,spec.key,value))return;
  const saved=known.get(String(id))?.data;if(spec.flag&&(spec.flag==='finished'?saved.state!==3:!saved[spec.flag]))return;
  if(selected===id){const field=visible(source)?source:fieldFor(spec.key);if(visible(field)){void flash(field);return;}const header=spec.acc&&root.querySelector('[data-acc="'+spec.acc+'"] .acc-head');if(visible(header)){void flash(header);return;}}
  if(selected===null)void flash(document.getElementById('toast'));
 });
},true);
root.addEventListener('input',()=>queueMicrotask(refresh));
root.addEventListener('change',()=>queueMicrotask(refresh));
root.addEventListener('click',()=>queueMicrotask(refresh));
if(window.MutationObserver)new MutationObserver(refresh).observe(root,{childList:true,subtree:true});
refresh();
})();
