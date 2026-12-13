import config from './config-v67.mjs';
import {checkConfig,validateForm,retryTracker,validReceipt} from './guard-v67.mjs';
import {createClientesApi} from './api-v67.mjs?v=678';
const $=id=>document.getElementById(id),form=$('request'),button=$('submit');
let api=null,retry=null,busy=false,uncertain=false;
const status=s=>{$('connection').textContent=s;};
const error=s=>{$('formError').textContent=s;$('formError').hidden=!s;};
function toggle(){$('urgentbox').hidden=!$('urgent').checked;$('reason').disabled=!$('urgent').checked;$('reason').required=$('urgent').checked;if(!$('urgent').checked)$('reason').value='';}
function availability(){button.disabled=!api||busy||!navigator.onLine;}
$('urgent').addEventListener('change',toggle);$('of').addEventListener('input',()=>{$('of').value=$('of').value.replace(/\D/g,'').slice(0,9);});
window.addEventListener('online',availability);window.addEventListener('offline',availability);
form.addEventListener('submit',async e=>{e.preventDefault();if(!api||busy||!navigator.onLine)return;const p={of:$('of').value,recipient:$('recipient').value,description:$('description').value,urgent:$('urgent').checked,reason:$('reason').value};const msg=validateForm(p);if(msg){error(msg);return;}if(uncertain&&!retry.matches(p)){error('No se pudo confirmar el envío anterior. Restablece sus datos para reintentar sin crear otra solicitud.');return;}
 const body=retry.body(p);busy=true;availability();error('');status('Enviando solicitud…');
 const fields=[...form.querySelectorAll('input,textarea')];fields.forEach(n=>n.disabled=true);
 try{const result=await api.receive(body);if(!validReceipt(result,body.requestId))throw Error('Comprobante no confirmado');
 $('receipt').textContent=result.receipt;$('receiptOf').textContent='OF '+body.of;uncertain=false;retry.clear();form.reset();form.hidden=true;$('confirmation').hidden=false;$('confirmation').focus();status('Recepción confirmada.');
 }catch(e){const known=[400,401,409,429].includes(e?.status);if(known&&!uncertain){retry.clear();const message=e.status===409?'La solicitud coincide con un envío anterior o el comprobante ya fue utilizado. Revisa tu comprobante anterior antes de reenviar.':e.status===429?(e.message==='Límite mensual alcanzado'?'Se alcanzó el límite mensual de solicitudes. Comunícate con nuestro equipo.':'Se alcanzó el límite diario de solicitudes. Inténtalo otro día o comunícate con nuestro equipo.'):e.status===401?'No se pudo verificar el navegador. Reintenta o recarga la página.':'Revisa los datos del formulario antes de volver a enviar.';error(message);status('No se creó una nueva solicitud.');}else{uncertain=true;error('No se pudo confirmar la recepción. Reintenta con los mismos datos; no se creará otro registro por ese reintento. Si persiste, consulta al equipo.');status('Recepción no confirmada.');}}
 finally{busy=false;fields.forEach(n=>n.disabled=false);toggle();availability();}
});
$('another').addEventListener('click',()=>{$('confirmation').hidden=true;form.hidden=false;status('Formulario disponible.');$('of').focus();});
(async()=>{try{const options=checkConfig(config,location.origin,true);const sdk='https://www.gstatic.com/firebasejs/12.11.0/';const [F,C]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-app-check.js')]);const app=F.initializeApp(options,'gestark-clientes-public-prod');const appCheck=C.initializeAppCheck(app,{provider:new C.ReCaptchaEnterpriseProvider(config.recaptchaSiteKey),isTokenAutoRefreshEnabled:false});api=createClientesApi({endpoint:config.endpoint,appCheck,getLimitedUseToken:C.getLimitedUseToken});retry=retryTracker(api.newId);status('Formulario disponible.');availability();}catch{status('Formulario no habilitado. No se enviarán solicitudes.');availability();}})();
