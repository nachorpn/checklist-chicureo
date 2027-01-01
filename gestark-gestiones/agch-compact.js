// Sólo lectura local de expedientes y CSV. Las escrituras siguen en Preparar datos.
(()=>{
'use strict';
const P=window.GestarkPreparacionOF,query=$('query'),list=$('list'),type=$('requirement-filter');
const eligible=()=>ready&&!blocked&&P.isNoah(actor)&&actor.role==='user'&&!!actor.uid;
let releasePreview;
let session=-1,bar,report,direct,pending,load,drop,source,timer,serial=0,oldHint;
const active=()=>eligible()&&session===epoch;
const el=(tag,t)=>{const n=document.createElement(tag);n.textContent=t||'';return n};
const btn=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
const valid=v=>/^\d{9}$/.test(v);
function exact(){
 if(!active())return null;
 const q=query.value.trim();
 if(!q.startsWith('=')&&!/^\d{9}[\s,;]+\d/.test(q))return null;
 const parts=q.replace(/^=/,'').trim().split(/[\s,;]+/);
 return new Set(parts.length<=200&&parts.every(valid)?parts:[]);
}
function summary(){
 if(!active()||!bar)return;
 pending.setAttribute('aria-pressed',type.value==='pending-noah');
 pending.hidden=view!=='pending';
 const ids=exact(),hits=ids?list.querySelectorAll('button.case[data-id]'):[];
 direct.hidden=ids?.size!==1||hits.length!==1||P.type(cases.find(c=>c.id===Number(hits[0].dataset.id)))<0;
 report.textContent='';
 if(!ids)return;
 if(!ids.size){report.textContent='Usa hasta 200 OF originales de 9 dígitos.';return}
 const matches=new Map();
 for(const b of hits){
  const of=b.querySelector('.of')?.textContent.trim();
  if(of)matches.set(of,(matches.get(of)||0)+1);
 }
 const missing=[...ids].filter(n=>!matches.has(n)),multi=[...matches.values()].filter(n=>n>1).length;
 report.textContent=matches.size+'/'+ids.size+' en vista'+(multi?' · '+multi+' con varios casos':'')+(missing.length?' · Fuera del filtro o sin caso: '+missing.slice(0,5).join(', ')+(missing.length>5?'…':''):'');
}
function forget(){
 clearTimeout(timer);serial++;source=null;releasePreview?.();
 document.querySelectorAll('[data-agch-preview]').forEach(n=>n.remove());
 if(load){load.textContent='Matriz CSV';drop.hidden=true}
}
function clear(){
 forget();
 if(bar){if(type.value==='pending-noah')type.value='all';bar.remove();bar=null;query.placeholder=oldHint;query.value='';document.documentElement.classList.remove('gs-agch')}
 session=-1;
}
function toggle(){
 if(!active()||view!=='pending'||finalizing)return;
 type.value=type.value==='pending-noah'?'all':'pending-noah';
 $('list').scrollTop=0;renderList()
}
function focusOF(){query.value='=';query.oninput();query.focus();query.setSelectionRange(1,1)}
function prepareUnique(){
 if(!active()||finalizing||direct.hidden||document.querySelector('dialog[open]'))return;
 const hits=list.querySelectorAll('button.case[data-id]'),ids=exact();
 if(hits.length!==1||ids?.size!==1)return;
 const id=Number(hits[0].dataset.id),c=cases.find(x=>x.id===id);
 if(P.type(c)<0||!ids.has(c.of))return;
 query.blur();hits[0].click();
 if(getCase()?.id===id)document.querySelector('#stage-root [data-agch-prepare]')?.click()
}
function mount(){
 if(!eligible()){clear();return}
 if(active()&&bar)return;
 clear();session=epoch;oldHint=query.placeholder;query.placeholder='=OF original · búsqueda normal sin =';
 document.documentElement.classList.add('gs-agch');
 bar=el('div');bar.id='agch-strip';
 pending=btn('Pendientes de Noah',toggle);pending.title='Alt+N · Alternar filtro';
 const batch=btn('OF / lote',focusOF);batch.title='Alt+B · Pegar OF originales separadas por espacios, comas o saltos de línea';
 const file=el('input');file.type='file';file.accept='.csv,.tsv,.txt';file.hidden=true;
 load=btn('Matriz CSV',()=>file.click());load.title='Seleccionar matriz autorizada UTF-8 para esta sesión · caduca en 15 min';
 drop=btn('Quitar',()=>{forget();toast('Matriz retirada')});drop.hidden=true;
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!active()||!f)return;
  forget();const ticket=serial;load.textContent='Leyendo…';
  try{
   const idx=await indexFile(f);
   if(!active()||ticket!==serial)return;
   source=idx;drop.hidden=false;load.textContent='CSV · '+idx.rows.size;
   timer=setTimeout(forget,900000);toast('Matriz local disponible durante 15 min');
  }catch(e){if(ticket===serial){forget();toast('CSV no disponible. Revisa UTF-8, columnas y formato.')}}};
 const keys=btn('Atajos',()=>{tips.hidden=!tips.hidden});
 const tips=el('small','Alt+B buscar · Alt+N pendientes · Alt+P preparar desde ficha o búsqueda =OF única · ↑ ↓ navegar · Enter abrir único. Lote de OF originales separadas por coma o salto de línea. Los filtros se combinan.');tips.hidden=true;
 report=el('small');report.setAttribute('role','status');
 direct=btn('Preparar OF',prepareUnique);
 bar.append(direct,pending,batch,load,drop,keys,file,tips,report);query.closest('.toolbar').after(bar);summary()
}
query.addEventListener('paste',e=>{
 if(!active())return;
 const v=e.clipboardData?.getData('text/plain')?.trim();
 if(!v||!/^\d{9}[\s,;]+\d/.test(v))return;
 e.preventDefault();query.value='='+v.replace(/\s+/g,' ');query.oninput();
});
document.addEventListener('keydown',e=>{
 if(!active()||finalizing||e.defaultPrevented||e.repeat||e.isComposing||!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]')||e.target!==query&&e.target.closest?.('input,textarea,select,[contenteditable]'))return;
 const key=e.code;
 if(e.target===query){
  if(key==='KeyP'){e.preventDefault();prepareUnique()}
  return
 }
 if(key==='KeyP'){
  const b=document.querySelector('#stage-root [data-agch-prepare]');
  if(!b||b.disabled||!getCase())return;
  e.preventDefault();b.click()
 }else if(key==='KeyN'&&pending.getClientRects().length){e.preventDefault();toggle()}
 else if(key==='KeyB'&&query.getClientRects().length){e.preventDefault();focusOF()}
});
window.addEventListener('pagehide',clear);
window.addEventListener('pageshow',e=>{if(e.persisted&&eligible())mount()});
new MutationObserver(()=>{if(bar&&!active())clear()}).observe(document.querySelector('.shell'),{attributes:true,attributeFilter:['style','inert']});
// Index stores byte offsets only. Never retain sender or recipient columns.
function parse(line,sep){
 const fields=[];let value='',inside=false,after=false;
 for(let i=0;i<line.length;i++){
  const ch=line[i];
  if(inside){
   if(ch!=='"')value+=ch;
   else if(line[i+1]==='"'){value+='"';i++}
   else{inside=false;after=true}
  }else if(ch===sep){fields.push(value.trim());value='';after=false}
  else if(ch==='"'&&!value&&!after)inside=true;
  else if(after||ch==='"')throw Error('csv');
  else value+=ch;
 }
 if(inside)throw Error('csv');
 fields.push(value.trim());return fields;
}
const decoder=new TextDecoder('utf-8',{fatal:true});
async function indexFile(file){
 if(!file.size||file.size>48*1024*1024)throw Error('size');
 const bytes=new Uint8Array(await file.arrayBuffer()),rows=new Map();
 let start=0,quoted=false,header,sep,index,lineNo=0;
 for(let i=0;i<=bytes.length;i++){
  if(bytes[i]===34)quoted=!quoted;
  if(i<bytes.length&&(bytes[i]!==10||quoted))continue;
  const end=bytes[i-1]===13?i-1:i,offset=start;start=i+1;
  if(end<=offset)continue;
  if(end-offset>65536||++lineNo>300000)throw Error('size');
  const line=decoder.decode(bytes.subarray(offset,end));
  if(!header){
   sep=[';',',','\t'].find(s=>{try{return parse(line,s).includes('OF')}catch{return false}});
   if(!sep)throw Error('separator');
   header=parse(line,sep);index=header.indexOf('OF');
   if(new Set(header).size!==header.length)throw Error('columns');
  }else{
   const f=parse(line,sep),of=f[index];
   if(f.length!==header.length||!valid(of))throw Error('row');
   rows.set(of,rows.has(of)?null:{offset,end,lineNo})
  }
  if(lineNo%5000===0)await new Promise(r=>setTimeout(r,0));
 }
 if(!rows.size)throw Error('empty');
 return {file,header,rows,sep,expires:Date.now()+900000};
}
async function suggest({modal,top,c,k,current}){
 if(!active())return;
 const ticket=serial,src=source,caseOF=c.of,box=el('section');box.dataset.agchPreview='';
 top.nextSibling.after(box);
 const ok=()=>active()&&ticket===serial&&box.isConnected&&modal.open&&current()?.of===caseOF;
 const info=el('small'),missing=el('small'),options=el('div');box.append(info,options,missing);
 const choices=[];
 const single=()=>modal.querySelectorAll('.prep-item').length===1&&['','1'].includes(modal.querySelector('[name=cantidad]')?.value);
 function offer(key,label,v,origin){
  const input=modal.querySelector('input[name="'+key+'"]');
  if(!input||typeof v!=='string'||!v.trim()||v.length>100||/^(sin datos|n\/a|null|-|[=+@-].*)$/i.test(v)||/[\x00-\x1f]/.test(v))return;
  if(input.value.trim()===v)return;
  const row=el('label'),tick=el('input');tick.type='checkbox';tick.disabled=!!input.value;
  row.append(tick,document.createTextNode(label+' · '+v+' · '+origin+(tick.disabled?' · Conservado el actual':'')));
  options.append(row);tick.checked=!tick.disabled;choices.push({tick,input,v,key,locked:tick.disabled});
 }
 if(k===1&&c.source==='topdesk'){
  offer('nombre','Nombre',c.destination,'Expediente · destinatario');
  if(c.destinationPhone&&String(c.destinationPhone).replace(/\D/g,'').slice(-9)!==String(c.phone||'').replace(/\D/g,'').slice(-9))offer('telefono','Teléfono',c.destinationPhone,'Expediente · destinatario')
 }
 if(src&&k===0){
  const pos=src.rows.get(caseOF);
  info.textContent=pos===null?'OF duplicada. Sin autocompletar.':!pos?'Sin coincidencia exacta.':'Consultando fila…';
  if(pos)try{
   const line=decoder.decode(await src.file.slice(pos.offset,pos.end).arrayBuffer());
   if(!ok())return;
   const row=parse(line,src.sep),get=name=>row[src.header.indexOf(name)];
   if(get('OF')!==caseOF||row.length!==src.header.length||Date.now()>=src.expires)throw Error();
   info.textContent='CSV · OF '+caseOF+' · registro '+pos.lineNo+' · emisión '+(get('Emisión')||'sin fecha')+'. Desmarca lo que no puedas verificar en la fuente vigente.';
   for(const [key,col] of [['pago','Tipo Pago'],['entrega','Tipo Entrega'],['servicio','Tipo Servicio']])offer(key,col,get(col),'CSV');
   if(get('Cantidad de bultos')==='1'&&single()&&![...modal.querySelectorAll('.prep-item input')].some(n=>n.value)){
    offer('cantidad','Bultos','1','CSV');
    for(const [key,col] of [['peso','Kgs Totales'],['largo','Largo'],['ancho','Ancho'],['alto','Alto']]){
     const v=get(col);
     if(/^\d+([.,]\d+)?$/.test(v)&&Number(v.replace(',','.'))>0)offer(key,col,v,'CSV · único bulto, verificar kg/cm')
    }
   }
   if(!choices.length)info.textContent+=' Sin campos operativos nuevos.'
  }catch{info.textContent='Matriz modificada o caducada. Vuelve a seleccionarla.'}
 }
 if(!ok())return;
 const describe=()=>{
  const absent=(fields,root)=>fields.filter(([key])=>[...root.querySelectorAll('input[name="'+key+'"]')].some(n=>!n.value.trim())).map(([,label])=>label);
  const groups=[['Destinatario vigente / Topdesk',P.recipientFields]];
  if(k===0)groups.push(['DLS / matriz',P.replacementFields.slice(0,3).concat(P.replacementFields.slice(9,10))],['Respaldo del cliente',P.replacementFields.slice(-2)]);
  if(k===2)groups.push(['Solicitud vigente',P.routeFields]);
  if(k!==2)modal.querySelectorAll('.prep-item').forEach((node,i)=>groups.push([(k===0?'Bulto DLS ':'Cambio solicitado ')+(i+1),k===0?P.packageFields:P.changeFields,node]));
  const text=groups.map(([label,fields,root])=>{const a=absent(fields,root||modal);return a.length?label+' · '+a.join(', '):''}).filter(Boolean).join(' / ');
  missing.textContent=text?'Faltan datos opcionales. '+text:'';
 };
 const observer=new MutationObserver(describe);
 modal.querySelectorAll('.prep-section').forEach(n=>observer.observe(n,{childList:true,subtree:true}));
 if(choices.length){
  const apply=btn('Aplicar valores revisados',()=>{
   if(!ok()||src&&Date.now()>=src.expires||finalizing||apply.disabled){box.remove();toast('Reabre para revisar los datos actuales.');return}
   if(choices.some(x=>x.tick.checked&&['peso','ancho','largo','alto'].includes(x.key))&&(!single()||[...modal.querySelectorAll('.prep-item input')].some(n=>n.value)||!(modal.querySelector('[name=cantidad]').value==='1'||choices.some(x=>x.key==='cantidad'&&x.tick.checked&&!x.locked)))){
    toast('Hay datos de bulto o cambió la cantidad. Revisa y desmarca las medidas.');return
   }
   for(const {tick,input,v,key,locked} of choices)if(!locked&&(!['cantidad','peso','largo','ancho','alto'].includes(key)||single())&&tick.checked&&input.isConnected&&!input.value&&!input.disabled&&!input.readOnly){
    input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}))
   }
   options.remove();describe()
  });
  options.append(apply,btn('Descartar',()=>options.remove()))
 }
 describe();modal.oninput=describe;const release=()=>{
  observer.disconnect();
  if(modal.oninput===describe)modal.oninput=null;
  modal.removeEventListener('close',release);
  if(releasePreview===release)releasePreview=null;
 };
 releasePreview=release;modal.addEventListener('close',release);
}
const style=el('style',`
#agch-strip{display:flex;gap:5px;flex-wrap:wrap;padding:5px 10px;flex:none;align-items:center}
#agch-strip button,[data-agch-preview] button{border:none;color:var(--g-accent,#176047);background:var(--g-soft,#deeee8);font:600 12px system-ui;padding:7px 9px;border-radius:8px}
#agch-strip button[aria-pressed=true]{background:var(--g-primary,#11624b);color:var(--g-on,white)}
#agch-strip small,[data-agch-preview] small{display:block;flex-basis:100%;font-size:12px;line-height:1.4;overflow-wrap:anywhere}
#agch-strip [hidden],#agch-strip small:empty,[data-agch-preview] small:empty{display:none!important}
.gs-agch #workspace,.gs-agch #detail,.gs-agch #workspace .inbox{transition:none!important}
.gs-agch #list button.case{min-height:unset;padding-block:6px;gap:4px 9px;margin-bottom:3px}
.gs-agch #list .req-note{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gs-agch #gs-prepare-of [data-agch-preview]{background:var(--g-base,#eff5f2);border-radius:10px;padding:10px;display:grid;gap:6px}
.gs-agch #gs-prepare-of [data-agch-preview] label{display:flex;gap:8px;align-items:center;margin:3px 0;overflow-wrap:anywhere}
.gs-agch #gs-prepare-of [data-agch-preview] input{width:18px;height:18px;flex:none;margin:0}
.gs-agch #gs-prepare-of [data-agch-preview] button{margin-right:4px}
`);
document.head.append(style);
window.GestarkAGCH={mount,clear,exact,summary,suggest};mount();
})();
