/* Gestark Oficina V67.7.1 — presentación únicamente; no modifica expedientes. */
(()=>{
 'use strict';
 function parsePortalNote(c){
   if(!c||c.name!=='Moda Chic'||c.source!=='normal'||typeof c.note!=='string')return null;
   const m=/^Portal Moda Chic\r?\nPrioridad: (normal|urgent)\r?\nDestinatario: ([\s\S]+?)\r?\nComprobante: (MC-[a-f0-9]{32})\r?\n([\s\S]*)$/.exec(c.note);
   if(!m)return null;
   return {urgent:m[1]==='urgent',recipient:m[2],receipt:m[3],message:m[4],possiblyTruncated:c.note.length>=400};
 }
 if(typeof module==='object'&&module.exports){module.exports=parsePortalNote;return;}
 if(window.GestarkClientesV67Enabled!==true)return;
 if(location.origin!=='https://nachorpn.github.io'||location.pathname!=='/checklist-chicureo/gestark-gestiones/oficina.html')return;
 if(typeof renderList!=='function'||typeof renderDetail!=='function'||typeof getCase!=='function')return;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const urgent=()=>el('span','mc6771-urgent','Urgente');
 function decorateList(){
   for(const row of document.querySelectorAll('#list .case[data-id]')){
     const c=cases.find(x=>String(x.id)===row.dataset.id),p=parsePortalNote(c);
     if(!p)continue;
     const note=row.querySelector('.req-note');if(note)note.textContent=p.message||'Sin observaciones';
     const req=row.querySelector('.req');if(req&&!req.querySelector('.mc6771-origin')){
       const meta=el('span','mc6771-origin');meta.append(el('span','','Portal Moda Chic'));if(p.urgent)meta.append(urgent());req.append(meta);
     }
   }
   for(const row of document.querySelectorAll('#list .mc677-row')){
     const btn=row.querySelector('.mc677-classify');if(btn)btn.classList.add('arrow');
     const age=row.querySelector('.age');if(age?.textContent==='Urgencia solicitada')age.classList.add('mc6771-requested');
   }
 }
 function decorateDetail(){
   const c=getCase(),p=parsePortalNote(c);if(!p)return;
   const head=document.querySelector('#detail-title');if(head&&!head.querySelector('.mc6771-origin')){
     const meta=el('div','mc6771-origin');meta.append(el('span','','Portal Moda Chic'));if(p.urgent)meta.append(urgent());head.append(meta);
   }
   if(stage!==0)return;
   const field=[...document.querySelectorAll('#stage-root .field')].find(f=>f.querySelector('.label')?.textContent.trim()==='Detalle'&&f.children.length===2&&f.children[1].textContent===c.note);
   if(!field)return;
   const block=el('div','mc6771-detail');
   const add=(label,value)=>{const group=el('div','mc6771-field');group.append(el('span','label',label),el('span','mc6771-value',value));block.append(group);};
   add('Origen','Portal Moda Chic');add('Prioridad',p.urgent?'Urgente':'Normal');add('Destinatario',p.recipient);add('Mensaje del cliente',p.message||'Sin observaciones');
   if(p.possiblyTruncated)block.append(el('small','mc6771-audit','Consulta el preingreso para revisar el mensaje original completo.'));
   const audit=el('details','mc6771-audit');audit.append(el('summary','','Comprobante de origen'),el('div','mc6771-value',p.receipt));block.append(audit);
   field.children[1].replaceWith(block);
 }
 const prevList=renderList;renderList=function(...args){const result=prevList.apply(this,args);decorateList();return result;};
 const prevDetail=renderDetail;renderDetail=function(...args){const result=prevDetail.apply(this,args);decorateDetail();return result;};
 // Los manejadores originales del buscador pueden conservar referencias antiguas.
 // La integración V67.7 ya llama renderList dinámicamente; no se alteran eventos operativos.
 renderList();if(typeof selected!=='undefined'&&selected!==null)decorateDetail();
})();
