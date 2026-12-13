export const ORIGIN='https://nachorpn.github.io';
export const ENDPOINT='https://southamerica-west1-gestark-213f7.cloudfunctions.net/gestarkClientes';
export const TYPES=Object.freeze(['Reemplazo de orden','Redestinación','Traer de Colina','Corregir comuna (RM)','Corrección solo dirección','Sacar a reparto','Rezago']);
export function checkConfig(c,origin,publicPage=false){
 const f=c?.firebase;
 if(origin!==ORIGIN||c?.enabled!==true||c.endpoint!==ENDPOINT||f?.projectId!=='gestark-213f7'||f.authDomain!=='gestark-213f7.firebaseapp.com'||typeof f.apiKey!=='string'||!/^AIza[A-Za-z0-9_-]{20,}$/.test(f.apiKey)||!/^1:746928659283:web:[0-9a-f]+$/.test(f.appId||'')||(publicPage&&(typeof c.recaptchaSiteKey!=='string'||!(/^[A-Za-z0-9_-]{20,}$/.test(c.recaptchaSiteKey)))))throw Error('Formulario no habilitado');
 return {apiKey:f.apiKey,authDomain:f.authDomain,projectId:f.projectId,appId:f.appId};
}
export function validateForm(p){if(!/^[0-9]{9}$/.test(p.of))return 'Ingresa una orden de flete de 9 dígitos.';if(p.recipient.trim().length<2||p.recipient.length>100)return 'Ingresa el nombre del destinatario.';if(!p.description.trim()||p.description.length>1500)return 'Ingresa la descripción.';if(p.urgent&&(!p.reason.trim()||p.reason.length>500))return 'Explica el motivo de la urgencia.';return '';}
export function retryTracker(newId){let pending=null;return {body(p){const data={of:p.of,recipient:p.recipient.trim(),description:p.description.trim(),urgent:p.urgent===true,reason:p.urgent?p.reason.trim():''};const key=JSON.stringify(data);if(!pending||pending.key!==key)pending={key,body:{...data,requestId:newId()}};return {...pending.body};},clear(){pending=null;},matches(p){return !!pending&&pending.key===JSON.stringify({of:p.of,recipient:p.recipient.trim(),description:p.description.trim(),urgent:p.urgent===true,reason:p.urgent?p.reason.trim():''});}};}
export function validReceipt(r,id){return r?.receipt==='MC-'+id;}
