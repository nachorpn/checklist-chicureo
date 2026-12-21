// Preferencias locales de presentación. Se ejecuta en head antes de pintar.
(()=>{
 'use strict';
 const root=document.documentElement,key='gestark:apariencia:v1';
 const media=matchMedia('(prefers-color-scheme: dark)'),quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const names={auto:'Automático',light:'Claro',dark:'Oscuro'};
 let dialog,opener,pref;
 function read(){
  let data;
  try{data=JSON.parse(localStorage.getItem(key))}catch{}
  return {mode:Object.prototype.hasOwnProperty.call(names,data?.mode)?data.mode:'auto',quiet:data?.quiet===true};
 }
 // La preferencia de Gestark también controla los iconos cuando difiere del sistema.
 const marks={compacto:'compacto-oscuro',oficina:'compacto-oscuro',apertura:'apertura-oscura',gestark:'oscuro',micro:'micro-oscuro'};
 function updateMarks(mode){
  for(const tag of document.querySelectorAll('img[data-gs-mark],link[rel=icon][data-gs-mark]')){
   const key=tag.dataset.gsMark;
   if(!Object.prototype.hasOwnProperty.call(marks,key))continue;
   const attr=tag.tagName==='LINK'?'href':'src',old=tag.getAttribute(attr);
   if(!old)continue;
   const next=old.replace(/[^/]+\.svg(?=\?v=73a$)/,(mode==='dark'?marks[key]:key)+'.svg');
   if(old!==next)tag.setAttribute(attr,next);
  }
 }
 function apply(){
  const mode=pref.mode==='auto'?(media.matches?'dark':'light'):pref.mode;
  root.dataset.gsTheme=mode;
  updateMarks(mode);
  root.toggleAttribute('data-gs-quiet',quiet.matches||pref.quiet);
  document.dispatchEvent(new Event('gestark:appearance'));
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta){meta.dataset.day??=meta.content;meta.content=mode==='dark'?'#000000':meta.dataset.day}
  if(dialog){
   dialog.querySelector('input[value="'+pref.mode+'"]').checked=true;
   dialog.querySelector('input[type=checkbox]').checked=pref.quiet;
   dialog.querySelector('output').textContent=pref.mode==='auto'?'Según el dispositivo. Ahora en modo '+names[mode].toLowerCase()+'.':'Modo '+names[mode].toLowerCase()+'.';
  }
 }
 function restore(){pref=read();apply()}
 restore();
 for(const m of [media,quiet]){
  if(m.addEventListener)m.addEventListener('change',apply);else m.addListener?.(apply);
 }
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)restore()});
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
 document.addEventListener('DOMContentLoaded',apply,{once:true});
 function open(button){
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='gs-appearance';dialog.setAttribute('aria-labelledby','gs-appearance-title');
   dialog.innerHTML='<form method="dialog"><div class="ap-heading"><h2 id="gs-appearance-title">Apariencia</h2><button type="submit" aria-label="Cerrar">×</button></div><fieldset><legend>Tema</legend></fieldset><output aria-live="polite"></output><label class="ap-motion"><input type="checkbox">Reducir movimiento</label><p>Se aplica en este navegador. Gestark también respeta el movimiento reducido del dispositivo.</p><button class="ap-done" type="submit">Listo</button></form>';
   for(const [value,text] of Object.entries(names)){
    const label=document.createElement('label'),choice=document.createElement('input');
    choice.type='radio';choice.name='theme';choice.value=value;label.append(choice,text);dialog.querySelector('fieldset').append(label);
   }
   dialog.addEventListener('change',e=>{
    if(e.target.type==='radio')pref.mode=e.target.value;else pref.quiet=e.target.checked;
    apply();
    try{localStorage.setItem(key,JSON.stringify(pref))}
    catch{dialog.querySelector('output').textContent='Solo se aplicará a esta pantalla. El navegador no permite guardar la preferencia.'}
   });
   dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
   document.body.append(dialog);
  }
  opener=button;apply();dialog.showModal();dialog.querySelector('input:checked')?.focus();
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-gs-appearance]');
  if(b&&typeof HTMLDialogElement!=='undefined'&&!dialog?.open)open(b);
 });
 document.addEventListener('gestark:sessionlost',()=>dialog?.close());
})();
