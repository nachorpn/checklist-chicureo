/* V69.15 · Indicadores visuales Móvil. Sin modificar eventos operativos. */
(function(root){
'use strict';
function pending(c,id){
 if(!c||c.state===3)return false;
 switch(id){
 case'replacement':return !(validOf(c)&&(c.newOfConfirmed||c.ticketSaved&&String(c.ticket||'').trim()||c.contingency&&c.managed));
 case'ticket':return !c.contingency&&!(c.ticketSaved&&String(c.ticket||'').trim());
 case'td-new-of':return !c.newOfConfirmed;
 case'td-result':case'td-v5-response':return !c.ticketClosed||!String(c.result||'').trim();
 case'result':return true;
 default:return false;
 }
}
function validOf(c){return /^\d{9}$/.test(String(c.replacement||''))&&c.replacement!==c.of}
function matches(saved,expect){return !!saved&&Object.entries(expect).every(([k,v])=>saved[k]===v)}
root.GestarkMobileFieldModels={pending,validOf,matches};
const doc=root.document;if(!doc)return;
const panel=doc.getElementById('stage-root'),detail=doc.getElementById('detail');if(!panel||!detail)return;
const reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
const ids=['replacement','ticket','td-new-of','td-result','td-v5-response','result'];
const find=id=>panel.querySelector('#'+id);
let scheduled=false;
function refresh(){
 scheduled=false;const c=getCase();const paused=doc.hidden||!ready||blocked||detail.inert||!!doc.querySelector('dialog[open]');
 doc.body.classList.toggle('lum-paused',paused);
 for(const id of ids){const el=find(id);if(!el)continue;el.classList.add('lum-input');el.dataset.lumPending=String(!paused&&!el.disabled&&!el.readOnly&&pending(c,id));}
}
function scheduleRefresh(){if(!scheduled){scheduled=true;queueMicrotask(refresh)}}
function visible(el){return !!el&&el.isConnected&&!detail.inert&&!doc.hidden&&el.getClientRects().length>0&&!el.closest('[inert]')&&!el.closest('.accordion:not(.expanded)')}
function flash(el){if(!el?.isConnected||reduce.matches||doc.hidden||doc.querySelector('dialog[open]'))return;el.classList.remove('lum-saved');void el.offsetWidth;el.classList.add('lum-saved');const ticket=Symbol();el._lumFlash=ticket;setTimeout(()=>{if(el._lumFlash===ticket){el.classList.remove('lum-saved');delete el._lumFlash}},710)}
function spec(b,c){
 const a=b.dataset.action,v=b.dataset.v4;
 if(a==='save-ticket'&&stage===1){
  if(replacement(c)&&!validOf(c)||!c.contingency&&!String(c.ticket||'').trim()||(comuna(c)||optionalMail(c))&&!c.dls)return null;
  return {ids:replacement(c)?['replacement',...(c.contingency?[]:['ticket'])]:['ticket'],acc:'ticket',expect:{ticketSaved:!c.contingency,contingency:!!c.contingency,...(replacement(c)?{replacement:c.replacement}:{}),...(!c.contingency?{ticket:c.ticket}:{})}};
 }
 if(v==='v5-new-of'&&stage===1&&!c.newOfConfirmed){const value=find('td-new-of')?.value.trim();if(!validOf({...c,replacement:value}))return null;return {ids:['td-new-of'],acc:'new-of',expect:{newOfConfirmed:true,replacement:value}}}
 if(v==='v5-ticket'&&stage===1&&!c.ticketClosed&&c.newOfConfirmed&&find('td-v5-closed')?.checked&&String(c.result||'').trim())return {ids:['td-v5-response'],acc:'td-close',expect:{ticketClosed:true,result:c.result}};
 if(v==='r-save'&&stage===1&&receivedData(c)&&String(c.result||'').trim())return {ids:['td-result'],acc:'td-close',closed:true,expect:{result:c.result}};
 if(v==='r-next'&&stage===1&&receivedData(c)&&c.managed&&c.ticketClosed&&String(c.result||'').trim())return {ids:['td-result'],acc:'td-close',expect:{state:3,result:c.result},finish:true};
 if(a==='next'&&stage===3&&!received(c)&&c.verified&&String(c.result||'').trim())return {ids:['result'],expect:{state:3,result:c.result},finish:true};
 if(a==='next'&&stage===1&&replacement(c)&&c.contingency&&validOf(c)&&!validManaged(c))return {ids:['replacement'],expect:{managed:true,state:Math.max(c.state,1),replacement:c.replacement},acc:'ticket'};
 return null;
}
panel.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action],button[data-v4]'),c=getCase();if(!b||b.disabled||!c||c.state===3||!ready||blocked||finalizing)return;
 const s=spec(b,c);if(!s)return;const id=c.id,token=epoch;
 queueMicrotask(async()=>{
  const now=cases.find(x=>x.id===id);if(epoch!==token||!ready||blocked||!matches(now,s.expect)||s.closed&&selected===id)return;
  try{await flush()}catch(_){return}
  if(epoch!==token||!ready||blocked||!matches(known.get(String(id))?.data,s.expect))return;
  if(s.finish)await new Promise(resolve=>setTimeout(resolve,260));
  if(epoch!==token||!ready||blocked)return;
  if(selected===id){
   const visibleFields=s.ids.map(find).filter(visible);
   if(visibleFields.length){for(const el of visibleFields)flash(el);return}
   const header=s.acc&&panel.querySelector('[data-acc="'+s.acc+'"] .acc-head');if(visible(header)){flash(header);return}
  }
  if(selected===null||selected===id)flash(doc.getElementById('toast'));
  scheduleRefresh();
 });
},true);
for(const name of ['input','change','click'])panel.addEventListener(name,scheduleRefresh);
doc.addEventListener('visibilitychange',scheduleRefresh);doc.addEventListener('close',scheduleRefresh,true);
root.addEventListener('offline',scheduleRefresh);root.addEventListener('online',scheduleRefresh);
if(root.MutationObserver){const observer=new root.MutationObserver(scheduleRefresh);observer.observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['inert','readonly','disabled']});observer.observe(detail,{attributes:true,attributeFilter:['inert']});observer.observe(doc.body,{subtree:true,attributes:true,attributeFilter:['open']});}
scheduleRefresh();
})(typeof window==='undefined'?globalThis:window);
