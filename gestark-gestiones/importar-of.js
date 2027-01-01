(()=>{
'use strict';
if(window.GESTARK_IMPORT_LAB!==true)return;
const P=window.GestarkPreparacionOF;
let close=()=>{},probe,sessionValid=()=>true;
async function call(payload){
 const sdk=await import(SDK+'firebase-functions.js');
 const service=sdk.getFunctions(auth.app,'southamerica-west1');
 return (await sdk.httpsCallable(service,'gestarkImportDraft')(payload)).data;
}
const el=(tag,value)=>{const n=document.createElement(tag);n.textContent=value||'';return n};
const style=el('style',`
#of-import{box-sizing:border-box;width:min(94vw,650px);max-height:90dvh;overflow:auto;padding:18px;border:1px solid var(--g-line,#ddd);border-radius:16px;color:var(--g-ink,#163d34);background:var(--g-surface,white)}
#of-import::backdrop{background:#102e2866}
#of-import textarea{display:block;width:100%;box-sizing:border-box;font-size:16px;height:150px;padding:10px;border-radius:9px;margin:12px 0}
#of-import section{padding:9px 0;border-top:1px solid #98afa6;overflow-wrap:anywhere}
#of-import small{display:block;opacity:.85}
#of-import footer{position:static;display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
#of-import button,.of-import-open{font:inherit;font-weight:600;border:1px solid #78978e;border-radius:9px;background:transparent;color:inherit;padding:10px;cursor:pointer}
#of-import button:last-child{background:#11644f;color:white}
.of-import-open{margin:5px 0 12px}
`);document.head.append(style);
function open(c,rev,valid){
 const dlg=el('dialog'),area=el('textarea'),result=el('div'),msg=el('p'),bar=el('footer');
 dlg.id='of-import';dlg.setAttribute('aria-label','Importar datos');msg.setAttribute('role','status');
 area.setAttribute('aria-label','Bloque JSON');area.spellcheck=false;
 const sample=JSON.stringify({of:c.of,tipo:c.type,revision:rev,DLS:{of:c.of,ref:'',fields:{nombre:'',telefono:''}}},null,2);
 area.value=sample;
 area.onfocus=()=>{if(area.value===sample)area.select()};
 const discard=el('button','Descartar'),clear=el('button','Limpiar'),preview=el('button','Revisar'),save=el('button','Guardar borrador');
 bar.append(discard,clear,preview,save);save.disabled=true;
 dlg.append(el('strong','Importar datos · '+c.of),el('p',c.type+' · Revisión '+rev),el('small','Pega JSON verificado. Solo destinatario. Medidas por bulto en kg y cm. Revisión local. El servidor valida al guardar.'),area,msg,result,bar);
 let requestId;
 let pending=false,review=null,seq=0;
 function reset(){seq++;review=null;save.disabled=true;result.replaceChildren();msg.textContent=''}
 sessionValid=valid;
 close=()=>{sessionValid=()=>true;reset();area.value='';dlg.close();dlg.remove()};
 discard.onclick=()=>{if(!pending)close()};dlg.oncancel=e=>{e.preventDefault();discard.click()};
 clear.onclick=()=>{reset();area.value='';area.focus()};area.oninput=reset;
 async function execute(commit){
  if(pending||commit&&!review)return;
  if(!valid()||pendingChanges().length){reset();msg.textContent='Reabre el expediente actualizado y sin cambios pendientes.';return}
  if(!commit){reset();requestId=crypto.randomUUID()}
  let input;
  try{input=JSON.parse(area.value)}catch{msg.textContent='JSON inválido.';return}
  if(input?.of!==c.of||input.tipo!==c.type||input.revision!==rev){reset();msg.textContent='No coincide OF, tipo o revisión.';return}
  const token=seq;
  pending=true;area.disabled=preview.disabled=save.disabled=true;discard.disabled=clear.disabled=commit;
  try{
   const out=commit?await call({mode:'draft',id:String(c.id),input,review,requestId}):GestarkPlanOF.plan(c,rev,input);
   if(!dlg.open||token!==seq)return;
   if(commit){close();toast('Borrador importado · revisión '+out.revision);return}
   if(!valid())throw Error('El expediente cambió.');
   for(const l of out.lines){
    const row=el('section');row.append(el('strong',l.campo+' · '+l.valor),el('small',[l.fuente,l.ref,l.columna].join(' / ')));result.append(row);
   }
   if(out.ignored.length)result.append(el('small','Excluidos: '+out.ignored.join(', ')));
   msg.textContent=out.errors.length?out.errors.join(' · '):out.lines.length+' datos nuevos. Comprueba la fuente y los valores.';
   if(!out.errors.length&&out.lines.length){review=GestarkPlanOF.review(out.lines);save.disabled=false}
  }catch(e){if(token===seq){reset();msg.textContent=e.code==='functions/failed-precondition'||e instanceof GestarkPlanOF.Invalid?e.message:'Sin confirmación. Revisa permisos, conexión y versión del expediente.'}}
  finally{pending=false;area.disabled=preview.disabled=discard.disabled=clear.disabled=false}
 }
 preview.onclick=()=>execute(false);save.onclick=()=>execute(true);
 document.body.append(dlg);dlg.showModal();
}
function attach(root,c){
 root.querySelector('.of-import-open')?.remove();
 if(!ready||blocked||!actor||!(actor.username==='AGCH'&&actor.role==='user'||actor.username==='CIBC'&&actor.role==='admin')||P.type(c)<0||P.read(c)?.ready||P.pendingNoah(c))return;
 const rev=known.get(String(c.id))?.revision,token=epoch,uid=actor.uid,kind=c.type,of=c.of;
 const valid=()=>ready&&!blocked&&!finalizing&&epoch===token&&actor?.uid===uid&&getCase()?.id===c.id&&getCase().type===kind&&getCase().of===of&&known.get(String(c.id))?.revision===rev;
 if(!rev)return;
 if(probe?.token!==token)probe={token,promise:call({mode:'probe'}).catch(()=>null)};
 probe.promise.then(ok=>{
  if(!ok?.ok||!valid()||root.querySelector('.of-import-open'))return;
  const b=el('button','Importar datos');b.type='button';b.className='of-import-open';
  b.onclick=()=>{if(valid())open(c,rev,valid)};root.prepend(b);
 });
}
window.addEventListener('pagehide',()=>close());
new MutationObserver(()=>{if(document.querySelector('#of-import')&&!sessionValid())close()}).observe(document.body,{childList:true,subtree:true});
window.GestarkImportOF={attach};
})();
