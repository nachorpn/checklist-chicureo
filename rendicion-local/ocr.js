/* Gestark · escáner de rendición. OCR local, sin subir fotos a Firebase. */
(function(root){
'use strict';
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[−–~]/g,'-');
function dateFrom(s){const m=s.match(/\b(\d{2})[\/.-](\d{2})[\/.-](20\d{2})\b/);if(!m)return null;const day=m[3]+'-'+m[2]+'-'+m[1],d=new Date(day+'T12:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===day?day:null;}
function pairs(s,negative=false){
 const tokens=s.trim().split(/\s+/),out=[];
 for(let i=0;i<Math.min(tokens.length-1,3);i++){
  const a=tokens[i].replace(/^[|:;]+|[;:]+$/g,''),b=tokens[i+1].replace(/[.,;:]$/,'');
  if(!/^-?(?:\d{1,3}(?:[.,]\d{3})+|\d+)$/.test(a)||!/^\d{1,6}$/.test(b))continue;
  if(negative!==a.startsWith('-'))continue;
  const sale=Number(a.replace(/[.,]/g,'')),orders=Number(b);
  if(Number.isSafeInteger(sale)&&Math.abs(sale)<=1000000000&&orders<=100000)out.push({sale,orders,formatted:/[.,]/.test(a),position:i});
 }
 return out;
}
function parse(text){
 const lines=normalize(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const errors=[],result={day:null,sale:null,orders:null,verified:false,errors};
 const dateLine=lines.find(x=>/RENDICION\s+CORRESPONDIENTE\s+AL/.test(x));
 const printLine=lines.find(x=>/FECHA\s+INFORME/.test(x));
 result.day=dateFrom(dateLine||'');
 if(!result.day)errors.push('No se reconoció la fecha de rendición.');
 if(printLine&&dateFrom(printLine)&&result.day&&dateFrom(printLine)!==result.day)errors.push('La fecha impresa y la fecha de rendición difieren. Verifica ambas.');
 if(!lines.some(x=>/CODIGO\s+AGENCIA\s*[:>+.-]?\s*1781\b/.test(x)))errors.push('No se verificó el código de agencia 1781.');
 const start=lines.findIndex(x=>/ORDENES\s+DE\s+FLETE\s+EMITIDAS/.test(x));
 const end=lines.findIndex((x,i)=>i>start&&/ORDENES\s+DE\s+FLETE\s+ENTREGADAS/.test(x));
 if(start<0||end<0){errors.push('No se delimitó la sección de órdenes emitidas.');return result;}
 const section=lines.slice(start+1,end),totalRows=section.filter(x=>/\bTOTALES\b/.test(x)&&!/SUBTOTALES/.test(x));
 if(totalRows.length!==1){errors.push('No se identificó una fila única de totales.');return result;}
 const totalCandidates=pairs(totalRows[0].split(/\bTOTALES\b/)[1]).filter(x=>x.formatted||x.position<=1);
 const fields=[['CONTADO',/\bCONTADO\b/],['CTA CTE',/\bCTA\s+CTE\b/],['POR PAGAR',/\bPOR\s+PAGAR\b/],['ANULACIONES',/\bANULACIONES\s+AG\b/]];
 const groups=[];let complete=true;
 for(const [label,re] of fields){
  const found=section.filter(x=>re.test(x));
  if(found.length!==1){complete=false;errors.push('No se reconoció '+label+'.');break;}
  const tail=found[0].split(re)[1].trim();
  if(!tail){groups.push([{sale:0,orders:0}]);continue;}
  const candidates=pairs(tail,label==='ANULACIONES').filter(x=>x.formatted||x.position<=1);
  if(!candidates.length){complete=false;errors.push('No se pudo comprobar '+label+'.');break;}
  groups.push(candidates);
 }
 const matches=new Map();
 if(complete){
  function walk(i,sale,orders){if(i===groups.length){for(const t of totalCandidates)if(t.sale===sale&&t.orders===orders)matches.set(sale+':'+orders,t);return;}for(const x of groups[i])walk(i+1,sale+x.sale,orders+x.orders);}
  walk(0,0,0);
 }
 if(matches.size===1){const v=[...matches.values()][0];result.sale=v.sale;result.orders=v.orders;}
 else{
  // Only suggest an unverified pair when a formatted total has exactly one plausible location.
  const plausible=totalCandidates.filter(x=>x.formatted);
  if(plausible.length===1){result.sale=plausible[0].sale;result.orders=plausible[0].orders;}
  errors.push('Los totales no pudieron comprobarse de forma inequívoca con el desglose.');
 }
 result.verified=matches.size===1&&errors.length===0;
 return result;
}
function metric(sales,goal){return Number.isSafeInteger(sales)&&sales>=0&&Number.isSafeInteger(goal)&&goal>0?sales/goal*100:null;}
const fmt=v=>'$'+Number(v).toLocaleString('es-CL');
function pctText(p){return p===null?'Meta sin configurar':p.toLocaleString('es-CL',{maximumFractionDigits:1})+'% de la meta mensual';}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
async function decode(file){
 if(!file||!/^image\//.test(file.type)||file.size>30*1024*1024)throw Error('Selecciona una foto válida de hasta 30 MB.');
 const url=URL.createObjectURL(file);
 try{const i=new Image();i.src=url;await i.decode();if(!i.naturalWidth||!i.naturalHeight)throw Error('No se pudo abrir la foto.');
 const scale=Math.min(1,2200/Math.max(i.naturalWidth,i.naturalHeight));const c=makeCanvas(Math.max(1,Math.round(i.naturalWidth*scale)),Math.max(1,Math.round(i.naturalHeight*scale)));c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c;
 }finally{URL.revokeObjectURL(url);}
}
function prepare(original,contrast=false){
 const scale=Math.min(2,1400/original.width,3000/original.height),w=Math.max(1,Math.round(original.width*scale)),h=Math.max(1,Math.round(original.height*scale));const c=makeCanvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(original,0,0,w,h);
 const im=ctx.getImageData(0,0,w,h),a=im.data;let top=h,bottom=-1;const hist=new Uint32Array(256);
 for(let y=0;y<h;y++){let light=0;for(let x=0;x<w;x++){const i=(y*w+x)*4;const v=Math.round(a[i]*.299+a[i+1]*.587+a[i+2]*.114);a[i]=a[i+1]=a[i+2]=v;hist[v]++;if(v>65)light++;}if(light>w*.25){top=Math.min(top,y);bottom=y;}}
 if(bottom-top<h*.35){top=0;bottom=h-1;}
 if(contrast){let lo=0,hi=255,sum=0;while(lo<250&&(sum+=hist[lo])<w*h*.015)lo++;sum=0;while(hi>lo&&(sum+=hist[hi])<w*h*.015)hi--;if(hi-lo>25){for(let i=0;i<a.length;i+=4){const v=Math.max(0,Math.min(255,Math.round((a[i]-lo)*255/(hi-lo))));a[i]=a[i+1]=a[i+2]=v;}}}
 ctx.putImageData(im,0,0);top=Math.max(0,top-8);bottom=Math.min(h-1,bottom+8);
 const cropped=makeCanvas(w,bottom-top+1);cropped.getContext('2d').drawImage(c,0,top,w,bottom-top+1,0,0,w,bottom-top+1);c.width=c.height=1;return cropped;
}
let library=null,worker=null,workerPromise=null,logger=null,queue=Promise.resolve();
function loadLibrary(){if(root.Tesseract?.createWorker)return Promise.resolve(root.Tesseract);if(library)return library;
 library=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';s.async=true;s.crossOrigin='anonymous';const timer=setTimeout(()=>{s.remove();reject(Error('No se pudo cargar el lector.'));},30000);s.onload=()=>{clearTimeout(timer);root.Tesseract?.createWorker?resolve(root.Tesseract):reject(Error('Lector no disponible.'));};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('No se pudo descargar el lector.'));};document.head.append(s);}).catch(e=>{library=null;throw e;});return library;
}
function getWorker(){if(worker)return Promise.resolve(worker);if(workerPromise)return workerPromise;
 workerPromise=loadLibrary().then(T=>T.createWorker('eng',1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0',langPath:'https://tessdata.projectnaptha.com/4.0.0_fast',logger:m=>{if(m.status==='recognizing text')logger?.('Leyendo informe… '+Math.round(m.progress*100)+'%');}})).then(w=>{worker=w;return w;}).catch(e=>{workerPromise=null;throw e;});
 return workerPromise;
}
async function recognize(original,status=()=>{}){
 const run=async()=>{logger=status;status('Preparando lector local…');let w,best=null;try{w=await getWorker();}catch(e){logger=null;throw e;}
 try{for(const [contrast,psm] of [[false,6],[true,4]]){status('Leyendo informe…');const c=prepare(original,contrast);
 try{await w.setParameters({tessedit_pageseg_mode:String(psm),preserve_interword_spaces:'1'});const {data}=await w.recognize(c);const p=parse(data.text);if(p.verified)return p;if(!best||((p.day?1:0)+(p.sale!==null?1:0)+(p.orders!==null?1:0))>((best.day?1:0)+(best.sale!==null?1:0)+(best.orders!==null?1:0)))best=p;}
 finally{c.width=c.height=1;}}
 return best||{verified:false,errors:['No se reconocieron los datos.']};
 }finally{logger=null;}
 };
 const task=queue.then(run,run);queue=task.catch(()=>{});return task;
}
function fit(ctx,t,max,size,weight='600'){let n=size;while(n>12){ctx.font=weight+' '+n+'px system-ui,sans-serif';if(ctx.measureText(t).width<=max)break;n--;}ctx.fillText(t,Math.round(ctx.canvas.width/2),0);}
async function compose(original,day,sale,orders,percent){
 const w=original.width,h=original.height,top=Math.max(70,Math.round(w*.14)),bottom=Math.max(54,Math.round(w*.09));const c=makeCanvas(w,h+top+bottom),ctx=c.getContext('2d');
 ctx.fillStyle='#224C38';ctx.fillRect(0,0,w,top);ctx.drawImage(original,0,top);ctx.fillStyle='#DCEADF';ctx.fillRect(0,top+h,w,bottom);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#FFFFFF';ctx.save();ctx.translate(0,top*.34);fit(ctx,'Venta del día · '+fmt(sale)+'  |  '+orders.toLocaleString('es-CL')+' OF',w*.94,Math.round(w*.046),'700');ctx.restore();ctx.save();ctx.translate(0,top*.75);fit(ctx,day.split('-').reverse().join('/')+' · Sucursal Chicureo',w*.94,Math.round(w*.029),'500');ctx.restore();
 ctx.fillStyle='#245840';ctx.save();ctx.translate(0,top+h+bottom/2);if(percent!==null&&percent>100){ctx.save();ctx.translate(-w*.20,0);fit(ctx,'100% de la meta mensual',w*.55,Math.round(w*.036),'700');ctx.restore();ctx.fillStyle='#e5efcb';const bx=w*.62,by=-bottom*.37,bw=w*.35,bh=bottom*.74;ctx.fillRect(bx,by,bw,bh);ctx.fillStyle='#426229';ctx.save();ctx.translate(bx+bw/2-w/2,-bottom*.13);fit(ctx,'+'+(percent-100).toLocaleString('es-CL',{maximumFractionDigits:2})+'%',bw*.94,Math.round(w*.036),'700');ctx.restore();ctx.save();ctx.translate(bx+bw/2-w/2,bottom*.16);fit(ctx,'Sobrecumplimiento',bw*.94,Math.round(w*.021),'600');ctx.restore();}else fit(ctx,pctText(percent),w*.94,Math.round(w*.045),'700');ctx.restore();
 const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('No se pudo preparar la imagen.')),'image/jpeg',.94));c.width=c.height=1;return new File([blob],'Gestark-rendicion-'+day+'.jpg',{type:'image/jpeg'});
}
function mount({container,onResult,onBusy,active,canCapture=active}){
 let original=null,token=0,dead=false,shareFile=null,previewURL=null,reading=false;
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;},btn=(text,fn)=>{const b=make('button',text);b.type='button';b.className='go-btn';b.onclick=fn;return b;};
 const area=make('div');area.className='gr-scan';area.style.cssText='border:1px solid #dce5df;background:#f3f7f4;border-radius:12px;padding:10px;margin:10px 0;display:grid;gap:8px';
 const camera=make('input'),gallery=make('input');for(const e of [camera,gallery]){e.type='file';e.accept='image/*';e.hidden=true;}camera.setAttribute('capture','environment');
 const controls=make('div');controls.className='go-actions';controls.style.margin='0';
 const status=make('p');status.setAttribute('role','status');status.style.margin='0';status.textContent='Fotografía el informe completo, de frente y con buena luz.';
 const photo=make('img');photo.alt='Vista previa de rendición';photo.hidden=true;photo.style.cssText='width:100%;max-height:240px;object-fit:contain;border-radius:8px;background:#e3e9e5';
 const take=btn('Abrir cámara',()=>openCamera()),choose=btn('Elegir foto',()=>openGallery());
 const share=btn('Compartir imagen',()=>void send());share.classList.add('go-primary');share.hidden=true;
 const download=btn('Guardar imagen',()=>{if(!shareFile||!active())return;const u=URL.createObjectURL(shareFile),a=make('a');a.href=u;a.download=shareFile.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);});download.hidden=true;
 take.hidden=choose.hidden=true;controls.append(take,choose,share,download);area.append(camera,gallery,controls,status,photo);container.append(area);
 function message(s){status.textContent=s;}
 function clearShare(){shareFile=null;share.hidden=download.hidden=true;}
 function clear(){token++;reading=false;clearShare();take.disabled=choose.disabled=false;message('Fotografía el informe completo, de frente y con buena luz.');if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null;}photo.removeAttribute('src');photo.hidden=true;if(original){original.width=original.height=1;original=null;}}
 function openCamera(){if(dead||!active()||!canCapture()||reading)return;camera.value='';camera.click();}
 function openGallery(){if(dead||!active()||!canCapture()||reading)return;gallery.value='';gallery.click();}
 async function acceptFile(f){if(!f||dead||!active()||!canCapture())return;clear();const seq=token;reading=true;take.disabled=choose.disabled=true;onBusy?.();message('Preparando fotografía…');
 try{const c=await decode(f);if(dead||seq!==token||!active()){c.width=c.height=1;return;}original=c;previewURL=URL.createObjectURL(f);photo.src=previewURL;photo.hidden=false;
 const p=await recognize(c,s=>{if(seq===token&&!dead&&active())message(s);});
 if(seq!==token||dead||!active())return;onResult(p);message(p.verified?'Datos comprobados. Revisa los valores y confirma.':('Revisión necesaria: '+p.errors.join(' ')));
 }catch(err){if(!dead&&seq===token&&active()){onResult({verified:false,day:null,sale:null,orders:null,errors:[err.message||'No fue posible leer la foto.']});message('No fue posible leer la foto. Puedes ingresarlos manualmente.');}}finally{if(seq===token){reading=false;take.disabled=choose.disabled=false;onBusy?.();}}
 }
 camera.onchange=gallery.onchange=e=>void acceptFile(e.target.files?.[0]);
 async function prepareShare(data){clearShare();if(!original||dead||!active())return false;const seq=token;message('Preparando imagen para compartir…');try{const file=await compose(original,data.day,data.sale,data.orders,data.percent);if(dead||seq!==token||!active())return false;shareFile=file;share.hidden=false;download.hidden=false;message('Imagen lista para compartir.');return true;}catch(e){message('No fue posible preparar la imagen.');return false;}}
 async function send(){if(!shareFile||dead||!active())return;const payload={files:[shareFile]};try{if(navigator.share&&navigator.canShare?.(payload)){await navigator.share(payload);message('Imagen compartida.');}else{message('Este navegador no permite compartir archivos directamente. Usa Guardar imagen.');download.focus();}}catch(e){if(e.name!=='AbortError')message('No fue posible compartir. Usa Guardar imagen.');}}
 return {openCamera,openGallery,acceptFile,clear,clearShare,cancelRead:()=>{token++;reading=false;take.disabled=choose.disabled=false;message('Lectura detenida. Puedes introducir los datos manualmente.');onBusy?.();},setLocked:v=>{take.disabled=choose.disabled=!!v||reading;share.disabled=download.disabled=!!v;},hasPhoto:()=>!!original,isReading:()=>reading,prepareShare,dispose:()=>{dead=true;clear();area.remove();}};
}
root.GestarkRendicion={parse,metric,pctText,compose,mount};
})(typeof window!=='undefined'?window:globalThis);
