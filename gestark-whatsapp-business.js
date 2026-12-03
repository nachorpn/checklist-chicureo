/* Gestark · WhatsApp Business: enlaces específicos y alternativa tradicional. */
(function(root){
'use strict';
function links(url,ua=root.navigator?.userAgent||'',platform=root.navigator?.platform||'',touch=root.navigator?.maxTouchPoints||0){
 const u=new URL(url);if(u.protocol!=='https:'||!['wa.me','web.whatsapp.com'].includes(u.hostname)||u.username||u.password||u.port)throw Error('Destino WhatsApp inválido.');
 const mobile=/Android/i.test(ua)?'android':/iPhone|iPad|iPod/i.test(ua)||(platform==='MacIntel'&&touch>1)?'ios':'desktop';
 const phone=u.hostname==='wa.me'?u.pathname.replace(/^\/|\/$/g,''):'';if(phone&&!/^569\d{8}$/.test(phone))throw Error('Celular WhatsApp inválido.');
 const text=u.searchParams.get('text'),query=[phone?'phone='+phone:'',text!==null?'text='+encodeURIComponent(text):''].filter(Boolean).join('&'),suffix=query?'?'+query:'';
 const standard=u.hostname==='web.whatsapp.com'?'https://web.whatsapp.com/':'https://wa.me/'+phone+(text!==null?'?text='+encodeURIComponent(text):'');
 if(mobile==='android')return {mobile,standard,primary:'intent://send'+suffix+'#Intent;scheme=whatsapp;package=com.whatsapp.w4b;end',alternate:'whatsapp-smb://send'+suffix};
 if(mobile==='ios')return {mobile,standard,primary:'whatsapp-smb://send'+suffix,alternate:''};
 return {mobile,standard,primary:standard,alternate:''};
}
function reserve(message='Preparando mensaje…'){let tab=null;try{tab=root.open('about:blank','_blank');if(tab){tab.opener=null;tab.document.title='Gestark';tab.document.body.textContent=message;}}catch{}return tab;}
function appendLinks(doc,container,l){const primary=doc.createElement('a');primary.href=l.primary;primary.textContent=l.mobile==='desktop'?'Abrir WhatsApp':'Abrir WhatsApp Business';primary.rel='noopener noreferrer';container.append(primary);if(l.alternate){const a=doc.createElement('a');a.href=l.alternate;a.textContent='Probar otra apertura de Business';a.rel='noopener noreferrer';container.append(a);}if(l.primary!==l.standard){const a=doc.createElement('a');a.href=l.standard;a.textContent='Abrir con enlace tradicional';a.rel='noopener noreferrer';container.append(a);}return primary;}
function launch(tab,url){if(!tab||tab.closed)return false;const l=links(url);if(l.mobile==='desktop'){try{tab.location.replace(l.primary);return true}catch{return false}}
 try{const d=tab.document;d.title='Gestark · WhatsApp Business';const meta=d.createElement('meta');meta.name='viewport';meta.content='width=device-width,initial-scale=1';d.head.append(meta);const style=d.createElement('style');style.textContent='body{font:16px system-ui,sans-serif;background:#f1f6f3;color:#203f33;margin:0;padding:24px}main{max-width:420px;margin:30px auto;background:white;border:1px solid #d7e6df;border-radius:18px;padding:22px}a{display:block;background:#12674a;color:white;text-align:center;text-decoration:none;padding:15px;border-radius:10px;margin:12px 0;font-weight:700}a+a{background:#e8f3ec;color:#12674a}h1{font-size:22px}';d.head.append(style);d.body.replaceChildren();const main=d.createElement('main'),h=d.createElement('h1'),p=d.createElement('p');h.textContent='WhatsApp Business';p.textContent='Mensaje preparado. Si no se abre automáticamente, pulsa el botón. Verifica el destinatario antes de enviar.';main.append(h,p);const primary=appendLinks(d,main,l);d.body.append(main);try{primary.click()}catch{}return true;}catch{return false}
}
root.GestarkWhatsApp=Object.freeze({links,reserve,launch,appendLinks});
})(window);
