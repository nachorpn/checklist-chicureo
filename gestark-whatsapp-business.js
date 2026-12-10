/* Gestark · WhatsApp Business: enlaces específicos y alternativa tradicional. */
(function(root){
'use strict';
function device(ua=root.navigator?.userAgent||'',platform=root.navigator?.platform||'',touch=root.navigator?.maxTouchPoints||0){return /Android/i.test(ua)?'android':/iPhone|iPad|iPod/i.test(ua)||(platform==='MacIntel'&&touch>1)?'ios':'desktop';}
function links(url,ua=root.navigator?.userAgent||'',platform=root.navigator?.platform||'',touch=root.navigator?.maxTouchPoints||0){
 const u=new URL(url);if(u.protocol!=='https:'||!['wa.me','web.whatsapp.com'].includes(u.hostname)||u.username||u.password||u.port)throw Error('Destino WhatsApp inválido.');
 const mobile=device(ua,platform,touch);
 const phone=u.hostname==='wa.me'?u.pathname.replace(/^\/|\/$/g,''):'';if(phone&&!/^569\d{8}$/.test(phone))throw Error('Celular WhatsApp inválido.');
 const text=u.searchParams.get('text'),query=[phone?'phone='+phone:'',text!==null?'text='+encodeURIComponent(text):''].filter(Boolean).join('&'),suffix=query?'?'+query:'';
 const standard=u.hostname==='web.whatsapp.com'?'https://web.whatsapp.com/':'https://wa.me/'+phone+(text!==null?'?text='+encodeURIComponent(text):'');
 if(mobile==='android')return {mobile,standard,primary:'intent://send'+suffix+'#Intent;scheme=whatsapp;package=com.whatsapp.w4b;end',alternate:'whatsapp-smb://send'+suffix};
 if(mobile==='ios')return {mobile,standard,primary:'whatsapp-smb://send'+suffix,alternate:'whatsapp://send'+suffix};
 return {mobile,standard,primary:standard,alternate:''};
}
// Exact web endpoints only; Outlook mobile receives ordinary spaces and line breaks.
function outlookLinks(url,ua=root.navigator?.userAgent||'',platform=root.navigator?.platform||'',touch=root.navigator?.maxTouchPoints||0){
 const u=new URL(url);if(u.origin!=='https://outlook.office.com'||u.pathname!=='/mail/0/deeplink/compose'||u.username||u.password)throw Error('Destino Outlook inválido.');
 const mobile=device(ua,platform,touch),parts=[];
 for(const key of ['to','cc','bcc','subject','body']){const v=u.searchParams.get(key);if(v!==null)parts.push(key+'='+encodeURIComponent(v.replace(/\u00a0/g,' ')));}
 const q=parts.join('&'),standard=u.href,mail='mailto:?'+q;
 return {mobile,standard,primary:mobile==='ios'?'ms-outlook://compose?'+q:mobile==='android'?'intent:?'+q+'#Intent;scheme=mailto;package=com.microsoft.office.outlook;end':standard,alternate:mobile==='desktop'?'':mail,kind:'outlook'};
}
function externalLinks(url){try{const u=new URL(url);if(u.origin==='https://outlook.office.com'&&u.pathname==='/mail/0/deeplink/compose')return outlookLinks(url);if(u.origin==='https://wa.me'||u.origin==='https://web.whatsapp.com')return links(url);}catch{}return null;}
let panel=null;
function closePanel(){panel?.remove();panel=null;}
// Gestark mounts modules in same-origin iframes. Native schemes must be
// handed to the top-level browsing context, not loaded inside a module.
function topDocument(){try{return root.top?.document||root.document;}catch{return root.document;}}
function requestNative(href){
 const d=topDocument(),a=d.createElement('a');a.href=href;a.target='_top';a.style.cssText='display:none';d.body.append(a);
 try{a.click();return true;}catch{return false;}finally{a.remove();}
}
function openDirect(url,auto=true,valid=()=>true){
 const l=externalLinks(url);if(!l||l.mobile==='desktop'||!valid())return false;
 closePanel();
 const d=topDocument(),box=d.createElement('aside');panel=box;box.setAttribute('role','region');box.setAttribute('aria-label','Apertura de aplicación');box.style.cssText='position:fixed;z-index:2147483647;bottom:calc(88px + env(safe-area-inset-bottom, 0px));left:12px;right:12px;max-width:420px;margin:auto;padding:12px;background:#f4faf6;color:#164634;border:1px solid #c5ddd0;border-radius:14px;box-shadow:0 4px 18px #0002;font:14px system-ui,sans-serif;display:grid;gap:7px';
 const title=d.createElement('strong');title.textContent=l.kind==='outlook'?'Correo preparado':'WhatsApp Business preparado';box.append(title);
 const note=d.createElement('span');note.textContent='Si no se abrió la aplicación, toca Abrir. Verifica el destinatario antes de enviar.';box.append(note);
 const expires=Date.now()+60000;
 const add=(href,label)=>{const a=d.createElement('a');a.href=href;a.textContent=label;a.style.cssText='color:#12674a;font-weight:700;padding:7px 0';if(href.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer';}else a.target='_top';a.addEventListener('click',e=>{if(Date.now()>expires||!valid()){e.preventDefault();closePanel();}});box.append(a);};
 add(l.primary,l.kind==='outlook'?'Abrir Outlook':'Abrir WhatsApp Business');
 if(l.alternate)add(l.alternate,l.kind==='outlook'?'Abrir aplicación de correo predeterminada':'Abrir WhatsApp predeterminado (puede ser personal)');
 add(l.standard,l.kind==='outlook'?'Abrir Outlook Web':'Enlace tradicional (puede abrir WhatsApp personal)');
 const close=d.createElement('button');close.type='button';close.textContent='Cerrar';close.style.cssText='justify-self:end;padding:6px 10px;color:#164634;background:white;border:1px solid #c5ddd0;border-radius:8px';close.addEventListener('click',closePanel);box.append(close);d.body.append(box);
 root.setTimeout(()=>{if(panel===box)closePanel();},61000);
 if(auto){
  box.style.display='none';
  const onHide=()=>{if(d.visibilityState==='hidden'){d.removeEventListener('visibilitychange',onHide);if(panel===box)closePanel();}};
  d.addEventListener('visibilitychange',onHide);
  root.setTimeout(()=>{d.removeEventListener('visibilitychange',onHide);if(panel===box&&d.visibilityState!=='hidden')box.style.display='grid';},1200);
  if(!requestNative(l.primary))box.style.display='grid';
 }
 return true;
}
function reserve(message='Preparando mensaje…'){let tab=null;try{tab=root.open('about:blank','_blank');if(tab){tab.opener=null;tab.document.title='Gestark';tab.document.body.textContent=message;}}catch{}return tab;}
function appendLinks(doc,container,l){const primary=doc.createElement('a');primary.href=l.primary;primary.textContent=l.mobile==='desktop'?'Abrir WhatsApp':'Abrir WhatsApp Business';primary.rel='noopener noreferrer';container.append(primary);if(l.alternate){const a=doc.createElement('a');a.href=l.alternate;a.textContent='Probar otra apertura de Business';a.rel='noopener noreferrer';container.append(a);}if(l.primary!==l.standard){const a=doc.createElement('a');a.href=l.standard;a.textContent='Abrir con enlace tradicional';a.rel='noopener noreferrer';container.append(a);}return primary;}
function launch(tab,url){if(!tab||tab.closed)return false;const l=links(url);if(l.mobile==='desktop'){try{tab.location.replace(l.primary);return true}catch{return false}}
 try{const d=tab.document;d.title='Gestark · WhatsApp Business';const meta=d.createElement('meta');meta.name='viewport';meta.content='width=device-width,initial-scale=1';d.head.append(meta);const style=d.createElement('style');style.textContent='body{font:16px system-ui,sans-serif;background:#f1f6f3;color:#203f33;margin:0;padding:24px}main{max-width:420px;margin:30px auto;background:white;border:1px solid #d7e6df;border-radius:18px;padding:22px}a{display:block;background:#12674a;color:white;text-align:center;text-decoration:none;padding:15px;border-radius:10px;margin:12px 0;font-weight:700}a+a{background:#e8f3ec;color:#12674a}h1{font-size:22px}';d.head.append(style);d.body.replaceChildren();const main=d.createElement('main'),h=d.createElement('h1'),p=d.createElement('p');h.textContent='WhatsApp Business';p.textContent='Mensaje preparado. Si no se abre automáticamente, pulsa el botón. Verifica el destinatario antes de enviar.';main.append(h,p);const primary=appendLinks(d,main,l);d.body.append(main);try{primary.click()}catch{}return true;}catch{return false}
}
root.GestarkWhatsApp=Object.freeze({links,device,outlookLinks,externalLinks,openDirect,reserve,launch,appendLinks});
})(window);
