// Solo observa los dos indicadores existentes. No guarda información operativa.
(()=>{
 const home=document.getElementById('gs37-home');
 const counts=['go-home-count','gs37-pending'].map(id=>document.getElementById(id));
 function refresh(){
  for(const field of counts){
   const tile=field.closest('button'),value=field.textContent.trim();
   const confirmed=navigator.onLine!==false&&/^\d+$/.test(value);
   tile.dataset.queue=confirmed?(Number(value)>0?'pending':'empty'):'waiting';
   const label=tile.querySelector('strong').textContent;
   const detail=confirmed?(Number(value)>0?value:'Sin pendientes'):'Cantidad por confirmar';
   tile.setAttribute('aria-label',label+' · '+detail);
   tile.title=detail;
  }
 }
 const observer=new MutationObserver(refresh);
 for(const field of counts)observer.observe(field,{childList:true,characterData:true,subtree:true});
 window.addEventListener('offline',refresh);window.addEventListener('online',refresh);refresh();
 const section=home.querySelector('.day-more');
 section.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&section.open){section.open=false;section.querySelector('summary').focus()}
 });
})();
