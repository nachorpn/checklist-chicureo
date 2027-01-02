// Solo bandeja. No hay acceso a archivos, almacenamiento ni operaciones de escritura.
(()=>{
'use strict';
const q=$('query'),list=$('list'),type=$('requirement-filter'),P=window.GestarkPreparacionOF;
let access,bar,report,pending,direct,oldHint,prior,events;
const active=()=>!!access?.();
const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n};
const button=(label,fn,key)=>{
 const b=el('button',label);b.type='button';b.onclick=fn;
 if(key)b.setAttribute('aria-keyshortcuts','Alt+'+key);
 return b
};
// Conserva ceros. Acepta grupos de tres o nueve dígitos, nunca rellena ni redondea.
function parse(raw){
 const s=raw.trim(),forced=s.startsWith('=');
 const clean=s.replace(/^=/,'').trim().replace(/\b(\d{3})[.\s-](\d{3})[.\s-](\d{3})\b/g,'$1$2$3');
 if(!forced&&!/^\d{9}[\s,;]+\d/.test(clean))return null;
 const parts=clean.split(/[\s,;]+/);
 return new Set(parts.length<=200&&parts.every(v=>/^\d{9}$/.test(v))?parts:[])
}
function exact(){return active()?parse(q.value):null}
function summary(){
 if(!active())return;
 pending.hidden=view!=='pending';
 pending.setAttribute('aria-pressed',String(type.value==='pending-noah'));
 report.textContent='';direct.hidden=true;
 const ids=exact();
 for(const tag of list.querySelectorAll('.agch-kind'))tag.remove();
 if(!ids)return;
 if(!ids.size){report.textContent='Ingresa hasta 200 OF de nueve dígitos. Revisa separadores y ceros.';return}
 const hits=list.querySelectorAll('button.case[data-id]'),counts=new Map();
 for(const hit of hits){
  const labels=[];
  for(const [sel,kind] of [['.of','Original'],['.subof','Nueva']]){
   const of=hit.querySelector(sel)?.textContent.replace(/\D/g,'');
   if(!ids.has(of))continue;
   counts.set(of,(counts.get(of)||0)+1);labels.push(kind+' '+of);
  }
  const tag=el('strong',labels.join(' · '));tag.className='agch-kind';
  hit.querySelector('.ofwrap')?.append(tag);
  const label=hit.getAttribute('aria-label');
  if(label)hit.setAttribute('aria-label',label.split(' · Coincide ')[0]+' · Coincide '+tag.textContent)
 }
 const missing=[...ids].filter(id=>!counts.has(id)),multiple=[...counts.values()].some(n=>n>1);
 report.textContent=counts.size+'/'+ids.size+' OF en vista'+(multiple?' · Varias coincidencias':'')+
  (missing.length?' · Fuera de filtros o ausentes: '+missing.slice(0,5).join(', ')+(missing.length>5?'…':''):'');
 if(ids.size===1&&hits.length===1){
  const c=cases.find(x=>x.id===Number(hits[0].dataset.id));
  direct.hidden=!c||!ids.has(c.of)||P.type(c)<0||cases.some(x=>x!==c&&(ids.has(x.of)||ids.has(x.replacement)))
 }
}
function clear(){
 if(!bar)return;
 events.abort();bar.remove();bar=null;access=null;
 q.placeholder=oldHint;q.value='';prior=null;
 type.value='all';$('filter').value='all';$('filter').disabled=false;
 if(typeof mobileInbox!=='undefined')mobileInbox.reset();
 view='pending';list.scrollTop=0;
 document.documentElement.classList.remove('gs-agch')
}
function toggle(){
 if(!active()||view!=='pending'||finalizing)return;
 if(type.value==='pending-noah'){type.value=prior||'all';prior=null}
 else{prior=type.value;type.value='pending-noah'}
 list.scrollTop=0;renderList()
}
function focusOF(){q.value='=';q.oninput();q.focus();q.setSelectionRange(1,1)}
function prepare(fromSearch){
 if(!active()||finalizing||document.querySelector('dialog[open]'))return;
 if(fromSearch){
  summary();if(direct.hidden)return;
  const hit=list.querySelector('button.case[data-id]'),id=Number(hit.dataset.id);
  q.blur();hit.click();if(getCase()?.id!==id)return
 }
 if(getCase())document.querySelector('#stage-root [data-agch-prepare]')?.click()
}
function mount(valid){
 if(!valid()||active())return;
 clear();access=valid;events=new AbortController();
 const opts={signal:events.signal};
 oldHint=q.placeholder;q.placeholder='=OF exacta · cliente o ticket sin =';
 document.documentElement.classList.add('gs-agch');
 bar=el('div');bar.id='agch-strip';
 pending=button('Pendientes de Noah',toggle,'N');
 direct=button('Preparar OF original',()=>prepare(true),'P');
 const help=el('small','Opción (⌥) o Alt + N para pendientes, B para buscar y P para preparar la original. Pega hasta 200 OF separadas por coma, espacio o salto de línea. Enter abre un único resultado. ↑ ↓ recorren las fichas. Los filtros se combinan.');
 help.hidden=true;report=el('small');report.setAttribute('role','status');
 const tips=button('Atajos',()=>{help.hidden=!help.hidden;tips.setAttribute('aria-expanded',String(!help.hidden))});
 tips.setAttribute('aria-expanded','false');
 bar.append(pending,button('OF exacta / lote',focusOF,'B'),direct,tips,help,report);
 q.closest('.toolbar').after(bar);
 q.addEventListener('paste',e=>{
  if(!active())return;
  const raw=e.clipboardData?.getData('text/plain')?.trim();
  if(!raw||(!parse(raw)&&!q.value.startsWith('=')))return;
  e.preventDefault();q.value='='+raw.replace(/^=/,'').replace(/\s+/g,' ');q.oninput()
 },opts);
 document.addEventListener('keydown',e=>{
  if(!active()||finalizing||e.defaultPrevented||e.repeat||e.isComposing||!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]'))return;
  if(e.target===q){if(e.code==='KeyP'&&!direct.hidden){e.preventDefault();prepare(true)}return}
  if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if(e.code==='KeyP'&&getCase()){e.preventDefault();prepare(false)}
  else if(e.code==='KeyN'&&pending.getClientRects().length){e.preventDefault();toggle()}
  else if(e.code==='KeyB'&&q.getClientRects().length){e.preventDefault();focusOF()}
 },opts);
 window.addEventListener('pageshow',e=>{if(e.persisted){if(!active())clear();renderList()}},opts);
 renderList()
}
const style=el('style',`
#agch-strip{display:flex;gap:5px;flex-wrap:wrap;padding:5px 10px;flex:none;align-items:center}
#agch-strip button{border:none;color:var(--g-accent,#176047);background:var(--g-soft,#deeee8);font:600 12px system-ui;padding:8px;border-radius:8px}
#agch-strip button[aria-pressed=true]{background:var(--g-primary,#11624b);color:var(--g-on,white)}
#agch-strip small,.gs-agch .agch-kind{display:block;flex-basis:100%;font-size:12px;line-height:1.4;overflow-wrap:anywhere}
#agch-strip [hidden],#agch-strip small:empty{display:none!important}
.gs-agch #workspace,.gs-agch #detail,.gs-agch #workspace .inbox{transition:none!important}
.gs-agch #list button.case{min-height:unset;padding-block:6px;gap:4px 9px;margin-bottom:3px}
.gs-agch #list .req-note{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
`);
document.head.append(style);
window.GestarkAGCH={mount,clear,exact,summary};
})();
