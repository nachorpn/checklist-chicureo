/* Gestark · cierres accesibles. Delegación exclusiva al control de cancelación existente. */
(function(root){
'use strict';
const rules=[
 ['#new-dialog','#cancel-new'],['#td-dialog','#td-cancel'],['#edit-dialog','#edit-cancel'],
 ['.gs-trash-dialog','.gs-trash-close'],['.mc677-dialog','button[type="button"]','Cancelar'],
 ['.go-sales','.sales-head .go-btn',null,'existing'],['.go-dialog:not(.go-sales)','.go-actions button','Cerrar'],
 ['#history-delete-dialog','#history-delete-cancel',null,'.history-delete-panel'],
 ['#share-dialog','#share-close',null,'.dialog-panel'],
 ['#invoice-dialog','#close-invoice',null,'existing'],['#photo-dialog','#close-photo',null,'existing'],
 ['#clear-bank-dialog','#clear-bank-cancel',null,'.clear-bank-dialog-body','#clear-bank-confirm'],
 ['#gestark-cloud-edit','#gestark-edit-cancel',null,null,'#gestark-edit-submit'],
 ['#cobro-fallback','#cobro-close',null,'.cobro-panel']
];
function findControl(dialog,selector,label){return [...dialog.querySelectorAll(selector)].find(b=>!label||b.textContent.trim()===label);}
function canClose(control,dialog,guard){
 if(!control||control.disabled||dialog.getAttribute('aria-busy')==='true')return false;
 if(guard?.disabled){if(guard.id!=='clear-bank-confirm'||dialog.querySelector('#clear-bank-ack')?.checked)return false;}
 return true;
}
root.GestarkDialogCloseModels={rules,findControl,canClose};
const doc=root.document;if(!doc||!doc.body)return;
const style=doc.createElement('style');style.textContent=`
.gs-dialog-x-host:not(dialog){position:relative}
.gs-dialog-x-title{padding-inline-end:48px!important;overflow-wrap:anywhere}
.gs-dialog-x{box-sizing:border-box!important;display:inline-grid!important;place-items:center!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;border:1px solid #d6e3de!important;border-radius:11px!important;background:#f3f7f5!important;color:#294c3e!important;font:500 27px/1 system-ui,sans-serif!important;cursor:pointer;z-index:3}
.gs-dialog-x-added{position:absolute!important;top:10px;inset-inline-end:10px}
.gs-dialog-x:disabled{opacity:.45;cursor:not-allowed}
.gs-dialog-x:focus-visible{outline:3px solid #5279ad;outline-offset:2px}
`;doc.head.append(style);
const bindings=new WeakMap();
function install(dialog){
 const spec=rules.find(r=>dialog.matches(r[0]));if(!spec)return;
 const [,selector,label,hostSelector,guardSelector]=spec;
 const control=findControl(dialog,selector,label);if(!control)return;
 if(hostSelector==='existing'){control.classList.add('gs-dialog-x');control.setAttribute('aria-label','Cerrar ventana');control.title='Cerrar';control.textContent='×';return;}
 const old=bindings.get(dialog);if(old?.control===control&&old.button.isConnected){old.update();return;}
 old?.observer?.disconnect();old?.button.remove();
 const host=hostSelector?dialog.querySelector(hostSelector):dialog;if(!host)return;
 const heading=host.querySelector('h2,h3,[role="heading"]');if(heading)heading.classList.add('gs-dialog-x-title');else return;
 host.classList.add('gs-dialog-x-host');
 const b=doc.createElement('button');b.type='button';b.className='gs-dialog-x gs-dialog-x-added';b.setAttribute('aria-label','Cerrar ventana');b.title='Cerrar';b.textContent='×';
 const guard=guardSelector?dialog.querySelector(guardSelector):null;
 const update=()=>{b.disabled=!canClose(control,dialog,guard);};
 b.addEventListener('click',()=>{if(canClose(control,dialog,guard))control.click();});
 host.prepend(b);update();
 const observer=new root.MutationObserver(update);observer.observe(control,{attributes:true,attributeFilter:['disabled']});observer.observe(dialog,{attributes:true,attributeFilter:['aria-busy']});if(guard)observer.observe(guard,{attributes:true,attributeFilter:['disabled']});
 bindings.set(dialog,{control,button:b,observer,update});
}
function inspect(node){if(node.nodeType!==1)return;if(node.matches('dialog,[role="dialog"]'))install(node);for(const d of node.querySelectorAll('dialog,[role="dialog"]'))install(d);}
inspect(doc.body);
new root.MutationObserver(records=>{for(const rec of records){if(rec.type==='attributes'){if(rec.target.matches('dialog,[role="dialog"]'))install(rec.target);continue;}for(const n of rec.addedNodes)inspect(n);}}).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden']});
})(typeof window==='undefined'?globalThis:window);
