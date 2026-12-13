import config from './config-v67.mjs?v=676';
import {checkConfig,TYPES} from './guard-v67.mjs';
import {createLabApi} from './api-v67.mjs?v=676';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let api,auth,epoch=0,request=0,rows=[],selected=null,busy=false;
function clear(){rows=[];selected=null;$('cases').replaceChildren();$('detail').replaceChildren();}
function lock(msg,login=false){epoch++;request++;busy=false;clear();$('office').hidden=true;$('access').hidden=false;$('login').hidden=!login;$('authStatus').textContent=msg;}
function render(){const list=$('cases');list.replaceChildren();if(!rows.length)list.append(el('p','No hay solicitudes en esta vista.','empty'));for(const r of rows){const b=el('button',undefined,'case');b.type='button';b.disabled=busy;b.setAttribute('aria-pressed',String(r.id===selected));b.append(el('strong',r.of),el('small',r.client+' · '+r.recipient));if(r.urgent)b.append(el('span','Urgencia solicitada','pill urg'));b.onclick=()=>{selected=r.id;render();};list.append(b);}detail();}
function detail(){const d=$('detail');d.replaceChildren();const r=rows.find(x=>x.id===selected);if(!r){d.append(el('p','Selecciona un preingreso.','empty'));return;}
 d.append(el('h3','OF '+r.of),el('div','MC-LAB-'+r.id,'meta'),el('strong','Destinatario'),el('p',r.recipient),el('strong','Mensaje original'),el('div',r.description,'original'));if(r.urgent)d.append(el('span','Urgencia solicitada','pill urg'),el('div',r.reason,'original'));
 if(r.status!=='pending'){d.append(el('div',r.status==='classified'?'Clasificado: '+r.type+' · '+(r.priority==='urgent'?'Urgencia confirmada':'Normal')+(r.gestionId?' · Gestión '+r.gestionId:' · Sin gestión creada')
:'Rechazado: '+r.rejection,'original'));

if(r.status==='classified'&&!r.gestionId){
  const create=el('button','Crear gestión','primary');
  create.type='button';
  create.disabled=busy;

  create.onclick=async()=>{
    if(busy||!confirm('¿Crear gestión desde este preingreso?'))return;
    const token=epoch;
    busy=true;
    create.disabled=true;
    $('refresh').disabled=$('filter').disabled=true;

    try{
      const result=await api.convert(r.id);
      if(epoch!==token)return;
      if(result.id!==r.id||!Number.isSafeInteger(result.gestionId))
        throw Error('Resultado no confirmado');

      await load();
    }catch(e){
      if(epoch===token){
        clear();
        $('listStatus').textContent=e.message+
          '. Actualiza antes de continuar.';
      }
    }finally{
      if(epoch===token){
        busy=false;
        $('refresh').disabled=$('filter').disabled=false;
        render();
      }
    }
  };

  d.append(create);
}
return;}

 const f=el('form'),type=el('select'),priority=el('select'),reason=el('textarea'),msg=el('p',undefined,'error');msg.hidden=true;msg.setAttribute('role','alert');type.id='kind';priority.id='priority';reason.id='rejectReason';type.append(new Option('Seleccionar requerimiento',''));for(const t of TYPES)type.append(new Option(t,t));priority.append(new Option('Seleccionar prioridad',''),new Option('Normal','normal'),new Option('Urgencia confirmada','urgent'));if(!r.urgent)priority.value='normal';reason.maxLength=400;
 const label=(id,t)=>{const n=el('label',t);n.htmlFor=id;return n;};
 const classify=el('button','Guardar clasificación','primary'),reject=el('button','Rechazar solicitud','secondary');classify.type='submit';reject.type='button';classify.disabled=reject.disabled=busy;
 async function run(action){if(busy)return;const b=action==='classify'?{id:r.id,action,type:type.value,priority:priority.value}:{id:r.id,action,reason:reason.value.trim()};if(action==='classify'&&(!TYPES.includes(b.type)||!['normal','urgent'].includes(b.priority))||action==='reject'&&!b.reason){msg.hidden=false;msg.textContent='Completa los campos necesarios.';return;}if(!confirm(action==='classify'?'¿Guardar clasificación sin crear una gestión?':'¿Rechazar este preingreso?'))return;
 const token=epoch;busy=true;classify.disabled=reject.disabled=true;$('refresh').disabled=$('filter').disabled=true;
 try{const result=await api.decide(b);if(epoch!==token)return;if(result.id!==r.id||result.status!==(action==='classify'?'classified':'rejected'))throw Error('Resultado no confirmado');$('filter').value=result.status;await load();}
 catch{if(epoch===token){clear();$('listStatus').textContent='No se pudo confirmar la decisión. Actualiza antes de continuar.';}}
 finally{if(epoch===token){busy=false;$('refresh').disabled=$('filter').disabled=false;classify.disabled=reject.disabled=false;render();}}
 }
 f.onsubmit=e=>{e.preventDefault();void run('classify');};reject.onclick=()=>void run('reject');f.append(label('kind','Requerimiento interno'),type,label('priority','Prioridad interna'),priority,classify,label('rejectReason','Motivo de rechazo'),reason,reject,msg);d.append(f);
}
async function load(){const token=epoch,seq=++request;clear();$('listStatus').textContent='Consultando servidor…';try{const r=await api.list($('filter').value);if(epoch!==token||seq!==request)return;if(!Array.isArray(r.items)||!Number.isInteger(r.total)||r.items.length>50)throw Error('Respuesta inválida');rows=r.items;selected=rows[0]?.id??null;$('office').hidden=false;$('access').hidden=true;$('listStatus').textContent=r.total+' solicitudes en esta vista'+(r.truncated?' · Se muestran las primeras 50.':'');render();}catch{if(epoch===token&&seq===request)lock('Acceso no confirmado. Revisa la sesión, permisos o conexión y vuelve a cargar.');}}
$('refresh').onclick=()=>{if(!busy)void load();};$('filter').onchange=()=>{if(!busy)void load();};
window.addEventListener('offline',()=>lock('Sin conexión. Recarga cuando se restablezca.'));
window.addEventListener('pagehide',()=>lock('Sesión no verificada. Recarga para consultar.'));
(async()=>{try{const options=checkConfig(config,location.origin);const sdk='https://www.gstatic.com/firebasejs/12.11.0/';const [F,A]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js')]);const app=F.initializeApp(options);auth=A.getAuth(app);api=createLabApi({endpoint:config.endpoint,auth});$('login').onsubmit=async e=>{e.preventDefault();const b=$('login').querySelector('button');b.disabled=true;try{await A.setPersistence(auth,A.browserLocalPersistence);await A.signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value);}catch{$('authStatus').textContent='No fue posible iniciar sesión en laboratorio.';}finally{$('password').value='';b.disabled=false;}};
 A.onAuthStateChanged(auth,u=>{lock(u?'Verificando permisos…':'Inicia sesión en Firebase Lab.',!u);if(u)void load();});
 }catch{lock('Laboratorio no habilitado.');}})();
