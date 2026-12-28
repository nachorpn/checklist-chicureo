/* Gestark V64 — presentación local, sin Firebase, red, almacenamiento ni acciones de escritura. */
(function(root){
'use strict';
// Calendario L-V derivado de OPERATING_CALENDAR de Analytics (base fc319b85).
const weekdays={"2026-11":["2","3","4","5","6","9","10","11","12","13","16","17","18","19","20","23","24","25","26","27","30"],"2026-12":["1","2","3","4","7","9","10","11","14","15","16","17","18","21","22","23","24","28","29","30","31"],"2027-01":["4","5","6","7","8","11","12","13","14","15","18","19","20","21","22","25","26","27","28","29"],"2027-02":["1","2","3","4","5","8","9","10","11","12","15","16","17","18","19","22","23","24","25","26"],"2027-03":["1","2","3","4","5","8","9","10","11","12","15","16","17","18","19","22","23","24","25","29","30","31"],"2027-04":["1","2","5","6","7","8","9","12","13","14","15","16","19","20","21","22","23","26","27","28","29","30"],"2027-05":["3","4","5","6","7","10","11","12","13","14","17","18","19","20","24","25","26","27","28","31"],"2027-06":["1","2","3","4","7","8","9","10","11","14","15","16","17","18","22","23","24","25","29","30"],"2027-07":["1","2","5","6","7","8","9","12","13","14","15","19","20","21","22","23","26","27","28","29","30"],"2027-08":["2","3","4","5","6","9","10","11","12","13","16","17","18","19","20","23","24","25","26","27","30","31"],"2027-09":["1","2","3","6","7","8","9","10","13","14","15","16","20","21","22","23","24","27","28","29","30"],"2027-10":["1","4","5","6","7","8","12","13","14","15","18","19","20","21","22","25","26","27","28","29"],"2027-11":["2","3","4","5","8","9","10","11","12","15","16","17","18","19","22","23","24","25","26","29","30"],"2027-12":["1","2","3","6","7","9","10","13","14","15","16","17","20","21","22","23","24","27","28","29","30","31"]};
const validAmount=n=>Number.isSafeInteger(n)&&n>=0;
const money=n=>'$'+Math.round(n).toLocaleString('es-CL');
function saleModel(d,engine){
 if(!d||!d.fresh||!Array.isArray(d.rows)||!d.rows.length)return {state:'idle',text:'Aún no hay ventas confirmadas para evaluar.'};
 if(!validAmount(d.total)||!d.rows.every(r=>r&&typeof r.day==='string'&&r.day.slice(0,7)===d.month&&r.day<=d.today&&validAmount(r.sale))||new Set(d.rows.map(r=>r.day)).size!==d.rows.length)return {state:'uncertain',text:'Revisar la información comercial antes de evaluar.'};
 if(!Number.isSafeInteger(d.goal)||d.goal<=0)return {state:'idle',text:'Define o revisa la meta mensual para evaluar el avance.'};
 const gap=Math.max(0,d.goal-d.total),pct=(d.total/d.goal*100).toLocaleString('es-CL',{maximumFractionDigits:1});
 const base={state:'idle',text:gap?('Meta: '+pct+' % registrado · faltan '+money(gap)+'.'):'Acumulado registrado: '+pct+' % de la meta.'};
 const calendar=weekdays[d.month];
 if(!calendar||d.month==='2026-11'||!engine||!/^\d{4}-\d{2}-\d{2}$/.test(d.today)||d.today.slice(0,7)!==d.month)return base;
 const expected=calendar.map(n=>d.month+'-'+String(n).padStart(2,'0'));
 const recorded=new Map(d.rows.map(r=>[r.day,r.sale]));
 if(d.rows.reduce((n,r)=>n+r.sale,0)!==d.total)return base;
 const missing=expected.filter(day=>day<d.today&&!recorded.has(day));
 if(missing.length)return {state:'salePending',text:'Faltan '+missing.length+' jornada'+(missing.length===1?'':'s')+' comercial'+(missing.length===1?'':'es')+' por registrar. Ritmo aún no validado.'};
 const dates=[...new Set([...expected,...recorded.keys()])].sort();
 const days=dates.map(date=>{
  const amount=recorded.get(date),pace=expected.includes(date),elapsed=date<d.today||date===d.today&&recorded.has(date);
  return {date,amount:amount??null,elapsed,required:pace,pace,include:true,saturday:new Date(date+'T12:00:00Z').getUTCDay()===6,holiday:false,confirmed:recorded.has(date),today:date===d.today&&elapsed};
 });
 const model=engine.commercial({days,periodDates:dates,goal:d.goal,validated:true,fresh:true,closed:false});
 if(!model.complete)return base;
 if(model.gap===0)return {state:model.state,text:'Meta mensual '+(d.total>d.goal?'superada':'alcanzada')+' · '+pct+' % confirmado.'};
 const text=model.required!==null?(['below','atRisk'].includes(model.state)?'Ritmo bajo: ':'Avance ')+pct+' % · referencia '+money(model.required)+' por jornada L–V restante.':'Período finalizado · brecha '+money(model.gap)+'.';
 return {state:model.state,text};
}
// Antigüedad desde último guardado confirmado; no es tiempo hábil ni SLA.
function caseModel(rows,selected,now,cancellationCount=null){
 if(!Array.isArray(rows))return {state:'idle',text:'Esperando datos confirmados de gestiones.',level:'normal'};
 const open=rows.filter(c=>c&&Number.isInteger(c.state)&&c.state>=0&&c.state<3);
 const review=c=>c.waiting!==true&&Number.isFinite(c.savedAt)&&c.savedAt>0&&c.savedAt<=now&&now-c.savedAt>=86400000;
 const waiting=open.filter(c=>c.waiting===true),closed=open.filter(c=>c.state===2&&c.waiting!==true),aged=open.filter(review),replacement=open.filter(c=>c.type==='Reemplazo de orden');
 const item=open.find(c=>c.id===selected);
 if(item){
  const hours=Number.isFinite(item.savedAt)&&item.savedAt>0&&item.savedAt<=now?Math.floor((now-item.savedAt)/3600000):null;
  if(item.waiting===true)return {state:'idle',level:'normal',text:'Esperando reemplazo de bodega. Comprueba la respuesta antes de cerrar; no es inactividad confirmada.'};
  if(item.state===2)return {state:'pending',level:'attention',text:(item.type==='Reemplazo de orden'?'Reemplazo: revisar evidencia y respuesta pendiente.':'Por cerrar: comprobar la resolución antes del cierre.')+(hours!==null?' Último guardado hace '+hours+' h.':'')};
  if(review(item))return {state:'warning',level:'attention',text:'Último guardado hace '+hours+' h corridas. Revisar seguimiento; no implica inactividad efectiva ni vencimiento.'};
  if(item.type==='Reemplazo de orden')return {state:'idle',level:'normal',text:'Reemplazo: comprueba orden original, nueva OF y validaciones del procedimiento.'};
  return {state:'idle',level:'normal',text:'Caso seleccionado · '+(hours===null?'sin hora de último guardado confirmada.':'último guardado hace '+hours+' h.')};
 }
 if(!open.length)return cancellationCount>0?{state:'warning',level:'priority',text:cancellationCount+' OF por anular. Revisa la bandeja Por anular.'}:{state:'idle',level:'normal',text:'No hay gestiones abiertas en la última revisión.'};
 const parts=[Number.isSafeInteger(cancellationCount)&&cancellationCount>0?cancellationCount+' OF por anular':null,closed.length?closed.length+' por cerrar':null,waiting.length?waiting.length+' esperando reemplazo':null,aged.length?aged.length+' sin cambios guardados ≥24 h':null,replacement.length?replacement.length+' reemplazo'+(replacement.length===1?'':'s'):null].filter(Boolean);
 return {state:cancellationCount>0?'warning':closed.length||aged.length?'pending':'idle',level:cancellationCount>0?'priority':closed.length||aged.length?'attention':'normal',text:open.length+' abierta'+(open.length===1?'':'s')+(parts.length?' · '+parts.join(' · '):'. Revisa el seguimiento.'),aged:aged.length};
}
root.GestarkNovaModels={saleModel,caseModel};
if(!root.document)return;
const doc=root.document, env=doc.getElementById('gs37-home')?'app':location.pathname.endsWith('/oficina.html')?'office':null;
if(!env)return;
let avatar=null,card=null,message=null,identity=null,commercial=null,office=null,shown=true,lastKey='',lastText='',networkLost=false,protectedUI=false,scheduled=0,officeTimer=0,cancellationCount=null;
let turn=0,timer,watch,deck='',paused=false;
function greeting(){
 const hour=Number(new Intl.DateTimeFormat('es-CL',{hour:'2-digit',hourCycle:'h23',timeZone:'America/Santiago'}).format(new Date()));
 return hour<6||hour>=20?'¡Buenas noches! Aquí tienes el resumen de tu jornada.':hour<12?'¡Buenos días! Revisemos las prioridades de hoy.':hour<17?'¡Buenas tardes! Así va tu jornada.':'Antes de terminar, recuerda revisar los pendientes de hoy.';
}
function dialogue(first){
 clearTimeout(timer);
 const items=[first],u=allowedHome();
 const pending=doc.getElementById('gs37-pending');
 if(first.state!=='offline'&&!networkLost&&u?.uid===identity){
  const count=Number(pending?.textContent);
  if(count>0&&Number.isSafeInteger(count)&&pending.getClientRects().length&&!(u.deniedPermissions||[]).includes('entregas'))
   items.push({state:'pending',text:count===1?'Queda una OF por cerrar en la nómina de entregas.':'Quedan '+count+' OF por cerrar en la nómina de entregas.'});
  if(first.state==='warning'&&commercial)items.push({...saleModel(commercial,root.NOVA),sale:true});
  if(first.state==='floating')items.push(items.shift());
  else if(first.state!=='warning')items.push({state:'floating',text:greeting()});
 }
 const key=JSON.stringify(items.map(i=>i.text));
 if(deck!==key){
  turn=0;deck=key;
  const sizes=card.querySelector('.gn-sizes');
  sizes.replaceChildren(...items.map(i=>{const s=doc.createElement('span');s.textContent=i.text;return s}));
 }
 turn%=items.length;
 const item=items[turn],multi=items.length>1;
 card.querySelector('.gn-next').hidden=!multi;
 const pause=card.querySelector('.gn-pause');
 pause.hidden=!multi;pause.textContent=paused?'▶':'Ⅱ';
 pause.setAttribute('aria-label',paused?'Reanudar mensajes':'Pausar mensajes');
 message.setAttribute('aria-live',multi&&!paused?'off':'polite');
 card.dataset.tone=['warning','pending','salePending','below','atRisk'].includes(item.state)?'gold':['floating','offline'].includes(item.state)?'blue':'jade';
 if(multi&&!paused)timer=setTimeout(()=>{turn++;display()},item.state==='warning'?24000:12000);
 return item;
}
function bubble(copy){
 const sizes=doc.createElement('div');sizes.className='gn-sizes';sizes.setAttribute('aria-hidden','true');
 const next=doc.createElement('button'),pause=doc.createElement('button');
 next.type=pause.type='button';next.className='gn-next';pause.className='gn-pause';
 next.setAttribute('aria-label','Siguiente mensaje de Nova');
 next.onclick=()=>{turn++;display()};
 pause.onclick=()=>{paused=!paused;display()};
 copy.append(sizes,next,pause);
 const pending=doc.getElementById('gs37-pending');
 if(pending&&root.MutationObserver){watch=new MutationObserver(()=>display());watch.observe(pending,{childList:true,characterData:true,subtree:true})}
}
function speak(text){
 const animate=lastText&&!doc.documentElement.hasAttribute('data-gs-quiet')&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const old=message.cloneNode(true);
 message.textContent=text;
 const copy=message.parentElement;
 copy.querySelector('.gn-old')?.remove();
 if(!animate||!message.animate)return;
 old.className='gn-old';old.removeAttribute('role');old.removeAttribute('aria-live');old.setAttribute('aria-hidden','true');
 copy.append(old);
 old.animate([{opacity:1},{opacity:0,transform:'translateY(-5px)'}],{duration:200,fill:'forwards'}).onfinish=()=>old.remove();
 message.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300,delay:200,fill:'backwards',easing:'ease-out'});
 card.querySelector('.gn64-avatar').animate([{transform:'none'},{transform:'rotate(-4deg) scale(1.06)'},{transform:'none'}],450);
}
function clear(){
 clearTimeout(timer);watch?.disconnect();deck="";paused=false;turn=0;
 try{avatar?.destroy()}catch(_){}avatar=null;card?.remove();card=null;message=null;identity=null;commercial=null;office=null;lastKey='';lastText='';networkLost=false;protectedUI=false;
 if(scheduled)cancelAnimationFrame(scheduled);scheduled=0;clearTimeout(officeTimer);officeTimer=0;cancellationCount=null;clearTags();
}
function allowedHome(){
 try{const u=root.GestarkAuth?.getUser?.();return u?.provider==='firebase'&&u.uid?u:null}catch(_){return null}
}
function mount(uid){
 if(!uid||!root.NOVA)return false;
 if(identity&&identity!==uid)clear();
 if(avatar)return true;
 const anchor=env==='app'?doc.querySelector('#gs37-home .gs37-head'):doc.querySelector('.content .heading');
 if(!anchor)return false;
 try{
  card=doc.createElement('aside');card.className='gn64-card gn64-'+env;card.setAttribute('aria-label','NOVA · Asistencia contextual');card.hidden=true;
  const icon=doc.createElement('div');icon.className='gn64-avatar';icon.setAttribute('aria-hidden','true');
  const copy=doc.createElement('div');copy.className='gn64-copy';const label=doc.createElement('strong');label.textContent='NOVA';
  message=doc.createElement('span');message.className='gn64-message';message.setAttribute('role','status');message.setAttribute('aria-live','polite');copy.append(label,message);card.append(icon,copy);
  if(env==='app')bubble(copy);
  anchor.after(card);
  avatar=root.NOVA.create(icon,{size:env==='app'?43:47,state:'idle',interactive:false,lab:false});
  avatar.setEnvironment(env);avatar.setAccess(env==='app'?['inicio']:['gestiones']);avatar.setContext(env==='app'?'inicio':'gestiones');
  const low=Number(navigator.deviceMemory)>0&&navigator.deviceMemory<=3||Number(navigator.hardwareConcurrency)>0&&navigator.hardwareConcurrency<=4;
  avatar.setLowPower(low);avatar.setMotion?.(!doc.documentElement?.hasAttribute?.('data-gs-quiet'));identity=uid;card.hidden=!shown;return true;
 }catch(_){clear();return false}
}
function clearTags(){doc.querySelectorAll('[data-gn64-tag]').forEach(n=>n.remove())}
function tagCases(){
 if(env!=='office')return;const rows=office?.rows;const by=new Map((Array.isArray(rows)&&navigator.onLine!==false?rows:[]).map(c=>[String(c.id),c]));const now=Date.now();
 for(const row of doc.querySelectorAll('#list .case[data-id]')){const c=by.get(row.dataset.id);const text=c&&c.state<3&&c.waiting!==true?(c.state===2?'Revisar cierre':Number.isFinite(c.savedAt)&&c.savedAt>0&&now-c.savedAt>=86400000?'Revisar seguimiento':''):'';let tag=row.querySelector('[data-gn64-tag]');if(!text){tag?.remove();continue;}if(!tag){tag=doc.createElement('small');tag.dataset.gn64Tag='1';row.querySelector('.req')?.append(tag);}if(tag.textContent!==text)tag.textContent=text;tag.title='Orientación NOVA · no indica un vencimiento confirmado';}
}
function scheduleOffice(){clearTimeout(officeTimer);officeTimer=0;if(env==='office'&&avatar&&shown&&!protectedUI&&!doc.hidden){officeTimer=setTimeout(()=>{officeTimer=0;display();tagCases();scheduleOffice()},60000)}}
function display(){
 if(!avatar||!card||!shown||protectedUI||doc.hidden)return;
 try{
  const isOffline=navigator.onLine===false;
  if(isOffline){networkLost=true;commercial=null;office=null;cancellationCount=null;clearTags();}
  let model,context=env==='app'?'inicio':'gestiones',prop=null;
  if(isOffline){model={state:'offline',text:'Sin conexión. Los datos pueden haber cambiado.'};prop='wifi'}
  else if(env==='app'&&cancellationCount>0){model={state:'warning',level:'priority',text:cancellationCount+' OF por anular. Conviene revisar esta bandeja.'};}
  else if(env==='app'&&commercial){model=saleModel(commercial,root.NOVA);context='ventas';prop='chart'}
  else if(env==='office'){model=office?caseModel(office.rows,office.selected,Date.now(),cancellationCount):{state:'idle',text:'Esperando datos confirmados de gestiones.'};prop=office?.selected!=null?'lens':null}
  else model={state:'floating',text:networkLost?'Red disponible. Esperando confirmación de datos.':'Te acompaño durante la jornada.'};
  if(env==='app'){
   if(model.state==='floating'&&!networkLost)model.text=greeting();
   const first=model;
   model=dialogue(first);
   if(model.sale){context='ventas';prop='chart'}
   else if(model!==first){context='inicio';prop=null}
  }
  const key=context+'|'+model.state+'|'+(model.level||'')+'|'+(prop||'');
  if(key!==lastKey){
   avatar.setContext(context);const discreet=['warning','pending','below','atRisk','salePending','uncertain'].includes(model.state);avatar.setState(discreet?'idle':model.state);if(discreet)avatar.setEmotion(['atRisk','warning'].includes(model.state)?'concerned':'focused');if(prop)avatar.setProp(prop);if(model.level&&model.level!=='normal')avatar.setPriority(model.level);lastKey=key;
  }
  if(model.text!==lastText){if(env==='app')speak(model.text);else message.textContent=model.text;lastText=model.text}
  card.dataset.level=model.level||((['offline','atRisk','below','salePending','uncertain'].includes(model.state))?'attention':'normal');
  card.hidden=!shown;
 }catch(_){clear()}
}
function protection(){
 if(!avatar)return;
 const active=doc.activeElement;
 const busy=!!doc.querySelector('dialog[open],#cobro-fallback:not([hidden])')||!!active?.matches?.('input,textarea,select,[contenteditable="true"]');
 if(busy!==protectedUI){if(busy)clearTimeout(timer);protectedUI=busy;avatar.setProtected(busy);card.hidden=!shown;if(!busy){display();tagCases()}scheduleOffice()}
}
function queueProtection(){if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;protection()})}
function setVisible(on){if(!on)clearTimeout(timer);const changed=shown!==!!on;shown=!!on;if(!avatar)return;card.hidden=!shown;if(shown){if(changed)avatar.resume();protection();display();tagCases()}else{if(changed)avatar.pause();clearTags()}scheduleOffice()}
function boot(){
 if(env!=='app')return;
 const u=allowedHome();if(!u){clear();return;}
 if(!mount(u.uid))return;
 avatar.setAccess(['inicio',...((u.deniedPermissions||[]).includes('ventas')?[]:['ventas'])]);
 if((u.deniedPermissions||[]).includes('ventas'))commercial=null;if(u.accessProfile==='practicante'||(u.deniedPermissions||[]).includes('gestiones'))cancellationCount=null;
 display();protection()
}
function sales(d){
 if(env!=='app')return;
 const u=allowedHome();if(!u||u.uid!==d?.uid||(u.deniedPermissions||[]).includes('ventas'))return;
 if(!mount(u.uid))return;
 avatar.setAccess(['inicio','ventas']);
 commercial=d.fresh&&navigator.onLine!==false?d:null;networkLost=false;try{root.GestarkHomeMotion?.sales(d)}catch(_){}display();protection()
}
function cases(d){
 if(env!=='office')return;
 if(!d?.uid){clear();return;}
 if(!mount(d.uid))return;
 office=Array.isArray(d.rows)&&navigator.onLine!==false?d:null;networkLost=false;
 setVisible(d.view==='pending')
}
function cancellations(d){if(env==='app'){const u=allowedHome();if(!u||u.uid!==d?.uid||u.accessProfile==='practicante'||(u.deniedPermissions||[]).includes('gestiones'))return;try{root.GestarkHomeMotion?.cancellations(d)}catch(_){}if(mount(u.uid)){cancellationCount=Number.isSafeInteger(d.count)&&d.count>=0&&navigator.onLine!==false?d.count:null;display();protection()}return;}if(env!=='office'||!identity||d?.uid!==identity)return;cancellationCount=Number.isSafeInteger(d.count)&&d.count>=0&&navigator.onLine!==false?d.count:null;display()}
const style=doc.createElement('style');style.textContent=
 '.gn64-card{display:flex;align-items:center;gap:9px;min-height:44px;padding:5px 10px;margin:0 0 10px;border:1px solid #dce8df;background:#f9fcfa;color:#345548;border-radius:12px;box-sizing:border-box;min-width:0;font:12px/1.35 system-ui,sans-serif;text-align:left}.gn64-card[hidden]{display:none!important}.gn64-avatar{flex:0 0 auto;width:47px;height:43px;display:grid;place-items:center;overflow:visible}.gn64-copy{min-width:0;display:flex;flex-direction:column;gap:2px}.gn64-copy strong{font-size:10px;letter-spacing:.7px;color:#38735b;font-weight:650}.gn64-message{overflow-wrap:anywhere}.gn64-card[data-level=attention]{border-color:#e7d9b8} .gn64-card[data-level=priority]{border-color:#dfc29e}.gn64-office{margin:0;max-width:100%;flex-shrink:0}#list [data-gn64-tag]{display:block;width:fit-content;max-width:100%;margin:2px 0 0;font:600 10px/1.25 system-ui;color:#805a29;background:#fbf3e5;border-radius:5px;padding:2px 5px}@media(max-width:380px){.gn64-card{font-size:11px;padding:4px 7px;gap:5px}}';
 if(env==='app')style.textContent+=`
 #gs37-home .gn64-app{padding:0 2px;gap:12px;background:transparent!important;border:0;box-shadow:none;--paper:white;--edge:#dbe6e2;--ink:#234039;--accent:#087459}
 #gs37-home .gn64-app[data-tone=gold]{--accent:#915800}
 #gs37-home .gn64-app[data-tone=blue]{--accent:#3067a0}
 html[data-gs-theme=dark] #gs37-home .gn64-app{--paper:#172521;--edge:#374741;--ink:#e7f1ef;--accent:#61e4b3}
 html[data-gs-theme=dark] #gs37-home .gn64-app[data-tone=gold]{--accent:#ffd174}
 html[data-gs-theme=dark] #gs37-home .gn64-app[data-tone=blue]{--accent:#92c7ff}
 .gn64-app .gn64-copy{display:grid;grid-template-columns:minmax(0,1fr);position:relative;flex:1;background:var(--paper);border:1px solid var(--edge);border-radius:16px;box-shadow:0 3px 10px #122e2810;padding:9px 36px 10px 14px;font:13px/1.35 system-ui;overflow-wrap:anywhere}
 .gn64-app .gn64-copy:before{content:'';position:absolute;left:-7px;top:calc(50% - 6px);width:12px;height:12px;background:var(--paper);border-left:1px solid var(--edge);border-bottom:1px solid var(--edge);transform:rotate(45deg)}
 #gs37-home .gn64-app .gn64-copy strong{display:block;grid-area:1/1;color:var(--accent)!important;transition:color .4s}
 #gs37-home .gn64-app :is(.gn64-message,.gn-old,.gn-sizes){font-size:.91rem;line-height:1.4;font-weight:500;grid-area:2/1;color:var(--ink)!important}
 .gn-sizes{visibility:hidden;display:grid;pointer-events:none}.gn-sizes span{grid-area:1/1}
 #gs37-home .gn64-app button{position:absolute;text-align:center;background:transparent;border:0;box-shadow:none;padding:0;cursor:pointer;color:var(--accent);border-radius:14px;min-height:0}
 .gn-next{inset:0;width:100%;height:100%}.gn-pause{right:1px;top:calc(50% - 18px);width:34px;height:36px;font-size:13px}
 .gn-old{pointer-events:none}
 #gs37-home .gn64-app button[hidden]{display:none!important}
 #gs37-home .gn64-app .gn64-copy:has(.gn-pause[hidden]){padding-right:14px}
 `;
 doc.head.append(style);
 doc.addEventListener('gestark:appearance',()=>avatar?.setMotion?.(!doc.documentElement.hasAttribute('data-gs-quiet')));
 root.GestarkNova={sales,cases,cancellations,setVisible,clear};
 if(env==='app'){doc.addEventListener('gestark:ready',boot);doc.addEventListener('gestark:sessionlost',clear);boot()}
 root.addEventListener('offline',()=>{networkLost=true;commercial=null;office=null;cancellationCount=null;clearTags();display();protection()});
 root.addEventListener('online',()=>{display();protection()});
 doc.addEventListener('focusin',queueProtection);doc.addEventListener('focusout',queueProtection);doc.addEventListener('close',queueProtection,true);
 doc.addEventListener('visibilitychange',()=>{if(!avatar)return;if(doc.hidden){clearTimeout(timer);avatar.pause()}else if(shown){avatar.resume();display();protection();tagCases()}scheduleOffice()});
 root.addEventListener('pagehide',e=>{if(e.persisted){clearTimeout(timer);avatar?.pause();clearTimeout(officeTimer);officeTimer=0;}else clear()});
 root.addEventListener('pageshow',e=>{if(e.persisted&&shown){avatar?.resume();display();protection();scheduleOffice()}});
})(typeof window==='undefined'?globalThis:window);
