// Directorio compartido por los dos formularios. Caché breve solo en memoria.
let liteDirectory=null,liteDirectoryAt=0,liteDirectoryTask=null,liteDirectoryEpoch=0;
const liteDirectoryAllowed=()=>activeSession() && state.connected &&
 !(state.profile?.deniedPermissions||[]).includes('directorio') &&
 !(state.identity?.deniedPermissions||[]).includes('directorio');

async function liteContacts(){
 if(!liteDirectoryAllowed())throw Error('Directorio no disponible');
 if(liteDirectory&&Date.now()-liteDirectoryAt<300000)return liteDirectory;
 if(liteDirectoryTask)return liteDirectoryTask;
 const token=liteDirectoryEpoch,uid=state.user.uid;
 const task=state.fs.getDocsFromServer(state.fs.collection(state.db,'gestark_directorio_clientes_v1')).then(snapshot=>{
  if(token!==liteDirectoryEpoch||!liteDirectoryAllowed()||state.user.uid!==uid)throw Error('Sesión cambió');
  liteDirectory=snapshot.docs.map(d=>d.data()).filter(c=>typeof c.nombre==='string'&&clean(c.nombre)).map(c=>({
   name:clean(c.nombre),alias:clean(c.nombreAlternativo),phone:clean(c.telefono),rut:clean(c.rut),
   n:nameKey(c.nombre),a:nameKey(c.nombreAlternativo)
  }));
  liteDirectoryAt=Date.now();return liteDirectory;
 });
 liteDirectoryTask=task;
 try{return await task}finally{if(liteDirectoryTask===task)liteDirectoryTask=null}
}

function litePredictor(input,key,phone=null,rut=null){
 const list=document.createElement('div');list.id='lite-suggestions-'+key;list.className='lite-suggestions';
 list.hidden=true;list.setAttribute('role','listbox');list.setAttribute('aria-label','Clientes del directorio');
 const status=document.createElement('div');status.className='lite-predictor-info';status.setAttribute('role','status');status.hidden=true;
 input.after(list,status);input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');
 input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','false');
 input.setAttribute('autocomplete','off');input.setAttribute('spellcheck','false');
 let rows=[],active=-1,seq=0,picked=null,timer=null;
 const hide=()=>{seq++;clearTimeout(timer);rows=[];active=-1;list.hidden=true;list.replaceChildren();status.hidden=true;status.textContent='';input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')};
 function clearPicked(){
  if(picked&&input.value!==picked.name){
   if(phone&&phone.value===picked.phone)phone.value='';
   if(rut&&rut.value===picked.rut)rut.value='';
   picked=null;
  }
 }
 function message(s){status.hidden=false;status.textContent=s}
 function choose(c){
  if(!liteDirectoryAllowed()||input.disabled)return hide();
  input.value=c.name;
  if(phone)phone.value=c.phone;
  if(rut)rut.value=c.rut;
  picked=c;hide();input.focus({preventScroll:true});
 }
 function highlight(i){
  active=i;
  Array.from(list.children).forEach((node,k)=>node.setAttribute('aria-selected',String(k===i)));
  if(i>=0){const selected=list.children[i];input.setAttribute('aria-activedescendant',selected.id);selected.scrollIntoView({block:'nearest'})}
  else input.removeAttribute('aria-activedescendant');
 }
 async function search(token,q){
  if(token!==seq||document.activeElement!==input)return;
  if(!liteDirectoryAllowed()){if(state.identity?.deniedPermissions?.includes('directorio'))message('Directorio no autorizado. Puedes escribir manualmente.');return}
  message('Buscando clientes…');
  try{
   const contacts=await liteContacts();
   if(token!==seq||!liteDirectoryAllowed()||document.activeElement!==input||q!==nameKey(input.value))return;
   const rank=c=>c.n===q||c.a===q?0:c.n.startsWith(q)||c.a.startsWith(q)?1:2;
   rows=contacts.filter(c=>c.name.length<=input.maxLength&&(c.n.includes(q)||c.a.includes(q))).sort((a,b)=>rank(a)-rank(b)||a.n.localeCompare(b.n,'es')).slice(0,6);
   status.hidden=true;status.textContent='';
   if(!rows.length){message('Sin coincidencias. Puedes escribir manualmente.');return}
   rows.forEach((c,i)=>{
    const option=document.createElement('div');option.id=list.id+'-'+i;option.className='lite-suggestion';
    option.setAttribute('role','option');option.setAttribute('aria-selected','false');
    const name=document.createElement('strong');name.textContent=c.name;option.append(name);
    const meta=[c.alias&&c.alias!==c.name?c.alias:'',rut?c.rut:''].filter(Boolean).join(' · ');
    if(meta){const detail=document.createElement('small');detail.textContent=meta;option.append(detail)}
    option.addEventListener('pointerdown',e=>e.preventDefault());
    option.addEventListener('click',()=>choose(c));list.append(option);
   });
   list.hidden=false;input.setAttribute('aria-expanded','true');
  }catch(e){if(token===seq&&document.activeElement===input)message('Directorio no disponible. Puedes escribir manualmente.')}
 }
 function update(){
  clearPicked();hide();const q=nameKey(input.value);
  if(q.length<2||picked)return;
  const token=seq;timer=setTimeout(()=>void search(token,q),120);
 }
 input.addEventListener('input',update);
 input.addEventListener('focus',update);
 input.addEventListener('blur',hide);
 input.addEventListener('keydown',e=>{
  if(list.hidden)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();highlight((active+(e.key==='ArrowDown'?1:active<0?rows.length:-1)+rows.length)%rows.length);
  }else if(e.key==='Enter'&&active>=0){e.preventDefault();choose(rows[active])}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide()}
 });
 input.form.addEventListener('reset',()=>{picked=null;hide()});
 input.form.addEventListener('submit',hide);
 const dialog=input.closest('dialog');if(dialog)dialog.addEventListener('close',()=>{picked=null;hide()});
 document.addEventListener('gestark:sessionlost',()=>{picked=null;hide()});
}
litePredictor($('client'),'payment');
litePredictor(inputs.client,'case',inputs.phone,inputs.rut);
document.addEventListener('gestark:sessionlost',()=>{liteDirectoryEpoch++;liteDirectory=null;liteDirectoryAt=0;liteDirectoryTask=null});
