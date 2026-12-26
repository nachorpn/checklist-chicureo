// El registro rápido no usa el editor completo ni necesita clonar expedientes.
(function () {
  var office=/\/oficina\.html$/.test(location.pathname), ok=false;
  try{
    ok=window.isSecureContext && !!window.indexedDB && !!window.fetch &&
      !!window.crypto.subtle && !!window.ResizeObserver && !!window.Intl &&
      typeof String.prototype.replaceAll==='function' &&
      typeof document.createElement('dialog').showModal==='function' &&
      (!office || (typeof window.structuredClone==='function' && 'inert' in HTMLElement.prototype));
  }catch(e){}
  window.gestarkLiteReady=!!ok;
  if(!ok && /\/(oficina|notas-transferencias)\.html$/.test(location.pathname))
    location.replace(location.pathname.replace(/[^/]+$/, '')+'?modo=prueba');
})();
