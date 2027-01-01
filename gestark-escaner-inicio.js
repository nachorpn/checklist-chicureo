// Lector de reemplazos. Comparte los formatos de etiqueta de Gestiones Móvil.
// La lectura entrega un número al formulario, sin escribir en Gestiones.
(()=>{
'use strict';
let library,sequence=0;
function parse(raw){
 const code=String(raw??'').trim().toUpperCase().replace(/[\s.\-]+/g,'');
 if(/^\d{9}$/.test(code))return code;
 return code.match(/^920\d{9,}(\d{9})\d{3}(?:ENT)?$/)?.[1]||'';
}
function load(){
 if(window.Html5Qrcode)return Promise.resolve();
 if(!library)library=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const fail=()=>{clearTimeout(timeout);script.remove();reject(Error('library'))};
  const timeout=setTimeout(fail,12000);
  script.src='https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
  script.integrity='sha384-c9d8RFSL+u3exBOJ4Yp3HUJXS4znl9f+z66d1y54ig+ea249SpqR+w1wyvXz/lk+';
  script.crossOrigin='anonymous';
  script.onload=()=>{clearTimeout(timeout);window.Html5Qrcode?resolve():fail()};
  script.onerror=fail;document.head.append(script);
 }).catch(e=>{library=null;throw e});
 return library;
}
function open({accept,valid,manual}){
 const dialog=document.createElement('dialog');
 dialog.className='gs-of-camera';dialog.setAttribute('aria-label','Escanear nueva OF');
 dialog.innerHTML=`
 <div class="camera-head"><strong>Escanear nueva OF</strong><button type="button" aria-label="Cerrar escáner">✕</button></div>
 <div class="camera-feed"></div>
 <p role="status"></p>
 <div class="camera-tools">
  <button type="button" class="retry">Reintentar</button>
  <button type="button" class="photo">Leer foto</button>
  <input type="file" accept="image/*" hidden>
 </div>
 <button type="button" class="manual">Ingresar manualmente</button>`;
 const get=s=>dialog.querySelector(s),feed=get('.camera-feed'),status=get('p'),file=get('input'),retry=get('.retry'),photo=get('.photo');
 feed.id='gs-of-feed-'+(++sequence);
 let closed=false,reader=null,running=false,task=Promise.resolve(),observer=null;
 const current=()=>!closed&&dialog.open&&valid();
 async function release(){
  const sc=reader;reader=null;
  if(sc&&running)try{await sc.stop()}catch{}
  running=false;
  for(const v of feed.querySelectorAll('video'))v.srcObject?.getTracks().forEach(t=>t.stop());
  if(sc)try{sc.clear()}catch{}
  feed.replaceChildren();
 }
 function close(){
  if(closed)return;
  closed=true;observer?.disconnect();
  document.removeEventListener('visibilitychange',pause);
  window.removeEventListener('pagehide',close);
  if(dialog.open)dialog.close();
  void task.finally(async()=>{await release();dialog.remove()});
 }
 function pause(){if(document.hidden&&!filePending)close()}
 function decode(raw){
  if(!current())return;
  const of=parse(raw);
  if(!of){status.textContent='Código no reconocido. Enfoca el código de barras de la OF.';return}
  const error=accept(of);
  if(error){status.textContent=error;return}
  close();
 }
 function launch(image){
  retry.disabled=photo.disabled=true;retry.hidden=!image;
  status.textContent=image?'Leyendo foto…':'Iniciando cámara…';
  task=task.then(async()=>{
   await release();
   if(!current())return;
   try{
    if(!image&&!navigator.mediaDevices?.getUserMedia)throw Error('camera');
    await load();
    if(!current())return;
    const f=window.Html5QrcodeSupportedFormats;
    reader=new window.Html5Qrcode(feed.id,{formatsToSupport:[f.CODE_128,f.CODE_39,f.ITF],verbose:false});
    if(image){
     const raw=await reader.scanFile(image,false);
     decode(raw);
    }else{
     await reader.start({facingMode:'environment'},{fps:12,disableFlip:true},decode,()=>{});
     running=true;
     if(!current())return;
     status.textContent='Centra el código de barras de la nueva OF.';
    }
   }catch(e){
    if(!current())return;
    status.textContent=e.message==='library'?'No se pudo cargar el lector. Revisa tu conexión o ingresa la OF manualmente.':image?'No se pudo leer el código. Prueba con otra foto.':'Revisa el permiso de cámara o selecciona una foto.';
   }finally{
    if(!running||!current())await release();
    if(current()){retry.hidden=running;retry.disabled=photo.disabled=false}
   }
  });
 }
 let filePending=false;
 photo.onclick=()=>{filePending=true;file.click()};
 file.oncancel=()=>{filePending=false};
 file.onchange=()=>{filePending=false;const image=file.files[0];file.value='';if(image&&current())launch(image)};
 retry.onclick=()=>launch();
 get('.camera-head button').onclick=close;
 get('.manual').onclick=()=>{close();manual()};
 dialog.oncancel=e=>{e.preventDefault();close()};dialog.onclose=close;
 document.body.append(dialog);dialog.showModal();
 window.addEventListener('pagehide',close);
 document.addEventListener('visibilitychange',pause);
 const pane=window.frameElement?.closest('#pane-home');
 if(pane){
  observer=new MutationObserver(()=>{if(!pane.classList.contains('active'))close()});
  observer.observe(pane,{attributes:true,attributeFilter:['class']});
 }
 launch();
 return close;
}
window.GestarkEscanerInicio={open,parse};
})();
